<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Models\Order;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Preorder;
use App\Models\Product;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\CatalogPosSerializer;
use App\Services\OrderWorkflowSerializer;
use App\Services\OrderWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class OrderController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $workflow,
        private readonly AuditLogService $audit
    ) {
    }

    private function userCan(?User $user, string $perm): bool
    {
        if (! $user instanceof User) {
            return false;
        }
        if (in_array($user->role, ['Founder', 'Super Admin'], true)) {
            return true;
        }
        $granted = is_array($user->granted_permissions ?? null) ? $user->granted_permissions : [];

        return in_array($perm, $granted, true);
    }

    public function index(Request $request): JsonResponse
    {
        $query = Order::withTrashed()->with(['items', 'statusHistories', 'shipment'])->latest();

        if ($request->filled('division') && $request->input('division') !== 'All') {
            $query->where('division', (string) $request->input('division'));
        }
        if ($request->filled('status') && $request->input('status') !== 'All') {
            $query->where('status', (string) $request->input('status'));
        }
        if ($request->filled('search')) {
            $q = trim((string) $request->input('search'));
            $query->where(fn ($sub) => $sub
                ->where('order_number', 'like', "%{$q}%")
                ->orWhere('customer_name', 'like', "%{$q}%")
                ->orWhere('customer_phone', 'like', "%{$q}%"));
        }

        $paginated = $query->paginate((int) $request->input('per_page', 50));

        return response()->json([
            'ok' => true,
            'orders' => collect($paginated->items())->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
            'data' => collect($paginated->items())->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
            'meta' => [
                'current_page' => $paginated->currentPage(),
                'last_page' => $paginated->lastPage(),
                'total' => $paginated->total(),
            ],
        ]);
    }

    public function saveOrder(Request $request): JsonResponse
    {
        $rawOrder = is_array($request->input('order')) ? $request->input('order') : $request->all();
        $userName = (string) ($request->input('userName') ?? $request->user()?->name ?? 'Admin');

        $customerName = trim((string) ($rawOrder['customer'] ?? $rawOrder['customer_name'] ?? ''));
        $customerPhone = trim((string) ($rawOrder['phone'] ?? $rawOrder['customer_phone'] ?? ''));
        $shippingAddress = trim((string) ($rawOrder['address'] ?? $rawOrder['shipping_address'] ?? 'Dhaka'));
        $items = is_array($rawOrder['items'] ?? null) ? $rawOrder['items'] : [];

        if ($customerName === '' || $customerPhone === '' || count($items) === 0) {
            return response()->json([
                'ok' => false,
                'error' => 'Customer name, phone number, and at least one order item are required.',
            ], 422);
        }

        // Check if updating an existing order
        $existing = null;
        if (! empty($rawOrder['id'])) {
            $existing = Order::withTrashed()->with('items')->find((int) $rawOrder['id']);
        }
        if (! $existing && ! empty($rawOrder['orderNumber'])) {
            $existing = Order::withTrashed()->with('items')->where('order_number', (string) $rawOrder['orderNumber'])->first();
        }
        if (! $existing && ! empty($rawOrder['order_number'])) {
            $existing = Order::withTrashed()->with('items')->where('order_number', (string) $rawOrder['order_number'])->first();
        }

        if ($existing) {
            if ($existing->status === 'Delivered' && ! $this->userCan($request->user(), 'orders.edit_delivered')) {
                return response()->json([
                    'ok' => false,
                    'error' => 'Delivered orders cannot be edited without orders.edit_delivered permission.',
                ], 403);
            }

            $updated = DB::transaction(function () use ($existing, $rawOrder, $customerName, $customerPhone, $shippingAddress, $items, $userName): Order {
                $zone = $this->resolveZone($rawOrder);
                $subtotal = (float) ($rawOrder['subtotal'] ?? collect($items)->sum(fn ($it) => ((float) ($it['price'] ?? $it['unit_price'] ?? 0)) * max(1, (int) ($it['qty'] ?? $it['quantity'] ?? 1))));
                $charge = (float) ($rawOrder['charge'] ?? $rawOrder['delivery_fee'] ?? $existing->delivery_fee);
                $discount = (float) ($rawOrder['discount'] ?? $existing->discount);
                $total = isset($rawOrder['total']) ? (float) $rawOrder['total'] : max(0.0, $subtotal + $charge - $discount);
                $advance = isset($rawOrder['advance']) ? (float) $rawOrder['advance'] : (float) ($rawOrder['advance_paid'] ?? $existing->advance_paid);
                $due = isset($rawOrder['due']) ? (float) $rawOrder['due'] : max(0.0, $total - $advance);

                $meta = is_array($existing->meta) ? $existing->meta : [];
                $meta = array_merge($meta, $this->extractMeta($rawOrder));

                $newStatus = (string) ($rawOrder['status'] ?? $existing->status);
                $previousStatus = $existing->status;

                $existing->update([
                    'invoice_no' => $rawOrder['invoiceNo'] ?? $existing->invoice_no,
                    'store_id' => ! empty($rawOrder['storeId']) && is_numeric($rawOrder['storeId']) ? (int) $rawOrder['storeId'] : $existing->store_id,
                    'customer_name' => $customerName,
                    'customer_phone' => $customerPhone,
                    'shipping_address' => $shippingAddress,
                    'delivery_zone' => $zone,
                    'district' => $rawOrder['district'] ?? $existing->district,
                    'area' => $rawOrder['area'] ?? $existing->area,
                    'delivery_method' => (string) ($rawOrder['deliveryMethod'] ?? $rawOrder['delivery_method'] ?? $existing->delivery_method),
                    'source' => (string) ($rawOrder['source'] ?? $existing->source),
                    'channel_type' => (string) ($rawOrder['channelType'] ?? $rawOrder['channel_type'] ?? $existing->channel_type),
                    'status' => $newStatus,
                    'payment_method' => (string) ($rawOrder['paymentMethod'] ?? $rawOrder['payment_method'] ?? $existing->payment_method),
                    'payment_status' => $advance >= $total && $total > 0 ? 'Paid' : ($advance > 0 ? 'Partial' : 'Pending'),
                    'verified_payment' => ($rawOrder['paymentVerificationStatus'] ?? null) === 'Verified' || $existing->verified_payment,
                    'trx_id' => $rawOrder['paymentDetails']['trxId'] ?? $rawOrder['trx_id'] ?? $existing->trx_id,
                    'subtotal' => $subtotal,
                    'delivery_fee' => $charge,
                    'discount' => $discount,
                    'coupon_code' => $rawOrder['couponCode'] ?? $rawOrder['coupon_code'] ?? $existing->coupon_code,
                    'total_amount' => $total,
                    'advance_paid' => $advance,
                    'due_amount' => $due,
                    'courier_name' => $rawOrder['courierService'] ?? $rawOrder['courier_name'] ?? $existing->courier_name,
                    'courier_service' => $rawOrder['courierService'] ?? $rawOrder['courier_service'] ?? $existing->courier_service,
                    'tracking_code' => $rawOrder['courierTrackingCode'] ?? $rawOrder['tracking_code'] ?? $existing->tracking_code,
                    'courier_consignment_id' => $rawOrder['courierConsignmentId'] ?? $existing->courier_consignment_id,
                    'courier_status' => $rawOrder['courierStatus'] ?? $existing->courier_status,
                    'notes' => $rawOrder['note'] ?? $rawOrder['notes'] ?? $existing->notes,
                    'meta' => $meta,
                ]);

                if ($previousStatus !== $newStatus) {
                    OrderStatusHistory::create([
                        'order_id' => $existing->id,
                        'from_status' => $previousStatus,
                        'to_status' => $newStatus,
                        'changed_by' => $userName,
                        'note' => 'Order updated',
                    ]);
                }

                // Sync line items cleanly
                $existing->items()->delete();
                foreach ($items as $it) {
                    $qty = max(1, (int) ($it['qty'] ?? $it['quantity'] ?? 1));
                    $unitPrice = max(0.0, (float) ($it['price'] ?? $it['unit_price'] ?? 0));
                    $prodId = ! empty($it['productId'] ?? $it['product_id']) ? (int) ($it['productId'] ?? $it['product_id']) : null;
                    OrderItem::create([
                        'order_id' => $existing->id,
                        'product_id' => $prodId,
                        'product_name' => (string) ($it['name'] ?? $it['product_name'] ?? 'ALVINA Item'),
                        'sku' => $it['sku'] ?? null,
                        'size' => $it['size'] ?? null,
                        'image_url' => $it['image'] ?? $it['image_url'] ?? null,
                        'stitching' => $it['stitching'] ?? null,
                        'quantity' => $qty,
                        'unit_price' => $unitPrice,
                        'cost_price' => (float) ($it['costPrice'] ?? $it['cost_price'] ?? 0),
                        'line_total' => round($unitPrice * $qty, 2),
                    ]);
                }

                return $existing->fresh(['items', 'statusHistories', 'shipment']);
            });

            $this->audit->record('orders', 'Order Updated', Order::class, $updated->id, ['order_number' => $updated->order_number], $request);

            return response()->json([
                'ok' => true,
                'order' => OrderWorkflowSerializer::orderToFrontend($updated),
            ]);
        }

        // Create new order
        try {
            $zone = $this->resolveZone($rawOrder);
            $normalizedItems = array_map(fn ($it) => [
                'product_id' => ! empty($it['productId'] ?? $it['product_id']) ? (int) ($it['productId'] ?? $it['product_id']) : null,
                'product_name' => (string) ($it['name'] ?? $it['product_name'] ?? 'ALVINA Item'),
                'sku' => $it['sku'] ?? null,
                'size' => $it['size'] ?? null,
                'image_url' => $it['image'] ?? $it['image_url'] ?? null,
                'stitching' => $it['stitching'] ?? null,
                'quantity' => max(1, (int) ($it['qty'] ?? $it['quantity'] ?? 1)),
                'unit_price' => (float) ($it['price'] ?? $it['unit_price'] ?? 0),
                'cost_price' => (float) ($it['costPrice'] ?? $it['cost_price'] ?? 0),
            ], $items);

            $order = $this->workflow->createOrder([
                'order_number' => $rawOrder['orderNumber'] ?? $rawOrder['order_number'] ?? null,
                'invoice_no' => $rawOrder['invoiceNo'] ?? null,
                'store_id' => ! empty($rawOrder['storeId']) && is_numeric($rawOrder['storeId']) ? (int) $rawOrder['storeId'] : null,
                'customer_name' => $customerName,
                'customer_phone' => $customerPhone,
                'customer_email' => $rawOrder['email'] ?? $rawOrder['customer_email'] ?? null,
                'shipping_address' => $shippingAddress,
                'delivery_zone' => $zone,
                'district' => $rawOrder['district'] ?? null,
                'area' => $rawOrder['area'] ?? null,
                'delivery_method' => $rawOrder['deliveryMethod'] ?? $rawOrder['delivery_method'] ?? ($zone === 'Inside Dhaka' ? 'Home Delivery' : 'Courier'),
                'division' => $rawOrder['division'] ?? 'Dress',
                'source' => $rawOrder['source'] ?? 'Manual',
                'channel_type' => $rawOrder['channelType'] ?? $rawOrder['channel_type'] ?? ($rawOrder['source'] === 'Website' ? 'Website' : 'Manual'),
                'status' => $rawOrder['status'] ?? 'Pending',
                'payment_method' => $rawOrder['paymentMethod'] ?? $rawOrder['payment_method'] ?? 'Cash on Delivery',
                'trx_id' => $rawOrder['paymentDetails']['trxId'] ?? $rawOrder['trx_id'] ?? null,
                'delivery_fee' => $rawOrder['charge'] ?? $rawOrder['delivery_fee'] ?? null,
                'discount' => $rawOrder['discount'] ?? 0,
                'coupon_code' => $rawOrder['couponCode'] ?? $rawOrder['coupon_code'] ?? null,
                'advance_paid' => $rawOrder['advance'] ?? $rawOrder['advance_paid'] ?? 0,
                'courier_service' => $rawOrder['courierService'] ?? $rawOrder['courier_name'] ?? null,
                'tracking_code' => $rawOrder['courierTrackingCode'] ?? $rawOrder['tracking_code'] ?? null,
                'courier_consignment_id' => $rawOrder['courierConsignmentId'] ?? null,
                'courier_status' => $rawOrder['courierStatus'] ?? null,
                'notes' => $rawOrder['note'] ?? $rawOrder['notes'] ?? null,
                'meta' => $this->extractMeta($rawOrder),
                'landing_page_id' => $rawOrder['landingPageId'] ?? $rawOrder['landing_page_id'] ?? null,
                'ab_variant' => $rawOrder['abVariant'] ?? $rawOrder['ab_variant'] ?? null,
                'utm_source' => $rawOrder['utmSource'] ?? $rawOrder['utm_source'] ?? null,
                'utm_campaign' => $rawOrder['utmCampaign'] ?? $rawOrder['utm_campaign'] ?? null,
                'created_by' => $userName,
                'items' => $normalizedItems,
            ], true);

            $this->audit->record('orders', 'Order Saved', Order::class, $order->id, ['order_number' => $order->order_number], $request);

            return response()->json([
                'ok' => true,
                'order' => OrderWorkflowSerializer::orderToFrontend($order),
                'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
                'coupons' => Coupon::latest()->get(),
            ], 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function updateStatus(Request $request, ?Order $order = null): JsonResponse
    {
        $data = $request->validate([
            'id' => ['nullable'],
            'orderId' => ['nullable'],
            'status' => ['required', 'string', 'max:60'],
            'note' => ['nullable', 'string', 'max:500'],
            'reason' => ['nullable', 'string', 'max:500'],
            'userName' => ['nullable', 'string', 'max:120'],
            'courier_name' => ['nullable', 'string', 'max:80'],
            'tracking_code' => ['nullable', 'string', 'max:100'],
        ]);

        $target = $order ?? $this->workflow->resolveOrderByKey($data['orderId'] ?? $data['id'] ?? null, true);
        if (! $target) {
            return response()->json(['ok' => false, 'error' => 'Order not found.'], 404);
        }

        if ($target->status === 'Delivered' && $data['status'] !== 'Delivered' && ! $this->userCan($request->user(), 'orders.edit_delivered')) {
            return response()->json(['ok' => false, 'error' => 'Delivered orders require orders.edit_delivered permission to modify.'], 403);
        }

        if (! empty($data['courier_name']) || ! empty($data['tracking_code'])) {
            $target->update([
                'courier_name' => $data['courier_name'] ?? $target->courier_name,
                'courier_service' => $data['courier_name'] ?? $target->courier_service,
                'tracking_code' => $data['tracking_code'] ?? $target->tracking_code,
            ]);
        }

        $actor = (string) ($data['userName'] ?? $request->user()?->name ?? 'Admin');
        $note = $data['reason'] ?? $data['note'] ?? null;
        $updated = $this->workflow->transitionStatus($target, $data['status'], $actor, $note);

        $this->audit->record('orders', 'Order Status Updated', Order::class, $updated->id, ['status' => $data['status'], 'reason' => $note], $request);

        return response()->json([
            'ok' => true,
            'order' => OrderWorkflowSerializer::orderToFrontend($updated),
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
        ]);
    }

    public function deleteOrder(Request $request, ?Order $order = null): JsonResponse
    {
        $key = $request->input('orderId') ?? $request->input('id');
        $target = $order ?? $this->workflow->resolveOrderByKey($key, false);

        if (! $target) {
            return response()->json(['ok' => false, 'error' => 'Order not found.'], 404);
        }

        if ($target->status === 'Delivered' && ! $this->userCan($request->user(), 'orders.edit_delivered')) {
            return response()->json(['ok' => false, 'error' => 'Delivered orders cannot be deleted without orders.edit_delivered permission.'], 403);
        }

        $deletedBy = (string) ($request->input('userName') ?? $request->user()?->name ?? 'Admin');
        $target->update(['deleted_by' => $deletedBy]);
        $target->delete();

        $this->audit->record('orders', 'Order Moved to Trash', Order::class, $target->id, ['order_number' => $target->order_number], $request);

        return response()->json([
            'ok' => true,
            'softDeleted' => true,
            'order' => OrderWorkflowSerializer::orderToFrontend($target->fresh(['items', 'statusHistories'])),
        ]);
    }

    public function restoreOrder(Request $request): JsonResponse
    {
        $key = $request->input('orderId') ?? $request->input('id');
        $order = $this->workflow->resolveOrderByKey($key, true);
        if (! $order) {
            return response()->json(['ok' => false, 'error' => 'Deleted order not found.'], 404);
        }

        $order->restore();
        $order->update(['deleted_by' => null]);
        $this->audit->record('orders', 'Order Restored from Trash', Order::class, $order->id, ['order_number' => $order->order_number], $request);

        return response()->json([
            'ok' => true,
            'order' => OrderWorkflowSerializer::orderToFrontend($order->fresh(['items', 'statusHistories', 'shipment'])),
        ]);
    }

    public function purgeOrder(Request $request): JsonResponse
    {
        if (! $this->userCan($request->user(), 'orders.permanent_delete') && ! in_array($request->user()?->role, ['Founder', 'Super Admin'], true)) {
            return response()->json(['ok' => false, 'error' => 'Super Admin or orders.permanent_delete permission required.'], 403);
        }

        $key = $request->input('orderId') ?? $request->input('id');
        $order = $this->workflow->resolveOrderByKey($key, true);
        if (! $order) {
            return response()->json(['ok' => false, 'error' => 'Order not found.'], 404);
        }

        $number = $order->order_number;
        $orderId = $order->id;
        $order->forceDelete();

        $this->audit->record('orders', 'Order Permanently Purged', Order::class, $orderId, ['order_number' => $number], $request);

        return response()->json(['ok' => true]);
    }

    public function preorders(): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'preorders' => Preorder::latest()->get()->map(fn (Preorder $p) => OrderWorkflowSerializer::preorderToFrontend($p))->values(),
        ]);
    }

    public function savePreorder(Request $request): JsonResponse
    {
        $raw = is_array($request->input('preorder')) ? $request->input('preorder') : $request->all();

        $customer = trim((string) ($raw['customer'] ?? ''));
        $phone = trim((string) ($raw['phone'] ?? ''));
        $productName = trim((string) ($raw['productName'] ?? $raw['product_name'] ?? ''));

        if ($customer === '' || $phone === '' || $productName === '') {
            return response()->json(['ok' => false, 'error' => 'Customer, phone, and product name are required.'], 422);
        }

        $id = ! empty($raw['id']) ? (int) $raw['id'] : null;
        $existing = $id ? Preorder::find($id) : null;

        $totalPrice = max(0.0, (float) ($raw['totalPrice'] ?? $raw['total_price'] ?? 0));
        $advancePaid = max(0.0, (float) ($raw['advancePaid'] ?? $raw['advance_paid'] ?? 0));

        $attrs = [
            'store_id' => ! empty($raw['storeId']) && is_numeric($raw['storeId']) ? (int) $raw['storeId'] : null,
            'customer' => $customer,
            'phone' => $phone,
            'category' => $raw['category'] ?? null,
            'product_name' => $productName,
            'design' => $raw['design'] ?? null,
            'size' => (string) ($raw['size'] ?? '38'),
            'booking_date' => ! empty($raw['bookingDate']) ? substr((string) $raw['bookingDate'], 0, 10) : now()->toDateString(),
            'expected_date' => ! empty($raw['expectedDate']) ? substr((string) $raw['expectedDate'], 0, 10) : now()->addDays(10)->toDateString(),
            'advance_paid' => $advancePaid,
            'total_price' => $totalPrice,
            'due_amount' => isset($raw['dueAmount']) ? (float) $raw['dueAmount'] : max(0.0, $totalPrice - $advancePaid),
            'status' => (string) ($raw['status'] ?? 'Awaiting Stock'),
            'type' => (string) ($raw['type'] ?? 'Showroom Preorder'),
            'source' => (string) ($raw['source'] ?? 'Showroom'),
            'dress_fabric' => $raw['dressFabric'] ?? $raw['dress_fabric'] ?? null,
            'customer_address' => $raw['customerAddress'] ?? $raw['customer_address'] ?? null,
            'created_by' => $raw['createdBy'] ?? $request->user()?->name ?? 'Admin',
            'converted_order_id' => ! empty($raw['convertedOrderId']) ? (int) $raw['convertedOrderId'] : null,
            'note' => $raw['note'] ?? null,
        ];

        if ($existing) {
            $existing->update($attrs);
            $saved = $existing->fresh();
        } else {
            $attrs['preorder_code'] = 'PO-' . strtoupper(Str::random(7));
            $saved = Preorder::create($attrs);
        }

        return response()->json([
            'ok' => true,
            'preorder' => OrderWorkflowSerializer::preorderToFrontend($saved),
            'preorders' => Preorder::latest()->get()->map(fn (Preorder $p) => OrderWorkflowSerializer::preorderToFrontend($p))->values(),
        ], $existing ? 200 : 201);
    }

    public function deletePreorder(Request $request, ?int $id = null): JsonResponse
    {
        $targetId = $id ?? (int) ($request->input('id') ?? 0);
        Preorder::where('id', $targetId)->delete();

        return response()->json([
            'ok' => true,
            'preorders' => Preorder::latest()->get()->map(fn (Preorder $p) => OrderWorkflowSerializer::preorderToFrontend($p))->values(),
        ]);
    }

    private function resolveZone(array $raw): string
    {
        $zoneRaw = (string) ($raw['deliveryZone'] ?? $raw['delivery_zone'] ?? '');
        $areaRaw = strtolower((string) ($raw['area'] ?? ''));

        if ($zoneRaw !== '') {
            if (stripos($zoneRaw, 'sub') !== false) {
                return 'Sub-Dhaka';
            }
            if (stripos($zoneRaw, 'out') !== false) {
                return 'Outside Dhaka';
            }
            if (stripos($zoneRaw, 'dhaka') !== false || stripos($zoneRaw, 'inside') !== false) {
                return 'Inside Dhaka';
            }
        }

        return match (true) {
            str_contains($areaRaw, 'sub') => 'Sub-Dhaka',
            str_contains($areaRaw, 'out') => 'Outside Dhaka',
            default => 'Inside Dhaka',
        };
    }

    private function extractMeta(array $raw): array
    {
        $keys = [
            'storeId', 'customerId', 'email', 'date', 'shippingNote', 'referralCode',
            'landingPageSlug', 'loyaltyPointsRedeemed', 'loyaltyPointsEarned',
            'paymentDetails', 'paymentVerificationStatus', 'paymentApprovalStatus',
            'webStatus', 'callStatus', 'dressSize', 'customArea', 'area', 'tags',
            'customTags', 'statusTags', 'isUploadedToCourier', 'customerFraud',
            'courierFraud', 'courierSentAt', 'profit', 'isPrinted', 'enteredBy',
            'orderType', 'preorderBookingDate', 'expectedDeliveryDate', 'packagingCost',
            'deliveryManId', 'deliveryManName', 'linkedExchangeId', 'originalOrderId',
            'exchangeStaffAcceptedBy', 'warehouseId', 'warehouseName',
        ];
        $meta = [];
        foreach ($keys as $k) {
            if (array_key_exists($k, $raw) && $raw[$k] !== null) {
                $meta[$k] = $raw[$k];
            }
        }

        return $meta;
    }
}
