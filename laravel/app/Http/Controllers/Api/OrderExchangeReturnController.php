<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\ReturnInventoryHistory;
use App\Models\ReturnRefund;
use App\Models\ReturnedInspection;
use App\Models\StockMovement;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\CatalogPosSerializer;
use App\Services\OrderWorkflowSerializer;
use App\Services\OrderWorkflowService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class OrderExchangeReturnController extends Controller
{
    public function __construct(
        private readonly OrderWorkflowService $workflow,
        private readonly AuditLogService $audit
    ) {
    }

    public function saveExchange(Request $request): JsonResponse
    {
        $rawEx = is_array($request->input('exchange')) ? $request->input('exchange') : $request->all();
        $repOrderPayload = is_array($request->input('replacementOrder')) ? $request->input('replacementOrder') : null;
        $userName = (string) ($request->input('userName') ?? $request->user()?->name ?? 'Admin');

        $orderKey = $rawEx['orderId'] ?? $rawEx['order_id'] ?? $rawEx['originalOrderId'] ?? null;
        $originalOrder = $this->workflow->resolveOrderByKey($orderKey, false);

        if (! $originalOrder) {
            return response()->json(['ok' => false, 'error' => 'Original order not found.'], 404);
        }

        $policy = SystemSetting::where('key', 'exchange_policy_settings')->value('value');
        $policy = is_array($policy) ? $policy : [];

        $existing = null;
        if (! empty($rawEx['exchangeNumber'])) {
            $existing = OrderExchange::where('exchange_code', (string) $rawEx['exchangeNumber'])->first();
        }
        if (! $existing && ! empty($rawEx['id']) && (int) $rawEx['id'] < 100000000000) {
            $existing = OrderExchange::find((int) $rawEx['id']);
        }

        if (! $existing) {
            $rootId = (int) ($rawEx['originalOrderId'] ?? $originalOrder->id);
            $priorCount = OrderExchange::where('original_order_id', $originalOrder->id)
                ->orWhere('original_order_id', $rootId)
                ->count();

            if (array_key_exists('allowMultipleExchanges', $policy) && ! $policy['allowMultipleExchanges'] && $priorCount >= 1) {
                return response()->json(['ok' => false, 'error' => 'Exchange policy blocks multiple exchanges on the same order.'], 422);
            }
            if (! empty($policy['maxExchangesPerOrder']) && ($priorCount + 1) > (int) $policy['maxExchangesPerOrder']) {
                return response()->json(['ok' => false, 'error' => 'Exceeded maximum exchanges allowed per order.'], 422);
            }
            if (! empty($policy['validityDays']) && (int) $policy['validityDays'] > 0) {
                $daysOld = (int) $originalOrder->created_at?->diffInDays(now());
                if ($daysOld > (int) $policy['validityDays']) {
                    return response()->json(['ok' => false, 'error' => "Order exceeds configured {$policy['validityDays']}-day exchange window."], 422);
                }
            }
        }

        $origTotal = (float) ($rawEx['originalTotal'] ?? $rawEx['original_total'] ?? $originalOrder->subtotal ?? $originalOrder->total_amount);
        $repItems = is_array($rawEx['replacementItems'] ?? $rawEx['replacement_items'] ?? null)
            ? ($rawEx['replacementItems'] ?? $rawEx['replacement_items'])
            : [];
        $origItems = is_array($rawEx['originalItems'] ?? $rawEx['returned_items'] ?? null)
            ? ($rawEx['originalItems'] ?? $rawEx['returned_items'])
            : $originalOrder->items->map(fn (OrderItem $it) => [
                'productId' => $it->product_id,
                'sku' => $it->sku,
                'name' => $it->product_name,
                'size' => $it->size,
                'qty' => (int) $it->quantity,
                'price' => (float) $it->unit_price,
            ])->values()->all();

        $repTotal = isset($rawEx['replacementTotal'])
            ? (float) $rawEx['replacementTotal']
            : (float) collect($repItems)->sum(fn ($i) => ((float) ($i['price'] ?? 0)) * max(1, (int) ($i['qty'] ?? 1)));

        if ($repTotal > 0 && $repTotal < $origTotal) {
            return response()->json([
                'ok' => false,
                'error' => 'Replacement product total must be equal to or greater than the original product value.',
            ], 422);
        }

        try {
            $result = DB::transaction(function () use (
                $existing,
                $rawEx,
                $repOrderPayload,
                $originalOrder,
                $origItems,
                $repItems,
                $origTotal,
                $repTotal,
                $userName
            ): OrderExchange {
                if ($existing) {
                    $existing->update([
                        'status' => (string) ($rawEx['status'] ?? $existing->status),
                        'two_way_status' => (string) ($rawEx['twoWayStatus'] ?? $existing->two_way_status),
                        'delivery_status_locked' => array_key_exists('deliveryStatusLocked', $rawEx)
                            ? (bool) $rawEx['deliveryStatusLocked']
                            : $existing->delivery_status_locked,
                        'received_accepted' => array_key_exists('receivedAccepted', $rawEx)
                            ? (bool) $rawEx['receivedAccepted']
                            : $existing->received_accepted,
                        'completed_by' => $rawEx['completedBy'] ?? $existing->completed_by,
                        'completed_at' => ! empty($rawEx['completedAt']) ? now() : $existing->completed_at,
                        'notes' => $rawEx['note'] ?? $existing->notes,
                    ]);

                    return $existing->fresh(['originalOrder', 'customer']);
                }

                $replacementOrder = null;
                if ($repOrderPayload && count($repItems) > 0) {
                    $replacementOrder = $this->workflow->createOrder([
                        'order_number' => $repOrderPayload['orderNumber'] ?? ('ALV-EX-' . strtoupper(Str::random(5))),
                        'invoice_no' => $repOrderPayload['invoiceNo'] ?? null,
                        'store_id' => $originalOrder->store_id,
                        'customer_name' => (string) ($repOrderPayload['customer'] ?? $originalOrder->customer_name),
                        'customer_phone' => (string) ($repOrderPayload['phone'] ?? $originalOrder->customer_phone),
                        'shipping_address' => (string) ($repOrderPayload['address'] ?? $originalOrder->shipping_address),
                        'delivery_zone' => $originalOrder->delivery_zone ?: 'Inside Dhaka',
                        'district' => $originalOrder->district,
                        'area' => $originalOrder->area,
                        'division' => $originalOrder->division ?: 'Dress',
                        'source' => (string) ($repOrderPayload['source'] ?? $originalOrder->source ?? 'Website'),
                        'channel_type' => 'Exchange Replacement',
                        'status' => (string) ($repOrderPayload['status'] ?? 'Courier Booked'),
                        'is_exchange' => true,
                        'exchange_parent_order_id' => $originalOrder->id,
                        'payment_method' => (string) ($repOrderPayload['paymentMethod'] ?? 'Cash on Delivery'),
                        'delivery_fee' => (float) ($rawEx['charge'] ?? $repOrderPayload['charge'] ?? 0),
                        'advance_paid' => $origTotal,
                        'courier_service' => $repOrderPayload['courierService'] ?? null,
                        'tracking_code' => $repOrderPayload['courierTrackingCode'] ?? null,
                        'courier_consignment_id' => $repOrderPayload['courierConsignmentId'] ?? null,
                        'courier_status' => $repOrderPayload['courierStatus'] ?? 'In Transit',
                        'notes' => (string) ($repOrderPayload['note'] ?? $rawEx['note'] ?? 'Two-Way Exchange Replacement'),
                        'meta' => [
                            'isExchangeReplacement' => true,
                            'originalOrderId' => (string) $originalOrder->id,
                            'deliveryManId' => $rawEx['deliveryManId'] ?? null,
                            'deliveryManName' => $rawEx['deliveryManName'] ?? null,
                            'exchangeStaffAcceptedBy' => $userName,
                        ],
                        'created_by' => $userName,
                        'items' => array_map(fn ($r) => [
                            'product_id' => ! empty($r['productId']) ? (int) $r['productId'] : null,
                            'product_name' => (string) ($r['name'] ?? 'Replacement Item'),
                            'sku' => $r['sku'] ?? null,
                            'size' => $r['size'] ?? null,
                            'image_url' => $r['image'] ?? null,
                            'quantity' => max(1, (int) ($r['qty'] ?? 1)),
                            'unit_price' => (float) ($r['unitPrice'] ?? $r['price'] ?? 0),
                        ], $repItems),
                    ], true);
                }

                $exchange = $this->workflow->initiateExchange($originalOrder, [
                    'exchange_code' => $rawEx['exchangeNumber'] ?? ('EXC-' . strtoupper(Str::random(7))),
                    'replacement_order_id' => $replacementOrder?->id,
                    'exchange_count_number' => (int) ($rawEx['exchangeCountNumber'] ?? 1),
                    'previous_exchange_id' => ! empty($rawEx['previousExchangeId']) ? (int) $rawEx['previousExchangeId'] : null,
                    'exchange_type' => (string) ($rawEx['exchangeType'] ?? 'size'),
                    'reason' => (string) ($rawEx['note'] ?? $rawEx['reason'] ?? 'Customer Exchange'),
                    'returned_items' => $origItems,
                    'replacement_items' => $repItems,
                    'consignments' => [
                        'originalConsignment' => $rawEx['originalConsignment'] ?? null,
                        'replacementConsignment' => $rawEx['replacementConsignment'] ?? null,
                        'returnConsignment' => $rawEx['returnConsignment'] ?? null,
                    ],
                    'original_total' => $origTotal,
                    'replacement_total' => $repTotal,
                    'delivery_fee' => (float) ($rawEx['charge'] ?? 0),
                    'delivery_fee_payer' => (string) ($rawEx['deliveryFeePayer'] ?? 'customer'),
                    'delivery_man_id' => $rawEx['deliveryManId'] ?? null,
                    'delivery_man_name' => $rawEx['deliveryManName'] ?? null,
                    'status' => (string) ($rawEx['status'] ?? 'Approved'),
                    'two_way_status' => (string) ($rawEx['twoWayStatus'] ?? 'Replacement Dispatched'),
                    'accepted_by' => $userName,
                    'notes' => $rawEx['note'] ?? null,
                ]);

                if ($replacementOrder) {
                    $meta = is_array($replacementOrder->meta) ? $replacementOrder->meta : [];
                    $meta['linkedExchangeId'] = (int) $exchange->id;
                    $replacementOrder->update(['meta' => $meta]);
                }

                $originalOrder->update(['exchange_status' => 'Exchanged']);

                return $exchange->fresh(['originalOrder', 'customer']);
            });

            $this->audit->record('orders', 'Exchange Saved', OrderExchange::class, $result->id, ['exchange_code' => $result->exchange_code], $request);

            return response()->json([
                'ok' => true,
                'exchange' => OrderWorkflowSerializer::exchangeToFrontend($result),
                'orders' => Order::withTrashed()->with(['items', 'statusHistories', 'shipment'])->latest()->take(500)->get()->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
                'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
                'inspections' => ReturnedInspection::latest()->take(300)->get()->map(fn (ReturnedInspection $ins) => OrderWorkflowSerializer::inspectionToFrontend($ins))->values(),
            ], $existing ? 200 : 201);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    public function updateExchangeStatus(Request $request): JsonResponse
    {
        $data = $request->validate([
            'exchangeId' => ['nullable'],
            'id' => ['nullable'],
            'twoWayStatus' => ['nullable', 'string', 'max:60'],
            'status' => ['nullable', 'string', 'max:60'],
            'userName' => ['nullable', 'string', 'max:120'],
        ]);

        $key = $data['exchangeId'] ?? $data['id'];
        $exchange = OrderExchange::find((int) $key);
        if (! $exchange) {
            return response()->json(['ok' => false, 'error' => 'Exchange record not found.'], 404);
        }

        $nextStatus = (string) ($data['twoWayStatus'] ?? $data['status'] ?? $exchange->two_way_status);
        $policy = SystemSetting::where('key', 'exchange_policy_settings')->value('value');
        $requireReceiving = is_array($policy) ? (bool) ($policy['requireReceivingAcceptanceForDelivery'] ?? true) : true;

        if ($requireReceiving && in_array($nextStatus, ['Delivered', 'Exchange Completed', 'Completed'], true) && ! $exchange->received_accepted) {
            return response()->json([
                'ok' => false,
                'error' => 'Two-Way Delivery Lock: original returned product must be received and accepted before marking Delivered/Completed.',
            ], 422);
        }

        $actor = (string) ($data['userName'] ?? $request->user()?->name ?? 'Admin');
        $isDone = in_array($nextStatus, ['Delivered', 'Exchange Completed', 'Completed'], true);

        $exchange->update([
            'two_way_status' => $nextStatus,
            'status' => $isDone ? 'Completed' : ($nextStatus === 'Rejected' ? 'Rejected' : $exchange->status),
            'completed_by' => $isDone ? $actor : $exchange->completed_by,
            'completed_at' => $isDone ? now() : $exchange->completed_at,
        ]);

        if ($isDone && $exchange->replacementOrder) {
            $this->workflow->transitionStatus($exchange->replacementOrder, 'Delivered', $actor, 'Two-way exchange completed');
        }

        $this->audit->record('orders', 'Exchange Status Updated', OrderExchange::class, $exchange->id, ['two_way_status' => $nextStatus], $request);

        return response()->json([
            'ok' => true,
            'exchange' => OrderWorkflowSerializer::exchangeToFrontend($exchange->fresh(['originalOrder', 'customer'])),
            'orders' => Order::withTrashed()->with(['items', 'statusHistories', 'shipment'])->latest()->take(500)->get()->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
        ]);
    }

    public function receiveAcceptExchange(Request $request): JsonResponse
    {
        $data = $request->validate([
            'exchangeId' => ['nullable'],
            'id' => ['nullable'],
            'receivingCheck' => ['nullable', 'array'],
            'userName' => ['nullable', 'string', 'max:120'],
        ]);

        $key = $data['exchangeId'] ?? $data['id'];
        $exchange = OrderExchange::find((int) $key);
        if (! $exchange) {
            return response()->json(['ok' => false, 'error' => 'Exchange record not found.'], 404);
        }

        $actor = (string) ($data['userName'] ?? $request->user()?->name ?? 'Admin');
        $check = is_array($data['receivingCheck'] ?? null) ? $data['receivingCheck'] : [];
        $check['receivedAt'] = $check['receivedAt'] ?? now()->toIso8601String();
        $check['receivedBy'] = $check['receivedBy'] ?? $actor;
        $check['acceptedAt'] = now()->toIso8601String();
        $check['acceptedBy'] = $actor;

        $exchange->update([
            'status' => 'Picked Up',
            'two_way_status' => 'Received Accepted',
            'delivery_status_locked' => false,
            'received_accepted' => true,
            'received_by' => $actor,
            'original_received_at' => now(),
            'receiving_check' => $check,
        ]);

        $this->audit->record('orders', 'Exchange Original Product Received & Accepted', OrderExchange::class, $exchange->id, ['accepted_by' => $actor], $request);

        return response()->json([
            'ok' => true,
            'exchange' => OrderWorkflowSerializer::exchangeToFrontend($exchange->fresh(['originalOrder', 'customer'])),
            'orders' => Order::withTrashed()->with(['items', 'statusHistories', 'shipment'])->latest()->take(500)->get()->map(fn (Order $o) => OrderWorkflowSerializer::orderToFrontend($o))->values(),
        ]);
    }

    public function inspectExchange(Request $request): JsonResponse
    {
        $data = $request->validate([
            'inspectionId' => ['nullable', 'string'],
            'id' => ['nullable'],
            'condition' => ['required', 'string', 'max:60'],
            'approveStockReentry' => ['nullable', 'boolean'],
            'restock' => ['nullable', 'boolean'],
            'productId' => ['nullable', 'integer'],
            'note' => ['nullable', 'string', 'max:500'],
            'userName' => ['nullable', 'string', 'max:120'],
        ]);

        $inspKey = $data['inspectionId'] ?? $data['id'] ?? '';
        $inspection = is_numeric($inspKey)
            ? ReturnedInspection::find((int) $inspKey)
            : ReturnedInspection::where('inspection_code', (string) $inspKey)->first();

        if (! $inspection) {
            return response()->json(['ok' => false, 'error' => 'Inspection record not found.'], 404);
        }

        $actor = (string) ($data['userName'] ?? $request->user()?->name ?? 'Admin');
        $approveReentry = (bool) ($data['approveStockReentry'] ?? $data['restock'] ?? false);
        $condition = (string) $data['condition'];
        $isGoodCondition = in_array($condition, ['Good / Resellable', 'Good'], true);

        DB::transaction(function () use ($inspection, $data, $actor, $approveReentry, $condition, $isGoodCondition): void {
            $stockReentered = $inspection->stock_reentered;
            $prodId = ! empty($data['productId']) ? (int) $data['productId'] : $inspection->product_id;

            if ($approveReentry && $isGoodCondition && ! $stockReentered && $prodId) {
                $product = Product::lockForUpdate()->find($prodId);
                if ($product) {
                    $qty = max(1, (int) $inspection->qty);
                    $product->increment('stock_qty', $qty);
                    $stockReentered = true;

                    StockMovement::create([
                        'product_id' => $product->id,
                        'type' => 'Exchange Inspection Restock',
                        'quantity_delta' => $qty,
                        'balance_after' => (int) $product->fresh()->stock_qty,
                        'reference_type' => ReturnedInspection::class,
                        'reference_id' => $inspection->id,
                        'actor_name' => $actor,
                        'notes' => "Re-entered from inspected exchange {$inspection->exchange_number}",
                    ]);
                }
            } elseif (! $isGoodCondition && ! $stockReentered && $prodId) {
                $product = Product::lockForUpdate()->find($prodId);
                if ($product) {
                    $attrs = is_array($product->attributes) ? $product->attributes : [];
                    $qty = max(1, (int) $inspection->qty);
                    if ($condition === 'Damaged' || $condition === 'Repair Required') {
                        $attrs['damagedStock'] = (int) ($attrs['damagedStock'] ?? 0) + $qty;
                    } else {
                        $attrs['quarantineStock'] = (int) ($attrs['quarantineStock'] ?? 0) + $qty;
                    }
                    $product->update(['attributes' => $attrs]);
                }
            }

            $inspection->update([
                'condition' => $condition,
                'stock_reentered' => $stockReentered,
                'warehouse_name' => $stockReentered ? 'Available Inventory' : $inspection->warehouse_name,
                'inspected_by' => $actor,
                'inspected_at' => now(),
                'approved_by' => $approveReentry ? $actor : $inspection->approved_by,
                'approved_at' => $approveReentry ? now() : $inspection->approved_at,
                'note' => $data['note'] ?? $inspection->note,
            ]);

            if ($inspection->exchange) {
                $inspection->exchange->update(['inspection_result' => $condition]);
            }
        });

        $this->audit->record('orders', 'Exchange Returned Item Inspected', ReturnedInspection::class, $inspection->id, ['condition' => $condition], $request);

        return response()->json([
            'ok' => true,
            'inspection' => OrderWorkflowSerializer::inspectionToFrontend($inspection->fresh()),
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
            'exchanges' => OrderExchange::with(['originalOrder', 'customer'])->latest()->take(200)->get()->map(fn (OrderExchange $ex) => OrderWorkflowSerializer::exchangeToFrontend($ex))->values(),
        ]);
    }

    public function saveExchangePolicy(Request $request): JsonResponse
    {
        $policy = is_array($request->input('policy')) ? $request->input('policy') : $request->except(['_token', 'userName']);
        $actor = (string) ($request->input('userName') ?? $request->user()?->name ?? 'Admin');

        $previous = SystemSetting::where('key', 'exchange_policy_settings')->value('value');
        $previous = is_array($previous) ? $previous : [];

        $policy['updatedAt'] = now()->toIso8601String();
        $policy['updatedBy'] = $actor;

        SystemSetting::updateOrCreate(
            ['key' => 'exchange_policy_settings'],
            ['section' => 'exchanges', 'value' => $policy, 'updated_by' => $actor]
        );

        $auditsSetting = SystemSetting::firstOrNew(['key' => 'exchange_policy_audits']);
        $auditsSetting->section = 'exchanges';
        $audits = is_array($auditsSetting->value) ? $auditsSetting->value : [];
        array_unshift($audits, [
            'id' => 'EXPOL-' . strtoupper(Str::random(6)),
            'timestamp' => now()->toIso8601String(),
            'changedBy' => $actor,
            'role' => $request->user()?->role ?? 'Admin',
            'summary' => 'Exchange policy configuration updated',
            'previousPolicy' => $previous,
            'newPolicy' => $policy,
        ]);
        $auditsSetting->value = array_slice($audits, 0, 100);
        $auditsSetting->updated_by = $actor;
        $auditsSetting->save();

        return response()->json([
            'ok' => true,
            'exchangePolicy' => $policy,
            'exchangePolicyAudits' => $auditsSetting->value,
        ]);
    }

    public function saveReturn(Request $request): JsonResponse
    {
        $raw = is_array($request->input('returnRecord')) ? $request->input('returnRecord') : $request->all();
        $saved = $this->upsertReturnRecord($raw);

        return response()->json([
            'ok' => true,
            'returnRecord' => OrderWorkflowSerializer::returnToFrontend($saved),
            'returns' => ReturnRefund::latest()->get()->map(fn (ReturnRefund $r) => OrderWorkflowSerializer::returnToFrontend($r))->values(),
        ], 201);
    }

    public function deleteReturn(Request $request): JsonResponse
    {
        $id = (int) ($request->input('id') ?? 0);
        ReturnRefund::where('id', $id)->delete();

        return response()->json([
            'ok' => true,
            'returns' => ReturnRefund::latest()->get()->map(fn (ReturnRefund $r) => OrderWorkflowSerializer::returnToFrontend($r))->values(),
        ]);
    }

    public function processReturn(Request $request): JsonResponse
    {
        $data = $request->validate([
            'returnId' => ['nullable'],
            'order_id' => ['nullable'],
            'action' => ['nullable', 'in:review,parcel_in_transit,receive_parcel,update_condition,reject,accept'],
            'productCondition' => ['nullable', 'in:Restock,Damaged,Quarantine'],
            'itemConditions' => ['nullable', 'array'],
            'rejectionReason' => ['nullable', 'string', 'max:500'],
            'returnRecord' => ['nullable', 'array'],
        ]);

        // Legacy flat invocation fallback
        if (empty($data['returnId']) && ! empty($data['order_id'])) {
            $order = Order::findOrFail((int) $data['order_id']);
            $this->workflow->transitionStatus($order, 'Returned', $request->user()?->name ?? 'Admin');

            return response()->json([
                'ok' => true,
                'order' => OrderWorkflowSerializer::orderToFrontend($order->fresh(['items', 'statusHistories', 'shipment'])),
            ]);
        }

        $ret = null;
        if (! empty($data['returnId'])) {
            $ret = ReturnRefund::find((int) $data['returnId']);
        }
        if (! $ret && ! empty($data['returnRecord']['returnRefId'])) {
            $ret = ReturnRefund::where('return_ref_id', (string) $data['returnRecord']['returnRefId'])->first();
        }
        if (! $ret && ! empty($data['returnRecord'])) {
            $ret = $this->upsertReturnRecord($data['returnRecord']);
        }
        if (! $ret) {
            return response()->json(['ok' => false, 'error' => 'Return record not found.'], 404);
        }

        $action = (string) ($data['action'] ?? 'review');
        $actor = (string) ($request->user()?->name ?? 'Admin');

        try {
            DB::transaction(function () use ($ret, $action, $data, $actor): void {
                if ($action === 'review') {
                    if (in_array($ret->workflow_status, ['Completed', 'Rejected'], true)) {
                        throw new RuntimeException('Return is already finalized.');
                    }
                    $ret->update(['workflow_status' => 'Under Review', 'status' => 'Pending']);
                } elseif ($action === 'parcel_in_transit') {
                    $ret->update(['workflow_status' => 'Parcel In Transit', 'parcel_status' => 'In Transit']);
                } elseif ($action === 'receive_parcel') {
                    $ret->update([
                        'workflow_status' => 'Parcel Received',
                        'parcel_status' => 'Received',
                        'received_at' => $ret->received_at ?? now(),
                    ]);
                } elseif ($action === 'update_condition') {
                    $items = is_array($ret->items) ? $ret->items : [];
                    foreach ($items as &$it) {
                        $itemId = (string) ($it['itemId'] ?? '');
                        if ($itemId !== '' && isset($data['itemConditions'][$itemId])) {
                            $it['condition'] = $data['itemConditions'][$itemId];
                        }
                    }
                    $ret->update([
                        'items' => $items,
                        'product_condition' => $data['productCondition'] ?? $ret->product_condition,
                    ]);
                } elseif ($action === 'reject') {
                    if ($ret->inventory_processed || $ret->workflow_status === 'Completed') {
                        throw new RuntimeException('Cannot reject an already accepted return.');
                    }
                    $ret->update([
                        'workflow_status' => 'Rejected',
                        'status' => 'Rejected',
                        'rejected_at' => now(),
                        'rejection_reason' => $data['rejectionReason'] ?? 'Rejected by Admin',
                        'approved_by' => $actor,
                    ]);
                } elseif ($action === 'accept') {
                    if ($ret->inventory_processed || $ret->workflow_status === 'Completed') {
                        throw new RuntimeException('Idempotency guard: inventory already processed for this return.');
                    }

                    $items = is_array($ret->items) && count($ret->items) > 0
                        ? $ret->items
                        : [[
                            'itemId' => $ret->id . '-1',
                            'productCode' => $ret->product_code ?: 'N/A',
                            'productName' => $ret->product_name,
                            'category' => $ret->division ?: 'Dress',
                            'division' => $ret->division ?: 'Dress',
                            'orderedQty' => max(1, (int) ($ret->quantity ?? 1)),
                            'returnQty' => max(1, (int) ($ret->quantity ?? 1)),
                            'unitPrice' => (float) $ret->refund_amount,
                            'refundSubtotal' => (float) $ret->refund_amount,
                            'condition' => $data['productCondition'] ?? $ret->product_condition ?? 'Restock',
                        ]];

                    $updatedItems = [];
                    foreach ($items as $it) {
                        $itemId = (string) ($it['itemId'] ?? '');
                        $cond = (string) ($data['itemConditions'][$itemId] ?? $it['condition'] ?? $data['productCondition'] ?? 'Restock');

                        $prod = null;
                        if (! empty($it['productId'])) {
                            $prod = Product::lockForUpdate()->find((int) $it['productId']);
                        }
                        if (! $prod && ! empty($it['productCode']) && $it['productCode'] !== 'N/A') {
                            $prod = Product::lockForUpdate()->where('sku', (string) $it['productCode'])->first();
                        }
                        if (! $prod && ! empty($it['productName'])) {
                            $prod = Product::lockForUpdate()->where('name', (string) $it['productName'])->first();
                        }

                        $division = (string) ($it['division'] ?? $ret->division ?? $prod?->division ?? 'Dress');
                        $inventoryType = match ($division) {
                            'Beauty Parlour' => 'Beauty Parlour Service',
                            'Skincare' => 'Skincare Inventory',
                            default => 'Dress Inventory',
                        };

                        $returnQty = max(1, (int) ($it['returnQty'] ?? 1));
                        $stockBefore = $prod ? (int) $prod->stock_qty : 0;
                        $stockAdded = 0;
                        $stockAfter = $stockBefore;
                        $damagedAdded = 0;
                        $quarantineAdded = 0;

                        if ($division !== 'Beauty Parlour' && $prod) {
                            if ($cond === 'Restock') {
                                $stockAdded = $returnQty;
                                $stockAfter = $stockBefore + $returnQty;
                                $prod->increment('stock_qty', $returnQty);

                                $attrs = is_array($prod->attributes) ? $prod->attributes : [];
                                if (! empty($it['size']) && is_array($attrs['sizeStock'] ?? null)) {
                                    $sz = (string) $it['size'];
                                    $attrs['sizeStock'][$sz] = (int) ($attrs['sizeStock'][$sz] ?? 0) + $returnQty;
                                    $prod->update(['attributes' => $attrs]);
                                }

                                StockMovement::create([
                                    'product_id' => $prod->id,
                                    'type' => 'Return Restock',
                                    'quantity_delta' => $returnQty,
                                    'balance_after' => $stockAfter,
                                    'reference_type' => ReturnRefund::class,
                                    'reference_id' => $ret->id,
                                    'actor_name' => $actor,
                                    'notes' => "Return {$ret->return_ref_id} accepted ({$cond})",
                                ]);
                            } elseif ($cond === 'Damaged') {
                                $damagedAdded = $returnQty;
                                $attrs = is_array($prod->attributes) ? $prod->attributes : [];
                                $attrs['damagedStock'] = (int) ($attrs['damagedStock'] ?? 0) + $returnQty;
                                $prod->update(['attributes' => $attrs]);
                            } else {
                                $quarantineAdded = $returnQty;
                                $attrs = is_array($prod->attributes) ? $prod->attributes : [];
                                $attrs['quarantineStock'] = (int) ($attrs['quarantineStock'] ?? 0) + $returnQty;
                                $prod->update(['attributes' => $attrs]);
                            }
                        }

                        ReturnInventoryHistory::create([
                            'history_ref_id' => 'RETHIST-' . strtoupper(Str::random(8)),
                            'return_refund_id' => $ret->id,
                            'return_ref_id' => $ret->return_ref_id,
                            'order_id' => $ret->order_id,
                            'order_number' => $ret->order_number,
                            'product_id' => $prod?->id,
                            'product_name' => (string) ($it['productName'] ?? $ret->product_name),
                            'product_code' => (string) ($it['productCode'] ?? $prod?->sku ?? 'N/A'),
                            'category' => (string) ($it['category'] ?? $prod?->category ?? $division),
                            'inventory_type' => $inventoryType,
                            'return_quantity' => $returnQty,
                            'stock_before' => $stockBefore,
                            'stock_added' => $stockAdded,
                            'stock_after' => $stockAfter,
                            'damaged_added' => $damagedAdded,
                            'quarantine_added' => $quarantineAdded,
                            'product_condition' => $cond,
                            'accepted_by' => $actor,
                            'accepted_at' => now(),
                        ]);

                        $it['division'] = $division;
                        $it['returnQty'] = $returnQty;
                        $it['condition'] = $cond;
                        $it['stockProcessed'] = true;
                        $updatedItems[] = $it;
                    }

                    $allParlour = count(array_filter($updatedItems, fn ($i) => ($i['division'] ?? '') !== 'Beauty Parlour')) === 0;

                    $ret->update([
                        'items' => $updatedItems,
                        'workflow_status' => 'Completed',
                        'status' => 'Approved',
                        'parcel_status' => $allParlour ? 'Not Applicable' : 'Received',
                        'inventory_processed' => true,
                        'approved_by' => $actor,
                        'accepted_at' => now(),
                    ]);

                    if ($ret->order && $ret->order->status !== 'Returned') {
                        OrderStatusHistory::create([
                            'order_id' => $ret->order->id,
                            'from_status' => $ret->order->status,
                            'to_status' => 'Returned',
                            'changed_by' => $actor,
                            'note' => "Return {$ret->return_ref_id} accepted",
                        ]);
                        $ret->order->update(['status' => 'Returned']);
                    }
                }
            });

            return response()->json([
                'ok' => true,
                'returnRecord' => OrderWorkflowSerializer::returnToFrontend($ret->fresh()),
                'returns' => ReturnRefund::latest()->get()->map(fn (ReturnRefund $r) => OrderWorkflowSerializer::returnToFrontend($r))->values(),
                'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
                'stockMovements' => StockMovement::with('product')->latest()->take(200)->get()->map(fn (StockMovement $m) => CatalogPosSerializer::movementToFrontend($m))->values(),
                'returnInventoryHistory' => ReturnInventoryHistory::latest()->take(300)->get()->map(fn (ReturnInventoryHistory $h) => OrderWorkflowSerializer::returnHistoryToFrontend($h))->values(),
            ]);
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }
    }

    private function upsertReturnRecord(array $raw): ReturnRefund
    {
        $orderKey = $raw['orderNumber'] ?? $raw['orderId'] ?? $raw['order_number'] ?? $raw['order_id'] ?? null;
        $order = $orderKey ? $this->workflow->resolveOrderByKey($orderKey, true) : null;

        $refId = (string) ($raw['returnRefId'] ?? $raw['return_ref_id'] ?? ('RET-' . strtoupper(Str::random(7))));
        $existing = ! empty($raw['id']) && (int) $raw['id'] < 100000000000
            ? ReturnRefund::find((int) $raw['id'])
            : ReturnRefund::where('return_ref_id', $refId)->first();

        $attrs = [
            'return_ref_id' => $refId,
            'order_id' => $order?->id,
            'order_number' => (string) ($order?->order_number ?? $raw['orderNumber'] ?? $raw['orderId'] ?? ''),
            'customer_id' => $order?->customer_id,
            'customer_name' => (string) ($raw['customer'] ?? $raw['customerName'] ?? $raw['customer_name'] ?? $order?->customer_name ?? 'Customer'),
            'customer_phone' => (string) ($raw['phone'] ?? $raw['customer_phone'] ?? $order?->customer_phone ?? ''),
            'product_name' => (string) ($raw['productName'] ?? $raw['product_name'] ?? 'Returned Product'),
            'product_code' => $raw['productCode'] ?? $raw['product_code'] ?? null,
            'quantity' => max(1, (int) ($raw['quantity'] ?? 1)),
            'division' => (string) ($raw['division'] ?? 'Dress'),
            'items' => is_array($raw['items'] ?? null) ? $raw['items'] : [],
            'refund_amount' => max(0.0, (float) ($raw['refundAmount'] ?? $raw['refund_amount'] ?? 0)),
            'refund_method' => (string) ($raw['refundMethod'] ?? $raw['refund_method'] ?? 'bKash'),
            'reason' => (string) ($raw['reason'] ?? 'Return Request'),
            'status' => (string) ($raw['status'] ?? 'Pending'),
            'workflow_status' => (string) ($raw['workflowStatus'] ?? $raw['workflow_status'] ?? 'Requested'),
            'parcel_status' => $raw['parcelStatus'] ?? $raw['parcel_status'] ?? 'Awaiting Pickup',
            'product_condition' => $raw['productCondition'] ?? $raw['product_condition'] ?? 'Restock',
            'inventory_processed' => (bool) ($raw['inventoryProcessed'] ?? $raw['inventory_processed'] ?? false),
            'source' => (string) ($raw['source'] ?? 'Admin'),
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return ReturnRefund::create($attrs);
    }
}
