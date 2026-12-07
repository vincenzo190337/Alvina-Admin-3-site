@extends('layouts.storefront')

@section('title', ($collection->name ?? 'Collection') . ' — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-4">
        <div>
            <p class="text-xs uppercase tracking-widest text-[#A085AB] font-semibold">{{ $collection->division }} Collection</p>
            <h1 class="text-2xl font-bold text-slate-900">{{ $collection->name }}</h1>
            @if(!empty($collection->description))
                <p class="text-sm text-slate-600 mt-1">{{ $collection->description }}</p>
            @endif
        </div>
        <a href="{{ route('storefront.home') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">&larr; Back to Home</a>
    </div>

    <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
        @forelse($products as $product)
            <a href="{{ route('storefront.product', $product->slug ?: $product->id) }}" class="group border border-slate-200 rounded-xl overflow-hidden bg-white hover:border-[#A085AB] transition">
                <div class="aspect-[3/4] bg-slate-100 overflow-hidden">
                    @php $img = is_array($product->images) && count($product->images) ? $product->images[0] : null; @endphp
                    @if($img)
                        <img src="{{ $img }}" alt="{{ $product->name }}" class="w-full h-full object-cover group-hover:scale-105 transition">
                    @else
                        <div class="w-full h-full flex items-center justify-center text-xs text-slate-400">No Image</div>
                    @endif
                </div>
                <div class="p-3 space-y-1">
                    <p class="text-[11px] text-slate-400 uppercase">{{ $product->category }}</p>
                    <h3 class="text-sm font-semibold text-slate-900 truncate">{{ $product->name }}</h3>
                    <div class="flex items-center gap-2 text-sm">
                        <span class="font-bold text-[#A085AB]">৳{{ number_format((float) ($product->discount_price ?: $product->selling_price), 0) }}</span>
                        @if($product->discount_price)
                            <span class="text-xs text-slate-400 line-through">৳{{ number_format((float) $product->selling_price, 0) }}</span>
                        @endif
                    </div>
                </div>
            </a>
        @empty
            <div class="col-span-full py-12 text-center text-sm text-slate-500">No products in this collection yet.</div>
        @endforelse
    </div>

    <div>{{ $products->links() }}</div>
</div>
@endsection
