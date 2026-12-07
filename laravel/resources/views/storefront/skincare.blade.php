@extends('layouts.storefront')

@section('title', 'Skincare — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
            <h1 class="text-2xl font-bold text-slate-900">Skincare</h1>
            <p class="text-sm text-slate-500">Authentic serums, cleansers, moisturizers &amp; sun protection</p>
        </div>
        <form method="GET" class="flex gap-2">
            <input type="text" name="search" value="{{ request('search') }}" placeholder="Search skincare..." class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Filter</button>
        </form>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 gap-5">
        @forelse($products as $product)
            <a href="{{ route('storefront.product', $product->slug ?: $product->id) }}" class="border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-[#A085AB] transition">
                <div class="aspect-[4/5] bg-slate-100">
                    @if(is_array($product->images) && !empty($product->images[0]))
                        <img src="{{ $product->images[0] }}" alt="{{ $product->name }}" class="w-full h-full object-cover">
                    @endif
                </div>
                <div class="p-3.5">
                    <p class="text-xs text-slate-500">{{ $product->category }}</p>
                    <h3 class="text-sm font-semibold text-slate-900 truncate">{{ $product->name }}</h3>
                    <p class="text-sm font-bold text-[#A085AB] mt-1">৳{{ number_format((float)($product->discount_price ?: $product->selling_price), 0) }}</p>
                </div>
            </a>
        @empty
            <div class="col-span-full border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">No skincare products available right now.</div>
        @endforelse
    </div>
    {{ $products->links() }}
</div>
@endsection
