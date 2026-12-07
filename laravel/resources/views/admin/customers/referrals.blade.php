@extends('layouts.admin')
@section('page_title', 'Customer Referrals & Payouts')
@section('breadcrumbs', 'Customers / Referrals')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Referrer</th><th class="px-4 py-3">Referred Customer</th><th class="px-4 py-3">Reward</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($referrals as $ref)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $ref->referrer?->name ?? 'Customer #' . $ref->referrer_id }}</td>
                    <td class="px-4 py-3">{{ $ref->referred?->name ?? 'Customer #' . $ref->referred_id }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($ref->reward_amount ?? 0), 0) }}</td>
                    <td class="px-4 py-3">{{ $ref->status }}</td>
                    <td class="px-4 py-3 text-right">
                        @if($ref->status !== 'Paid')
                            <form method="POST" action="{{ route('admin.customers.referrals.payout') }}">
                                @csrf
                                <input type="hidden" name="referral_id" value="{{ $ref->id }}">
                                <button type="submit" class="btn-alvina px-3 py-1 rounded text-xs font-semibold">Mark Paid</button>
                            </form>
                        @else
                            <span class="text-xs text-emerald-600 font-semibold">Paid</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No referral records found.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $referrals->links() }}
@endsection
