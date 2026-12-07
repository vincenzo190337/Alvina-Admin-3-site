@extends('layouts.admin')
@section('page_title', 'Stock Audits')
@section('breadcrumbs', 'Inventory / Audits')

@section('content')
<form method="POST" action="{{ route('admin.inventory.audits.store') }}" class="alvina-card p-5 space-y-4 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Record Physical Stock Audit</h2>
    <input type="text" name="title" required placeholder="Audit Batch Title (e.g. Monthly Dress Count)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <textarea name="notes" rows="3" placeholder="Audit summary & variance notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-xs font-semibold">Log Audit</button>
</form>

<div class="alvina-card p-5 space-y-2">
    <h3 class="text-sm font-bold text-slate-900">Completed Audits ({{ count($audits) }})</h3>
    @forelse($audits as $a)
        <div class="border border-slate-200 rounded-lg p-3 text-sm">
            <div class="font-semibold">{{ $a['title'] ?? 'Stock Audit' }}</div>
            <div class="text-xs text-slate-500">{{ $a['notes'] ?? '' }} &middot; {{ $a['audited_at'] ?? '' }}</div>
        </div>
    @empty
        <p class="text-sm text-slate-400">No stock audits recorded yet.</p>
    @endforelse
</div>
@endsection
