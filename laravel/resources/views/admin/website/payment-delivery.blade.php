@extends('layouts.admin')
@section('page_title', 'Website Payment & Delivery Hub')
@section('breadcrumbs', 'Website / Settings & Channels / Payment & Delivery')

@section('content')
<form method="POST" action="{{ route('admin.website.payment-delivery.save') }}" class="alvina-card p-6 max-w-3xl space-y-6">
    @csrf
    <div>
        <h2 class="text-base font-semibold text-slate-900">Delivery Zone Charges (BDT ৳)</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Inside Dhaka (৳)</label>
                <input type="number" name="insideDhakaFee" value="{{ $delivery['insideDhakaFee'] ?? 80 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Sub-Dhaka (৳)</label>
                <input type="number" name="subDhakaFee" value="{{ $delivery['subDhakaFee'] ?? 100 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Outside Dhaka (৳)</label>
                <input type="number" name="outsideDhakaFee" value="{{ $delivery['outsideDhakaFee'] ?? 150 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
        </div>
    </div>

    <div class="border-t border-slate-200 pt-5">
        <h2 class="text-base font-semibold text-slate-900">Storefront Payment Numbers</h2>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mt-3">
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">bKash Number</label>
                <input type="text" name="bkash_number" value="{{ $payment['bkash_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Nagad Number</label>
                <input type="text" name="nagad_number" value="{{ $payment['nagad_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">Rocket Number</label>
                <input type="text" name="rocket_number" value="{{ $payment['rocket_number'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
        </div>
        <div class="flex flex-wrap gap-4 mt-4 text-sm">
            <label class="flex items-center gap-2"><input type="checkbox" name="cod_enabled" value="1" @checked($payment['cod_enabled'] ?? true)> Cash on Delivery (COD)</label>
            <label class="flex items-center gap-2"><input type="checkbox" name="bkash_enabled" value="1" @checked($payment['bkash_enabled'] ?? true)> bKash</label>
            <label class="flex items-center gap-2"><input type="checkbox" name="nagad_enabled" value="1" @checked($payment['nagad_enabled'] ?? true)> Nagad</label>
        </div>
    </div>

    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Payment & Delivery Hub</button>
</form>
@endsection
