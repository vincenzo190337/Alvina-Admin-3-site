@extends('layouts.admin')
@section('page_title', 'Marketing Automations')
@section('breadcrumbs', 'Marketing / Automations')

@section('content')
<form method="POST" action="{{ route('admin.marketing.automations.save') }}" class="alvina-card p-6 max-w-2xl space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Automated Lifecycle Triggers</h2>
    <div class="space-y-3 text-sm">
        <label class="flex items-center gap-2"><input type="checkbox" name="abandoned_cart_sms" value="1" @checked($rules['abandoned_cart_sms'] ?? false)> Send SMS/WhatsApp reminder for abandoned carts after 2 hours</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="birthday_coupon" value="1" @checked($rules['birthday_coupon'] ?? false)> Send birthday discount coupon to VIP customers</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="winback_30_days" value="1" @checked($rules['winback_30_days'] ?? false)> 30-day inactive customer win-back offer</label>
    </div>
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Automation Rules</button>
</form>
@endsection
