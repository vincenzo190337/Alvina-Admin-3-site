@extends('layouts.admin')
@section('page_title', 'Operations & Fulfillment Report')
@section('breadcrumbs', 'Reports / Operations')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Exchanges & Returns</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $exchangesCount }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Open Tasks</div><div class="text-2xl font-bold text-amber-600 mt-1">{{ $openTasks }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Completed Tasks</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $completedTasks }}</div></div>
    </div>

    <div class="alvina-card p-5">
        <h2 class="text-base font-semibold text-slate-900 mb-3">Configured Courier Partners</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            @forelse($couriers as $courier)
                <div class="border border-slate-200 rounded-lg p-3 flex items-center justify-between text-sm">
                    <span class="font-medium">{{ $courier->name }}</span>
                    <span class="px-2 py-0.5 rounded text-xs {{ $courier->is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600' }}">{{ $courier->is_active ? 'Active' : 'Inactive' }}</span>
                </div>
            @empty
                <p class="text-sm text-slate-400">No couriers configured yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
