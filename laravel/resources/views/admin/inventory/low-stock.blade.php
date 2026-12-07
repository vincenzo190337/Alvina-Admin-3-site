@extends('layouts.admin')
@section('page_title', 'Low Stock Ledger')
@section('breadcrumbs', 'Inventory / Low Stock')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">SKU</th><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Stock</th><th class="px-4 py-3">Threshold</th><th class="px-4 py-3 text-right">Adjust</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $p)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $p->sku }}</td>
                    <td class="px-4 py-3 font-medium">{{ $p->name }}</td>
                    <td class="px-4 py-3">{{ $p->division }}</td>
                    <td class="px-4 py-3 font-bold text-red-600">{{ $p->stock_qty }}</td>
                    <td class="px-4 py-3">{{ $p->low_stock_threshold }}</td>
                    <td class="px-4 py-3 text-right"><a href="{{ route('admin.inventory.adjustments') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Restock</a></td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No low-stock alerts.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
