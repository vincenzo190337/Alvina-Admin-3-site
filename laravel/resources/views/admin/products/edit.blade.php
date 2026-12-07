@extends('layouts.admin')
@section('page_title', 'Edit Product — ' . $product->name)
@section('breadcrumbs', 'Products / Edit')

@section('content')
<form method="POST" action="{{ route('admin.products.update', $product) }}" class="alvina-card p-6 space-y-5 max-w-4xl">
    @csrf
    @method('PUT')
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">SKU</label>
            <input type="text" name="sku" required value="{{ old('sku', $product->sku) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="sm:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
            <input type="text" name="name" required value="{{ old('name', $product->name) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Division</label>
            <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress" @selected($product->division === 'Dress')>Dress</option>
                <option value="Skincare" @selected($product->division === 'Skincare')>Skincare</option>
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <input type="text" name="category" required value="{{ old('category', $product->category) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select name="status" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Active" @selected($product->status === 'Active')>Active</option>
                <option value="Draft" @selected($product->status === 'Draft')>Draft</option>
                <option value="Archived" @selected($product->status === 'Archived')>Archived</option>
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Selling Price (৳)</label>
            <input type="number" name="selling_price" required min="0" step="0.01" value="{{ old('selling_price', $product->selling_price) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Discount Price (৳)</label>
            <input type="number" name="discount_price" min="0" step="0.01" value="{{ old('discount_price', $product->discount_price) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Stock Qty</label>
            <input type="number" name="stock_qty" required min="0" value="{{ old('stock_qty', $product->stock_qty) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <x-gallery-picker name="images[0]" label="Primary Product Image" :value="is_array($product->images) ? ($product->images[0] ?? '') : ''" />
        <x-gallery-picker name="images[1]" label="Secondary Gallery Image" :value="is_array($product->images) ? ($product->images[1] ?? '') : ''" />
    </div>

    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
        <textarea name="description" rows="4" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('description', $product->description) }}</textarea>
    </div>

    <div class="flex gap-3">
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Update Product</button>
        <a href="{{ route('admin.products.index') }}" class="px-5 py-2 rounded-lg border border-slate-300 text-sm text-slate-700">Back</a>
    </div>
</form>
@endsection
