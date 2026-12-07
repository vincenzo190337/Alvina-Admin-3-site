@extends('layouts.admin')
@section('page_title', 'Marketing Audiences')
@section('breadcrumbs', 'Marketing / Audiences')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total CRM Customers</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalCustomers }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Active Subscribers</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $subscribers }}</div></div>
    </div>

    <div class="alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Target Customer Segments</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            @forelse($segments as $seg)
                <div class="border border-slate-200 rounded-lg p-3">
                    <div class="text-sm font-semibold">{{ $seg->name }}</div>
                    <div class="text-xs text-slate-500">{{ $seg->description ?? 'Custom CRM segment' }}</div>
                </div>
            @empty
                <p class="text-sm text-slate-400">No audience segments defined yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
