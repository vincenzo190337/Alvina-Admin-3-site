@extends('layouts.storefront')

@section('title', "ALVINA — Women's Boutique, Skincare & Beauty Parlour")

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-14">
    <section class="border border-slate-200 rounded-2xl p-8 sm:p-12 bg-white grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div class="space-y-4">
            <p class="text-xs font-semibold uppercase tracking-widest text-[#A085AB]">ALVINA Dhaka</p>
            <h1 class="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                Curated Women's Dresses, Skincare &amp; Beauty Parlour Services
            </h1>
            <p class="text-sm text-slate-600">
                Mohammadpur, Adabor, Dhaka-1207 &middot; Order Processing 6–7 Days &middot; Delivery across Bangladesh.
            </p>
            <div class="flex flex-wrap gap-3 pt-2">
                <a href="{{ route('storefront.dress') }}" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-medium">Shop Dress Collection</a>
                <a href="{{ route('storefront.skincare') }}" class="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:border-[#A085AB]">Explore Skincare</a>
                <a href="{{ route('storefront.parlour') }}" class="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800 hover:border-[#A085AB]">Book Beauty Parlour</a>
            </div>
        </div>
        <div class="grid grid-cols-3 gap-3 text-center">
            <div class="border border-slate-200 rounded-xl p-4">
                <p class="text-xs text-slate-500">Inside Dhaka</p>
                <p class="text-lg font-bold text-slate-900 mt-1">৳80</p>
            </div>
            <div class="border border-slate-200 rounded-xl p-4">
                <p class="text-xs text-slate-500">Sub-Dhaka</p>
                <p class="text-lg font-bold text-slate-900 mt-1">৳100</p>
            </div>
            <div class="border border-slate-200 rounded-xl p-4">
                <p class="text-xs text-slate-500">Outside Dhaka</p>
                <p class="text-lg font-bold text-slate-900 mt-1">৳150</p>
            </div>
        </div>
    </section>

    <section class="space-y-4">
        <div class="flex items-center justify-between">
            <h2 class="text-xl font-bold text-slate-900">Dress Collection</h2>
            <a href="{{ route('storefront.dress') }}" class="text-sm font-medium text-[#A085AB] hover:underline">View All Dresses</a>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-5">
            @forelse($dressProducts as $product)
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
                <div class="col-span-full border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">No dress items published yet.</div>
            @endforelse
        </div>
    </section>

    <section class="space-y-4">
        <div class="flex items-center justify-between">
            <h2 class="text-xl font-bold text-slate-900">Skincare</h2>
            <a href="{{ route('storefront.skincare') }}" class="text-sm font-medium text-[#A085AB] hover:underline">View All Skincare</a>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-5">
            @forelse($skincareProducts as $product)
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
                <div class="col-span-full border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">No skincare items published yet.</div>
            @endforelse
        </div>
    </section>

    <section class="space-y-4">
        <div class="flex items-center justify-between">
            <h2 class="text-xl font-bold text-slate-900">Beauty Parlour Services</h2>
            <a href="{{ route('storefront.parlour') }}" class="text-sm font-medium text-[#A085AB] hover:underline">Book Appointment</a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            @forelse($parlourServices as $service)
                <div class="border border-slate-200 rounded-xl p-5 bg-white space-y-2">
                    <p class="text-xs text-slate-500">{{ $service->category_name }} &middot; {{ $service->duration_minutes }} min</p>
                    <h3 class="text-base font-semibold text-slate-900">{{ $service->name_en }}</h3>
                    <p class="text-sm font-bold text-[#A085AB]">৳{{ number_format((float)$service->price, 0) }}</p>
                    <a href="{{ route('storefront.parlour') }}" class="inline-block text-xs font-medium text-slate-700 hover:text-[#A085AB] pt-1">Reserve Slot &rarr;</a>
                </div>
            @empty
                <div class="col-span-full border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">No beauty parlour services published yet.</div>
            @endforelse
        </div>
    </section>
</div>
@endsection
