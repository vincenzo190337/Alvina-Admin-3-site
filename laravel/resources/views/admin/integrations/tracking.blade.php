@extends('layouts.admin')
@section('page_title', 'Tracking Pixels & Server CAPI')
@section('breadcrumbs', 'Integrations / Tracking')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.integrations.tracking.save') }}" class="lg:col-span-2 alvina-card p-6 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Tracking & Pixel Configuration</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input type="text" name="meta_pixel_id" value="{{ $tracking['meta_pixel_id'] ?? '' }}" placeholder="Meta Pixel ID (blank by default)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="gtm_container_id" value="{{ $tracking['gtm_container_id'] ?? '' }}" placeholder="GTM Container ID (GTM-XXXX)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="ga4_measurement_id" value="{{ $tracking['ga4_measurement_id'] ?? '' }}" placeholder="GA4 Measurement ID" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="tiktok_pixel_id" value="{{ $tracking['tiktok_pixel_id'] ?? '' }}" placeholder="TikTok Pixel ID" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <input type="password" name="meta_capi_token" value="" placeholder="Meta Conversions API Access Token (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Tracking Settings</button>
    </form>

    <div class="alvina-card p-6 space-y-4 h-fit">
        <h2 class="text-base font-semibold text-slate-900">Test Event Trigger</h2>
        <form method="POST" action="{{ route('admin.integrations.tracking.test') }}">
            @csrf
            <button type="submit" class="w-full py-2.5 rounded-lg border border-[#A085AB] text-[#A085AB] hover:bg-[#A085AB] hover:text-white text-sm font-semibold transition">Send Test PageView Event</button>
        </form>
    </div>
</div>
@endsection
