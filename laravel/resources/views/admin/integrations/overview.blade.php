@extends('layouts.admin')
@section('page_title', 'Integrations Overview')
@section('breadcrumbs', 'Integrations / Overview')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Configured Providers</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $providers->count() }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Active API Keys</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $apiKeyCount }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Recent Webhooks</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $recentWebhooks->count() }}</div></div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <a href="{{ route('admin.integrations.connections') }}" class="alvina-card p-5 hover:border-[#A085AB] transition block">
            <div class="text-sm font-bold text-slate-900">Provider Connections</div>
            <p class="text-xs text-slate-500 mt-1">Couriers, bKash/Nagad, SSLCommerz, SMS & SMTP (AES-256-GCM).</p>
        </a>
        <a href="{{ route('admin.integrations.tracking') }}" class="alvina-card p-5 hover:border-[#A085AB] transition block">
            <div class="text-sm font-bold text-slate-900">Pixel & CAPI Tracking</div>
            <p class="text-xs text-slate-500 mt-1">Meta Pixel, Server Conversions API & GTM configuration.</p>
        </a>
        <a href="{{ route('admin.integrations.order-security') }}" class="alvina-card p-5 hover:border-[#A085AB] transition block">
            <div class="text-sm font-bold text-slate-900">Order Security & Fraud Guard</div>
            <p class="text-xs text-slate-500 mt-1">Blocklist enforcement, duplicate order lock & BD Courier checks.</p>
        </a>
    </div>
</div>
@endsection
