@extends('layouts.admin')
@section('page_title', 'Showroom Inventory')
@section('breadcrumbs', 'Showroom POS / Inventory')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">SKU</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Price</th><th class="px-4 py-3">Available Stock</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $p)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $p->sku }}</td>
                    <td class="px-4 py-3 font-medium">{{ $p->name }}</td>
                    <td class="px-4 py-3">{{ $p->division }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($p->discount_price ?: $p->selling_price), 0) }}</td>
                    <td class="px-4 py-3 font-bold">{{ $p->stock_qty }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No inventory found.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
