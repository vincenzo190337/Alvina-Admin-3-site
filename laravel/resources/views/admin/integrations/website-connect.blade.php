@extends('layouts.admin')
@section('page_title', 'Website Connect & Diagnostics')
@section('breadcrumbs', 'Integrations / Website Connect')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.integrations.website-connect.save') }}" class="alvina-card p-6 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Storefront Domain & Sync Hook</h2>
        <input type="url" name="storefront_url" value="{{ $config['storefront_url'] ?? '' }}" placeholder="https://alvina.com.bd" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="webhook_secret" value="" placeholder="Optional Webhook Signing Secret" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Website Connect</button>
    </form>

    <div class="alvina-card p-6 space-y-4 h-fit">
        <h2 class="text-base font-semibold text-slate-900">Connection Diagnostics</h2>
        <p class="text-xs text-slate-500">Verify storefront reachability and API v1 endpoint alignment.</p>
        <form method="POST" action="{{ route('admin.integrations.website-connect.diagnostics') }}">
            @csrf
            <button type="submit" class="px-5 py-2.5 rounded-lg border border-[#A085AB] text-[#A085AB] hover:bg-[#A085AB] hover:text-white text-sm font-semibold transition">Run Website Diagnostics</button>
        </form>
    </div>
</div>
@endsection
