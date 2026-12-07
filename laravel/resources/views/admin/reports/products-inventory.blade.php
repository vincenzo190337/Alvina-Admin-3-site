@extends('layouts.admin')
@section('page_title', 'Products & Inventory Report')
@section('breadcrumbs', 'Reports / Products & Inventory')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex gap-4">
            <div class="alvina-card px-4 py-3"><span class="text-xs text-slate-500">Low Stock:</span> <span class="font-bold text-amber-600">{{ $lowStockCount }}</span></div>
            <div class="alvina-card px-4 py-3"><span class="text-xs text-slate-500">Out of Stock:</span> <span class="font-bold text-rose-600">{{ $outOfStockCount }}</span></div>
        </div>
        <a href="{{ route('admin.reports.export', 'products') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Export Products CSV</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">SKU</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Cost</th><th class="px-4 py-3">Selling Price</th><th class="px-4 py-3">Stock</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($products as $product)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $product->sku }}</td>
                        <td class="px-4 py-3 font-medium">{{ $product->name }}</td>
                        <td class="px-4 py-3">{{ $product->division }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) $product->cost_price, 0) }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $product->selling_price, 0) }}</td>
                        <td class="px-4 py-3 font-bold {{ $product->stock_qty <= 0 ? 'text-rose-600' : 'text-slate-900' }}">{{ $product->stock_qty }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No products found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $products->links() }}
</div>
@endsection
