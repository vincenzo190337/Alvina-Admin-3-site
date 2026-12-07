@extends('layouts.admin')
@section('page_title', 'Discounts & Customer References')
@section('breadcrumbs', 'Customers / Discounts & References')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Active & Recent Coupons</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Discount</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($coupons as $coupon)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold text-[#A085AB]">{{ $coupon->code }}</td>
                        <td class="px-4 py-3">{{ $coupon->discount_type === 'percentage' ? $coupon->discount_value . '%' : '৳' . $coupon->discount_value }}</td>
                        <td class="px-4 py-3">{{ $coupon->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-6 text-center text-slate-400">No coupons yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $coupons->links() }}</div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Recent Customer References</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Referrer</th><th class="px-4 py-3">Referred</th><th class="px-4 py-3">Reward</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($referrals as $ref)
                    <tr>
                        <td class="px-4 py-3">{{ $ref->referrer?->name ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $ref->referred?->name ?? '-' }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($ref->reward_amount ?? 0), 0) }}</td>
                        <td class="px-4 py-3">{{ $ref->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">No referrals recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
