@php
    $features = $features ?? app(\App\Services\FeatureFlagService::class)->all();
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'ALVINA Admin Dashboard')</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @livewireStyles
</head>
<body class="bg-slate-50 text-slate-900 antialiased min-h-screen flex">
    @include('admin.partials.sidebar', ['features' => $features])

    <div class="flex-1 flex flex-col min-w-0">
        <header class="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4 no-print sticky top-0 z-20">
            <div class="min-w-0">
                <div class="text-[11px] font-medium text-slate-400 truncate">
                    <a href="{{ route('admin.dashboard') }}" class="hover:text-[#A085AB]">ALVINA ERP</a>
                    @hasSection('breadcrumbs')
                        <span> / </span>@yield('breadcrumbs')
                    @endif
                </div>
                <h1 class="text-base font-semibold text-slate-900 truncate">@yield('page_title', 'Dashboard')</h1>
            </div>
            <div class="flex items-center gap-3 text-sm shrink-0">
                <a href="{{ route('admin.notifications.index') }}" class="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:border-[#A085AB] hover:text-[#A085AB]">
                    Notifications
                </a>
                <a href="{{ route('admin.media.index') }}" class="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:border-[#A085AB] hover:text-[#A085AB]">
                    Media Gallery
                </a>
                <span class="text-xs font-medium text-slate-600 px-2 py-1 rounded bg-slate-100">
                    {{ auth()->user()?->name ?? 'Administrator' }} ({{ auth()->user()?->role ?? 'Admin' }})
                </span>
                <form method="POST" action="{{ route('admin.logout') }}">
                    @csrf
                    <button type="submit" class="text-xs text-slate-600 hover:text-red-600 font-semibold">Sign Out</button>
                </form>
            </div>
        </header>

        <main class="p-6 flex-1 space-y-6">
            @if(session('success'))
                <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 no-print">{{ session('success') }}</div>
            @endif
            @if(session('warning'))
                <div class="p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800 no-print">{{ session('warning') }}</div>
            @endif
            @if($errors->any())
                <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 no-print">{{ $errors->first() }}</div>
            @endif
            @yield('content')
        </main>
    </div>

    <livewire:media-gallery-modal />
    @livewireScripts
    <script>
        window.alvinaOpenGallery = function (targetField) {
            if (window.Livewire) {
                window.Livewire.dispatch('open-media-gallery', { targetField: targetField });
            }
        };

        window.alvinaClearGalleryField = function (targetField) {
            var input = document.getElementById(targetField);
            var previewWrap = document.getElementById(targetField + '_preview_wrap');
            var previewImg = document.getElementById(targetField + '_preview_img');
            if (input) input.value = '';
            if (previewImg) previewImg.src = '';
            if (previewWrap) previewWrap.classList.add('hidden');
        };

        window.addEventListener('media-selected', function (event) {
            var detail = event.detail || {};
            if (!detail.targetField) return;
            var input = document.getElementById(detail.targetField);
            var previewWrap = document.getElementById(detail.targetField + '_preview_wrap');
            var previewImg = document.getElementById(detail.targetField + '_preview_img');
            if (input) {
                input.value = detail.url || '';
                input.dispatchEvent(new Event('input', { bubbles: true }));
            }
            if (previewImg && detail.url) {
                previewImg.src = detail.url;
            }
            if (previewWrap && detail.url) {
                previewWrap.classList.remove('hidden');
            }
        });
    </script>
</body>
</html>
