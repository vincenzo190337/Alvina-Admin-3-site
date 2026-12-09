@php
    $features = $features ?? app(\App\Services\FeatureFlagService::class)->all();
    $pendingOrdersCount = \App\Models\Order::where('status', 'Pending')->count();
    $unreadNotificationsCount = \App\Models\NotificationRecord::where('is_read', false)->count();
@endphp

<aside id="alvina-admin-sidebar" aria-label="Primary Navigation"
    class="w-64 shrink-0 border-r border-gray-200 bg-white sticky top-0 h-screen overflow-y-auto flex flex-col custom-scrollbar no-print">
    {{-- Brand Header --}}
    <div class="h-16 px-4 border-b border-gray-200 flex items-center justify-between shrink-0 bg-white sticky top-0 z-10">
        <a href="{{ route('admin.dashboard') }}" class="flex items-center gap-2.5 min-w-0">
            <span class="w-8 h-8 rounded-lg bg-[#0F2342] text-white flex items-center justify-center text-xs font-extrabold tracking-widest shrink-0">A</span>
            <div class="min-w-0">
                <div class="text-sm font-extrabold tracking-widest text-slate-900 uppercase truncate">ALVINA</div>
                <div class="text-[10px] font-semibold text-[#A085AB]">মোট ১৮টি মেনু</div>
            </div>
        </a>
        <a href="{{ route('storefront.home') }}" target="_blank"
            class="text-[11px] font-semibold px-2 py-1 rounded-md border border-slate-200 text-[#A085AB] hover:border-[#A085AB] shrink-0">
            Storefront
        </a>
    </div>

    {{-- Live Search Filter --}}
    <div class="p-3 border-b border-gray-200 bg-white shrink-0">
        <input id="alvina-sidebar-search" type="text" placeholder="মেনু বা পেজ খুঁজুন... (Search 18 menus)"
            class="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-[#A085AB]">
    </div>

    {{-- Complete 18-Menu Deep Nested Tree --}}
    <nav class="p-2.5 space-y-1.5 text-xs flex-1">
        {{-- 1. Dashboard (Standalone + Analytics Sub-views) --}}
        <div data-sidebar-hub data-sidebar-label="1. Dashboard ড্যাশবোর্ড analytics pulse live activity alerts low stock pending queues"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.dashboard*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.dashboard*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>1. Dashboard · ড্যাশবোর্ড</span>
                    <span class="text-[10px] text-slate-400">▾</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.dashboard') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview (KPI)</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.analytics') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.analytics') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Sales Analytics</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.sales') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.sales') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Sales Summary</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.division-pulse') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.division-pulse') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Division Pulse</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.activity') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.activity') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Live Activity</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.alerts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.alerts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Alerts</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.low-stock') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.low-stock') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Low Stock Widget</a>
                    <a data-sidebar-link href="{{ route('admin.dashboard.pending-queues') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.dashboard.pending-queues') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Pending Queues</a>
                </div>
            </details>
        </div>

        {{-- 2. Orders --}}
        <div data-sidebar-hub data-sidebar-label="2. Orders অর্ডারসমূহ new order manual exchange return preorder sources deleted trash audit history abandoned cart"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.orders*', 'admin.exchanges*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.orders*', 'admin.exchanges*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>2. Orders · অর্ডারসমূহ</span>
                    @if($pendingOrdersCount > 0)
                        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-[#A085AB] text-white">{{ $pendingOrdersCount }}</span>
                    @endif
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.orders.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.index', 'admin.orders.show', 'admin.orders.edit') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">All Orders</a>
                    <a data-sidebar-link href="{{ route('admin.orders.create') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.create') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">New Order</a>
                    <a data-sidebar-link href="{{ route('admin.exchanges.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.exchanges.*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Exchanges &amp; Returns</a>
                    <a data-sidebar-link href="{{ route('admin.orders.preorders') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.preorders') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Preorders</a>
                    <a data-sidebar-link href="{{ route('admin.orders.sources') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.sources') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Order Sources</a>
                    <a data-sidebar-link href="{{ route('admin.orders.abandoned-carts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.abandoned-carts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Abandoned Carts</a>
                    <a data-sidebar-link href="{{ route('admin.orders.manual-template') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.manual-template') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Manual Order Template</a>
                    <a data-sidebar-link href="{{ route('admin.orders.trash') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.trash') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Deleted Orders</a>
                    <a data-sidebar-link href="{{ route('admin.orders.audit-history') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.orders.audit-history') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Order History</a>
                </div>
            </details>
        </div>

        {{-- 3. Website (6 Groups + Deep Nested Website Editor Sub-Group) --}}
        <div data-sidebar-hub data-sidebar-label="3. Website ওয়েবসাইট overview customers orders catalog shop the look offers coupons loyalty affiliates editor branding banners media pages seo analytics settings subscribers notifications payment delivery"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.website*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.website*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>3. Website · ওয়েবসাইট</span>
                    <span class="text-[10px] text-slate-400">6 Groups</span>
                </summary>
                <div class="p-1.5 space-y-1 border-t border-slate-100">
                    {{-- Group 1: Overview --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.website.overview', 'admin.website.hub', 'admin.website.status') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer hover:bg-slate-50">Overview</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.website.overview') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.overview') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Website Overview</a>
                            <a data-sidebar-link href="{{ route('admin.website.hub') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.hub') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">CMS Group Hub</a>
                            <a data-sidebar-link href="{{ route('admin.website.status') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.status') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Live Status</a>
                        </div>
                    </details>

                    {{-- Group 2: Customers & Orders --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.website.group.orders-customers', 'admin.website.orders*', 'admin.website.customers*', 'admin.website.carts*', 'admin.website.feedback*', 'admin.website.messages*', 'admin.website.reviews*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer hover:bg-slate-50">Customers &amp; Orders</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.website.orders') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.orders*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Orders</a>
                            <a data-sidebar-link href="{{ route('admin.website.customers') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.customers*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Customers</a>
                            <a data-sidebar-link href="{{ route('admin.website.carts') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.carts*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Cart &amp; Wishlists</a>
                            <a data-sidebar-link href="{{ route('admin.website.feedback') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.feedback*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Feedback</a>
                            <a data-sidebar-link href="{{ route('admin.website.messages') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.messages*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Messages</a>
                            <a data-sidebar-link href="{{ route('admin.website.reviews') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.reviews*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Reviews</a>
                        </div>
                    </details>

                    {{-- Group 3: Store & Catalog --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.website.group.catalog-collections', 'admin.website.catalog*', 'admin.website.collections*', 'admin.website.lookbook*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer hover:bg-slate-50">Store &amp; Catalog</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.website.catalog') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.catalog*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Catalog</a>
                            <a data-sidebar-link href="{{ route('admin.website.collections') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.collections*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Collections</a>
                            <a data-sidebar-link href="{{ route('admin.website.lookbook') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.lookbook*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Shop the Look</a>
                        </div>
                    </details>

                    {{-- Group 4: Offers & Promotions --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.website.group.offers-loyalty', 'admin.website.offers*', 'admin.website.loyalty*', 'admin.website.affiliates*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer hover:bg-slate-50">Offers &amp; Promotions</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.website.offers') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.offers*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Coupons &amp; Offers</a>
                            <a data-sidebar-link href="{{ route('admin.website.loyalty') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.loyalty*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Loyalty &amp; Points</a>
                            <a data-sidebar-link href="{{ route('admin.website.affiliates') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.affiliates*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Affiliates</a>
                        </div>
                    </details>

                    {{-- Group 5: Website Editor (Deep Nested Collapsible Group) --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-200 bg-slate-50/70" {{ request()->routeIs('admin.website.branding*', 'admin.website.banners*', 'admin.website.pages*', 'admin.website.seo*', 'admin.website.search-logs*', 'admin.website.analytics*', 'admin.website.settings*') ? 'open' : '' }}>
                        <summary class="px-2 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700 cursor-pointer">Website Editor</summary>
                        <div class="pl-2 space-y-0.5 pb-1.5">
                            <a data-sidebar-link href="{{ route('admin.website.branding') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.branding*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Branding &amp; Header</a>
                            <a data-sidebar-link href="{{ route('admin.website.banners') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.banners*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Banners &amp; Sliders</a>
                            <a data-sidebar-link href="{{ route('admin.media.index') }}" class="block px-2 py-1 rounded text-slate-600 hover:bg-white">Media Gallery</a>
                            <a data-sidebar-link href="{{ route('admin.website.pages') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.pages*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Content Pages</a>
                            <a data-sidebar-link href="{{ route('admin.website.seo') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.seo*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">SEO &amp; Metadata</a>
                            <a data-sidebar-link href="{{ route('admin.website.search-logs') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.search-logs*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Search Logs</a>
                            <a data-sidebar-link href="{{ route('admin.website.analytics') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.analytics*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Tracking &amp; Analytics</a>
                            <a data-sidebar-link href="{{ route('admin.website.settings') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.settings*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-white' }}">Website Settings</a>
                        </div>
                    </details>

                    {{-- Group 6: Communication & Services --}}
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.website.subscribers*', 'admin.website.notifications*', 'admin.website.payment-delivery*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer hover:bg-slate-50">Communication &amp; Services</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.website.subscribers') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.subscribers*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Subscribers</a>
                            <a data-sidebar-link href="{{ route('admin.website.notifications') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.notifications*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Notifications</a>
                            <a data-sidebar-link href="{{ route('admin.website.payment-delivery') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.website.payment-delivery*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Payment &amp; Delivery</a>
                        </div>
                    </details>
                </div>
            </details>
        </div>

        {{-- 4. Landing Pages --}}
        <div data-sidebar-hub data-sidebar-label="4. Landing Pages ল্যান্ডিং পেজ overview templates builder code importer forms leads ab testing analytics redirects"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.landings*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.landings*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>4. Landing Pages · ল্যান্ডিং পেজ</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.landings.overview') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.overview') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview</a>
                    <a data-sidebar-link href="{{ route('admin.landings.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.index', 'admin.landings.builder', 'admin.landings.create') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">All Landing Pages</a>
                    <a data-sidebar-link href="{{ route('admin.landings.templates') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.templates') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Templates</a>
                    <a data-sidebar-link href="{{ route('admin.landings.code-importer') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.code-importer') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Code Importer</a>
                    <a data-sidebar-link href="{{ route('admin.landings.forms-leads') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.forms-leads') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Forms &amp; Leads</a>
                    <a data-sidebar-link href="{{ route('admin.landings.ab-testing') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.ab-testing') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">A/B Testing</a>
                    <a data-sidebar-link href="{{ route('admin.landings.analytics') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.analytics') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Analytics &amp; Reports</a>
                    <a data-sidebar-link href="{{ route('admin.landings.redirects') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.landings.redirects') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Redirects</a>
                </div>
            </details>
        </div>

        {{-- 5. Dress Division --}}
        <div data-sidebar-hub data-sidebar-label="5. Dress Division ড্রেস ডিভিশন dress products categories banners offers reviews"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.divisions.dress*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.divisions.dress*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>5. Dress Division · ড্রেস</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.divisions.dress.overview') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.dress.overview') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.dress.products') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.dress.products') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Dress Products</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.dress.categories') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.dress.categories') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Dress Categories</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.dress.banners') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.dress.banners') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Header &amp; Banners</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.dress.offers-reviews') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.dress.offers-reviews') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Offers &amp; Reviews</a>
                </div>
            </details>
        </div>

        {{-- 6. Skincare Division --}}
        <div data-sidebar-hub data-sidebar-label="6. Skincare Division স্কিনকেয়ার skincare products categories banners offers reviews"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.divisions.skincare*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.divisions.skincare*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>6. Skincare · স্কিনকেয়ার</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.divisions.skincare.overview') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.skincare.overview') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.skincare.products') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.skincare.products') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Skincare Products</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.skincare.categories') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.skincare.categories') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Skincare Categories</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.skincare.banners') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.skincare.banners') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Header &amp; Banners</a>
                    <a data-sidebar-link href="{{ route('admin.divisions.skincare.offers-reviews') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.divisions.skincare.offers-reviews') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Offers &amp; Reviews</a>
                </div>
            </details>
        </div>

        {{-- 7. Beauty Parlour — EXACTLY 10 Flat Main Menus (No nested submenus, No menu groups, No decorative badges) --}}
        <div data-sidebar-hub data-sidebar-label="Beauty Parlour Dashboard Bookings Services Artists Customers Packages Billing Inventory Management Facility Care" class="space-y-0.5 pt-2 pb-1">
            <div class="px-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Beauty Parlour</div>
            @php
                $beautyMenus = [
                    ['route' => 'admin.parlour.dashboard', 'match' => ['admin.parlour.index', 'admin.parlour.dashboard', 'admin.parlour.overview'], 'label' => 'Dashboard', 'svg' => '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>'],
                    ['route' => 'admin.parlour.bookings', 'match' => ['admin.parlour.bookings', 'admin.parlour.calendar'], 'label' => 'Bookings', 'svg' => '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/><path d="m9 16 2 2 4-4"/>'],
                    ['route' => 'admin.parlour.services', 'match' => ['admin.parlour.services', 'admin.parlour.categories'], 'label' => 'Services', 'svg' => '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>'],
                    ['route' => 'admin.parlour.artists', 'match' => ['admin.parlour.artists'], 'label' => 'Artists', 'svg' => '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'],
                    ['route' => 'admin.parlour.customers', 'match' => ['admin.parlour.customers', 'admin.parlour.reviews'], 'label' => 'Customers', 'svg' => '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>'],
                    ['route' => 'admin.parlour.packages', 'match' => ['admin.parlour.packages'], 'label' => 'Packages', 'svg' => '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5"/>'],
                    ['route' => 'admin.parlour.billing', 'match' => ['admin.parlour.billing'], 'label' => 'Billing', 'svg' => '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M14 8H8"/><path d="M16 12H8"/><path d="M13 16H8"/>'],
                    ['route' => 'admin.parlour.inventory', 'match' => ['admin.parlour.inventory'], 'label' => 'Inventory', 'svg' => '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>'],
                    ['route' => 'admin.parlour.management', 'match' => ['admin.parlour.management', 'admin.parlour.branches', 'admin.parlour.gallery', 'admin.parlour.settings'], 'label' => 'Management', 'svg' => '<path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>'],
                    ['route' => 'admin.parlour.facility_care', 'match' => ['admin.parlour.facility_care'], 'label' => 'Facility Care', 'svg' => '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>'],
                ];
            @endphp
            @foreach($beautyMenus as $bm)
                @php $isActive = request()->routeIs(...$bm['match']); @endphp
                <a data-sidebar-link href="{{ route($bm['route']) }}"
                   class="alvina-nav-item flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] font-semibold {{ $isActive ? 'alvina-nav-active bg-slate-900 text-white' : 'text-slate-700 hover:bg-slate-100' }}">
                    <svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{!! $bm['svg'] !!}</svg>
                    <span>{{ $bm['label'] }}</span>
                </a>
            @endforeach
        </div>

        {{-- 8. Showroom Sales / POS (Optional Module Flag: showroom_pos) --}}
        <div data-sidebar-hub data-sidebar-label="8. Showroom Sales POS শোরুম সেলস terminal sales held bills exchanges cashier sessions inventory stock requests branches"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.showroom*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.showroom*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>8. Showroom POS · শোরুম</span>
                    @if(empty($features['showroom_pos']))
                        <span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">OFF</span>
                    @endif
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    @if(!empty($features['showroom_pos']))
                        <a data-sidebar-link href="{{ route('admin.showroom.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">POS Overview</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.terminal') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.terminal') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">New POS Sale</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.sales.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.sales.*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Sales History</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.held-bills') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.held-bills') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Held Bills</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.exchanges') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.exchanges') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">POS Exchanges</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.cashier-sessions') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.cashier-sessions') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Cashier Sessions</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.inventory') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.inventory') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Showroom Inventory</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.stock-requests') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.stock-requests') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Stock Requests</a>
                        <a data-sidebar-link href="{{ route('admin.showroom.branches') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.showroom.branches') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Branches</a>
                    @else
                        <a data-sidebar-link href="{{ route('admin.settings.general') }}" class="block px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100">Enable Showroom POS in Settings →</a>
                    @endif
                </div>
            </details>
        </div>

        {{-- 9. Products & Inventory (2 Nested Groups) --}}
        <div data-sidebar-hub data-sidebar-label="9. Products Inventory পণ্য ও ইনভেন্টরি product management categories variants bundles size guides price history barcodes reviews inventory ledger low stock adjustments transfers branches audits"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.products*', 'admin.inventory*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.products*', 'admin.inventory*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>9. Products &amp; Inventory</span>
                    <span class="text-[10px] text-slate-400">2 Groups</span>
                </summary>
                <div class="p-1.5 space-y-1 border-t border-slate-100">
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.products*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer">Product Management</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.products.index') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.index', 'admin.products.show', 'admin.products.edit') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Product Catalogue</a>
                            <a data-sidebar-link href="{{ route('admin.products.create') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.create') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Add Product</a>
                            <a data-sidebar-link href="{{ route('admin.products.categories') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.categories') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Categories &amp; Brands</a>
                            <a data-sidebar-link href="{{ route('admin.products.variants') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.variants') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Variants &amp; Sizes</a>
                            <a data-sidebar-link href="{{ route('admin.products.bundles') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.bundles') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Bundles &amp; Attributes</a>
                            <a data-sidebar-link href="{{ route('admin.products.size-guides') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.size-guides') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Size Guides</a>
                            <a data-sidebar-link href="{{ route('admin.products.price-history') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.price-history') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Price History</a>
                            <a data-sidebar-link href="{{ route('admin.products.barcodes') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.barcodes') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Barcode Labels</a>
                            <a data-sidebar-link href="{{ route('admin.products.reviews') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.products.reviews') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Product Reviews</a>
                        </div>
                    </details>
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.inventory*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer">Inventory Management</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.inventory.index') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Inventory Overview</a>
                            <a data-sidebar-link href="{{ route('admin.inventory.low-stock') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.low-stock') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Low Stock Ledger</a>
                            <a data-sidebar-link href="{{ route('admin.inventory.ledger') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.ledger') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Stock Ledger</a>
                            <a data-sidebar-link href="{{ route('admin.inventory.adjustments') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.adjustments') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Stock Adjustments</a>
                            <a data-sidebar-link href="{{ route('admin.inventory.audits') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.audits') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Stock Audits</a>
                            @if(!empty($features['multi_store']))
                                <a data-sidebar-link href="{{ route('admin.inventory.transfers') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.transfers') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Stock Transfers</a>
                                <a data-sidebar-link href="{{ route('admin.inventory.branches') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.inventory.branches') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Branch Locations</a>
                            @endif
                        </div>
                    </details>
                </div>
            </details>
        </div>

        {{-- 10. Purchases & Suppliers (Optional Module Flag: purchases_suppliers) --}}
        <div data-sidebar-hub data-sidebar-label="10. Purchase Suppliers পারচেজ সাপ্লায়ার purchase orders create po returns suppliers ledger"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.purchases*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.purchases*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>10. Purchases · পারচেজ</span>
                    @if(empty($features['purchases_suppliers']))
                        <span class="text-[9px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">OFF</span>
                    @endif
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    @if(!empty($features['purchases_suppliers']))
                        <a data-sidebar-link href="{{ route('admin.purchases.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.purchases.index', 'admin.purchases.show') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Purchase Orders</a>
                        <a data-sidebar-link href="{{ route('admin.purchases.create') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.purchases.create') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">New Purchase Order</a>
                        <a data-sidebar-link href="{{ route('admin.purchases.returns') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.purchases.returns') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Purchase Returns</a>
                        <a data-sidebar-link href="{{ route('admin.purchases.suppliers') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.purchases.suppliers*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Suppliers Directory</a>
                    @else
                        <a data-sidebar-link href="{{ route('admin.settings.general') }}" class="block px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100">Enable Purchases in Settings →</a>
                    @endif
                </div>
            </details>
        </div>

        {{-- 11. Courier & Delivery --}}
        <div data-sidebar-hub data-sidebar-label="11. Courier Delivery কুরিয়ার ডেলিভারি accounts steadfast pathao redx paperfly personal delivery shipments pickups manifests tracking returns failed cod settlements claims zones fraud check api logs"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.couriers*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.couriers*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>11. Courier &amp; Delivery</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.couriers.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.accounts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.accounts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Courier Accounts</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.personal') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.personal*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Personal Delivery</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.shipments') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.shipments') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Shipments</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.pickups') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.pickups') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Pickups</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.manifests') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.manifests') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Manifests</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.tracking') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.tracking') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Tracking</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.returns') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.returns') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Return Shipments</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.failed') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.failed') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Failed Deliveries</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.settlements') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.settlements') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">COD Settlements</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.claims') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.claims') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Courier Claims</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.zones') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.zones') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Delivery Zones</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.fraud-check.page') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.fraud-check*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">BD Fraud Check</a>
                    <a data-sidebar-link href="{{ route('admin.couriers.logs') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.couriers.logs') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Courier API Logs</a>
                </div>
            </details>
        </div>

        {{-- 12. Customers & CRM --}}
        <div data-sidebar-hub data-sidebar-label="12. Customers CRM কাস্টমার সিআরএম segments tags notes feedback reviews discounts loyalty referrals fraud check blocklist"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.customers*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.customers*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>12. Customers &amp; CRM</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.customers.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.index', 'admin.customers.show', 'admin.customers.orders') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">All Customers</a>
                    <a data-sidebar-link href="{{ route('admin.customers.segments') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.segments') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Segments</a>
                    <a data-sidebar-link href="{{ route('admin.customers.tags') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.tags') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Tags</a>
                    <a data-sidebar-link href="{{ route('admin.customers.notes-feedback') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.notes-feedback') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Notes &amp; Feedback</a>
                    <a data-sidebar-link href="{{ route('admin.customers.reviews') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.reviews') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Reviews Moderation</a>
                    <a data-sidebar-link href="{{ route('admin.customers.discounts-references') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.discounts-references') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Discounts &amp; Rewards</a>
                    @if(!empty($features['loyalty']))
                        <a data-sidebar-link href="{{ route('admin.customers.loyalty') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.loyalty') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Loyalty Ledger</a>
                    @endif
                    @if(!empty($features['referrals']))
                        <a data-sidebar-link href="{{ route('admin.customers.referrals') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.referrals') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Referral Program</a>
                    @endif
                    <a data-sidebar-link href="{{ route('admin.customers.fraud') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.fraud') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Fraud History</a>
                    <a data-sidebar-link href="{{ route('admin.customers.blocklist') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.customers.blocklist') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Blocklist</a>
                </div>
            </details>
        </div>

        {{-- 13. Marketing --}}
        <div data-sidebar-hub data-sidebar-label="13. Marketing মার্কেটিং campaigns coupons flash sales gift cards automations audiences newsletter ads calendar reports"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.marketing*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.marketing*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>13. Marketing · মার্কেটিং</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.marketing.dashboard') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.dashboard', 'admin.marketing.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Marketing Dashboard</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.campaigns') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.campaigns') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Campaigns</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.coupons') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.coupons') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Promo Coupons</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.flash-sales') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.flash-sales') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Flash Sales</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.gift-cards') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.gift-cards') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Gift Cards</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.automations') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.automations') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Automations</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.audiences') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.audiences') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Audiences</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.newsletter') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.newsletter') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Newsletter</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.ads') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.ads') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Ads Channels</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.calendar') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.calendar') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Calendar</a>
                    <a data-sidebar-link href="{{ route('admin.marketing.reports') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.marketing.reports') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Marketing Reports</a>
                </div>
            </details>
        </div>

        {{-- 14. Reports & Analytics --}}
        <div data-sidebar-hub data-sidebar-label="14. Reports Analytics রিপোর্ট ও অ্যানালিটিক্স overview sales finance products customers operations beauty parlour print"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.reports*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.reports*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>14. Reports · রিপোর্ট</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.reports.overview') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.overview', 'admin.reports.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Business Overview</a>
                    <a data-sidebar-link href="{{ route('admin.reports.sales') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.sales') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Sales &amp; Orders</a>
                    <a data-sidebar-link href="{{ route('admin.reports.finance') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.finance*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Finance Reports</a>
                    <a data-sidebar-link href="{{ route('admin.reports.products') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.products') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Products &amp; Inventory</a>
                    <a data-sidebar-link href="{{ route('admin.reports.customers') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.customers') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Customers &amp; Growth</a>
                    <a data-sidebar-link href="{{ route('admin.reports.operations') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.operations') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Operations</a>
                    <a data-sidebar-link href="{{ route('admin.reports.parlour') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.reports.parlour') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Beauty Parlour</a>
                    <a data-sidebar-link href="{{ route('admin.reports.print') }}" target="_blank" class="block px-2.5 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100">Printable Report</a>
                </div>
            </details>
        </div>

        {{-- 15. Payments & Finance (+ Optional Double-Entry Accounting Flag) --}}
        <div data-sidebar-hub data-sidebar-label="15. Finance Payments পেমেন্ট ও ফাইন্যান্স transactions payment methods reconcile payables receivables refunds cod settlements advances income expenses categories cash banking accounting coa journals tax budgets statements"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.finance*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.finance*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>15. Payments &amp; Finance</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.finance.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Finance Overview</a>
                    <a data-sidebar-link href="{{ route('admin.finance.transactions') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.transactions') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Transactions</a>
                    <a data-sidebar-link href="{{ route('admin.finance.payments') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.payments') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Payments</a>
                    <a data-sidebar-link href="{{ route('admin.finance.payments.reconcile') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.payments.reconcile') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Reconciliation</a>
                    <a data-sidebar-link href="{{ route('admin.finance.payables-receivables') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.payables-receivables') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Payables &amp; Receivables</a>
                    <a data-sidebar-link href="{{ route('admin.finance.refunds') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.refunds') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Refunds</a>
                    <a data-sidebar-link href="{{ route('admin.finance.cod-settlements') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.cod-settlements') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">COD Settlements</a>
                    <a data-sidebar-link href="{{ route('admin.finance.advances') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.advances') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Advances</a>
                    <a data-sidebar-link href="{{ route('admin.finance.income') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.income') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Income Entries</a>
                    <a data-sidebar-link href="{{ route('admin.finance.expenses') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.expenses') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Expenses</a>
                    <a data-sidebar-link href="{{ route('admin.finance.expense-categories') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.expense-categories') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Expense Categories</a>
                    <a data-sidebar-link href="{{ route('admin.finance.cash-banking') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.cash-banking') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Cash &amp; Banking</a>
                    <a data-sidebar-link href="{{ route('admin.finance.payments.methods') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.payments.methods') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Payment Methods</a>
                    @if(!empty($features['accounting']))
                        <div class="pt-1 mt-1 border-t border-slate-100">
                            <div class="px-2 py-0.5 text-[10px] font-bold uppercase text-slate-400">Accounting Ledger</div>
                            <a data-sidebar-link href="{{ route('admin.finance.accounting') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.accounting') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Accounting Hub</a>
                            <a data-sidebar-link href="{{ route('admin.finance.accounts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.accounts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Chart of Accounts</a>
                            <a data-sidebar-link href="{{ route('admin.finance.journals') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.journals*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Journal Entries</a>
                            <a data-sidebar-link href="{{ route('admin.finance.tax-rules') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.tax-rules') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Tax Rules</a>
                            <a data-sidebar-link href="{{ route('admin.finance.budgets') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.budgets') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Budgets</a>
                            <a data-sidebar-link href="{{ route('admin.finance.statements') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.finance.statements') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Financial Statements</a>
                        </div>
                    @endif
                </div>
            </details>
        </div>

        {{-- 16. Staff & HR --}}
        <div data-sidebar-hub data-sidebar-label="16. Staff HR স্টাফ এইচআর staff directory recruitment roles permissions attendance leaves shifts payroll commissions performance documents reports"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.hr*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.hr*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>16. Staff &amp; HR · স্টাফ</span>
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.hr.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">HR Overview</a>
                    <a data-sidebar-link href="{{ route('admin.hr.staff') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.staff*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Staff Directory</a>
                    <a data-sidebar-link href="{{ route('admin.hr.recruitment') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.recruitment') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Recruitment</a>
                    <a data-sidebar-link href="{{ route('admin.hr.roles') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.roles*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Roles &amp; Permissions</a>
                    <a data-sidebar-link href="{{ route('admin.hr.attendance') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.attendance') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Attendance</a>
                    <a data-sidebar-link href="{{ route('admin.hr.leaves') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.leaves') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Leave Requests</a>
                    <a data-sidebar-link href="{{ route('admin.hr.shifts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.shifts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Shift Roster</a>
                    <a data-sidebar-link href="{{ route('admin.hr.payroll') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.payroll') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Payroll</a>
                    <a data-sidebar-link href="{{ route('admin.hr.commissions') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.commissions') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Commissions</a>
                    <a data-sidebar-link href="{{ route('admin.hr.performance') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.performance') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Performance</a>
                    <a data-sidebar-link href="{{ route('admin.hr.documents') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.documents') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">HR Documents</a>
                    <a data-sidebar-link href="{{ route('admin.hr.reports') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.hr.reports') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">HR Reports</a>
                </div>
            </details>
        </div>

        {{-- 17. Operations & Notifications + Media Gallery --}}
        <div data-sidebar-hub data-sidebar-label="17. Operations Notifications Media অপারেশনস নোটিফিকেশন গ্যালারি tasks approvals tickets audit logs templates alerts media gallery"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.operations*', 'admin.notifications*', 'admin.media*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.operations*', 'admin.notifications*', 'admin.media*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>17. Operations &amp; Media</span>
                    @if($unreadNotificationsCount > 0)
                        <span class="px-1.5 py-0.5 rounded-full text-[10px] bg-slate-800 text-white">{{ $unreadNotificationsCount }}</span>
                    @endif
                </summary>
                <div class="p-1.5 space-y-0.5 border-t border-slate-100">
                    <a data-sidebar-link href="{{ route('admin.operations.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.operations.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Operations Hub</a>
                    <a data-sidebar-link href="{{ route('admin.operations.tasks') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.operations.tasks') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Tasks Board</a>
                    <a data-sidebar-link href="{{ route('admin.operations.approvals') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.operations.approvals') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Approvals Queue</a>
                    <a data-sidebar-link href="{{ route('admin.operations.tickets') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.operations.tickets') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Support Tickets</a>
                    <a data-sidebar-link href="{{ route('admin.operations.audit-logs') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.operations.audit-logs') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Audit Logs</a>
                    <a data-sidebar-link href="{{ route('admin.notifications.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.notifications.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Notifications Center</a>
                    <a data-sidebar-link href="{{ route('admin.notifications.templates') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.notifications.templates') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Notification Templates</a>
                    <a data-sidebar-link href="{{ route('admin.notifications.alerts') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.notifications.alerts') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Customer Alerts</a>
                    <a data-sidebar-link href="{{ route('admin.media.index') }}" class="block px-2.5 py-1.5 rounded-lg {{ request()->routeIs('admin.media.*') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Media Gallery</a>
                </div>
            </details>
        </div>

        {{-- 18. API, Integrations & Settings (10 Canonical Settings Submenus + Integrations Group) --}}
        <div data-sidebar-hub data-sidebar-label="18. Settings Integrations API সেটিংস ইন্টিগ্রেশন general website order delivery payment tax business invoice notifications backup recovery security system maintenance connections website connect store sync tracking order security api management docs"
            class="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <details {{ request()->routeIs('admin.settings*', 'admin.integrations*') ? 'open' : '' }}>
                <summary class="flex items-center justify-between px-3 py-2 cursor-pointer font-bold text-slate-800 hover:bg-slate-50 {{ request()->routeIs('admin.settings*', 'admin.integrations*') ? 'bg-[#A085AB]/10 text-[#A085AB]' : '' }}">
                    <span>18. Integrations &amp; Settings</span>
                </summary>
                <div class="p-1.5 space-y-1 border-t border-slate-100">
                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.integrations*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer">API &amp; Integrations</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.integrations.index') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Overview</a>
                            <a data-sidebar-link href="{{ route('admin.integrations.connections') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.connections') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Connections</a>
                            <a data-sidebar-link href="{{ route('admin.integrations.website-connect') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.website-connect') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Website Connect</a>
                            <a data-sidebar-link href="{{ route('admin.integrations.store-sync') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.store-sync') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Store Sync</a>
                            <a data-sidebar-link href="{{ route('admin.integrations.tracking') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.tracking') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Tracking &amp; Pixels</a>
                            <a data-sidebar-link href="{{ route('admin.integrations.order-security') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.order-security') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">Order Security</a>
                            @if(!empty($features['api_webhooks']))
                                <a data-sidebar-link href="{{ route('admin.integrations.api-management') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.api-management') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">API Management</a>
                            @endif
                            <a data-sidebar-link href="{{ route('admin.integrations.api-docs') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.integrations.api-docs') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">API Docs</a>
                        </div>
                    </details>

                    <details data-sidebar-group class="rounded-lg border border-slate-100" {{ request()->routeIs('admin.settings*') ? 'open' : '' }}>
                        <summary class="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500 cursor-pointer">System Settings (10)</summary>
                        <div class="pl-2 space-y-0.5 pb-1">
                            <a data-sidebar-link href="{{ route('admin.settings.general') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.general', 'admin.settings.index') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">1. General &amp; Modules</a>
                            <a data-sidebar-link href="{{ route('admin.settings.website') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.website') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">2. Website Settings</a>
                            <a data-sidebar-link href="{{ route('admin.settings.order') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.order') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">3. Order Settings</a>
                            <a data-sidebar-link href="{{ route('admin.settings.delivery') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.delivery') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">4. Delivery Settings</a>
                            <a data-sidebar-link href="{{ route('admin.settings.payment-tax') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.payment-tax') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">5. Payment &amp; Tax</a>
                            <a data-sidebar-link href="{{ route('admin.settings.business-invoice') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.business-invoice') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">6. Business &amp; Invoice</a>
                            <a data-sidebar-link href="{{ route('admin.settings.notifications') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.notifications') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">7. Notifications</a>
                            <a data-sidebar-link href="{{ route('admin.settings.backup-recovery') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.backup-recovery') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">8. Backup &amp; Recovery</a>
                            <a data-sidebar-link href="{{ route('admin.settings.security') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.security') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">9. Security Settings</a>
                            <a data-sidebar-link href="{{ route('admin.settings.system-maintenance') }}" class="block px-2 py-1 rounded {{ request()->routeIs('admin.settings.system-maintenance') ? 'bg-[#A085AB] text-white font-semibold' : 'text-slate-600 hover:bg-slate-100' }}">10. System &amp; Maintenance</a>
                        </div>
                    </details>
                </div>
            </details>
        </div>
    </nav>
</aside>
