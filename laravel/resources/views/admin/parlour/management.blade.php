@extends('layouts.admin')

@section('title', 'Management — Beauty Parlour')
@section('page_title', 'Beauty Parlour Management')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Management</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach([
        'gallery' => 'Gallery (Consent-Controlled)',
        'reports' => 'Reports & Exports',
        'settings' => 'Beauty Parlour Settings',
    ] as $k => $lbl)
        <a href="{{ route('admin.parlour.management', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'gallery') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'gallery') === 'reports')
    <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Monthly Beauty Revenue</div><div class="text-2xl font-bold tabular-nums mt-1">৳{{ number_format((float)($kpis['monthly_revenue'] ?? 0), 0) }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Completed Appointments</div><div class="text-2xl font-bold tabular-nums mt-1">{{ $kpis['completed_appointments'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Pending Invoice Dues</div><div class="text-2xl font-bold tabular-nums mt-1 text-amber-700">৳{{ number_format((float)($kpis['pending_payments'] ?? 0), 0) }}</div></div>
        <div class="alvina-card p-4"><div class="text-[11px] uppercase text-slate-500">Open Cleaning / Facility Alerts</div><div class="text-2xl font-bold tabular-nums mt-1">{{ $facilityOverview['pending_cleaning_tasks'] ?? 0 }}</div></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div class="alvina-card p-4 space-y-3">
            <div class="flex items-center justify-between">
                <h3 class="text-sm font-bold">Revenue by Payment Method (Beauty Parlour Only)</h3>
                <div class="flex gap-2">
                    <a href="{{ route('admin.parlour.bookings.export') }}" class="px-2.5 py-1 rounded border border-slate-200 text-xs font-semibold">Export Bookings CSV</a>
                    <button type="button" onclick="window.print()" class="px-2.5 py-1 rounded bg-slate-900 text-white text-xs font-semibold">Print Report</button>
                </div>
            </div>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Method</th><th class="text-right">Collected</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($revenueByMethod as $rm)
                        <tr>
                            <td class="py-2 font-semibold">{{ $rm->payment_method }}</td>
                            <td class="py-2 text-right tabular-nums font-bold">৳{{ number_format((float)$rm->total, 2) }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="2" class="py-6 text-center text-slate-400">No Beauty Parlour financial transactions recorded yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="alvina-card p-4 space-y-2 text-xs">
            <h3 class="text-sm font-bold">Inventory &amp; Hygiene Compliance Snapshot</h3>
            <div class="flex justify-between py-1.5 border-b border-slate-100"><span>Active Beauty Products</span><span class="font-bold tabular-nums">{{ $inventorySummary['total_products'] ?? 0 }}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100"><span>Low Stock Alerts</span><span class="font-bold tabular-nums text-amber-700">{{ $inventorySummary['low_stock_count'] ?? 0 }}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100"><span>Expiring Products (30d)</span><span class="font-bold tabular-nums text-red-700">{{ $inventorySummary['expiring_soon_count'] ?? 0 }}</span></div>
            <div class="flex justify-between py-1.5 border-b border-slate-100"><span>Equipment Operational Issues</span><span class="font-bold tabular-nums">{{ $facilityOverview['equipment_attention'] ?? 0 }}</span></div>
            <div class="flex justify-between py-1.5"><span>Open Safety Incidents</span><span class="font-bold tabular-nums">{{ $facilityOverview['open_incidents'] ?? 0 }}</span></div>
        </div>
    </div>

@elseif(($tab ?? 'gallery') === 'settings')
    <div class="alvina-card p-5 space-y-4">
        <h3 class="text-sm font-bold">Beauty Parlour Configuration (In-Parlour Operations Only)</h3>
        <form method="POST" action="{{ route('admin.parlour.settings.save') }}" class="space-y-4 text-xs">
            @csrf
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                    <label class="block font-semibold mb-1">Online Booking Enabled</label>
                    <select name="onlineBookingEnabled" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        <option value="1" @selected(($settings['onlineBookingEnabled'] ?? true) == true)>Enabled</option>
                        <option value="0" @selected(($settings['onlineBookingEnabled'] ?? true) == false)>Disabled</option>
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-1">Slot Interval (Minutes)</label>
                    <input type="number" name="slotIntervalMinutes" min="15" max="120" value="{{ $settings['slotIntervalMinutes'] ?? 30 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Default Service Buffer (Minutes)</label>
                    <input type="number" name="defaultBufferMinutes" min="0" max="60" value="{{ $settings['defaultBufferMinutes'] ?? 15 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Advance Deposit (%)</label>
                    <input type="number" name="depositPercentage" min="0" max="100" value="{{ $settings['depositPercentage'] ?? 25 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Cancellation Window (Hours)</label>
                    <input type="number" name="cancellationHours" min="0" max="168" value="{{ $settings['cancellationHours'] ?? 24 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Service Mode Policy</label>
                    <input type="text" readonly value="In-Parlour Only (Home Service Disabled)" class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-600">
                </div>
            </div>
            <div class="border-t border-slate-200 pt-3">
                <h4 class="font-bold mb-2">Active Parlour Branches</h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    @foreach($branches as $br)
                        <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                            <div><span class="font-semibold">{{ $br->name_en }}</span> <span class="text-slate-500">· {{ $br->address }}</span></div>
                            <span class="font-semibold text-emerald-700">{{ $br->is_active ? 'Active' : 'Paused' }}</span>
                        </div>
                    @endforeach
                </div>
            </div>
            <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Beauty Parlour Settings</button>
        </form>
    </div>

@else
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-1">Add Before &amp; After Transformation</h3>
            <p class="text-[11px] text-slate-500 mb-3">Public website visibility requires signed customer consent.</p>
            <form method="POST" action="{{ route('admin.parlour.gallery.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="text" name="title" required placeholder="Transformation Title *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="category" placeholder="Category (e.g. Bridal, Hair)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="artist_name" placeholder="Artist Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="before_image_url" required placeholder="Before Image URL *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="after_image_url" required placeholder="After Image URL *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="visibility" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Public">Public Portfolio</option>
                    <option value="Private">Private Reference Only</option>
                </select>
                <label class="flex items-center gap-2 font-semibold text-slate-700">
                    <input type="checkbox" name="customer_consent_signed" value="1">
                    Customer Signed Photo Consent
                </label>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Gallery Entry</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Before &amp; After Gallery Portfolio</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                @forelse($gallery as $item)
                    <div class="p-3 rounded-xl border border-slate-200 space-y-2">
                        <div class="flex items-center justify-between">
                            <span class="font-bold">{{ $item->title }}</span>
                            <span class="px-2 py-0.5 rounded font-semibold {{ $item->is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600' }}">
                                {{ $item->is_published ? 'Published' : 'Private (No Public Consent)' }}
                            </span>
                        </div>
                        <div class="text-slate-500">{{ $item->category ?: 'Beauty' }} · Artist: {{ $item->artist_name ?: 'ALVINA Team' }}</div>
                        <div class="grid grid-cols-2 gap-2">
                            <img src="{{ $item->before_image_url }}" alt="Before" class="w-full h-24 object-cover rounded border border-slate-200">
                            <img src="{{ $item->after_image_url }}" alt="After" class="w-full h-24 object-cover rounded border border-slate-200">
                        </div>
                    </div>
                @empty
                    <div class="col-span-2 py-6 text-center text-slate-400">No gallery entries yet.</div>
                @endforelse
            </div>
            <div class="mt-3">{{ $gallery->links() }}</div>
        </div>
    </div>
@endif
@endsection
