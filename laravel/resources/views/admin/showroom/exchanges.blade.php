@extends('layouts.admin')
@section('page_title', 'POS Exchanges & Returns')
@section('breadcrumbs', 'Showroom POS / Exchanges')

@section('content')
<form method="POST" action="{{ route('admin.showroom.exchanges.store') }}" class="alvina-card p-5 space-y-3 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Process Showroom Exchange</h2>
    <select name="sale_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <option value="">Select Original POS Invoice...</option>
        @foreach($sales as $s)
            <option value="{{ $s->id }}">{{ $s->invoice_no }} — {{ $s->customer_name }} (৳{{ number_format((float) $s->total_amount, 0) }})</option>
        @endforeach
    </select>
    <input type="text" name="reason" required placeholder="Exchange / Return Reason" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Record POS Exchange</button>
</form>

<div class="alvina-card p-5 space-y-2">
    <h3 class="text-sm font-bold text-slate-900">Recent POS Exchanges</h3>
    @forelse($exchanges as $ex)
        <div class="border border-slate-200 rounded-lg p-3 text-sm flex justify-between">
            <span>Invoice #{{ $ex['sale_id'] ?? '' }} &middot; {{ $ex['reason'] ?? '' }}</span>
            <span class="text-xs text-slate-500">{{ $ex['processed_at'] ?? '' }}</span>
        </div>
    @empty
        <p class="text-sm text-slate-400">No showroom exchanges recorded yet.</p>
    @endforelse
</div>
@endsection
