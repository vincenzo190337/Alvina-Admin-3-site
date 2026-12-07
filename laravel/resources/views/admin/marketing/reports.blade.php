@extends('layouts.admin')
@section('page_title', 'Marketing & Coupon Performance')
@section('breadcrumbs', 'Marketing / Reports')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Campaign Performance</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Campaign</th><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Budget</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($campaigns as $cmp)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $cmp->name }}</td>
                        <td class="px-4 py-3">{{ $cmp->channel }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) ($cmp->budget ?? 0), 0) }}</td>
                        <td class="px-4 py-3">{{ $cmp->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">No campaigns recorded.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Top Redeemed Coupons</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Discount</th><th class="px-4 py-3">Used Count</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($coupons as $c)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold text-[#A085AB]">{{ $c->code }}</td>
                        <td class="px-4 py-3">{{ $c->discount_type === 'percentage' ? $c->discount_value . '%' : '৳' . $c->discount_value }}</td>
                        <td class="px-4 py-3 font-semibold">{{ $c->used_count ?? 0 }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-6 text-center text-slate-400">No coupons yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
