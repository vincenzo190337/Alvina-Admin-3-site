@extends('layouts.admin')
@section('page_title', 'Variants & Sizes')
@section('breadcrumbs', 'Products / Variants & Sizes')

@section('content')
<form method="POST" action="{{ route('admin.products.variants.save') }}" class="alvina-card p-5 space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Add / Update Product Variant</h2>
    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select name="product_id" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            @foreach($products as $p)
                <option value="{{ $p->id }}">{{ $p->name }} ({{ $p->sku }})</option>
            @endforeach
        </select>
        <input type="text" name="size" placeholder="Size (e.g. M, L, XL)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="color" placeholder="Color" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" name="stock_qty" min="0" value="0" placeholder="Stock" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-xs font-semibold">Save Variant</button>
</form>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Size</th><th class="px-4 py-3">Color</th><th class="px-4 py-3">Stock</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($variants as $v)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $v['product_name'] ?? ('#' . ($v['product_id'] ?? '')) }}</td>
                    <td class="px-4 py-3">{{ $v['size'] ?? '—' }}</td>
                    <td class="px-4 py-3">{{ $v['color'] ?? '—' }}</td>
                    <td class="px-4 py-3">{{ $v['stock_qty'] ?? 0 }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No product variants configured yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
