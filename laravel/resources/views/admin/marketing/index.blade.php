@extends('layouts.admin')

@section('page_title', 'Marketing & Coupons')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.marketing.coupons.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Coupon</h2>
        <div class="grid grid-cols-2 gap-3">
            <input type="text" name="code" required placeholder="Code (e.g. EID20)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm uppercase">
            <input type="text" name="title" required placeholder="Coupon Title" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="All">All Divisions</option>
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
                <option value="Beauty Parlour">Beauty Parlour</option>
            </select>
            <select name="discount_type" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
                <option value="free_delivery">Free Delivery</option>
            </select>
            <input type="number" name="discount_value" required min="0" step="0.01" placeholder="Discount Value" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="min_order_value" min="0" step="0.01" placeholder="Min Order (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Create Coupon</button>
    </form>

    <form method="POST" action="{{ route('admin.marketing.send') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Send Direct Message</h2>
        <div class="grid grid-cols-2 gap-3">
            <select name="channel" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="sms">SMS</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="email">Email</option>
            </select>
            <input type="text" name="target" required placeholder="Phone or Email" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <textarea name="message" required rows="3" placeholder="Message text..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Dispatch</button>
    </form>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Discount</th><th class="px-4 py-3">Used</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($coupons as $coupon)
                <tr>
                    <td class="px-4 py-3 font-semibold">{{ $coupon->code }}</td>
                    <td class="px-4 py-3">{{ $coupon->division }}</td>
                    <td class="px-4 py-3">{{ $coupon->discount_type }} ({{ $coupon->discount_value }})</td>
                    <td class="px-4 py-3">{{ $coupon->used_count }}</td>
                    <td class="px-4 py-3">
                        <form method="POST" action="{{ route('admin.marketing.coupons.toggle', $coupon) }}">
                            @csrf
                            <button type="submit" class="text-xs font-medium text-[#A085AB] hover:underline">{{ $coupon->status }}</button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No coupons created yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
