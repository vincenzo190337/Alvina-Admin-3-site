<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreTransfer;
use App\Models\Supplier;
use App\Models\SystemSetting;
use App\Services\AuditLogService;
use App\Services\CatalogPosSerializer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class InventoryPurchaseController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function adjustStock(Request $request): JsonResponse
    {
        // Support both batch entries array (React UI) and single-product adjustment payload
        $entries = $request->input('entries');
        if (! is_array($entries)) {
            $single = $request->validate([
                'product_id' => ['required', 'integer', 'exists:products,id'],
                'quantity_delta' => ['required', 'integer', 'not_in:0'],
                'notes' => ['nullable', 'string', 'max:300'],
            ]);
            $entries = [[
                'productId' => (int) $single['product_id'],
                'adjustType' => (int) $single['quantity_delta'] > 0 ? 'Add' : 'Deduct',
                'qty' => abs((int) $single['quantity_delta']),
                'location' => 'Main Warehouse',
                'reason' => 'Stock Adjustment',
                'note' => $single['notes'] ?? 'API stock adjustment',
            ]];
        } else {
            $request->validate([
                'entries' => ['required', 'array', 'min:1'],
                'entries.*.productId' => ['required', 'integer', 'exists:products,id'],
                'entries.*.adjustType' => ['required', 'in:Add,Deduct,Set Exact'],
                'entries.*.qty' => ['required', 'integer', 'min:0'],
                'entries.*.location' => ['nullable', 'string', 'max:120'],
                'entries.*.reason' => ['nullable', 'string', 'max:200'],
                'entries.*.note' => ['nullable', 'string', 'max:300'],
            ]);
        }

        $actor = $request->user()?->name ?? 'Admin';

        DB::transaction(function () use ($entries, $actor): void {
            foreach ($entries as $entry) {
                $product = Product::lockForUpdate()->findOrFail((int) $entry['productId']);
                $current = (int) $product->stock_qty;
                $qty = (int) $entry['qty'];

                $nextStock = match ($entry['adjustType']) {
                    'Add' => $current + $qty,
                    'Deduct' => max(0, $current - $qty),
                    'Set Exact' => max(0, $qty),
                };

                $delta = $nextStock - $current;
                $product->update(['stock_qty' => $nextStock]);

                StockMovement::create([
                    'product_id' => $product->id,
                    'type' => 'Adjustment',
                    'quantity_delta' => $delta,
                    'balance_after' => $nextStock,
                    'actor_name' => $actor,
                    'notes' => trim(($entry['reason'] ?? 'Adjustment') . (! empty($entry['note']) ? ' — ' . $entry['note'] : '')),
                ]);
            }
        });

        $this->audit->record('inventory', 'Batch Stock Adjusted', Product::class, null, ['count' => count($entries)], $request);

        return response()->json([
            'ok' => true,
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
            'stockMovements' => StockMovement::with('product')->latest()->take(200)->get()->map(fn (StockMovement $m) => CatalogPosSerializer::movementToFrontend($m))->values(),
        ]);
    }

    public function transferStock(Request $request): JsonResponse
    {
        $isFrontendShape = $request->has('fromLocation') || $request->has('toLocation');
        if ($isFrontendShape) {
            $data = $request->validate([
                'fromLocation' => ['required', 'string', 'max:160'],
                'toLocation' => ['required', 'string', 'max:160', 'different:fromLocation'],
                'items' => ['required', 'array', 'min:1'],
                'items.*.productId' => ['required', 'integer', 'exists:products,id'],
                'items.*.productName' => ['nullable', 'string', 'max:200'],
                'items.*.sku' => ['nullable', 'string', 'max:80'],
                'items.*.qty' => ['required', 'integer', 'min:1'],
                'note' => ['nullable', 'string', 'max:400'],
            ]);
        } else {
            $raw = $request->validate([
                'from_store_id' => ['required', 'integer', 'exists:stores,id'],
                'to_store_id' => ['required', 'integer', 'exists:stores,id', 'different:from_store_id'],
                'items' => ['required', 'array', 'min:1'],
                'notes' => ['nullable', 'string', 'max:400'],
            ]);
            $fromStore = Store::find($raw['from_store_id']);
            $toStore = Store::find($raw['to_store_id']);
            $data = [
                'fromLocation' => $fromStore?->name ?? 'Store #' . $raw['from_store_id'],
                'toLocation' => $toStore?->name ?? 'Store #' . $raw['to_store_id'],
                'fromStoreId' => (int) $raw['from_store_id'],
                'toStoreId' => (int) $raw['to_store_id'],
                'items' => $raw['items'],
                'note' => $raw['notes'] ?? null,
            ];
        }

        $actor = $request->user()?->name ?? 'Admin';

        $fromStore = isset($data['fromStoreId'])
            ? Store::find($data['fromStoreId'])
            : Store::where('name', $data['fromLocation'])->first();
        $toStore = isset($data['toStoreId'])
            ? Store::find($data['toStoreId'])
            : Store::where('name', $data['toLocation'])->first();

        $transfer = DB::transaction(function () use ($data, $fromStore, $toStore, $actor): StoreTransfer {
            $transfer = StoreTransfer::create([
                'transfer_no' => 'TRF-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                'from_store_id' => $fromStore?->id,
                'to_store_id' => $toStore?->id,
                'items' => $data['items'],
                'status' => 'Received',
                'created_by' => $actor,
                'notes' => ($data['fromLocation'] ?? '') . ' -> ' . ($data['toLocation'] ?? '') . (! empty($data['note']) ? ' | ' . $data['note'] : ''),
            ]);

            foreach ($data['items'] as $item) {
                $pid = (int) ($item['productId'] ?? $item['product_id'] ?? 0);
                $qty = (int) ($item['qty'] ?? $item['quantity'] ?? 1);
                if ($pid > 0 && $qty > 0) {
                    $product = Product::lockForUpdate()->find($pid);
                    if ($product) {
                        $attrs = is_array($product->attributes) ? $product->attributes : [];
                        $ws = is_array($attrs['warehouseStocks'] ?? null) ? $attrs['warehouseStocks'] : ['office' => (int) $product->stock_qty, 'showroom' => 0];
                        $fromKey = str_contains(strtolower($data['fromLocation']), 'showroom') ? 'showroom' : 'office';
                        $toKey = str_contains(strtolower($data['toLocation']), 'showroom') ? 'showroom' : 'office';
                        $ws[$fromKey] = max(0, (int) ($ws[$fromKey] ?? $product->stock_qty) - $qty);
                        $ws[$toKey] = (int) ($ws[$toKey] ?? 0) + $qty;
                        $attrs['warehouseStocks'] = $ws;
                        $product->update(['attributes' => $attrs]);

                        StockMovement::create([
                            'product_id' => $product->id,
                            'type' => 'Transfer Out',
                            'quantity_delta' => 0,
                            'balance_after' => (int) $product->stock_qty,
                            'reference_type' => StoreTransfer::class,
                            'reference_id' => $transfer->id,
                            'actor_name' => $actor,
                            'notes' => "Transferred {$qty} unit(s): {$data['fromLocation']} -> {$data['toLocation']}",
                        ]);
                    }
                }
            }

            return $transfer;
        });

        $this->audit->record('inventory', 'Stock Transfer Completed', StoreTransfer::class, $transfer->id, [], $request);

        return response()->json([
            'ok' => true,
            'transfer' => CatalogPosSerializer::transferToFrontend($transfer->load(['fromStore', 'toStore'])),
            'products' => Product::latest()->take(1000)->get()->map(fn (Product $p) => CatalogPosSerializer::productToFrontend($p))->values(),
            'stockMovements' => StockMovement::with('product')->latest()->take(200)->get()->map(fn (StockMovement $m) => CatalogPosSerializer::movementToFrontend($m))->values(),
        ], 201);
    }

    public function saveStockTransfers(Request $request): JsonResponse
    {
        $data = $request->validate(['transfers' => ['required', 'array']]);
        foreach ($data['transfers'] as $tr) {
            if (! empty($tr['dbId'])) {
                $statusMap = ['Pending' => 'Requested', 'In Transit' => 'In Transit', 'Completed' => 'Received', 'Cancelled' => 'Cancelled'];
                StoreTransfer::where('id', (int) $tr['dbId'])->update([
                    'status' => $statusMap[$tr['status'] ?? ''] ?? ($tr['status'] ?? 'Requested'),
                ]);
            }
        }

        return response()->json([
            'ok' => true,
            'stockTransfers' => StoreTransfer::with(['fromStore', 'toStore'])->latest()->take(100)->get()->map(fn (StoreTransfer $t) => CatalogPosSerializer::transferToFrontend($t))->values(),
        ]);
    }

    public function saveAudit(Request $request): JsonResponse
    {
        $data = $request->validate([
            'audits' => ['required', 'array'],
        ]);

        SystemSetting::updateOrCreate(
            ['key' => 'inventory_stock_audits'],
            ['section' => 'inventory', 'value' => ['audits' => array_slice($data['audits'], 0, 300)], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'stockAudits' => $data['audits']]);
    }

    public function saveWarehouses(Request $request): JsonResponse
    {
        $data = $request->validate(['warehouses' => ['required', 'array']]);
        SystemSetting::updateOrCreate(
            ['key' => 'inventory_warehouses'],
            ['section' => 'inventory', 'value' => ['warehouses' => $data['warehouses']], 'updated_by' => $request->user()?->name ?? 'Admin']
        );

        return response()->json(['ok' => true, 'warehouses' => $data['warehouses']]);
    }

    public function saveStores(Request $request): JsonResponse
    {
        $data = $request->validate([
            'stores' => ['required', 'array'],
            'stores.*.name' => ['required', 'string', 'max:160'],
        ]);

        DB::transaction(function () use ($data): void {
            foreach ($data['stores'] as $idx => $s) {
                $code = trim((string) ($s['code'] ?? ('STR-' . ($idx + 1))));
                Store::updateOrCreate(
                    ['code' => $code],
                    [
                        'name' => trim((string) $s['name']),
                        'type' => (string) ($s['type'] ?? 'Showroom'),
                        'phone' => $s['phone'] ?? null,
                        'address' => $s['address'] ?? null,
                        'currency' => (string) ($s['currency'] ?? 'BDT'),
                        'is_default' => (bool) ($s['isDefault'] ?? ($idx === 0)),
                        'brand_colors' => $s['brandColors'] ?? null,
                    ]
                );
            }
        });

        return response()->json([
            'ok' => true,
            'stores' => Store::orderBy('id')->get()->map(fn (Store $s) => CatalogPosSerializer::storeToFrontend($s))->values(),
        ]);
    }

    public function saveSuppliers(Request $request): JsonResponse
    {
        $data = $request->validate([
            'suppliers' => ['required', 'array'],
            'suppliers.*.name' => ['nullable', 'string', 'max:180'],
            'suppliers.*.companyName' => ['nullable', 'string', 'max:180'],
        ]);

        DB::transaction(function () use ($data): void {
            foreach ($data['suppliers'] as $idx => $row) {
                $companyName = trim((string) ($row['companyName'] ?? $row['name'] ?? ''));
                if ($companyName === '') {
                    continue;
                }
                $code = trim((string) ($row['code'] ?? ('SUP-' . ($row['id'] ?? ($idx + 1)))));
                Supplier::updateOrCreate(
                    ['code' => $code],
                    [
                        'name' => $companyName,
                        'phone' => $row['phone'] ?? null,
                        'email' => $row['email'] ?? ($row['contactPerson'] ?? null),
                        'address' => $row['address'] ?? null,
                        'division' => $row['category'] ?? ($row['division'] ?? 'Dress'),
                        'balance' => (float) ($row['dueBalance'] ?? $row['balance'] ?? 0),
                        'status' => $row['status'] ?? 'Active',
                    ]
                );
            }
        });

        return response()->json([
            'ok' => true,
            'suppliers' => Supplier::latest()->get()->map(fn (Supplier $s) => CatalogPosSerializer::supplierToFrontend($s))->values(),
        ]);
    }

    public function savePurchases(Request $request): JsonResponse
    {
        $data = $request->validate([
            'purchases' => ['required', 'array'],
        ]);

        $actor = $request->user()?->name ?? 'Admin';

        DB::transaction(function () use ($data, $actor): void {
            foreach ($data['purchases'] as $row) {
                $poNo = trim((string) ($row['poNumber'] ?? $row['invoiceNo'] ?? ('PO-' . ($row['id'] ?? Str::upper(Str::random(6))))));
                $supplier = ! empty($row['supplierId']) ? Supplier::find((int) $row['supplierId']) : null;
                if (! $supplier && ! empty($row['supplierName'])) {
                    $supplier = Supplier::where('name', trim((string) $row['supplierName']))->first();
                }

                $total = (float) ($row['totalAmount'] ?? $row['totalCost'] ?? 0);
                $paid = (float) ($row['paidAmount'] ?? 0);
                $due = max(0.0, (float) ($row['dueAmount'] ?? ($total - $paid)));

                $existing = Purchase::where('purchase_no', $poNo)->first();
                $purchase = Purchase::updateOrCreate(
                    ['purchase_no' => $poNo],
                    [
                        'supplier_id' => $supplier?->id,
                        'division' => $row['division'] ?? 'Dress',
                        'subtotal' => (float) ($row['subtotal'] ?? $total),
                        'discount' => (float) ($row['discount'] ?? 0),
                        'total_amount' => $total,
                        'paid_amount' => $paid,
                        'due_amount' => $due,
                        'status' => $row['status'] ?? 'Received',
                        'purchased_at' => $row['date'] ?? now()->format('Y-m-d'),
                        'notes' => $row['note'] ?? ($row['itemName'] ?? null),
                        'created_by' => $actor,
                    ]
                );

                $items = is_array($row['items'] ?? null) && count($row['items']) > 0
                    ? $row['items']
                    : [[
                        'productId' => $row['productId'] ?? null,
                        'name' => (string) ($row['itemName'] ?? 'Purchase Item'),
                        'qty' => max(1, (int) ($row['quantity'] ?? 1)),
                        'costPrice' => max(0.0, $total / max(1, (int) ($row['quantity'] ?? 1))),
                    ]];

                if (! $existing) {
                    foreach ($items as $item) {
                        $qty = max(1, (int) ($item['qty'] ?? 1));
                        $cost = (float) ($item['costPrice'] ?? 0);
                        $pid = ! empty($item['productId']) ? (int) $item['productId'] : null;

                        PurchaseItem::create([
                            'purchase_id' => $purchase->id,
                            'product_id' => $pid,
                            'product_name' => (string) ($item['name'] ?? 'Purchase Item'),
                            'sku' => $item['sku'] ?? null,
                            'size' => $item['size'] ?? null,
                            'qty' => $qty,
                            'unit_cost' => $cost,
                            'line_total' => $qty * $cost,
                        ]);

                        if (($row['status'] ?? 'Received') === 'Received' && $pid) {
                            $product = Product::lockForUpdate()->find($pid);
                            if ($product) {
                                $product->increment('stock_qty', $qty);
                                StockMovement::create([
                                    'product_id' => $product->id,
                                    'type' => 'Purchase In',
                                    'quantity_delta' => $qty,
                                    'balance_after' => (int) $product->fresh()->stock_qty,
                                    'reference_type' => Purchase::class,
                                    'reference_id' => $purchase->id,
                                    'actor_name' => $actor,
                                    'notes' => "Stock received via {$poNo}",
                                ]);
                            }
                        }
                    }
                }
            }
        });

        return response()->json([
            'ok' => true,
            'purchases' => Purchase::with(['supplier', 'items'])->latest()->get()->map(fn (Purchase $p) => CatalogPosSerializer::purchaseToFrontend($p))->values(),
        ]);
    }
}
