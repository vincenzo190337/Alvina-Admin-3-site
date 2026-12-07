@extends('layouts.admin')
@section('page_title', 'ALVINA REST API v1 Reference')
@section('breadcrumbs', 'Integrations / API Docs')

@section('content')
<div class="alvina-card p-6 max-w-4xl space-y-5">
    <div>
        <h2 class="text-base font-bold text-slate-900">API v1 Endpoints & Authentication</h2>
        <p class="text-xs text-slate-500 mt-1">Authenticate using header <code class="bg-slate-100 px-1.5 py-0.5 rounded">Authorization: Bearer alv_...</code></p>
    </div>

    <div class="space-y-3 text-xs font-mono">
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200"><span class="text-emerald-700 font-bold">GET</span> /api/v1/products — Paginated storefront catalog</div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200"><span class="text-emerald-700 font-bold">GET</span> /api/v1/orders — Fetch orders list & statuses</div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200"><span class="text-[#A085AB] font-bold">POST</span> /api/v1/orders — Create storefront or external order</div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200"><span class="text-emerald-700 font-bold">GET</span> /api/v1/parlour/services — List active beauty parlour services</div>
        <div class="p-3 rounded-lg bg-slate-50 border border-slate-200"><span class="text-[#A085AB] font-bold">POST</span> /api/v1/parlour/bookings — Submit beauty parlour booking</div>
    </div>
</div>
@endsection
