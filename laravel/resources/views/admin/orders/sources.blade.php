@extends('layouts.admin')
@section('page_title', 'Order Sources Breakdown')
@section('breadcrumbs', 'Orders / Sources')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
    @forelse($breakdown as $row)
        <div class="alvina-card p-5 space-y-1">
            <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">{{ $row->source ?: 'Direct' }}</p>
            <p class="text-2xl font-bold text-slate-900">{{ $row->total }} Orders</p>
            <p class="text-sm font-semibold text-[#A085AB]">৳{{ number_format((float) $row->revenue, 0) }}</p>
        </div>
    @empty
        <div class="col-span-full alvina-card p-8 text-center text-sm text-slate-400">No order source statistics yet.</div>
    @endforelse
</div>
@endsection
