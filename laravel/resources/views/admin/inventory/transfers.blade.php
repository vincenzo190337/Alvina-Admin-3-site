@extends('layouts.admin')
@section('page_title', 'Stock Transfers')
@section('breadcrumbs', 'Inventory / Transfers')

@section('content')
<div class="alvina-card p-5 space-y-4">
    <h2 class="text-base font-semibold text-slate-900">Inter-Branch Stock Transfers</h2>
    <div class="divide-y divide-slate-100 text-sm">
        @forelse($transfers as $t)
            <div class="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p class="font-medium">{{ $t['product_name'] ?? ('Product #' . ($t['product_id'] ?? '')) }} &times; {{ $t['quantity'] ?? 0 }}</p>
                    <p class="text-xs text-slate-500">Status: {{ $t['status'] ?? 'Pending' }} &middot; {{ $t['note'] ?? '' }}</p>
                </div>
                <div class="flex gap-2">
                    <form method="POST" action="{{ route('admin.inventory.transfers.dispatch', $t['id'] ?? $loop->index) }}">@csrf<button class="px-3 py-1 rounded bg-slate-800 text-white text-xs">Dispatch</button></form>
                    <form method="POST" action="{{ route('admin.inventory.transfers.receive', $t['id'] ?? $loop->index) }}">@csrf<button class="btn-alvina px-3 py-1 rounded text-xs">Receive</button></form>
                </div>
            </div>
        @empty
            <p class="py-6 text-center text-slate-400">No inter-branch stock transfers yet.</p>
        @endforelse
    </div>
</div>
@endsection
