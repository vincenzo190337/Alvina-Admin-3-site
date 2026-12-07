@extends('layouts.admin')
@section('page_title', 'Website Overview')
@section('breadcrumbs', 'Website / Overview')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
            <h2 class="text-lg font-bold text-slate-900">ALVINA Storefront Control</h2>
            <p class="text-xs text-slate-500">Live status, website orders, catalog sync & 6 website management groups.</p>
        </div>
        <div class="flex items-center gap-2">
            <a href="{{ route('storefront.home') }}" target="_blank" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50">View Live Storefront</a>
            <form method="POST" action="{{ route('admin.website.quick-publish') }}">
                @csrf
                <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Quick Publish Changes</button>
            </form>
        </div>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Website Orders</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $stats['websiteOrders'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Published Products</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $stats['publishedProducts'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Open Abandoned Carts</div><div class="text-2xl font-bold text-amber-600 mt-1">{{ $stats['abandonedCarts'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Subscribers</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $stats['subscribers'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Pending Reviews</div><div class="text-2xl font-bold text-rose-600 mt-1">{{ $stats['pendingReviews'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Active Collections</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $stats['collections'] ?? 0 }}</div></div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <a href="{{ route('admin.website.group.orders-customers') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">1. Orders & Customers</div>
            <p class="text-xs text-slate-500 mt-1">Website orders, online customers, abandoned carts, feedback, messages & reviews.</p>
        </a>
        <a href="{{ route('admin.website.group.catalog-collections') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">2. Catalog & Collections</div>
            <p class="text-xs text-slate-500 mt-1">Website product visibility, curated collections & Shop the Look.</p>
        </a>
        <a href="{{ route('admin.website.group.offers-loyalty') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">3. Offers & Loyalty</div>
            <p class="text-xs text-slate-500 mt-1">Coupons & offers, loyalty rules (100 pts = ৳50) & affiliates.</p>
        </a>
        <a href="{{ route('admin.website.group.design-content') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">4. Design & Content (Editor)</div>
            <p class="text-xs text-slate-500 mt-1">Branding, banners, CMS pages & storefront status.</p>
        </a>
        <a href="{{ route('admin.website.group.analytics-seo') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">5. Analytics & SEO</div>
            <p class="text-xs text-slate-500 mt-1">SEO metadata, search logs & tracking pixels.</p>
        </a>
        <a href="{{ route('admin.website.group.settings-channels') }}" class="alvina-card p-4 hover:border-[#A085AB] transition">
            <div class="text-sm font-semibold text-slate-900">6. Settings & Channels</div>
            <p class="text-xs text-slate-500 mt-1">Storefront settings, subscribers, notifications & payment/delivery hub.</p>
        </a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-900">Recent Website Orders</h3>
            <a href="{{ route('admin.website.orders') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">All Website Orders &rarr;</a>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($recentOrders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.website.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                        <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                        <td class="px-4 py-3">{{ $order->division }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">{{ $order->status }}</span></td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No website orders recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
