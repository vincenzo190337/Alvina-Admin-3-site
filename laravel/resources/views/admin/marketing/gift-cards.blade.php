@extends('layouts.admin')
@section('page_title', 'Gift Cards & Vouchers')
@section('breadcrumbs', 'Marketing / Gift Cards')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.marketing.coupons.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Issue Gift Card Voucher</h2>
        <input type="text" name="code" value="GIFT-" required placeholder="GIFT-XXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase font-mono">
        <input type="hidden" name="discount_type" value="fixed">
        <input type="number" step="0.01" name="discount_value" required placeholder="Voucher Value (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="hidden" name="division" value="All">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Gift Card</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Gift Code</th><th class="px-4 py-3">Value</th><th class="px-4 py-3">Used</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($giftCoupons as $gc)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold text-[#A085AB]">{{ $gc->code }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $gc->discount_value, 0) }}</td>
                        <td class="px-4 py-3">{{ $gc->used_count ?? 0 }}</td>
                        <td class="px-4 py-3">{{ $gc->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No gift cards issued yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $giftCoupons->links() }}</div>
    </div>
</div>
@endsection
