@php
    $businessMeta = $business ?? (\App\Models\SystemSetting::where('key', 'business_invoice_settings')->value('value')
        ?? (\App\Models\SystemSetting::where('key', 'business_settings')->value('value') ?? []));
    $paymentMeta = \App\Models\SystemSetting::where('key', 'payment_tax_settings')->value('value') ?? [];
    $brandPhone = $brandPhone ?? ($businessMeta['phone'] ?? '01956591199');
    $brandAddress = $brandAddress ?? ($businessMeta['address'] ?? 'Mohammadpur, Adabor, Dhaka-1207');
    $bkashNumber = $bkashNumber ?? ($paymentMeta['bkash_number'] ?? $businessMeta['bkash_number'] ?? '01956-591199');
    $nagadNumber = $nagadNumber ?? ($paymentMeta['nagad_number'] ?? $businessMeta['nagad_number'] ?? '01956-591199');
    $rocketNumber = $rocketNumber ?? ($paymentMeta['rocket_number'] ?? $businessMeta['rocket_number'] ?? '');
    $supportEmail = $supportEmail ?? ($businessMeta['email'] ?? '');
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', "ALVINA — Women's Boutique, Skincare & Beauty Parlour")</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @livewireStyles
</head>
<body class="bg-white text-slate-900 antialiased min-h-screen flex flex-col">
    <header class="border-b border-slate-200 bg-white sticky top-0 z-40 no-print">
        <div class="bg-[#A085AB] text-white text-xs py-1.5 px-4 text-center">
            Dhaka ৳80 &middot; Sub-Dhaka ৳100 &middot; Outside Dhaka ৳150 &middot; Processing 6–7 Days
        </div>
        <div class="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <a href="{{ route('storefront.home') }}" class="text-xl font-bold tracking-wider text-slate-900">ALVINA</a>
            <nav class="hidden md:flex items-center gap-5 text-sm font-medium text-slate-700">
                <a href="{{ route('storefront.home') }}" class="hover:text-[#A085AB]">Home</a>
                <a href="{{ route('storefront.dress') }}" class="hover:text-[#A085AB]">Dress</a>
                <a href="{{ route('storefront.skincare') }}" class="hover:text-[#A085AB]">Skincare</a>
                <a href="{{ route('storefront.parlour') }}" class="hover:text-[#A085AB]">Beauty Parlour</a>
                <a href="{{ route('storefront.lookbook') }}" class="hover:text-[#A085AB]">Shop the Look</a>
                <a href="{{ route('storefront.track') }}" class="hover:text-[#A085AB]">Track Order</a>
                <a href="{{ route('storefront.contact') }}" class="hover:text-[#A085AB]">Contact</a>
            </nav>
            <div class="flex items-center gap-2.5 text-sm">
                <form action="{{ route('storefront.search') }}" method="GET" class="hidden sm:flex items-center">
                    <input type="text" name="q" value="{{ request('q') }}" placeholder="Search..." class="w-36 lg:w-44 border border-slate-200 rounded-l-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#A085AB]">
                    <button type="submit" class="px-2.5 py-1.5 rounded-r-lg border border-l-0 border-slate-200 text-xs text-slate-600 hover:bg-slate-50">Go</button>
                </form>
                <a href="{{ route('storefront.cart') }}" class="px-3 py-1.5 rounded-lg border border-slate-200 hover:border-[#A085AB] text-xs font-medium">
                    Bag ({{ count(session('alvina_cart', [])) }})
                </a>
                @auth('customer')
                    <a href="{{ route('customer.account') }}" class="btn-alvina px-3.5 py-1.5 rounded-lg text-xs font-semibold">Account</a>
                @else
                    <a href="{{ route('customer.login') }}" class="btn-alvina px-3.5 py-1.5 rounded-lg text-xs font-semibold">Sign In</a>
                @endauth
            </div>
        </div>
    </header>

    <main class="flex-1">
        @if(session('success'))
            <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
                <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">{{ session('success') }}</div>
            </div>
        @endif
        @if($errors->any())
            <div class="max-w-7xl mx-auto px-4 sm:px-6 pt-4">
                <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">{{ $errors->first() }}</div>
            </div>
        @endif
        @yield('content')
    </main>

    <footer class="border-t border-slate-200 bg-slate-50 mt-16 no-print">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 md:grid-cols-4 gap-8 text-sm text-slate-600">
            <div>
                <h4 class="font-bold text-slate-900 text-base mb-2">ALVINA</h4>
                <p>{{ $brandAddress }}</p>
                <p class="mt-1">Phone: {{ $brandPhone }}</p>
                @if($supportEmail !== '')
                    <p class="mt-1">Email: {{ $supportEmail }}</p>
                @endif
            </div>
            <div>
                <h4 class="font-semibold text-slate-900 mb-2">Divisions</h4>
                <ul class="space-y-1">
                    <li><a href="{{ route('storefront.dress') }}" class="hover:text-[#A085AB]">Dress Collection</a></li>
                    <li><a href="{{ route('storefront.skincare') }}" class="hover:text-[#A085AB]">Skincare</a></li>
                    <li><a href="{{ route('storefront.parlour') }}" class="hover:text-[#A085AB]">Beauty Parlour</a></li>
                    <li><a href="{{ route('storefront.lookbook') }}" class="hover:text-[#A085AB]">Shop the Look</a></li>
                </ul>
            </div>
            <div>
                <h4 class="font-semibold text-slate-900 mb-2">Payments &amp; Delivery</h4>
                <p>bKash: {{ $bkashNumber }} &middot; Nagad: {{ $nagadNumber }}</p>
                @if($rocketNumber !== '')
                    <p class="mt-1">Rocket: {{ $rocketNumber }}</p>
                @endif
                <p class="mt-1">Dhaka ৳80 &middot; Sub-Dhaka ৳100 &middot; Outside Dhaka ৳150</p>
                <p class="mt-1 text-xs text-slate-500">100 Loyalty Points = ৳50 Reward</p>
            </div>
            <div>
                <h4 class="font-semibold text-slate-900 mb-2">Newsletter</h4>
                <form method="POST" action="{{ route('storefront.newsletter.subscribe') }}" class="space-y-2">
                    @csrf
                    <input type="email" name="email" required placeholder="Your email address" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white focus:outline-none focus:border-[#A085AB]">
                    <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Subscribe</button>
                </form>
                <div class="mt-3 flex gap-3 text-xs">
                    <a href="{{ route('storefront.page', 'about') }}" class="hover:text-[#A085AB]">About</a>
                    <a href="{{ route('storefront.page', 'faq') }}" class="hover:text-[#A085AB]">FAQ</a>
                    <a href="{{ route('storefront.page', 'privacy-policy') }}" class="hover:text-[#A085AB]">Privacy</a>
                    <a href="{{ route('storefront.contact') }}" class="hover:text-[#A085AB]">Contact</a>
                </div>
            </div>
        </div>
    </footer>
    @livewireScripts
</body>
</html>
