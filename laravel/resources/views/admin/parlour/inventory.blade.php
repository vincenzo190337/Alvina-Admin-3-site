@extends('layouts.admin')

@section('title', 'Inventory — Beauty Parlour')
@section('page_title', 'Beauty Parlour Inventory & Consumables')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Inventory</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach([
        'overview' => 'Stock Overview',
        'products' => 'Product List',
        'add' => 'Add Beauty Product',
        'adjust' => 'Stock In / Out / Adjust',
        'consumables' => 'Service Consumables',
        'ledger' => 'Inventory Ledger',
        'purchases' => 'Purchases (Shared)',
    ] as $k => $lbl)
        <a href="{{ route('admin.parlour.inventory', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'overview') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'overview') === 'add')
    <div class="alvina-card p-5 max-w-2xl">
        <h3 class="text-sm font-bold mb-3">Add Beauty Parlour Product / Consumable</h3>
        <form method="POST" action="{{ route('admin.parlour.inventory.products.store') }}" class="space-y-3 text-xs">
            @csrf
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div><label class="block font-semibold mb-1">Product Name *</label><input type="text" name="name" required class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">SKU (optional)</label><input type="text" name="sku" placeholder="Auto-generated if empty" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Category *</label><input type="text" name="category" required value="Parlour Consumable" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Unit Label</label><input type="text" name="unit_label" value="pcs" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Cost Price (৳) *</label><input type="number" step="0.01" min="0" name="cost_price" required class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Selling Price (৳) *</label><input type="number" step="0.01" min="0" name="selling_price" required class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Opening Stock *</label><input type="number" min="0" name="stock_qty" required value="10" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Low Stock Alert Threshold</label><input type="number" min="1" name="low_stock_threshold" value="5" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Batch Number</label><input type="text" name="batch_number" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Expiry Date</label><input type="date" name="expiry_date" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
            </div>
            <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Beauty Product</button>
        </form>
    </div>

@elseif(($tab ?? 'overview') === 'adjust')
    <div class="alvina-card p-5 max-w-xl">
        <h3 class="text-sm font-bold mb-3">Stock Movement (Strictly Non-Negative Guarded)</h3>
        <form method="POST" action="{{ route('admin.parlour.inventory.adjust') }}" class="space-y-3 text-xs">
            @csrf
            <div>
                <label class="block font-semibold mb-1">Select Beauty Product *</label>
                <select name="product_id" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    @foreach($allParlourProducts as $pr)
                        <option value="{{ $pr->id }}">{{ $pr->name }} (Available: {{ $pr->stock_qty }} {{ $pr->unit_label ?? 'pcs' }})</option>
                    @endforeach
                </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="block font-semibold mb-1">Direction *</label>
                    <select name="direction" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        <option value="in">Stock In (+)</option>
                        <option value="out">Stock Out (-)</option>
                        <option value="adjust">Damage / Loss Adjust (-)</option>
                        <option value="transfer">Branch Transfer (-)</option>
                    </select>
                </div>
                <div><label class="block font-semibold mb-1">Quantity *</label><input type="number" min="1" name="quantity" required value="1" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
            </div>
            <div><label class="block font-semibold mb-1">Reason / Notes</label><input type="text" name="notes" placeholder="Purchase restock, usage, expiry..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
            <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Record Stock Movement</button>
        </form>
    </div>

@elseif(($tab ?? 'overview') === 'consumables')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Link Auto-Deduct Consumable to Service</h3>
            <form method="POST" action="{{ route('admin.parlour.inventory.consumables.store') }}" class="space-y-3 text-xs">
                @csrf
                <div>
                    <label class="block font-semibold mb-1">Beauty Service *</label>
                    <select name="parlour_service_id" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        @foreach($services as $srv)<option value="{{ $srv->id }}">{{ $srv->name_en }}</option>@endforeach
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-1">Consumable Product *</label>
                    <select name="product_id" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        @foreach($allParlourProducts as $pr)<option value="{{ $pr->id }}">{{ $pr->name }} ({{ $pr->stock_qty }} left)</option>@endforeach
                    </select>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <input type="number" step="0.01" min="0.01" name="qty_per_service" value="1" required placeholder="Qty/Service" class="rounded-lg border border-slate-200 px-3 py-2">
                    <input type="text" name="unit" value="pcs" placeholder="Unit" class="rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Consumable Rule</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Service Consumables (Auto-deducted once on Appointment Completion)</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Service</th><th>Consumable Product</th><th>Qty / Service</th><th>Auto Deduct</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($consumables as $con)
                        <tr>
                            <td class="py-2 font-semibold">{{ $con->service?->name_en ?? '-' }}</td>
                            <td class="py-2">{{ $con->product?->name ?? '-' }}</td>
                            <td class="py-2 tabular-nums">{{ $con->qty_per_service }} {{ $con->unit }}</td>
                            <td class="py-2 font-semibold">{{ $con->auto_deduct ? 'Enabled' : 'Manual' }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="4" class="py-6 text-center text-slate-400">No service consumables configured yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'overview') === 'ledger')
    <div class="alvina-card p-4 overflow-x-auto">
        <h3 class="text-sm font-bold mb-3">Beauty Parlour Stock Movements Ledger</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Date</th><th>Product</th><th>Type</th><th>Delta</th><th>After Stock</th><th>Reference</th><th>Actor</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($movements as $mv)
                    <tr>
                        <td class="py-2 tabular-nums">{{ $mv->created_at?->format('d M Y H:i') }}</td>
                        <td class="py-2 font-semibold">{{ $mv->product?->name ?? '-' }}</td>
                        <td class="py-2">{{ $mv->type }}</td>
                        <td class="py-2 tabular-nums font-bold {{ $mv->quantity_change < 0 ? 'text-red-700' : 'text-emerald-700' }}">{{ $mv->quantity_change > 0 ? '+' : '' }}{{ $mv->quantity_change }}</td>
                        <td class="py-2 tabular-nums">{{ $mv->new_stock ?? '-' }}</td>
                        <td class="py-2">{{ $mv->notes ?? '-' }}</td>
                        <td class="py-2">{{ $mv->actor_name ?? '-' }}</td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="py-6 text-center text-slate-400">No stock movements recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@elseif(($tab ?? 'overview') === 'purchases')
    <div class="alvina-card p-4 overflow-x-auto space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Beauty Parlour Supplier Purchases (Shared Purchases System)</h3>
            <a href="{{ route('admin.purchases.index') }}" class="text-xs font-semibold text-slate-700 hover:underline">Open Shared Purchase Orders &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>PO #</th><th>Supplier</th><th>Total</th><th>Status</th><th>Date</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($purchases as $po)
                    <tr>
                        <td class="py-2 font-mono font-bold">{{ $po->purchase_number ?? ('PO-'.$po->id) }}</td>
                        <td class="py-2">{{ $po->supplier?->name ?? '-' }}</td>
                        <td class="py-2 tabular-nums font-bold">৳{{ number_format((float)($po->total_amount ?? 0), 0) }}</td>
                        <td class="py-2">{{ $po->status }}</td>
                        <td class="py-2 tabular-nums">{{ $po->created_at?->toDateString() }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="py-6 text-center text-slate-400">No Beauty Parlour purchase orders recorded.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@else
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Total Beauty SKUs</div><div class="text-2xl font-bold tabular-nums mt-1">{{ $summary['total_products'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Low Stock Items</div><div class="text-2xl font-bold tabular-nums mt-1 text-amber-700">{{ $summary['low_stock_count'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Expiring (30 Days)</div><div class="text-2xl font-bold tabular-nums mt-1 text-red-700">{{ $summary['expiring_soon_count'] ?? 0 }}</div></div>
        <div class="alvina-card p-4 flex items-center justify-between"><span class="text-xs font-semibold">Need more stock?</span><a href="{{ route('admin.parlour.inventory', ['tab' => 'adjust']) }}" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">Adjust Stock</a></div>
    </div>

    <div class="alvina-card p-4 overflow-x-auto">
        <h3 class="text-sm font-bold mb-3">Beauty Parlour Products &amp; Consumables</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>SKU</th><th>Product Name</th><th>Category</th><th>Batch</th><th>Expiry</th><th>Stock</th><th>Threshold</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($products as $pr)
                    <tr>
                        <td class="py-2 font-mono">{{ $pr->sku }}</td>
                        <td class="py-2 font-semibold">{{ $pr->name }}</td>
                        <td class="py-2">{{ $pr->category }}</td>
                        <td class="py-2 font-mono">{{ $pr->batch_number ?: '-' }}</td>
                        <td class="py-2 tabular-nums">{{ $pr->expiry_date ? \Carbon\Carbon::parse($pr->expiry_date)->toDateString() : '-' }}</td>
                        <td class="py-2 tabular-nums font-bold {{ $pr->stock_qty <= ($pr->low_stock_threshold ?? 5) ? 'text-red-700' : '' }}">{{ $pr->stock_qty }} {{ $pr->unit_label ?? 'pcs' }}</td>
                        <td class="py-2 tabular-nums">{{ $pr->low_stock_threshold ?? 5 }}</td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="py-6 text-center text-slate-400">No beauty inventory items found.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="mt-3">{{ $products->links() }}</div>
    </div>
@endif
@endsection
