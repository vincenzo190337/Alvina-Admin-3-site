@extends('layouts.admin')
@section('page_title', 'Website Coupons & Offers')
@section('breadcrumbs', 'Website / Offers & Loyalty / Coupons & Offers')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.website.offers.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Promo Offer</h2>
        <input type="text" name="code" required placeholder="Code (e.g. ALVINA10)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase">
        <select name="discount_type" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (৳)</option>
            <option value="free_delivery">Free Delivery</option>
        </select>
        <input type="number" step="0.01" name="discount_value" required placeholder="Discount Value" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="min_order_value" value="0" placeholder="Minimum Order Value (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Offer</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Value</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Toggle</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($coupons as $coupon)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold text-[#A085AB]">{{ $coupon->code }}</td>
                        <td class="px-4 py-3">{{ $coupon->discount_type }}</td>
                        <td class="px-4 py-3">{{ $coupon->discount_type === 'percentage' ? $coupon->discount_value . '%' : '৳' . number_format((float) $coupon->discount_value, 0) }}</td>
                        <td class="px-4 py-3">{{ $coupon->division ?? 'All' }}</td>
                        <td class="px-4 py-3">{{ $coupon->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.website.offers.toggle', $coupon) }}">
                                @csrf
                                <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50">
                                    {{ $coupon->status === 'Active' ? 'Deactivate' : 'Activate' }}
                                </button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No coupons created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $coupons->links() }}</div>
    </div>
</div>
@endsection
