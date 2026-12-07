@extends('layouts.admin')
@section('page_title', 'Purchase Returns')
@section('breadcrumbs', 'Purchases / Returns')

@section('content')
<div class="alvina-card p-5 space-y-3">
    <h2 class="text-base font-semibold text-slate-900">Supplier Purchase Returns</h2>
    @forelse($returns as $r)
        <div class="border border-slate-200 rounded-lg p-3 text-sm flex justify-between">
            <span>PO #{{ $r['purchase_id'] ?? '' }} &middot; {{ $r['reason'] ?? 'Return' }}</span>
            <span class="font-semibold">৳{{ number_format((float) ($r['amount'] ?? 0), 0) }}</span>
        </div>
    @empty
        <p class="text-sm text-slate-400">No supplier purchase returns recorded yet.</p>
    @endforelse
</div>
@endsection
