@extends('layouts.admin')
@section('page_title', 'Cashier Sessions & Handover')
@section('breadcrumbs', 'Showroom POS / Cashier Sessions')

@section('content')
<form method="POST" action="{{ route('admin.showroom.cashier-sessions.open') }}" class="alvina-card p-5 space-y-3 max-w-xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Open Cashier Shift Session</h2>
    <select name="store_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <option value="">Main Showroom</option>
        @foreach($stores as $st)
            <option value="{{ $st->id }}">{{ $st->name }}</option>
        @endforeach
    </select>
    <input type="number" name="opening_cash" required min="0" step="0.01" placeholder="Opening Cash Drawer Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Open Shift</button>
</form>

<div class="alvina-card p-5 space-y-3">
    <h3 class="text-sm font-bold text-slate-900">Recent Shift Sessions</h3>
    @forelse($sessions as $sess)
        <div class="border border-slate-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-3 text-sm">
            <div>
                <div class="font-semibold">{{ $sess['cashier'] ?? 'Cashier' }} &middot; {{ $sess['status'] ?? 'Open' }}</div>
                <div class="text-xs text-slate-500">Opening Cash: ৳{{ number_format((float) ($sess['opening_cash'] ?? 0), 0) }}</div>
            </div>
            <div class="flex gap-2">
                <form method="POST" action="{{ route('admin.showroom.cashier-sessions.close', $sess['id'] ?? $loop->index) }}">@csrf<button class="px-3 py-1 rounded bg-slate-800 text-white text-xs">Close</button></form>
                <form method="POST" action="{{ route('admin.showroom.cashier-sessions.approve', $sess['id'] ?? $loop->index) }}">@csrf<button class="btn-alvina px-3 py-1 rounded text-xs">Approve Deposit</button></form>
            </div>
        </div>
    @empty
        <p class="text-sm text-slate-400">No cashier sessions opened yet.</p>
    @endforelse
</div>
@endsection
