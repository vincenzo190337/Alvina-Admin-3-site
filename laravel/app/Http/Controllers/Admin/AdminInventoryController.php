<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\Store;
use App\Models\StoreTransfer;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminInventoryController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function overview()
    {
        return view('admin.inventory.overview', [
            'products' => Product::orderBy('stock_qty')->paginate(25),
            'lowStockCount' => Product::whereColumn('stock_qty', '<=', 'low_stock_threshold')->count(),
            'totalUnits' => (int) Product::sum('stock_qty'),
            'stockValue' => (float) Product::selectRaw('coalesce(sum(stock_qty * cost_price), 0) as val')->value('val'),
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function lowStock()
    {
        return view('admin.inventory.low-stock', [
            'products' => Product::whereColumn('stock_qty', '<=', 'low_stock_threshold')->orderBy('stock_qty')->paginate(30),
        ]);
    }

    public function ledger()
    {
        return view('admin.inventory.ledger', [
            'movements' => StockMovement::with(['product', 'variant'])->latest()->paginate(35),
        ]);
    }

    public function adjustments()
    {
        return view('admin.inventory.adjustments', [
            'products' => Product::orderBy('name')->get(),
            'movements' => StockMovement::with('product')->where('type', 'Adjustment')->latest()->take(30)->get(),
        ]);
    }

    public function storeAdjustment(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'quantity_delta' => ['required', 'integer', 'not_in:0'],
            'notes' => ['required', 'string', 'max:300'],
        ]);

        DB::transaction(function () use ($data, $request): void {
            $product = Product::lockForUpdate()->findOrFail((int) $data['product_id']);
            $nextStock = max(0, (int) $product->stock_qty + (int) $data['quantity_delta']);
            $product->update(['stock_qty' => $nextStock]);

            StockMovement::create([
                'product_id' => $product->id,
                'type' => 'Adjustment',
                'quantity_delta' => (int) $data['quantity_delta'],
                'balance_after' => $nextStock,
                'actor_name' => $request->user()?->name ?? 'Admin',
                'notes' => $data['notes'],
            ]);
        });

        $this->audit->record('inventory', 'Stock Adjusted', Product::class, (int) $data['product_id'], $data, $request);

        return back()->with('success', 'Stock quantity adjusted and logged.');
    }

    public function branches()
    {
        return view('admin.inventory.branches', [
            'stores' => Store::orderBy('name')->get(),
        ]);
    }

    public function storeBranch(Request $request)
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:30', 'unique:stores,code'],
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:300'],
        ]);

        Store::create($data);

        return back()->with('success', 'Warehouse / showroom branch saved.');
    }

    public function updateBranch(Request $request, Store $store)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'address' => ['required', 'string', 'max:300'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $store->update(array_merge($data, ['is_active' => $request->boolean('is_active', true)]));

        return back()->with('success', 'Branch details updated.');
    }

    public function audits()
    {
        return view('admin.inventory.audits', [
            'products' => Product::orderBy('name')->get(),
            'audits' => StockMovement::with('product')->where('type', 'Audit')->latest()->take(40)->get(),
        ]);
    }

    public function storeAudit(Request $request)
    {
        $data = $request->validate([
            'product_id' => ['required', 'integer', 'exists:products,id'],
            'counted_qty' => ['required', 'integer', 'min:0'],
            'notes' => ['nullable', 'string', 'max:300'],
        ]);

        DB::transaction(function () use ($data, $request): void {
            $product = Product::lockForUpdate()->findOrFail((int) $data['product_id']);
            $delta = (int) $data['counted_qty'] - (int) $product->stock_qty;
            $product->update(['stock_qty' => (int) $data['counted_qty']]);

            StockMovement::create([
                'product_id' => $product->id,
                'type' => 'Audit',
                'quantity_delta' => $delta,
                'balance_after' => (int) $data['counted_qty'],
                'actor_name' => $request->user()?->name ?? 'Admin',
                'notes' => $data['notes'] ?? 'Physical cycle count',
            ]);
        });

        return back()->with('success', 'Physical stock audit logged.');
    }

    public function bulkReorder(Request $request)
    {
        $data = $request->validate([
            'threshold' => ['required', 'integer', 'min:1', 'max:100'],
        ]);

        Product::query()->update(['low_stock_threshold' => (int) $data['threshold']]);

        return back()->with('success', 'Low stock threshold updated across products.');
    }

    public function export(): StreamedResponse
    {
        $products = Product::orderBy('name')->get();

        return response()->streamDownload(function () use ($products): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['SKU', 'Name', 'Division', 'Category', 'Stock', 'Low Threshold', 'Cost', 'Selling']);
            foreach ($products as $p) {
                fputcsv($out, [$p->sku, $p->name, $p->division, $p->category, $p->stock_qty, $p->low_stock_threshold, $p->cost_price, $p->selling_price]);
            }
            fclose($out);
        }, 'alvina-inventory.csv', ['Content-Type' => 'text/csv']);
    }

    public function transfers()
    {
        return view('admin.inventory.transfers', [
            'transfers' => StoreTransfer::with(['fromStore', 'toStore'])->latest()->paginate(20),
            'stores' => Store::where('is_active', true)->orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function storeTransfer(Request $request)
    {
        $data = $request->validate([
            'from_store_id' => ['required', 'integer', 'exists:stores,id'],
            'to_store_id' => ['required', 'integer', 'exists:stores,id', 'different:from_store_id'],
            'items' => ['required', 'array', 'min:1'],
            'notes' => ['nullable', 'string', 'max:400'],
        ]);

        $transfer = StoreTransfer::create([
            'transfer_no' => 'TRF-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
            'from_store_id' => $data['from_store_id'],
            'to_store_id' => $data['to_store_id'],
            'items' => $data['items'],
            'status' => 'Requested',
            'created_by' => $request->user()?->name ?? 'Admin',
            'notes' => $data['notes'] ?? null,
        ]);

        $this->audit->record('inventory', 'Store Transfer Created', StoreTransfer::class, $transfer->id, [], $request);

        return back()->with('success', "Transfer {$transfer->transfer_no} created.");
    }

    public function dispatchTransfer(StoreTransfer $transfer)
    {
        $transfer->update(['status' => 'In Transit']);

        return back()->with('success', "Transfer {$transfer->transfer_no} dispatched.");
    }

    public function receiveTransfer(StoreTransfer $transfer)
    {
        $transfer->update(['status' => 'Received']);

        return back()->with('success', "Transfer {$transfer->transfer_no} received.");
    }
}
