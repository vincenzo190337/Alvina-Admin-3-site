<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CashierSession;
use App\Models\Customer;
use App\Models\FinancialTransaction;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\OrderItem;
use App\Models\PosHeldBill;
use App\Models\Product;
use App\Models\ReturnedInspection;
use App\Models\ShowroomSale;
use App\Models\StockMovement;
use App\Models\Store;
use App\Services\AuditLogService;
use App\Services\CatalogPosSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class PosCashierController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function cashierSessions(): JsonResponse
    {
        $sessions = CashierSession::latest('opened_at')->take(150)->get()
            ->map(fn (CashierSession $s) => CatalogPosSerializer::cashierSessionToFrontend($s))
            ->values();

        return response()->json(['ok' => true, 'cashierSessions' => $sessions]);
    }

    public function syncCashierSessions(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sessions' => ['required', 'array'],
            'sessions.*.id' => ['required', 'string', 'max:60'],
            'sessions.*.openingCash' => ['nullable', 'numeric', 'min:0'],
            'sessions.*.status' => ['nullable', 'in:Open,Closed,Pending Approval'],
        ]);

        DB::transaction(function () use ($data, $request): void {
            foreach ($data['sessions'] as $row) {
                $storeId = isset($row['storeId']) && is_numeric($row['storeId']) ? (int) $row['storeId'] : null;
                CashierSession::updateOrCreate(
                    ['session_no' => trim((string) $row['id'])],
                    [
                        'store_id' => $storeId,
                        'cashier_user_id' => $request->user()?->id,
                        'staff_name' => (string) ($row['staffName'] ?? $request->user()?->name ?? 'Showroom Staff'),
                        'staff_type' => (string) ($row['staffType'] ?? 'Cashier'),
                        'cashier_role' => (string) ($row['cashierRole'] ?? 'Counter Desk 01'),
                        'shift_label' => (string) ($row['shiftLabel'] ?? 'Regular Shift'),
                        'opening_cash' => (float) ($row['openingCash'] ?? 0),
                        'expected_cash' => (float) ($row['expectedCash'] ?? ($row['closingCash'] ?? $row['openingCash'] ?? 0)),
                        'closing_cash' => isset($row['closingCash']) ? (float) $row['closingCash'] : null,
                        'cash_deposits' => is_array($row['cashDeposits'] ?? null) ? $row['cashDeposits'] : [],
                        'adjustments' => is_array($row['adjustments'] ?? null) ? $row['adjustments'] : [],
                        'sold_order_ids' => is_array($row['soldOrderIds'] ?? null) ? $row['soldOrderIds'] : [],
                        'status' => (string) ($row['status'] ?? 'Open'),
                        'opened_at' => ! empty($row['openedAt']) ? date('Y-m-d H:i:s', strtotime((string) $row['openedAt'])) : now(),
                        'closed_at' => ! empty($row['closedAt']) ? date('Y-m-d H:i:s', strtotime((string) $row['closedAt'])) : null,
                    ]
                );
            }
        });

        return $this->cashierSessions();
    }

    public function approveDeposit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'sessionId' => ['nullable', 'string', 'max:60'],
            'session_id' => ['nullable', 'string', 'max:60'],
            'depositId' => ['required', 'string', 'max:80'],
            'decision' => ['required', 'in:Approved,Rejected'],
        ]);

        $sessionNo = trim((string) ($data['sessionId'] ?? $data['session_id'] ?? ''));
        if ($sessionNo === '') {
            return response()->json(['ok' => false, 'error' => 'Session ID is required.'], 422);
        }

        $session = CashierSession::where('session_no', $sessionNo)->first();
        if (! $session) {
            return response()->json(['ok' => false, 'error' => 'Cashier session not found.'], 404);
        }

        $approver = $request->user()?->name ?? 'Manager';
        $deposits = is_array($session->cash_deposits) ? $session->cash_deposits : [];
        $updated = false;
        foreach ($deposits as &$dep) {
            if (($dep['id'] ?? '') === $data['depositId']) {
                $dep['status'] = $data['decision'];
                $dep['approvedBy'] = $approver;
                $dep['approvalTime'] = now()->toIso8601String();
                $updated = true;
            }
        }
        unset($dep);

        if (! $updated) {
            return response()->json(['ok' => false, 'error' => 'Deposit record not found in session.'], 404);
        }

        $session->update([
            'cash_deposits' => $deposits,
            'approved_by' => $approver,
        ]);

        $this->audit->record('pos', 'Cashier Deposit ' . $data['decision'], CashierSession::class, $session->id, ['depositId' => $data['depositId']], $request);

        return response()->json([
            'ok' => true,
            'session' => CatalogPosSerializer::cashierSessionToFrontend($session->fresh()),
        ]);
    }

    public function heldBills(): JsonResponse
    {
        $bills = PosHeldBill::where('status', 'Held')->latest()->take(100)->get()
            ->map(fn (PosHeldBill $b) => CatalogPosSerializer::heldBillToFrontend($b))
            ->values();

        return response()->json(['ok' => true, 'heldBills' => $bills]);
    }

    public function holdBill(Request $request): JsonResponse
    {
        $raw = is_array($request->input('bill')) ? $request->input('bill') : $request->all();
        validator($raw, [
            'customerName' => ['nullable', 'string', 'max:120'],
            'customerPhone' => ['nullable', 'string', 'max:30'],
            'items' => ['required', 'array', 'min:1'],
            'customDiscount' => ['nullable', 'numeric', 'min:0'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'note' => ['nullable', 'string', 'max:300'],
        ])->validate();

        $billRef = trim((string) ($raw['id'] ?? ('HLD-' . strtoupper(Str::random(6)))));

        $bill = PosHeldBill::updateOrCreate(
            ['bill_ref' => $billRef],
            [
                'store_id' => isset($raw['storeId']) && is_numeric($raw['storeId']) ? (int) $raw['storeId'] : null,
                'staff_user_id' => $request->user()?->id,
                'customer_name' => $raw['customerName'] ?? 'Walk-in',
                'customer_phone' => $raw['customerPhone'] ?? '',
                'items' => $raw['items'],
                'discount' => (float) ($raw['customDiscount'] ?? $raw['discount'] ?? 0),
                'note' => $raw['note'] ?? null,
                'status' => 'Held',
            ]
        );

        return response()->json([
            'ok' => true,
            'bill' => CatalogPosSerializer::heldBillToFrontend($bill->fresh()),
            'heldBills' => PosHeldBill::where('status', 'Held')->latest()->take(100)->get()
                ->map(fn (PosHeldBill $b) => CatalogPosSerializer::heldBillToFrontend($b))->values(),
        ], 201);
    }

    public function resumeOrDeleteHeldBill(Request $request, string $billRef): JsonResponse
    {
        $bill = PosHeldBill::where('bill_ref', $billRef)->orWhere('id', is_numeric($billRef) ? (int) $billRef : 0)->first();
        if (! $bill) {
            return response()->json(['ok' => false, 'error' => 'Held bill not found.'], 404);
        }

        $action = $request->input('action', 'Resumed');
        $bill->update(['status' => $action === 'Cancelled' ? 'Cancelled' : 'Resumed']);

        return response()->json([
            'ok' => true,
            'heldBills' => PosHeldBill::where('status', 'Held')->latest()->take(100)->get()
                ->map(fn (PosHeldBill $b) => CatalogPosSerializer::heldBillToFrontend($b))->values(),
        ]);
    }

    public function createPosSale(Request $request): JsonResponse
    {
        $data = $request->validate([
            'store_id' => ['nullable', 'integer', 'exists:stores,id'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:30'],
            'payment_method' => ['required', 'string', 'max:40'],
            'discount' => ['nullable', 'numeric', 'min:0'],
            'tax_amount' => ['nullable', 'numeric', 'min:0'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.size' => ['nullable', 'string', 'max:40'],
            'items.*.unit_price' => ['nullable', 'numeric', 'min:0'],
        ]);

        try {
            $result = DB::transaction(function () use ($data, $request): array {
                $subtotal = 0.0;
                $lines = [];
                $actor = $request->user()?->name ?? 'Counter Cashier';
                $primaryDivision = 'Dress';

                foreach ($data['items'] as $idx => $row) {
                    $product = Product::lockForUpdate()->findOrFail((int) $row['product_id']);
                    if ($idx === 0 && in_array($product->division, ['Dress', 'Skincare', 'Beauty Parlour'], true)) {
                        $primaryDivision = $product->division;
                    }
                    $qty = (int) $row['quantity'];
                    if ($product->stock_qty < $qty) {
                        throw new RuntimeException("Insufficient stock for {$product->name}.");
                    }
                    $price = isset($row['unit_price'])
                        ? (float) $row['unit_price']
                        : (float) ($product->discount_price ?: $product->selling_price);
                    $subtotal += $price * $qty;
                    $product->decrement('stock_qty', $qty);

                    StockMovement::create([
                        'product_id' => $product->id,
                        'type' => 'POS Sale',
                        'quantity_delta' => -$qty,
                        'balance_after' => (int) $product->fresh()->stock_qty,
                        'actor_name' => $actor,
                        'notes' => 'Showroom POS counter sale',
                    ]);

                    $lines[] = [
                        'product_id' => $product->id,
                        'name' => $product->name,
                        'sku' => $product->sku,
                        'size' => $row['size'] ?? 'Std',
                        'qty' => $qty,
                        'unit_price' => $price,
                    ];
                }

                $discount = (float) ($data['discount'] ?? 0);
                $tax = (float) ($data['tax_amount'] ?? 0);
                $total = max(0.0, round($subtotal - $discount + $tax, 2));
                $paid = (float) ($data['paid_amount'] ?? $total);
                $storeId = $data['store_id'] ?? Store::where('is_default', true)->value('id');
                $invoiceNo = 'POS-' . now()->format('ymd') . '-' . strtoupper(Str::random(4));
                $customerName = trim((string) ($data['customer_name'] ?? 'Walk-in Customer')) ?: 'Walk-in Customer';
                $customerPhone = trim((string) ($data['customer_phone'] ?? '')) ?: '01700000000';

                $customer = null;
                if ($customerPhone !== '' && $customerPhone !== '01700000000') {
                    $customer = Customer::where('phone', $customerPhone)->first();
                    if (! $customer) {
                        $customer = Customer::create([
                            'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                            'name' => $customerName,
                            'phone' => $customerPhone,
                            'address' => 'Showroom Counter Billing',
                            'total_orders' => 1,
                            'delivered_count' => 1,
                            'total_spent' => $total,
                        ]);
                    } else {
                        $customer->increment('total_orders');
                        $customer->increment('delivered_count');
                        $customer->increment('total_spent', $total);
                    }
                }

                $sale = ShowroomSale::create([
                    'invoice_no' => $invoiceNo,
                    'store_id' => $storeId,
                    'cashier_user_id' => $request->user()?->id,
                    'customer_name' => $customerName,
                    'customer_phone' => $customerPhone,
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'tax_amount' => $tax,
                    'total_amount' => $total,
                    'paid_amount' => $paid,
                    'payment_method' => $data['payment_method'],
                    'items' => $lines,
                    'sold_at' => now(),
                ]);

                $order = Order::create([
                    'order_number' => $invoiceNo,
                    'store_id' => $storeId,
                    'customer_id' => $customer?->id,
                    'customer_name' => $customerName,
                    'customer_phone' => $customerPhone,
                    'shipping_address' => 'Showroom Counter Billing',
                    'delivery_zone' => 'Showroom Pickup',
                    'area' => 'dhaka',
                    'division' => $primaryDivision,
                    'source' => 'Showroom POS',
                    'channel_type' => 'POS',
                    'status' => 'Delivered',
                    'payment_method' => $data['payment_method'],
                    'payment_status' => 'Paid',
                    'verified_payment' => true,
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'delivery_fee' => 0,
                    'advance_paid' => $total,
                    'total_amount' => $total,
                    'due_amount' => 0,
                    'notes' => "POS Receipt: {$invoiceNo}",
                    'created_by' => $actor,
                ]);

                foreach ($lines as $line) {
                    OrderItem::create([
                        'order_id' => $order->id,
                        'product_id' => $line['product_id'],
                        'product_name' => $line['name'],
                        'sku' => $line['sku'],
                        'size' => $line['size'],
                        'quantity' => $line['qty'],
                        'unit_price' => $line['unit_price'],
                        'line_total' => $line['qty'] * $line['unit_price'],
                    ]);
                }

                FinancialTransaction::create([
                    'reference_no' => $sale->invoice_no,
                    'type' => 'Income',
                    'division' => $primaryDivision,
                    'category' => 'Showroom POS Sale',
                    'payment_method' => $data['payment_method'],
                    'amount' => $total,
                    'fee' => 0,
                    'net_amount' => $total,
                    'status' => 'Completed',
                    'notes' => "POS Invoice {$sale->invoice_no}",
                    'created_by' => $actor,
                    'transacted_at' => now(),
                ]);

                return ['sale' => $sale, 'order' => $order->load('items')];
            });
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }

        $sale = $result['sale'];
        $this->audit->record('pos', 'Showroom POS Sale Completed', ShowroomSale::class, $sale->id, ['invoice_no' => $sale->invoice_no], $request);

        return response()->json([
            'ok' => true,
            'sale' => $sale,
            'order' => $result['order'],
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
        ], 201);
    }

    public function posExchange(Request $request): JsonResponse
    {
        $data = $request->validate([
            'originalOrderId' => ['required', 'string', 'max:80'],
            'customer' => ['required', 'string', 'max:140'],
            'phone' => ['nullable', 'string', 'max:30'],
            'originalItems' => ['required', 'array', 'min:1'],
            'replacementItems' => ['required', 'array', 'min:1'],
            'reason' => ['nullable', 'string', 'max:300'],
        ]);

        $oldTotal = collect($data['originalItems'])->sum(fn ($it) => ((float) ($it['price'] ?? 0)) * ((int) ($it['qty'] ?? 1)));
        $newTotal = collect($data['replacementItems'])->sum(fn ($it) => ((float) ($it['price'] ?? 0)) * ((int) ($it['qty'] ?? 1)));

        if ($newTotal < $oldTotal) {
            return response()->json([
                'ok' => false,
                'error' => "POS exchange blocked: Replacement total (৳{$newTotal}) must be equal to or higher than returned total (৳{$oldTotal}).",
            ], 422);
        }

        $actor = $request->user()?->name ?? 'POS Cashier';

        try {
            $exchange = DB::transaction(function () use ($data, $oldTotal, $newTotal, $actor): OrderExchange {
                $originalOrder = Order::where('order_number', $data['originalOrderId'])
                    ->orWhere('id', is_numeric($data['originalOrderId']) ? (int) $data['originalOrderId'] : 0)
                    ->first();

                if (! $originalOrder) {
                    throw new RuntimeException("Original order #{$data['originalOrderId']} not found in database.");
                }

                // Deduct replacement stock
                foreach ($data['replacementItems'] as $item) {
                    $pid = (int) ($item['productId'] ?? 0);
                    $qty = max(1, (int) ($item['qty'] ?? 1));
                    if ($pid > 0) {
                        $prod = Product::lockForUpdate()->findOrFail($pid);
                        if ($prod->stock_qty < $qty) {
                            throw new RuntimeException("Insufficient stock for replacement item {$prod->name}.");
                        }
                        $prod->decrement('stock_qty', $qty);
                        StockMovement::create([
                            'product_id' => $prod->id,
                            'type' => 'POS Exchange Out',
                            'quantity_delta' => -$qty,
                            'balance_after' => (int) $prod->fresh()->stock_qty,
                            'reference_type' => Order::class,
                            'reference_id' => $originalOrder->id,
                            'actor_name' => $actor,
                            'notes' => "POS Exchange replacement issued for #{$data['originalOrderId']}",
                        ]);
                    }
                }

                $exchange = OrderExchange::create([
                    'exchange_code' => 'POS-EX-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                    'original_order_id' => $originalOrder->id,
                    'customer_id' => $originalOrder->customer_id,
                    'reason' => $data['reason'] ?? 'POS Showroom Exchange',
                    'original_total' => $oldTotal,
                    'replacement_total' => $newTotal,
                    'price_difference' => max(0.0, $newTotal - $oldTotal),
                    'delivery_fee' => 0,
                    'returned_items' => $data['originalItems'],
                    'replacement_items' => $data['replacementItems'],
                    'status' => 'Exchange Completed',
                    'original_received_by' => $requestUserId = auth()->id(),
                    'original_received_at' => now(),
                    'notes' => $data['reason'] ?? 'Showroom POS instant exchange',
                ]);

                // Put returned items into quarantine inspection queue (never straight back to sellable shelf blindly)
                foreach ($data['originalItems'] as $item) {
                    $pid = ! empty($item['productId']) ? (int) $item['productId'] : null;
                    $qty = max(1, (int) ($item['qty'] ?? 1));
                    if ($pid) {
                        $prod = Product::lockForUpdate()->find($pid);
                        if ($prod) {
                            $attrs = is_array($prod->attributes) ? $prod->attributes : [];
                            $attrs['quarantineStock'] = (int) ($attrs['quarantineStock'] ?? 0) + $qty;
                            $prod->update(['attributes' => $attrs]);
                        }
                    }

                    ReturnedInspection::create([
                        'inspection_code' => 'INSP-' . strtoupper(Str::random(6)),
                        'order_exchange_id' => $exchange->id,
                        'exchange_number' => $exchange->exchange_code,
                        'order_id' => $originalOrder->id,
                        'order_number' => $originalOrder->order_number,
                        'product_id' => $pid,
                        'product_name' => (string) ($item['name'] ?? 'Returned Item'),
                        'sku' => $item['sku'] ?? null,
                        'size' => $item['size'] ?? null,
                        'qty' => $qty,
                        'condition' => 'Pending Inspection',
                        'stock_reentered' => false,
                        'warehouse_name' => 'Showroom Quarantine',
                        'note' => 'Auto-queued from POS Exchange',
                    ]);
                }

                $diff = max(0.0, $newTotal - $oldTotal);
                if ($diff > 0) {
                    FinancialTransaction::create([
                        'reference_no' => $exchange->exchange_code,
                        'type' => 'Income',
                        'division' => 'Dress',
                        'category' => 'POS Exchange Upgrade Difference',
                        'payment_method' => 'Cash',
                        'amount' => $diff,
                        'fee' => 0,
                        'net_amount' => $diff,
                        'status' => 'Completed',
                        'notes' => "Upgrade difference for {$exchange->exchange_code}",
                        'created_by' => $actor,
                        'transacted_at' => now(),
                    ]);
                }

                return $exchange;
            });
        } catch (RuntimeException $e) {
            return response()->json(['ok' => false, 'error' => $e->getMessage()], 422);
        }

        $this->audit->record('pos', 'POS Exchange Completed', OrderExchange::class, $exchange->id, ['code' => $exchange->exchange_code], $request);

        return response()->json([
            'ok' => true,
            'exchange' => CatalogPosSerializer::exchangeToFrontend($exchange->load(['originalOrder', 'customer'])),
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
            'stockMovements' => StockMovement::with('product')->latest()->take(200)->get()->map(fn (StockMovement $m) => CatalogPosSerializer::movementToFrontend($m))->values(),
        ], 201);
    }
}
