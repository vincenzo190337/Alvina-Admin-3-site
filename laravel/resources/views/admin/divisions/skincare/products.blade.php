@extends('layouts.admin')
@section('page_title', 'Skincare Products')
@section('breadcrumbs', 'Skincare Division / Products')

@section('content')
<div class="flex flex-wrap items-center justify-between gap-3">
    <form method="GET" class="flex gap-2">
        <input type="text" name="search" value="{{ request('search') }}" placeholder="Search skincare products..." class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Search</button>
    </form>
    <a href="{{ route('admin.products.create') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">+ Add Skincare Product</a>
</div>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Category</th><th class="px-4 py-3">Price</th><th class="px-4 py-3">Stock</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Edit</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $p)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $p->name }} <span class="text-xs text-slate-400">({{ $p->sku }})</span></td>
                    <td class="px-4 py-3">{{ $p->category }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($p->discount_price ?: $p->selling_price), 0) }}</td>
                    <td class="px-4 py-3">{{ $p->stock_qty }}</td>
                    <td class="px-4 py-3">{{ $p->status }}</td>
                    <td class="px-4 py-3 text-right"><a href="{{ route('admin.products.edit', $p) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Edit</a></td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No skincare products yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
