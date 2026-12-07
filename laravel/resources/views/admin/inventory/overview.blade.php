@extends('layouts.admin')
@section('page_title', 'Inventory Overview')
@section('breadcrumbs', 'Inventory / Overview')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="alvina-card p-5"><p class="text-xs text-slate-500">Total Stock Units</p><p class="text-2xl font-bold mt-1">{{ number_format((int) $totalUnits) }}</p></div>
    <div class="alvina-card p-5"><p class="text-xs text-slate-500">Inventory Valuation (Cost)</p><p class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format((float) $stockValue, 0) }}</p></div>
    <div class="alvina-card p-5"><p class="text-xs text-slate-500">Low Stock Items</p><p class="text-2xl font-bold text-red-600 mt-1">{{ $lowStockCount }}</p></div>
</div>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">SKU</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Stock</th><th class="px-4 py-3">Threshold</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $p)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $p->sku }}</td>
                    <td class="px-4 py-3 font-medium">{{ $p->name }}</td>
                    <td class="px-4 py-3">{{ $p->division }}</td>
                    <td class="px-4 py-3 font-bold {{ $p->stock_qty <= $p->low_stock_threshold ? 'text-red-600' : '' }}">{{ $p->stock_qty }}</td>
                    <td class="px-4 py-3">{{ $p->low_stock_threshold }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No inventory records yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
