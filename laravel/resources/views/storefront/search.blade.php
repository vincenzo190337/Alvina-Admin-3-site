@extends('layouts.storefront')

@section('title', 'Search Results — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <form action="{{ route('storefront.search') }}" method="GET" class="flex gap-2 max-w-xl">
        <input type="text" name="q" value="{{ $term }}" placeholder="Search Dress, Skincare, SKU..."
            class="flex-1 border border-slate-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-[#A085AB]">
        <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Search</button>
    </form>

    <p class="text-sm text-slate-600">
        @if($term !== '')
            Showing {{ $products->total() }} result(s) for <span class="font-semibold text-slate-900">"{{ $term }}"</span>
        @else
            Showing all published products ({{ $products->total() }})
        @endif
    </p>

    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        @forelse($products as $product)
            <a href="{{ route('storefront.product', $product->slug ?: $product->id) }}" class="border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-[#A085AB] transition">
                <div class="aspect-[3/4] bg-slate-100 overflow-hidden">
                    @php $img = is_array($product->images) && count($product->images) ? $product->images[0] : null; @endphp
                    @if($img)
                        <img src="{{ $img }}" alt="{{ $product->name }}" class="w-full h-full object-cover">
                    @else
                        <div class="w-full h-full flex items-center justify-center text-xs text-slate-400">No Image</div>
                    @endif
                </div>
                <div class="p-3">
                    <p class="text-[11px] text-slate-400">{{ $product->division }} &middot; {{ $product->category }}</p>
                    <h3 class="text-sm font-semibold text-slate-900 truncate">{{ $product->name }}</h3>
                    <p class="text-sm font-bold text-[#A085AB] mt-1">৳{{ number_format((float) ($product->discount_price ?: $product->selling_price), 0) }}</p>
                </div>
            </a>
        @empty
            <div class="col-span-full py-12 text-center text-sm text-slate-500">No matching products found.</div>
        @endforelse
    </div>

    {{ $products->links() }}
</div>
@endsection
