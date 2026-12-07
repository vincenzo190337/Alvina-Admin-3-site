<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\PurchaseReturn;
use App\Models\Supplier;
use App\Services\AuditLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminPurchaseController extends Controller
{
    public function __construct(private readonly AuditLogService $audit)
    {
    }

    public function index()
    {
        return view('admin.purchases.index', [
            'purchases' => Purchase::with(['supplier', 'items'])->latest()->paginate(20),
            'suppliers' => Supplier::where('is_active', true)->orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function create()
    {
        return view('admin.purchases.create', [
            'suppliers' => Supplier::where('is_active', true)->orderBy('name')->get(),
            'products' => Product::where('status', 'Active')->orderBy('name')->get(),
        ]);
    }

    public function show(Purchase $purchase)
    {
        return view('admin.purchases.show', [
            'purchase' => $purchase->load(['supplier', 'items.product', 'returns']),
        ]);
    }

    public function receive(Request $request, Purchase $purchase)
    {
        DB::transaction(function () use ($purchase): void {
            if ($purchase->status === 'Received') {
                return;
            }
            foreach ($purchase->items as $item) {
                if ($item->product_id) {
                    Product::where('id', $item->product_id)->increment('stock_qty', $item->quantity);
                }
            }
            $purchase->update(['status' => 'Received']);
        });

        $this->audit->record('purchases', 'Purchase Received', Purchase::class, $purchase->id, [], $request);

        return back()->with('success', "Purchase {$purchase->purchase_no} marked received.");
    }

    public function recordPayment(Request $request, Purchase $purchase)
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'min:0.01'],
        ]);

        $newPaid = (float) $purchase->paid_amount + (float) $data['amount'];
        $purchase->update([
            'paid_amount' => $newPaid,
            'due_amount' => max(0, (float) $purchase->total_amount - $newPaid),
        ]);

        return back()->with('success', 'Supplier payment recorded.');
    }

    public function destroy(Purchase $purchase)
    {
        $purchase->delete();

        return back()->with('success', 'Purchase order deleted.');
    }

    public function returnsIndex()
    {
        return view('admin.purchases.returns', [
            'returns' => PurchaseReturn::with(['purchase', 'supplier'])->latest()->paginate(25),
            'purchases' => Purchase::latest()->take(50)->get(),
            'suppliers' => Supplier::orderBy('name')->get(),
        ]);
    }

    public function storeReturn(Request $request)
    {
        $data = $request->validate([
            'purchase_id' => ['nullable', 'integer', 'exists:purchases,id'],
            'supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'total_amount' => ['required', 'numeric', 'min:0'],
            'reason' => ['required', 'string', 'max:400'],
        ]);

        PurchaseReturn::create([
            'return_no' => 'PRT-' . strtoupper(Str::random(7)),
            'purchase_id' => $data['purchase_id'] ?? null,
            'supplier_id' => $data['supplier_id'] ?? null,
            'total_amount' => $data['total_amount'],
            'reason' => $data['reason'],
            'status' => 'Submitted',
        ]);

        return back()->with('success', 'Purchase return recorded.');
    }

    public function suppliersIndex()
    {
        return view('admin.purchases.suppliers', [
            'suppliers' => Supplier::latest()->paginate(25),
        ]);
    }

    public function storeSupplier(Request $request)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'contact_person' => ['nullable', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email'],
            'address' => ['nullable', 'string', 'max:300'],
        ]);

        Supplier::create($data);

        return back()->with('success', 'Supplier saved.');
    }

    public function updateSupplier(Request $request, Supplier $supplier)
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:160'],
            'contact_person' => ['nullable', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:30'],
            'email' => ['nullable', 'email'],
            'address' => ['nullable', 'string', 'max:300'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $supplier->update(array_merge($data, ['is_active' => $request->boolean('is_active', true)]));

        return back()->with('success', 'Supplier updated.');
    }

    public function destroySupplier(Supplier $supplier)
    {
        $supplier->delete();

        return back()->with('success', 'Supplier removed.');
    }

    public function supplierLedger(Supplier $supplier)
    {
        return view('admin.purchases.supplier-ledger', [
            'supplier' => $supplier,
            'purchases' => Purchase::where('supplier_id', $supplier->id)->latest()->paginate(25),
            'returns' => PurchaseReturn::where('supplier_id', $supplier->id)->latest()->get(),
        ]);
    }

    public function export(): StreamedResponse
    {
        $rows = Purchase::with('supplier')->latest()->get();

        return response()->streamDownload(function () use ($rows): void {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['PO No', 'Supplier', 'Division', 'Date', 'Total', 'Paid', 'Due', 'Status']);
            foreach ($rows as $p) {
                fputcsv($out, [$p->purchase_no, $p->supplier?->name, $p->division, $p->purchase_date, $p->total_amount, $p->paid_amount, $p->due_amount, $p->status]);
            }
            fclose($out);
        }, 'alvina-purchases.csv', ['Content-Type' => 'text/csv']);
    }

    public function storePurchase(Request $request)
    {
        $data = $request->validate([
            'supplier_id' => ['nullable', 'integer', 'exists:suppliers,id'],
            'division' => ['required', 'string', 'in:Dress,Skincare,Beauty Parlour'],
            'purchase_date' => ['required', 'date'],
            'paid_amount' => ['nullable', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['nullable', 'integer', 'exists:products,id'],
            'items.*.item_name' => ['required', 'string', 'max:180'],
            'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0'],
        ]);

        $purchase = DB::transaction(function () use ($data): Purchase {
            $subtotal = 0.0;
            foreach ($data['items'] as $item) {
                $subtotal += ((int) $item['quantity']) * ((float) $item['unit_cost']);
            }
            $paid = (float) ($data['paid_amount'] ?? 0);

            $purchase = Purchase::create([
                'purchase_no' => 'PO-' . now()->format('ymd') . '-' . strtoupper(Str::random(4)),
                'supplier_id' => $data['supplier_id'] ?? null,
                'division' => $data['division'],
                'purchase_date' => $data['purchase_date'],
                'subtotal' => $subtotal,
                'total_amount' => $subtotal,
                'paid_amount' => $paid,
                'due_amount' => max(0, $subtotal - $paid),
                'status' => 'Received',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($data['items'] as $item) {
                $qty = (int) $item['quantity'];
                $cost = (float) $item['unit_cost'];
                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id' => $item['product_id'] ?? null,
                    'item_name' => $item['item_name'],
                    'quantity' => $qty,
                    'unit_cost' => $cost,
                    'line_total' => $qty * $cost,
                ]);

                if (! empty($item['product_id'])) {
                    Product::where('id', (int) $item['product_id'])->increment('stock_qty', $qty);
                }
            }

            return $purchase;
        });

        $this->audit->record('purchases', 'Purchase Stock Received', Purchase::class, $purchase->id, ['purchase_no' => $purchase->purchase_no], $request);

        return back()->with('success', "Purchase {$purchase->purchase_no} received and stock updated.");
    }
}
