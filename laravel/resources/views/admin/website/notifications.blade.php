@extends('layouts.admin')
@section('page_title', 'Website Notifications')
@section('breadcrumbs', 'Website / Settings & Channels / Notifications')

@section('content')
<form method="POST" action="{{ route('admin.website.notifications.save') }}" class="alvina-card p-6 max-w-2xl space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Storefront Notification Triggers</h2>
    <div class="space-y-3 text-sm">
        <label class="flex items-center gap-2"><input type="checkbox" name="notify_admin_new_order" value="1" @checked($notifications['notify_admin_new_order'] ?? true)> Notify admin when a new website order arrives</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="notify_customer_order_confirm" value="1" @checked($notifications['notify_customer_order_confirm'] ?? true)> Send order confirmation alert to customer</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="notify_customer_shipped" value="1" @checked($notifications['notify_customer_shipped'] ?? true)> Notify customer with courier tracking on shipment</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="notify_abandoned_cart" value="1" @checked($notifications['notify_abandoned_cart'] ?? false)> Enable automated abandoned cart notifications</label>
    </div>
    <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Admin Alert Recipient Email (optional)</label>
        <input type="email" name="admin_alert_email" value="{{ $notifications['admin_alert_email'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Notification Preferences</button>
</form>
@endsection
