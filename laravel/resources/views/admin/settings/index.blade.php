@extends('layouts.admin')
@section('page_title', 'Settings')
@section('breadcrumbs', 'Settings / ' . ucwords(str_replace('_', ' & ', $tab)))

@section('content')
@php
    $gen = $settings['general_settings'] ?? [];
    $web = $settings['website_settings'] ?? [];
    $ord = $settings['order_settings'] ?? [];
    $del = $settings['delivery_settings'] ?? [];
    $pay = $settings['payment_tax_settings'] ?? ($settings['payment_settings'] ?? []);
    $biz = $settings['business_invoice_settings'] ?? ($settings['business_settings'] ?? []);
    $ntf = $settings['notifications_settings'] ?? [];
    $sec = $settings['security_settings'] ?? [];
    $mnt = $settings['maintenance_settings'] ?? [];

    $tabs = [
        'general' => ['label' => 'General & Modules', 'route' => 'admin.settings.general'],
        'website' => ['label' => 'Website & Branding', 'route' => 'admin.settings.website'],
        'order' => ['label' => 'Order Rules', 'route' => 'admin.settings.order'],
        'delivery' => ['label' => 'Delivery Fees', 'route' => 'admin.settings.delivery'],
        'payment_tax' => ['label' => 'Payment & Tax', 'route' => 'admin.settings.payment-tax'],
        'business_invoice' => ['label' => 'Business & Invoice', 'route' => 'admin.settings.business-invoice'],
        'notifications' => ['label' => 'Notifications', 'route' => 'admin.settings.notifications'],
        'backup_recovery' => ['label' => 'Backup & Recovery', 'route' => 'admin.settings.backup-recovery'],
        'security' => ['label' => 'Security & 2FA', 'route' => 'admin.settings.security'],
        'system_maintenance' => ['label' => 'System & Maintenance', 'route' => 'admin.settings.system-maintenance'],
    ];
@endphp

<div class="space-y-6">
    <div class="alvina-card p-2 flex flex-wrap gap-1.5 text-xs">
        @foreach($tabs as $key => $meta)
            <a href="{{ route($meta['route']) }}"
               class="px-3 py-2 rounded-lg font-medium transition {{ $tab === $key ? 'btn-alvina' : 'text-slate-700 hover:bg-slate-100' }}">
                {{ $meta['label'] }}
            </a>
        @endforeach
    </div>

    @if($tab === 'general')
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form method="POST" action="{{ route('admin.settings.save', 'general') }}" class="alvina-card p-6 space-y-4">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">General Localization & Defaults</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Platform Title</label>
                        <input type="text" name="app_name" value="{{ $gen['app_name'] ?? 'ALVINA' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Currency</label>
                        <input type="text" name="currency" value="{{ $gen['currency'] ?? 'BDT (৳)' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Timezone</label>
                        <input type="text" name="timezone" value="{{ $gen['timezone'] ?? 'Asia/Dhaka' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-semibold text-slate-700 mb-1">Default Language</label>
                        <select name="locale" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                            <option value="en" @selected(($gen['locale'] ?? 'en') === 'en')>English + বাংলা Labels</option>
                            <option value="bn" @selected(($gen['locale'] ?? '') === 'bn')>বাংলা</option>
                        </select>
                    </div>
                </div>
                <div class="flex flex-wrap gap-3">
                    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save General Settings</button>
                </div>
            </form>

            <form method="POST" action="{{ route('admin.settings.modules.save') }}" class="alvina-card p-6 space-y-4">
                @csrf
                <div>
                    <h2 class="text-base font-semibold text-slate-900">Optional Modules (OFF by default)</h2>
                    <p class="text-xs text-slate-500">Enable extra enterprise modules whenever your team needs them.</p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    @foreach([
                        'showroom_pos' => 'Showroom POS',
                        'loyalty' => 'Loyalty (100 pts = ৳50)',
                        'referrals' => 'Customer Referrals',
                        'multi_store' => 'Multi-Store Branches',
                        'accounting' => 'Double-Entry Accounting',
                        'purchases_suppliers' => 'Purchases & Suppliers',
                        'api_webhooks' => 'External API & Webhooks',
                    ] as $key => $label)
                        <label class="flex items-center justify-between border border-slate-200 rounded-lg p-3 cursor-pointer hover:bg-slate-50">
                            <span class="font-medium text-slate-800">{{ $label }}</span>
                            <input type="checkbox" name="{{ $key }}" value="1" @checked(!empty($features[$key]))>
                        </label>
                    @endforeach
                </div>
                <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Module Toggles</button>
            </form>
        </div>

    @elseif($tab === 'website')
        <form method="POST" action="{{ route('admin.settings.save', 'website') }}" class="alvina-card p-6 max-w-3xl space-y-5">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Website Branding & Hero Media</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Storefront Title</label>
                    <input type="text" name="site_title" value="{{ $web['site_title'] ?? 'ALVINA' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Announcement Bar</label>
                    <input type="text" name="announcement_text" value="{{ $web['announcement_text'] ?? 'Delivery ৳80 Dhaka • ৳100 Sub-Dhaka • ৳150 Outside | 100 pts = ৳50' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <x-gallery-picker name="website_logo_url" label="Storefront Logo" :value="$web['website_logo_url'] ?? ''" />
                <x-gallery-picker name="hero_banner_url" label="Homepage Hero Banner" :value="$web['hero_banner_url'] ?? ''" />
            </div>
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Website Settings</button>
        </form>

    @elseif($tab === 'order')
        <form method="POST" action="{{ route('admin.settings.save', 'order') }}" class="alvina-card p-6 max-w-3xl space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Order & Checkout Workflow Rules</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Order Number Prefix</label>
                    <input type="text" name="order_prefix" value="{{ $ord['order_prefix'] ?? 'ALV-' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Default Processing Time</label>
                    <input type="text" name="processing_time" value="{{ $ord['processing_time'] ?? '6–7 days' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Exchange Window (Days, blank by default)</label>
                    <input type="text" name="exchange_window_days" value="{{ $ord['exchange_window_days'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Loyalty Rate (100 Points Value ৳)</label>
                    <input type="number" name="loyalty_100_pts_bdt" value="{{ $ord['loyalty_100_pts_bdt'] ?? 50 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <div class="flex flex-wrap gap-4 text-sm">
                <label class="flex items-center gap-2"><input type="checkbox" name="allow_partial_cod" value="1" @checked($ord['allow_partial_cod'] ?? true)> Allow Partial Advance + COD</label>
                <label class="flex items-center gap-2"><input type="checkbox" name="require_phone_verify" value="1" @checked($ord['require_phone_verify'] ?? false)> Require OTP for High-Risk COD</label>
            </div>
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Order Rules</button>
        </form>

    @elseif($tab === 'delivery')
        <form method="POST" action="{{ route('admin.settings.save', 'delivery') }}" class="alvina-card p-6 max-w-3xl space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Delivery Zone Charges & Processing Time</h2>
            <div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Inside Dhaka (৳)</label>
                    <input type="number" name="insideDhakaFee" value="{{ $del['insideDhakaFee'] ?? 80 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Sub-Dhaka (৳)</label>
                    <input type="number" name="subDhakaFee" value="{{ $del['subDhakaFee'] ?? 100 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Outside Dhaka (৳)</label>
                    <input type="number" name="outsideDhakaFee" value="{{ $del['outsideDhakaFee'] ?? 150 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Processing Window</label>
                    <input type="text" name="processingDays" value="{{ $del['processingDays'] ?? '6–7 days' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Delivery Settings</button>
        </form>

    @elseif($tab === 'payment_tax')
        <form method="POST" action="{{ route('admin.settings.save', 'payment_tax') }}" class="alvina-card p-6 max-w-3xl space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Payment Numbers & Tax Rules</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">bKash Number</label>
                    <input type="text" name="bkash_number" value="{{ $pay['bkash_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Nagad Number</label>
                    <input type="text" name="nagad_number" value="{{ $pay['nagad_number'] ?? '01956-591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Rocket Number (blank by default)</label>
                    <input type="text" name="rocket_number" value="{{ $pay['rocket_number'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Default VAT / Tax Rate (%)</label>
                    <input type="number" step="0.01" name="default_tax_pct" value="{{ $pay['default_tax_pct'] ?? 0 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Payment & Tax Settings</button>
        </form>

    @elseif($tab === 'business_invoice')
        <form method="POST" action="{{ route('admin.settings.save', 'business_invoice') }}" class="alvina-card p-6 max-w-3xl space-y-5">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Business Profile & Invoice Template</h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
                    <input type="text" name="business_name" value="{{ $biz['business_name'] ?? 'ALVINA' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                    <input type="text" name="phone" value="{{ $biz['phone'] ?? '01956591199' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Showroom / Office Address</label>
                    <input type="text" name="address" value="{{ $biz['address'] ?? 'Mohammadpur, Adabor, Dhaka-1207' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Business Email (blank by default)</label>
                    <input type="email" name="email" value="{{ $biz['email'] ?? '' }}" placeholder="Blank by default" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <x-gallery-picker name="logo_url" label="Invoice Header Logo" :value="$biz['logo_url'] ?? ''" />
                <x-gallery-picker name="signature_stamp_url" label="Authorized Stamp / Signature" :value="$biz['signature_stamp_url'] ?? ''" />
            </div>
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save Business & Invoice Settings</button>
        </form>

    @elseif($tab === 'notifications')
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form method="POST" action="{{ route('admin.settings.save', 'notifications') }}" class="alvina-card p-6 space-y-4">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">Notification Channels</h2>
                <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="sms_on_order" value="1" @checked($ntf['sms_on_order'] ?? true)> SMS on New Order</label>
                <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="whatsapp_on_dispatch" value="1" @checked($ntf['whatsapp_on_dispatch'] ?? false)> WhatsApp on Courier Dispatch</label>
                <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="email_invoice" value="1" @checked($ntf['email_invoice'] ?? false)> Email Invoice Copy to Customer</label>
                <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Notification Preferences</button>
            </form>

            <form method="POST" action="{{ route('admin.settings.notifications.test') }}" class="alvina-card p-6 space-y-4 h-fit">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">Send Test Notification</h2>
                <select name="channel" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="sms">SMS</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                </select>
                <input type="text" name="target" required placeholder="Recipient phone or email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Send Test</button>
            </form>
        </div>

    @elseif($tab === 'backup_recovery')
        <div class="space-y-6">
            <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div class="alvina-card p-5 space-y-3">
                    <h2 class="text-base font-semibold text-slate-900">Encrypted Backups</h2>
                    <p class="text-xs text-slate-500">AES-256-GCM snapshots. Storage: {{ $storageUsage['formatted'] ?? '0 KB' }}</p>
                    <form method="POST" action="{{ route('admin.settings.backups.create') }}" class="space-y-2">
                        @csrf
                        <input type="text" name="name" placeholder="Backup Label (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Create Encrypted Backup</button>
                    </form>
                    <form method="POST" action="{{ route('admin.settings.backups.sanitized') }}">
                        @csrf
                        <button type="submit" class="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50">Export Sanitized Snapshot</button>
                    </form>
                </div>

                <div class="alvina-card p-5 space-y-3">
                    <h2 class="text-base font-semibold text-slate-900">Verified Restore</h2>
                    <form method="POST" action="{{ route('admin.settings.restore.execute') }}" class="space-y-2">
                        @csrf
                        <select name="backup_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                            <option value="">Select Backup Archive</option>
                            @foreach($backups as $bk)
                                <option value="{{ $bk->backup_id }}">{{ $bk->backup_id }} — {{ $bk->name }}</option>
                            @endforeach
                        </select>
                        <input type="text" name="confirmation" required placeholder="Type RESTORE to confirm" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">
                        <input type="text" name="reason" placeholder="Audit reason" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                        <button type="submit" class="w-full py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold">Execute Verified Restore</button>
                    </form>
                </div>

                <div class="alvina-card p-5 space-y-3 border-rose-200">
                    <h2 class="text-base font-semibold text-rose-700">Founder Danger Zone</h2>
                    <p class="text-xs text-slate-500">Founder-only operations with mandatory confirmation.</p>
                    <form method="POST" action="{{ route('admin.settings.danger-zone.execute') }}" class="space-y-2">
                        @csrf
                        <select name="action" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white">
                            <option value="clear_cache">Clear Config, View & Route Cache</option>
                            <option value="reset_demo_flags">Reset Non-Essential Cache Flags</option>
                        </select>
                        <input type="text" name="confirmation" required placeholder="Type CONFIRM" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">
                        <button type="submit" class="w-full py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold">Execute Founder Action</button>
                    </form>
                </div>
            </div>

            <div class="alvina-card overflow-x-auto">
                <table class="w-full text-sm text-left">
                    <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                        <tr><th class="px-4 py-3">Backup ID</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Created</th><th class="px-4 py-3 text-right">Actions</th></tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                        @forelse($backups as $bk)
                            <tr>
                                <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $bk->backup_id }}</td>
                                <td class="px-4 py-3">{{ $bk->name }}</td>
                                <td class="px-4 py-3">{{ $bk->type }}</td>
                                <td class="px-4 py-3 text-xs text-slate-500">{{ $bk->created_at?->format('d M Y H:i') }}</td>
                                <td class="px-4 py-3 text-right space-x-1">
                                    <form method="POST" action="{{ route('admin.settings.backups.verify', $bk->backup_id) }}" class="inline">
                                        @csrf
                                        <button type="submit" class="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold">Verify</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.settings.backups.pin', $bk->backup_id) }}" class="inline">
                                        @csrf
                                        <button type="submit" class="px-2.5 py-1 rounded border border-slate-300 text-xs font-semibold">{{ $bk->pinned ? 'Unpin' : 'Pin' }}</button>
                                    </form>
                                    <form method="POST" action="{{ route('admin.settings.backups.destroy', $bk->backup_id) }}" class="inline">
                                        @csrf
                                        @method('DELETE')
                                        <button type="submit" class="px-2.5 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                                    </form>
                                </td>
                            </tr>
                        @empty
                            <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No backup archives created yet.</td></tr>
                        @endforelse
                    </tbody>
                </table>
            </div>
        </div>

    @elseif($tab === 'security')
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <form method="POST" action="{{ route('admin.settings.security.credentials') }}" class="alvina-card p-6 space-y-4">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">Change Admin Password</h2>
                <input type="password" name="current_password" required placeholder="Current Password" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="password" name="new_password" required minlength="8" placeholder="New Password" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="password" name="new_password_confirmation" required minlength="8" placeholder="Confirm New Password" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Rotate Password</button>
            </form>

            <form method="POST" action="{{ route('admin.settings.security.2fa') }}" class="alvina-card p-6 space-y-4 h-fit">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">Two-Factor Authentication (2FA)</h2>
                <p class="text-xs text-slate-500">Current status: {{ auth()->user()?->two_factor_enabled ? 'Enabled' : 'Disabled' }}</p>
                <input type="hidden" name="enable" value="{{ auth()->user()?->two_factor_enabled ? '0' : '1' }}">
                <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">
                    {{ auth()->user()?->two_factor_enabled ? 'Disable 2FA' : 'Enable 2FA & Generate Recovery Codes' }}
                </button>
            </form>
        </div>

        <div class="alvina-card overflow-x-auto">
            <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Recent Security Events</div>
            <table class="w-full text-sm text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr><th class="px-4 py-3">Time</th><th class="px-4 py-3">Event</th><th class="px-4 py-3">User</th><th class="px-4 py-3">IP</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($securityEvents as $ev)
                        <tr>
                            <td class="px-4 py-3 text-xs text-slate-500">{{ $ev->occurred_at }}</td>
                            <td class="px-4 py-3 font-medium">{{ $ev->action }}</td>
                            <td class="px-4 py-3">{{ $ev->actor }}</td>
                            <td class="px-4 py-3 font-mono text-xs">{{ $ev->ip_address }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">No security events logged yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

    @elseif($tab === 'system_maintenance')
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div class="alvina-card p-6 space-y-4">
                <h2 class="text-base font-semibold text-slate-900">Maintenance & Cache Controls</h2>
                <div class="flex flex-wrap gap-3">
                    <form method="POST" action="{{ route('admin.settings.system.maintenance') }}">
                        @csrf
                        <input type="hidden" name="action" value="toggle_website">
                        <button type="submit" class="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold">
                            Website Maintenance: {{ !empty($mnt['website_maintenance']) ? 'ON' : 'OFF' }}
                        </button>
                    </form>
                    <form method="POST" action="{{ route('admin.settings.system.maintenance') }}">
                        @csrf
                        <input type="hidden" name="action" value="toggle_admin">
                        <button type="submit" class="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold">
                            Admin Maintenance: {{ !empty($mnt['admin_maintenance']) ? 'ON' : 'OFF' }}
                        </button>
                    </form>
                    <form method="POST" action="{{ route('admin.settings.system.maintenance') }}">
                        @csrf
                        <input type="hidden" name="action" value="clear_cache">
                        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Clear Application Cache</button>
                    </form>
                </div>
                <div class="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-3">
                    <div>PHP Version: <span class="font-mono font-semibold">{{ PHP_VERSION }}</span></div>
                    <div>Laravel Framework: <span class="font-mono font-semibold">{{ app()->version() }}</span></div>
                    <div>Timezone: <span class="font-mono font-semibold">{{ config('app.timezone') }}</span></div>
                </div>
            </div>

            <form method="POST" action="{{ route('admin.settings.integrations.save') }}" class="alvina-card p-6 space-y-4">
                @csrf
                <h2 class="text-base font-semibold text-slate-900">Quick Gateway / Courier Credentials</h2>
                <select name="provider_key" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                    <option value="bd_courier">BD Courier Fraud Check</option>
                    <option value="steadfast">Steadfast Courier</option>
                    <option value="pathao">Pathao Courier</option>
                    <option value="redx">RedX Courier</option>
                    <option value="sms">SMS Gateway</option>
                    <option value="whatsapp">WhatsApp Cloud API</option>
                </select>
                <input type="hidden" name="category" value="courier">
                <input type="text" name="display_name" required placeholder="Provider Label" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="password" name="credentials[api_key]" value="" placeholder="API Key / Bearer Token (blank by default)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="password" name="credentials[secret_key]" value="" placeholder="Secret Key (encrypted AES-256-GCM)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <label class="inline-flex items-center gap-2 text-xs"><input type="checkbox" name="enabled" value="1"> Enable Integration</label>
                <div><button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Integration</button></div>
            </form>
        </div>
    @endif
</div>
@endsection
