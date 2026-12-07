@extends('layouts.admin')
@section('page_title', 'Sales Analytics')
@section('breadcrumbs', 'Dashboard / Sales Analytics')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
    <div class="alvina-card p-5">
        <p class="text-xs text-slate-500">Dress Revenue</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">৳{{ number_format((float) $dressRevenue, 0) }}</p>
    </div>
    <div class="alvina-card p-5">
        <p class="text-xs text-slate-500">Skincare Revenue</p>
        <p class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format((float) $skincareRevenue, 0) }}</p>
    </div>
    <div class="alvina-card p-5">
        <p class="text-xs text-slate-500">Beauty Parlour Revenue</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">৳{{ number_format((float) $parlourRevenue, 0) }}</p>
    </div>
</div>

<div class="alvina-card p-5 space-y-3">
    <h2 class="text-base font-semibold text-slate-900">Orders by Status (17-Stage Pipeline)</h2>
    <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        @forelse($statusBreakdown as $row)
            <div class="border border-slate-200 rounded-lg p-3">
                <p class="text-xs text-slate-500">{{ $row->status }}</p>
                <p class="text-lg font-bold text-slate-900">{{ $row->total }}</p>
                <p class="text-xs text-[#A085AB]">৳{{ number_format((float) $row->amount, 0) }}</p>
            </div>
        @empty
            <p class="col-span-full text-sm text-slate-400">No order analytics data yet.</p>
        @endforelse
    </div>
</div>
@endsection
