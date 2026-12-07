@extends('layouts.admin')
@section('page_title', 'Held POS Bills')
@section('breadcrumbs', 'Showroom POS / Held Bills')

@section('content')
<div class="alvina-card p-5 space-y-3">
    <h2 class="text-base font-semibold text-slate-900">Parked / Held Bills</h2>
    <div class="divide-y divide-slate-100 text-sm">
        @forelse($bills as $b)
            <div class="py-3 flex items-center justify-between gap-4">
                <div>
                    <p class="font-semibold">{{ $b['id'] ?? 'HELD' }} &middot; {{ $b['customer_name'] ?? 'Walk-in Customer' }}</p>
                    <p class="text-xs text-slate-500">{{ count($b['items'] ?? []) }} item(s) &middot; {{ $b['held_at'] ?? '' }}</p>
                </div>
                <form method="POST" action="{{ route('admin.showroom.held-bills.resume', $b['id'] ?? $loop->index) }}">
                    @csrf
                    <button type="submit" class="btn-alvina px-3.5 py-1.5 rounded-lg text-xs font-semibold">Resume Bill</button>
                </form>
            </div>
        @empty
            <p class="py-6 text-center text-slate-400">No held bills at the moment.</p>
        @endforelse
    </div>
</div>
@endsection
