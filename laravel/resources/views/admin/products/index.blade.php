@extends('layouts.admin')

@section('page_title', 'Products & Inventory')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.products.store') }}" class="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Product (Dress / Skincare)</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" name="sku" required placeholder="SKU" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="name" required placeholder="Product Name" class="sm:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="division" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
            </select>
            <input type="text" name="category" required placeholder="Category" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="selling_price" required min="0" step="0.01" placeholder="Selling Price (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="discount_price" min="0" step="0.01" placeholder="Discount Price (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="stock_qty" required min="0" value="0" placeholder="Stock Qty" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="barcode" placeholder="Barcode (optional)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <x-gallery-picker name="images[0]" label="Primary Product Image" />
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-medium">Save Product</button>
    </form>

    <div class="space-y-4">
        <form method="POST" action="{{ route('admin.products.categories.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            @csrf
            <h3 class="text-sm font-semibold text-slate-900">Add Category</h3>
            <input type="text" name="name" required placeholder="Category Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
            </select>
            <x-gallery-picker name="image_url" label="Category Image" />
            <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-medium">Save Category</button>
        </form>

        <form method="POST" action="{{ route('admin.products.collections.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            @csrf
            <h3 class="text-sm font-semibold text-slate-900">Add Website Collection</h3>
            <input type="text" name="title" required placeholder="Collection Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="All">All</option>
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
            </select>
            <x-gallery-picker name="banner_image_url" label="Collection Banner Image" />
            <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-medium">Save Collection</button>
        </form>
    </div>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Price</th><th class="px-4 py-3">Stock</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($products as $product)
                <tr>
                    <td class="px-4 py-3 flex items-center gap-3">
                        @if(is_array($product->images) && !empty($product->images[0]))
                            <img src="{{ $product->images[0] }}" alt="{{ $product->name }}" class="w-10 h-10 rounded object-cover border border-slate-200">
                        @endif
                        <div>
                            <div class="font-medium text-slate-900">{{ $product->name }}</div>
                            <div class="text-xs text-slate-400">{{ $product->sku }}</div>
                        </div>
                    </td>
                    <td class="px-4 py-3">{{ $product->division }} &middot; {{ $product->category }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)($product->discount_price ?: $product->selling_price), 0) }}</td>
                    <td class="px-4 py-3">{{ $product->stock_qty }}</td>
                    <td class="px-4 py-3">{{ $product->status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No products yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $products->links() }}
@endsection
