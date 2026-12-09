@extends('layouts.admin')

@section('title', 'Packages — Beauty Parlour')
@section('page_title', 'Beauty Parlour Packages & Memberships')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Packages</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach([
        'packages' => 'Packages List',
        'create' => 'Create Package',
        'customer_packages' => 'Customer Packages',
        'memberships' => 'Memberships',
        'gift_cards' => 'Gift Cards',
        'promos' => 'Promo Codes',
    ] as $k => $lbl)
        <a href="{{ route('admin.parlour.packages', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'packages') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'packages') === 'create')
    <div class="alvina-card p-5 max-w-3xl">
        <h3 class="text-sm font-bold mb-3">Create Multi-Session Beauty Package</h3>
        <form method="POST" action="{{ route('admin.parlour.packages.store') }}" class="space-y-3 text-xs">
            @csrf
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                    <label class="block font-semibold mb-1">Package Name *</label>
                    <input type="text" name="name_en" required placeholder="e.g. Bridal Radiance 5-Session" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Package Code (optional)</label>
                    <input type="text" name="package_code" placeholder="Auto-generated if empty" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Regular Price (৳) *</label>
                    <input type="number" name="price" step="0.01" min="0" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Discount / Offer Price (৳)</label>
                    <input type="number" name="discount_price" step="0.01" min="0" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Total Sessions *</label>
                    <input type="number" name="total_sessions" min="1" value="5" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Validity (Days) *</label>
                    <input type="number" name="validity_days" min="1" value="90" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
            </div>
            <div>
                <label class="block font-semibold mb-1">Included Services</label>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-2 max-h-44 overflow-y-auto border border-slate-200 rounded-lg p-2.5">
                    @foreach($services as $srv)
                        <label class="flex items-center gap-2 text-xs">
                            <input type="checkbox" name="service_ids[]" value="{{ $srv->id }}">
                            <span>{{ $srv->name_en }}</span>
                        </label>
                    @endforeach
                </div>
            </div>
            <div>
                <label class="block font-semibold mb-1">Description &amp; Terms</label>
                <textarea name="description_en" rows="2" class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
            </div>
            <button type="submit" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Package</button>
        </form>
    </div>

@elseif(($tab ?? 'packages') === 'customer_packages')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Sell Package to Customer</h3>
            <form method="POST" action="{{ route('admin.parlour.customer_packages.store') }}" class="space-y-3 text-xs">
                @csrf
                <div>
                    <label class="block font-semibold mb-1">Select Package *</label>
                    <select name="parlour_package_id" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        <option value="">Choose Package</option>
                        @foreach($packages as $p)
                            <option value="{{ $p->id }}">{{ $p->name_en }} ({{ $p->total_sessions ?? 1 }} sessions · ৳{{ number_format((float)($p->discount_price ?: $p->price), 0) }})</option>
                        @endforeach
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-1">Existing CRM Customer</label>
                    <select name="customer_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        <option value="">-- Or enter walk-in details below --</option>
                        @foreach($customers as $c)
                            <option value="{{ $c->id }}">{{ $c->name }} ({{ $c->phone }})</option>
                        @endforeach
                    </select>
                </div>
                <input type="text" name="customer_name" placeholder="Customer Name (if not selected above)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" placeholder="Phone Number" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Issue Customer Package</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Active &amp; Historical Customer Packages</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Customer</th><th>Package</th><th>Sessions (Used/Left)</th><th>Expires</th><th>Status</th><th class="text-right">Action</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($customerPackages as $cp)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $cp->record_code }}</td>
                            <td class="py-2">{{ $cp->customer_name }}<div class="text-[11px] text-slate-500">{{ $cp->customer_phone }}</div></td>
                            <td class="py-2 font-semibold">{{ $cp->package_name }}</td>
                            <td class="py-2 tabular-nums">{{ $cp->used_sessions }} / <span class="font-bold text-emerald-700">{{ $cp->remaining_sessions }} left</span> (of {{ $cp->total_sessions }})</td>
                            <td class="py-2 tabular-nums">{{ $cp->expires_at?->toDateString() ?: 'No Expiry' }}</td>
                            <td class="py-2 font-semibold">{{ $cp->status }}</td>
                            <td class="py-2 text-right">
                                @if($cp->status === 'Active' && $cp->remaining_sessions > 0)
                                    <form method="POST" action="{{ route('admin.parlour.customer_packages.redeem', $cp) }}" class="inline">
                                        @csrf
                                        <button type="submit" class="px-2.5 py-1 rounded bg-slate-900 text-white font-semibold">Redeem 1 Session</button>
                                    </form>
                                @else
                                    <span class="text-slate-400">—</span>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="7" class="py-6 text-center text-slate-400">No customer packages issued yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'packages') === 'memberships')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Enroll VIP / Salon Membership</h3>
            <form method="POST" action="{{ route('admin.parlour.memberships.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" required placeholder="Phone *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="tier_name" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Silver">Silver Membership</option>
                    <option value="Gold">Gold Membership</option>
                    <option value="Platinum">Platinum VIP</option>
                    <option value="Bridal VIP">Bridal VIP</option>
                </select>
                <div class="grid grid-cols-2 gap-2">
                    <input type="number" name="fee" step="0.01" min="0" required placeholder="Fee (৳)" class="rounded-lg border border-slate-200 px-3 py-2">
                    <input type="number" name="discount_percent" step="0.1" min="0" max="100" required placeholder="Discount %" class="rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block text-slate-500 mb-1">Valid Until</label>
                    <input type="date" name="end_date" value="{{ now()->addYear()->toDateString() }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Activate Membership</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4 overflow-x-auto">
            <h3 class="text-sm font-bold mb-3">Active Memberships</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Member</th><th>Tier</th><th>Discount</th><th>Valid Window</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($memberships as $m)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $m->membership_code }}</td>
                            <td class="py-2">{{ $m->customer_name }}<div class="text-[11px] text-slate-500">{{ $m->customer_phone }}</div></td>
                            <td class="py-2 font-semibold">{{ $m->tier_name }}</td>
                            <td class="py-2 tabular-nums">{{ $m->discount_percent }}%</td>
                            <td class="py-2 tabular-nums">{{ $m->start_date?->toDateString() }} &rarr; {{ $m->end_date?->toDateString() ?: 'Open' }}</td>
                            <td class="py-2 font-semibold">{{ $m->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No salon memberships enrolled yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'packages') === 'gift_cards')
    <div class="alvina-card p-4 space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Shared ALVINA Gift Cards (Redeemable in Beauty Parlour Billing)</h3>
            <a href="{{ route('admin.parlour.billing', ['tab' => 'pos']) }}" class="text-xs font-semibold text-slate-700 hover:underline">Open POS Billing &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Initial Value</th><th>Remaining Balance</th><th>Recipient</th><th>Status</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($giftCards as $gc)
                    <tr>
                        <td class="py-2 font-mono font-bold">{{ $gc->code }}</td>
                        <td class="py-2 tabular-nums">৳{{ number_format((float)($gc->initial_amount ?? $gc->amount ?? 0), 0) }}</td>
                        <td class="py-2 tabular-nums font-bold">৳{{ number_format((float)($gc->balance ?? 0), 0) }}</td>
                        <td class="py-2">{{ $gc->recipient_name ?: ($gc->recipient_phone ?: 'Bearer') }}</td>
                        <td class="py-2 font-semibold">{{ $gc->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="py-6 text-center text-slate-400">No gift cards issued yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@elseif(($tab ?? 'packages') === 'promos')
    <div class="alvina-card p-4 space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Beauty Parlour &amp; Shared Promo Coupons</h3>
            <a href="{{ route('admin.marketing.index') }}" class="text-xs font-semibold text-slate-700 hover:underline">Manage Coupons in Marketing &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Division</th><th>Discount</th><th>Used</th><th>Status</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($coupons as $cp)
                    <tr>
                        <td class="py-2 font-mono font-bold">{{ $cp->code }}</td>
                        <td class="py-2">{{ $cp->division }}</td>
                        <td class="py-2 tabular-nums">{{ $cp->discount_type === 'percentage' ? $cp->discount_value.'%' : '৳'.$cp->discount_value }}</td>
                        <td class="py-2 tabular-nums">{{ $cp->used_count ?? 0 }}</td>
                        <td class="py-2 font-semibold">{{ $cp->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="py-6 text-center text-slate-400">No active promo codes found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@else
    <div class="alvina-card p-4 overflow-x-auto space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Beauty Parlour Service Packages</h3>
            <a href="{{ route('admin.parlour.packages', ['tab' => 'create']) }}" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold">+ Create Package</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Package Name</th><th>Sessions</th><th>Validity</th><th>Regular</th><th>Offer Price</th><th>Sold</th><th class="text-right">Action</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($packages as $pkg)
                    <tr>
                        <td class="py-2 font-mono">{{ $pkg->package_code ?: ('PKG-'.$pkg->id) }}</td>
                        <td class="py-2 font-semibold">{{ $pkg->name_en }}</td>
                        <td class="py-2 tabular-nums">{{ $pkg->total_sessions ?? 1 }}</td>
                        <td class="py-2 tabular-nums">{{ $pkg->validity_days ?? 90 }} days</td>
                        <td class="py-2 tabular-nums">৳{{ number_format((float)$pkg->price, 0) }}</td>
                        <td class="py-2 tabular-nums font-bold">৳{{ number_format((float)($pkg->discount_price ?: $pkg->price), 0) }}</td>
                        <td class="py-2 tabular-nums">{{ $pkg->sold_count ?? 0 }}</td>
                        <td class="py-2 text-right">
                            <form method="POST" action="{{ route('admin.parlour.packages.destroy', $pkg) }}" class="inline">
                                @csrf @method('DELETE')
                                <button type="submit" class="px-2 py-1 rounded border border-red-200 text-red-700">Archive</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="8" class="py-6 text-center text-slate-400">No beauty packages created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div>{{ $packages->links() }}</div>
    </div>
@endif
@endsection
