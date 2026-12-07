@extends('layouts.admin')
@section('page_title', 'Storefront Status & Quick Publish')
@section('breadcrumbs', 'Website / Design & Content / Storefront Status')

@section('content')
@php $isLive = (bool) ($websiteSettings['storefront_live'] ?? true); @endphp
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card p-6 space-y-4">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-base font-semibold text-slate-900">Storefront Availability</h2>
                <p class="text-xs text-slate-500">Control whether shoppers can browse and checkout on ALVINA.</p>
            </div>
            <span class="px-3 py-1 rounded-full text-xs font-semibold {{ $isLive ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700' }}">
                {{ $isLive ? 'LIVE' : 'PAUSED' }}
            </span>
        </div>

        <form method="POST" action="{{ route('admin.website.toggle') }}" class="flex items-center gap-3">
            @csrf
            <input type="hidden" name="storefront_live" value="{{ $isLive ? '0' : '1' }}">
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">
                {{ $isLive ? 'Pause Storefront' : 'Set Storefront Live' }}
            </button>
        </form>

        @if(!empty($maintenance['website_maintenance']))
            <div class="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                System maintenance mode for Website is currently ENABLED under Settings &rarr; Maintenance.
            </div>
        @endif
    </div>

    <div class="alvina-card p-6 space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Quick Publish Snapshot</h2>
        <p class="text-xs text-slate-500">
            Last published: <span class="font-semibold text-slate-800">{{ $websiteSettings['last_published_at'] ?? 'Never published manually' }}</span>
        </p>
        <form method="POST" action="{{ route('admin.website.quick-publish') }}">
            @csrf
            <button type="submit" class="px-5 py-2.5 rounded-lg border border-[#A085AB] text-[#A085AB] hover:bg-[#A085AB] hover:text-white text-sm font-semibold transition">
                Publish Storefront Configuration Now
            </button>
        </form>
    </div>
</div>
@endsection
