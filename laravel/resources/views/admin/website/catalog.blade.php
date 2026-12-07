@extends('layouts.admin')
@section('page_title', 'Website Catalog Sync')
@section('breadcrumbs', 'Website / Catalog & Collections / Catalog')

@section('content')
<div class="space-y-4">
    <form method="GET" action="{{ route('admin.website.catalog') }}" class="flex items-center gap-2">
        <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="All">All Divisions</option>
            @foreach(['Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}" @selected(request('division') === $div)>{{ $div }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Filter</button>
    </form>

    <form method="POST" action="{{ route('admin.website.catalog.bulk-visibility') }}" class="alvina-card overflow-x-auto">
        @csrf
        <div class="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2">
            <span class="text-xs font-semibold text-slate-700">Bulk Visibility</span>
            <div class="flex gap-2">
                <button type="submit" name="visible" value="1" class="btn-alvina px-3 py-1.5 rounded text-xs font-semibold">Show Selected on Website</button>
                <button type="submit" name="visible" value="0" class="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold">Hide Selected</button>
            </div>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                    <th class="px-4 py-3 w-8"><input type="checkbox" data-select-all="product_ids[]"></th>
                    <th class="px-4 py-3">Product</th>
                    <th class="px-4 py-3">Division</th>
                    <th class="px-4 py-3">Price</th>
                    <th class="px-4 py-3">Stock</th>
                    <th class="px-4 py-3">Visible</th>
                    <th class="px-4 py-3 text-right">Toggle</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($products as $product)
                    <tr>
                        <td class="px-4 py-3"><input type="checkbox" name="product_ids[]" value="{{ $product->id }}"></td>
                        <td class="px-4 py-3 font-medium">{{ $product->name }}</td>
                        <td class="px-4 py-3">{{ $product->division }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) $product->selling_price, 0) }}</td>
                        <td class="px-4 py-3">{{ $product->stock }}</td>
                        <td class="px-4 py-3">
                            <span class="px-2 py-0.5 rounded text-xs {{ $product->show_on_website ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600' }}">
                                {{ $product->show_on_website ? 'Published' : 'Hidden' }}
                            </span>
                        </td>
                        <td class="px-4 py-3 text-right">
                            <button type="submit" formaction="{{ route('admin.website.catalog.visibility', $product) }}" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50">Toggle</button>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No products available.</td></tr>
                @endforelse
            </tbody>
        </table>
    </form>
    {{ $products->links() }}
</div>
@endsection
