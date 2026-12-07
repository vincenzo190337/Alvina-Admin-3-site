@extends('layouts.admin')
@section('page_title', 'Add New Product')
@section('breadcrumbs', 'Products / Create')

@section('content')
<form method="POST" action="{{ route('admin.products.store') }}" class="alvina-card p-6 space-y-5 max-w-4xl">
    @csrf
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">SKU</label>
            <input type="text" name="sku" required value="{{ old('sku') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="sm:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Product Name</label>
            <input type="text" name="name" required value="{{ old('name') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Division</label>
            <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Category</label>
            <input type="text" name="category" required value="{{ old('category') }}" list="cat_suggestions" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <datalist id="cat_suggestions">
                @foreach($categories as $c)
                    <option value="{{ $c->name }}">
                @endforeach
            </datalist>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Brand (optional)</label>
            <input type="text" name="brand" value="{{ old('brand') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Selling Price (৳)</label>
            <input type="number" name="selling_price" required min="0" step="0.01" value="{{ old('selling_price') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Discount Price (৳)</label>
            <input type="number" name="discount_price" min="0" step="0.01" value="{{ old('discount_price') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Initial Stock Qty</label>
            <input type="number" name="stock_qty" required min="0" value="{{ old('stock_qty', 0) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Barcode (optional)</label>
            <input type="text" name="barcode" value="{{ old('barcode') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Status</label>
            <select name="status" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Active">Active</option>
                <option value="Draft">Draft</option>
            </select>
        </div>
        <div class="flex items-end pb-2">
            <label class="inline-flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name="show_on_website" value="1" checked> Show on Website
            </label>
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <x-gallery-picker name="images[0]" label="Primary Product Image" />
        <x-gallery-picker name="images[1]" label="Secondary Gallery Image (optional)" />
    </div>

    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Description</label>
        <textarea name="description" rows="4" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('description') }}</textarea>
    </div>

    <div class="flex gap-3">
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Product</button>
        <a href="{{ route('admin.products.index') }}" class="px-5 py-2 rounded-lg border border-slate-300 text-sm text-slate-700">Cancel</a>
    </div>
</form>
@endsection
