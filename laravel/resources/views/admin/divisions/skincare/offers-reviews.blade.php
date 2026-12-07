@extends('layouts.admin')
@section('page_title', 'Skincare Offers & Reviews')
@section('breadcrumbs', 'Skincare Division / Offers & Reviews')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Skincare Coupons &amp; Offers</h2>
        @forelse($coupons as $c)
            <div class="border border-slate-200 rounded-lg p-3 flex justify-between text-sm">
                <span class="font-bold text-[#A085AB]">{{ $c->code }}</span>
                <span>{{ $c->discount_type }} ({{ $c->discount_value }})</span>
            </div>
        @empty
            <p class="text-sm text-slate-400">No skincare coupons configured.</p>
        @endforelse
    </div>

    <div class="alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Skincare Product Reviews</h2>
        @forelse($reviews as $r)
            <div class="border border-slate-200 rounded-lg p-3 text-sm">
                <div class="flex justify-between font-semibold"><span>{{ $r->customer_name }}</span><span>{{ $r->rating }}/5 ({{ $r->status }})</span></div>
                <p class="text-xs text-slate-600 mt-1">{{ $r->comment }}</p>
            </div>
        @empty
            <p class="text-sm text-slate-400">No skincare reviews yet.</p>
        @endforelse
    </div>
</div>
@endsection
