@extends('layouts.admin')
@section('page_title', 'Website Banners & Sliders')
@section('breadcrumbs', 'Website / Design & Content / Banners')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.website.banners.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Website Banner</h2>
        <input type="text" name="title" required placeholder="Banner Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="text" name="placement" value="hero_slider" placeholder="Placement (hero_slider, mid_promo)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="image_url" label="Desktop Banner Image" />
        <x-gallery-picker name="mobile_image_url" label="Mobile Banner Image (optional)" />
        <input type="text" name="cta_label" placeholder="CTA Button Label" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="cta_url" value="/" placeholder="CTA Link URL" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" name="sort_order" value="0" placeholder="Sort Order" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Banner</button>
    </form>

    <div class="lg:col-span-2 space-y-3">
        @forelse($banners as $banner)
            <div class="alvina-card p-4 flex flex-wrap items-center justify-between gap-4">
                <div class="flex items-center gap-4">
                    <img src="{{ $banner->image_url }}" alt="{{ $banner->title }}" class="w-28 h-16 rounded-lg object-cover border border-slate-200">
                    <div>
                        <div class="text-sm font-semibold text-slate-900">{{ $banner->title }}</div>
                        <div class="text-xs text-slate-500">{{ $banner->division }} &bull; {{ $banner->placement }} &bull; Order: {{ $banner->sort_order }}</div>
                        @if($banner->cta_url)
                            <div class="text-xs text-[#A085AB]">{{ $banner->cta_label ?? 'Link' }}: {{ $banner->cta_url }}</div>
                        @endif
                    </div>
                </div>
                <form method="POST" action="{{ route('admin.website.banners.destroy', $banner->id) }}">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="px-3 py-1.5 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                </form>
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No banners published yet.</div>
        @endforelse
    </div>
</div>
@endsection
