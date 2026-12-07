@extends('layouts.storefront')

@section('title', 'Shop the Look — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <div>
        <p class="text-xs uppercase tracking-widest text-[#A085AB] font-semibold">Curated Outfits &amp; Styling</p>
        <h1 class="text-2xl font-bold text-slate-900">Shop the Look</h1>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @forelse($looks as $look)
            @php $payload = is_array($look->payload) ? $look->payload : []; @endphp
            <div class="border border-slate-200 rounded-xl overflow-hidden bg-white">
                @if(!empty($payload['image_url']))
                    <img src="{{ $payload['image_url'] }}" alt="{{ $look->title }}" class="w-full h-72 object-cover">
                @endif
                <div class="p-4 space-y-2">
                    <h3 class="font-semibold text-slate-900">{{ $look->title ?? 'Featured Look' }}</h3>
                    @if(!empty($payload['subtitle']))
                        <p class="text-xs text-slate-500">{{ $payload['subtitle'] }}</p>
                    @endif
                    <a href="{{ route('storefront.dress') }}" class="inline-block btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Explore Dress Collection</a>
                </div>
            </div>
        @empty
            <div class="col-span-full py-8 text-center text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl">
                No Shop the Look slides published yet.
            </div>
        @endforelse
    </div>

    @if($products->isNotEmpty())
        <div class="space-y-4">
            <h2 class="text-lg font-bold text-slate-900">Featured Look Pieces</h2>
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
                @foreach($products->take(8) as $product)
                    <a href="{{ route('storefront.product', $product->slug ?: $product->id) }}" class="border border-slate-200 rounded-xl p-3 hover:border-[#A085AB] bg-white">
                        <p class="text-xs text-slate-400">{{ $product->division }}</p>
                        <p class="text-sm font-semibold text-slate-900 truncate">{{ $product->name }}</p>
                        <p class="text-sm font-bold text-[#A085AB] mt-1">৳{{ number_format((float) ($product->discount_price ?: $product->selling_price), 0) }}</p>
                    </a>
                @endforeach
            </div>
        </div>
    @endif
</div>
@endsection
