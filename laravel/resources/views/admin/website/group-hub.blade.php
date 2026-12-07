@extends('layouts.admin')
@section('page_title', 'Website Group: ' . ucwords(str_replace('-', ' & ', $group)))
@section('breadcrumbs', 'Website / Groups / ' . ucwords(str_replace('-', ' & ', $group)))

@section('content')
@php
    $groups = [
        'orders-customers' => [
            ['label' => 'Website Orders', 'desc' => 'Manage online orders, statuses & CSV exports.', 'route' => 'admin.website.orders'],
            ['label' => 'Online Customers', 'desc' => 'Customer profiles, order counts & block toggles.', 'route' => 'admin.website.customers'],
            ['label' => 'Carts & Wishlists', 'desc' => 'Recover abandoned carts & monitor wishlist demand.', 'route' => 'admin.website.carts'],
            ['label' => 'Customer Feedback', 'desc' => 'Resolve customer ratings & contact inquiries.', 'route' => 'admin.website.feedback'],
            ['label' => 'Messages & Inbox', 'desc' => 'Reply to storefront support conversations.', 'route' => 'admin.website.messages'],
            ['label' => 'Product Reviews', 'desc' => 'Approve, reject or moderate product reviews.', 'route' => 'admin.website.reviews'],
        ],
        'catalog-collections' => [
            ['label' => 'Website Catalog', 'desc' => 'Toggle product visibility on storefront.', 'route' => 'admin.website.catalog'],
            ['label' => 'Collections', 'desc' => 'Curate Dress, Skincare & Parlour collections.', 'route' => 'admin.website.collections'],
            ['label' => 'Shop the Look', 'desc' => 'Link shoppable outfits and routine cards.', 'route' => 'admin.website.lookbook'],
        ],
        'offers-loyalty' => [
            ['label' => 'Coupons & Offers', 'desc' => 'Percentage, fixed & free delivery promos.', 'route' => 'admin.website.offers'],
            ['label' => 'Loyalty Program', 'desc' => '100 points = ৳50 configuration & point ledger.', 'route' => 'admin.website.loyalty'],
            ['label' => 'Affiliates & Referrals', 'desc' => 'Approve affiliates & mark commission payouts.', 'route' => 'admin.website.affiliates'],
        ],
        'design-content' => [
            ['label' => 'Storefront Status', 'desc' => 'Live toggle & quick publish controls.', 'route' => 'admin.website.status'],
            ['label' => 'Branding & Header', 'desc' => 'Logo, announcements & brand palette.', 'route' => 'admin.website.branding'],
            ['label' => 'Banners & Sliders', 'desc' => 'Hero sliders & divisional promo banners.', 'route' => 'admin.website.banners'],
            ['label' => 'CMS Pages', 'desc' => 'About, shipping policy, exchange policy & FAQ.', 'route' => 'admin.website.pages'],
        ],
        'analytics-seo' => [
            ['label' => 'Website Analytics & Pixels', 'desc' => 'Meta Pixel, Google Analytics & conversion stats.', 'route' => 'admin.website.analytics'],
            ['label' => 'SEO Metadata', 'desc' => 'Storefront title, meta description & OG tags.', 'route' => 'admin.website.seo'],
            ['label' => 'Search Logs', 'desc' => 'Inspect storefront keyword queries.', 'route' => 'admin.website.search-logs'],
        ],
        'settings-channels' => [
            ['label' => 'Website Settings', 'desc' => 'Storefront title, checkout rules & toggles.', 'route' => 'admin.website.settings'],
            ['label' => 'Newsletter Subscribers', 'desc' => 'Manage & export email subscribers.', 'route' => 'admin.website.subscribers'],
            ['label' => 'Website Notifications', 'desc' => 'Order alerts & customer email triggers.', 'route' => 'admin.website.notifications'],
            ['label' => 'Payment & Delivery Hub', 'desc' => '৳80/৳100/৳150 zones & bKash/Nagad/COD.', 'route' => 'admin.website.payment-delivery'],
        ],
    ];
    $cards = $groups[$group] ?? [];
@endphp

<div class="space-y-6">
    <div class="flex items-center justify-between">
        <h2 class="text-lg font-bold text-slate-900">{{ ucwords(str_replace('-', ' & ', $group)) }}</h2>
        <a href="{{ route('admin.website.overview') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">&larr; Back to Website Overview</a>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        @foreach($cards as $card)
            <a href="{{ route($card['route']) }}" class="alvina-card p-5 hover:border-[#A085AB] transition block">
                <div class="text-sm font-semibold text-slate-900">{{ $card['label'] }}</div>
                <p class="text-xs text-slate-500 mt-1">{{ $card['desc'] }}</p>
                <div class="mt-3 text-xs font-semibold text-[#A085AB]">Open Module &rarr;</div>
            </a>
        @endforeach
    </div>
</div>
@endsection
