@extends('layouts.admin')
@section('page_title', $product->name)
@section('breadcrumbs', 'Products / ' . $product->sku)

@section('content')
<div class="alvina-card p-6 space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-4">
        <div class="flex gap-4">
            @if(is_array($product->images) && !empty($product->images[0]))
                <img src="{{ $product->images[0] }}" alt="{{ $product->name }}" class="w-24 h-24 rounded-xl object-cover border">
            @endif
            <div>
                <p class="text-xs uppercase tracking-wider text-[#A085AB] font-semibold">{{ $product->division }} &middot; {{ $product->category }}</p>
                <h2 class="text-xl font-bold text-slate-900">{{ $product->name }}</h2>
                <p class="text-xs text-slate-500 mt-1">SKU: {{ $product->sku }} &middot; Stock: {{ $product->stock_qty }}</p>
                <p class="text-lg font-bold text-slate-900 mt-2">৳{{ number_format((float) ($product->discount_price ?: $product->selling_price), 0) }}</p>
            </div>
        </div>
        <div class="flex gap-2">
            <a href="{{ route('admin.products.edit', $product) }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Edit Product</a>
            <form method="POST" action="{{ route('admin.products.duplicate', $product) }}">
                @csrf
                <button type="submit" class="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold">Duplicate</button>
            </form>
        </div>
    </div>

    <div class="text-sm text-slate-700 whitespace-pre-line border-t border-slate-100 pt-4">
        {{ $product->description ?: 'No description provided.' }}
    </div>
</div>
@endsection
