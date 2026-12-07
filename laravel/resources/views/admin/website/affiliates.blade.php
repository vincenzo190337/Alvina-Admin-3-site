@extends('layouts.admin')
@section('page_title', 'Website Affiliates & Referrals')
@section('breadcrumbs', 'Website / Offers & Loyalty / Affiliates')

@section('content')
<div class="space-y-6">
    <form method="POST" action="{{ route('admin.website.affiliates.config') }}" class="alvina-card p-5 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
        @csrf
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Affiliate Commission (%)</label>
            <input type="number" step="0.1" name="commission_pct" value="{{ $config['commission_pct'] ?? 5 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Minimum Payout (৳)</label>
            <input type="number" name="min_payout_bdt" value="{{ $config['min_payout_bdt'] ?? 500 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Affiliate Config</button>
    </form>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Referrer</th><th class="px-4 py-3">Referred</th><th class="px-4 py-3">Reward</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($referrals as $ref)
                    <tr>
                        <td class="px-4 py-3 font-medium">
                            {{ $ref->referrer?->name ?? 'Referrer #' . $ref->referrer_id }}
                            @if($ref->referrer && ! $ref->referrer->is_affiliate)
                                <form method="POST" action="{{ route('admin.website.affiliates.approve', $ref->referrer) }}" class="inline ml-2">
                                    @csrf
                                    <button type="submit" class="text-xs text-[#A085AB] underline">Approve Affiliate</button>
                                </form>
                            @endif
                        </td>
                        <td class="px-4 py-3">{{ $ref->referred?->name ?? 'Referred #' . $ref->referred_id }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($ref->reward_amount ?? 0), 0) }}</td>
                        <td class="px-4 py-3">{{ $ref->status }}</td>
                        <td class="px-4 py-3 text-right">
                            @if($ref->status !== 'Paid')
                                <form method="POST" action="{{ route('admin.website.affiliates.payout') }}">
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
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No referral/affiliate records yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $referrals->links() }}
</div>
@endsection
