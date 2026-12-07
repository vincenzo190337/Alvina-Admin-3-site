@extends('layouts.admin')
@section('page_title', 'Low Stock Alerts')
@section('breadcrumbs', 'Dashboard / Low Stock')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">SKU</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Current Stock</th><th class="px-4 py-3">Threshold</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $product)
                <tr>
                    <td class="px-4 py-3 text-xs font-mono">{{ $product->sku }}</td>
                    <td class="px-4 py-3 font-medium">{{ $product->name }}</td>
                    <td class="px-4 py-3">{{ $product->division }}</td>
                    <td class="px-4 py-3 font-bold text-red-600">{{ $product->stock_qty }}</td>
                    <td class="px-4 py-3">{{ $product->low_stock_threshold }}</td>
                    <td class="px-4 py-3 text-right"><a href="{{ route('admin.inventory.adjustments') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Restock</a></td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">All products are above threshold.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
