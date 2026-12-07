@extends('layouts.admin')
@section('page_title', 'Website Analytics & Tracking Pixels')
@section('breadcrumbs', 'Website / Analytics & SEO / Analytics')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Website Orders</div><div class="text-3xl font-bold text-[#A085AB] mt-1">{{ $websiteOrders }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Landing Page Orders</div><div class="text-3xl font-bold text-slate-900 mt-1">{{ $landingOrders }}</div></div>
    </div>

    <form method="POST" action="{{ route('admin.website.tracking.save') }}" class="alvina-card p-6 max-w-3xl space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Pixel & Analytics IDs (Optional)</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Meta (Facebook) Pixel ID</label>
                <input type="text" name="meta_pixel_id" value="{{ $tracking['meta_pixel_id'] ?? '' }}" placeholder="Leave blank if unused" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Google Analytics 4 ID</label>
                <input type="text" name="ga4_id" value="{{ $tracking['ga4_id'] ?? '' }}" placeholder="G-XXXXXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Google Tag Manager ID</label>
                <input type="text" name="gtm_id" value="{{ $tracking['gtm_id'] ?? '' }}" placeholder="GTM-XXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">TikTok Pixel ID</label>
                <input type="text" name="tiktok_pixel_id" value="{{ $tracking['tiktok_pixel_id'] ?? '' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
        </div>
        <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Tracking Pixels</button>
    </form>
</div>
@endsection
