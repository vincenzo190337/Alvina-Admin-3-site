@extends('layouts.admin')
@section('page_title', 'Website Settings')
@section('breadcrumbs', 'Website / Settings & Channels / Settings')

@section('content')
<form method="POST" action="{{ route('admin.website.settings.save') }}" class="alvina-card p-6 max-w-3xl space-y-5">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Storefront Configuration</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Storefront Title</label>
            <input type="text" name="site_title" value="{{ $websiteSettings['site_title'] ?? 'ALVINA' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Order Processing Window</label>
            <input type="text" name="processing_time" value="{{ $websiteSettings['processing_time'] ?? '6–7 days' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
            <input type="text" name="phone" value="{{ $websiteSettings['phone'] ?? '01956591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Showroom Address</label>
            <input type="text" name="address" value="{{ $websiteSettings['address'] ?? 'Mohammadpur, Adabor, Dhaka-1207' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
        <label class="flex items-center gap-2"><input type="checkbox" name="guest_checkout" value="1" @checked($websiteSettings['guest_checkout'] ?? true)> Allow Guest Checkout</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="show_stock_badge" value="1" @checked($websiteSettings['show_stock_badge'] ?? true)> Show Stock Availability Badge</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="enable_reviews" value="1" @checked($websiteSettings['enable_reviews'] ?? true)> Enable Customer Reviews</label>
        <label class="flex items-center gap-2"><input type="checkbox" name="enable_wishlist" value="1" @checked($websiteSettings['enable_wishlist'] ?? true)> Enable Customer Wishlists</label>
    </div>

    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Website Settings</button>
</form>
@endsection
