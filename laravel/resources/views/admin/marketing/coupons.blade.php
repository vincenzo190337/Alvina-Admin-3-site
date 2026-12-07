@extends('layouts.admin')
@section('page_title', 'Marketing Coupons')
@section('breadcrumbs', 'Marketing / Coupons')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.marketing.coupons.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Coupon Code</h2>
        <input type="text" name="code" required placeholder="Code (e.g. ALVINA20)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase">
        <select name="discount_type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (৳)</option>
            <option value="free_delivery">Free Delivery</option>
        </select>
        <input type="number" step="0.01" name="discount_value" required placeholder="Discount Value" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="min_order_value" value="0" placeholder="Min Order Value (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Coupon</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Value</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($coupons as $coupon)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold text-[#A085AB]">{{ $coupon->code }}</td>
                        <td class="px-4 py-3">{{ $coupon->discount_type }}</td>
                        <td class="px-4 py-3">{{ $coupon->discount_type === 'percentage' ? $coupon->discount_value . '%' : '৳' . number_format((float) $coupon->discount_value, 0) }}</td>
                        <td class="px-4 py-3">{{ $coupon->status }}</td>
                        <td class="px-4 py-3 text-right space-x-1">
                            <form method="POST" action="{{ route('admin.marketing.coupons.toggle', $coupon) }}" class="inline">
                                @csrf
                                <button type="submit" class="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold">Toggle</button>
                            </form>
                            <form method="POST" action="{{ route('admin.marketing.coupons.destroy', $coupon) }}" class="inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-2.5 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No coupons created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $coupons->links() }}</div>
    </div>
</div>
@endsection
