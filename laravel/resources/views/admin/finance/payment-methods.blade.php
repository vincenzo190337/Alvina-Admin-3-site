@extends('layouts.admin')
@section('page_title', 'Payment Methods Configuration')
@section('breadcrumbs', 'Finance / Payment Methods')

@section('content')
<form method="POST" action="{{ route('admin.finance.payments.methods.save') }}" class="alvina-card p-6 max-w-3xl space-y-5">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">ALVINA Payment Accounts</h2>
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">bKash Number</label>
            <input type="text" name="bkash_number" value="{{ $paymentSettings['bkash_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Nagad Number</label>
            <input type="text" name="nagad_number" value="{{ $paymentSettings['nagad_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Rocket Number</label>
            <input type="text" name="rocket_number" value="{{ $paymentSettings['rocket_number'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>
    <div class="flex flex-wrap gap-4 text-sm">
        <label class="flex items-center gap-2"><input type="checkbox" name="cod_enabled" value="1" @checked($paymentSettings['cod_enabled'] ?? true)> Cash on Delivery</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="bkash_enabled" value="1" @checked($paymentSettings['bkash_enabled'] ?? true)> bKash</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="nagad_enabled" value="1" @checked($paymentSettings['nagad_enabled'] ?? true)> Nagad</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="bank_enabled" value="1" @checked($paymentSettings['bank_enabled'] ?? false)> Bank Transfer</label>
    </div>
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Payment Methods</button>
</form>
@endsection
