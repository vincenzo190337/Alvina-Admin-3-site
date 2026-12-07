@extends('layouts.admin')
@section('page_title', 'Website Branding & Header')
@section('breadcrumbs', 'Website / Design & Content / Branding')

@section('content')
<form method="POST" action="{{ route('admin.website.branding.save') }}" class="alvina-card p-6 max-w-3xl space-y-5">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Brand Identity & Announcement Header</h2>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Storefront Brand Name</label>
            <input type="text" name="brand_name" value="{{ $branding['brand_name'] ?? 'ALVINA' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Primary Accent Hex</label>
            <input type="text" name="primary_color" value="{{ $branding['primary_color'] ?? '#A085AB' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Highlight Hex</label>
            <input type="text" name="highlight_color" value="{{ $branding['highlight_color'] ?? '#C192D6' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Support Phone</label>
            <input type="text" name="support_phone" value="{{ $branding['support_phone'] ?? '01956591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>

    <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Top Announcement Bar Text</label>
        <input type="text" name="announcement_text" value="{{ $branding['announcement_text'] ?? 'Delivery ৳80 Dhaka • ৳100 Sub-Dhaka • ৳150 Outside | Processing 6–7 days | 100 Loyalty Points = ৳50' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <x-gallery-picker name="logo_url" label="Header Logo" :value="$branding['logo_url'] ?? ''" />
        <x-gallery-picker name="favicon_url" label="Favicon / Brand Badge" :value="$branding['favicon_url'] ?? ''" />
    </div>

    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Branding Settings</button>
</form>
@endsection
