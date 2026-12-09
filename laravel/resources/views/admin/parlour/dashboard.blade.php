@extends('layouts.admin')

@section('title', 'Beauty Parlour Dashboard — ALVINA')
@section('page_title', 'Beauty Parlour Dashboard')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Dashboard</span>@endsection

@section('content')
{{-- F. Quick Action Buttons --}}
<div class="flex flex-wrap items-center justify-between gap-3">
    <div>
        <h2 class="text-lg font-bold text-slate-900">Beauty Parlour Overview</h2>
        <p class="text-xs text-slate-500">Live Beauty Parlour appointments, revenue, artists & inventory alerts (isolated from Dress &amp; Skincare)</p>
    </div>
    <div class="flex flex-wrap items-center gap-2 no-print">
        <a href="{{ route('admin.parlour.bookings', ['tab' => 'new']) }}" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800">+ New Booking</a>
        <a href="{{ route('admin.parlour.bookings', ['tab' => 'walkin']) }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">+ Walk-in Booking</a>
        <a href="{{ route('admin.parlour.customers') }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">Add Customer</a>
        <a href="{{ route('admin.parlour.services', ['tab' => 'add']) }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">Add Service</a>
        <a href="{{ route('admin.parlour.billing', ['tab' => 'pos']) }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">Create Invoice</a>
        <a href="{{ route('admin.parlour.bookings', ['tab' => 'calendar']) }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50">View Calendar</a>
    </div>
</div>

{{-- A. 12 KPI Cards --}}
<div class="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
    @php
        $kpiCards = [
            ['label' => "Today's Appointments", 'val' => number_format($kpis['todays_appointments'])],
            ['label' => 'Upcoming Appointments', 'val' => number_format($kpis['upcoming_appointments'])],
            ['label' => 'Completed Appointments', 'val' => number_format($kpis['completed_appointments'])],
            ['label' => 'Cancelled Appointments', 'val' => number_format($kpis['cancelled_appointments'])],
            ['label' => 'No-Show Appointments', 'val' => number_format($kpis['no_show_appointments'])],
            ['label' => "Today's Revenue", 'val' => '৳' . number_format($kpis['todays_revenue'], 2)],
            ['label' => 'Monthly Revenue', 'val' => '৳' . number_format($kpis['monthly_revenue'], 2)],
            ['label' => 'Pending Payments', 'val' => '৳' . number_format($kpis['pending_payments'], 2)],
            ['label' => 'Active Artists', 'val' => number_format($kpis['active_artists'])],
            ['label' => 'Active Services', 'val' => number_format($kpis['active_services'])],
            ['label' => 'Low Stock Items', 'val' => number_format($kpis['low_stock_items'])],
            ['label' => 'Expiring Products', 'val' => number_format($kpis['expiring_products'])],
        ];
    @endphp
    @foreach($kpiCards as $card)
        <div class="alvina-card p-3.5">
            <div class="text-[11px] font-medium text-slate-500 truncate">{{ $card['label'] }}</div>
            <div class="mt-1 text-lg font-bold text-slate-900 tabular-nums">{{ $card['val'] }}</div>
        </div>
    @endforeach
</div>

{{-- B. Today's Appointment Schedule + E. Alerts --}}
<div class="grid grid-cols-1 xl:grid-cols-3 gap-5">
    <div class="xl:col-span-2 alvina-card p-4">
        <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold text-slate-900">Today's Appointment Schedule</h3>
            <a href="{{ route('admin.parlour.bookings') }}" class="text-xs font-semibold text-slate-600 hover:underline">Manage All Bookings &rarr;</a>
        </div>
        <div class="overflow-x-auto">
            <table class="w-full text-left border-collapse text-xs">
                <thead>
                    <tr class="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                        <th class="py-2 pr-3">ID</th>
                        <th class="py-2 pr-3">Customer</th>
                        <th class="py-2 pr-3">Service</th>
                        <th class="py-2 pr-3">Artist</th>
                        <th class="py-2 pr-3">Time</th>
                        <th class="py-2 pr-3">Status</th>
                        <th class="py-2 pr-3">Payment</th>
                        <th class="py-2 text-right">Actions</th>
                    </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($todaysSchedule as $bk)
                        <tr>
                            <td class="py-2.5 pr-3 font-mono font-semibold tabular-nums">{{ $bk->booking_code }}</td>
                            <td class="py-2.5 pr-3 font-medium">{{ $bk->customer_name }}<div class="text-[10px] text-slate-400">{{ $bk->customer_phone }}</div></td>
                            <td class="py-2.5 pr-3">{{ $bk->service_name }}</td>
                            <td class="py-2.5 pr-3">{{ $bk->specialist_name ?: 'Any Artist' }}</td>
                            <td class="py-2.5 pr-3 tabular-nums">{{ $bk->time_slot }} ({{ $bk->total_duration_minutes }}m)</td>
                            <td class="py-2.5 pr-3 font-semibold">{{ $bk->status }}</td>
                            <td class="py-2.5 pr-3">{{ $bk->payment_status }}</td>
                            <td class="py-2.5 text-right whitespace-nowrap space-x-1">
                                <a href="{{ route('admin.parlour.bookings', ['q' => $bk->booking_code]) }}" class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50">View</a>
                                @if(in_array($bk->status, ['Pending', 'Requested']))
                                    <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">
                                        @csrf @method('PATCH')
                                        <input type="hidden" name="action" value="confirm">
                                        <button type="submit" class="px-2 py-1 rounded bg-slate-900 text-white font-semibold">Confirm</button>
                                    </form>
                                @elseif($bk->status === 'Confirmed')
                                    <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">
                                        @csrf @method('PATCH')
                                        <input type="hidden" name="action" value="checkin">
                                        <button type="submit" class="px-2 py-1 rounded bg-slate-900 text-white font-semibold">Check In</button>
                                    </form>
                                @elseif($bk->status === 'Checked In')
                                    <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">
                                        @csrf @method('PATCH')
                                        <input type="hidden" name="action" value="start_service">
                                        <button type="submit" class="px-2 py-1 rounded bg-slate-900 text-white font-semibold">Start Service</button>
                                    </form>
                                @elseif(in_array($bk->status, ['In Service', 'In Progress']))
                                    <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">
                                        @csrf @method('PATCH')
                                        <input type="hidden" name="action" value="complete">
                                        <button type="submit" class="px-2 py-1 rounded bg-emerald-700 text-white font-semibold">Complete</button>
                                    </form>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="8" class="py-6 text-center text-slate-400">No appointments scheduled for today yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

    {{-- E. Alerts and Notifications --}}
    <div class="alvina-card p-4 space-y-3">
        <h3 class="text-sm font-bold text-slate-900">Operational Alerts</h3>
        <div class="space-y-2 text-xs">
            <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span>Pending Confirmations</span>
                <span class="font-bold tabular-nums">{{ $alerts['pending_confirmations'] }}</span>
            </div>
            <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span>Today's Cancellations</span>
                <span class="font-bold tabular-nums">{{ $alerts['cancelled_today'] }}</span>
            </div>
            <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span>Pending Invoice Dues</span>
                <span class="font-bold tabular-nums">{{ $alerts['pending_invoices']->count() }}</span>
            </div>
            <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between">
                <span>Equipment Maintenance Alerts</span>
                <span class="font-bold tabular-nums">{{ $alerts['maintenance_due']->count() }}</span>
            </div>
            @foreach($alerts['low_stock_items'] as $ls)
                <div class="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900">
                    Low Stock: <strong>{{ $ls->name }}</strong> ({{ $ls->stock_qty }} {{ $ls->unit_label }})
                </div>
            @endforeach
            @foreach($alerts['expiring_items'] as $ex)
                <div class="p-2 rounded-lg bg-red-50 border border-red-200 text-red-900">
                    Expiring Soon: <strong>{{ $ex->name }}</strong> ({{ $ex->expiry_date?->toDateString() }})
                </div>
            @endforeach
        </div>
    </div>
</div>

{{-- C. Upcoming Bookings + D. Charts & Analytics --}}
<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
    <div class="alvina-card p-4">
        <div class="flex items-center justify-between mb-3">
            <h3 class="text-sm font-bold text-slate-900">Upcoming 7-Day Bookings ({{ $upcoming7Days->count() }})</h3>
            <span class="text-xs text-slate-500">Tomorrow: {{ $tomorrowBookings->count() }}</span>
        </div>
        <div class="space-y-2 max-h-72 overflow-y-auto custom-scrollbar">
            @forelse($upcoming7Days as $up)
                <div class="p-2.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                        <div class="font-semibold">{{ $up->customer_name }} — {{ $up->service_name }}</div>
                        <div class="text-slate-500 tabular-nums">{{ $up->booking_date?->toDateString() }} at {{ $up->time_slot }} · {{ $up->specialist_name ?: 'Unassigned' }}</div>
                    </div>
                    <span class="font-semibold text-slate-700">{{ $up->status }}</span>
                </div>
            @empty
                <div class="text-xs text-slate-400 py-4 text-center">No upcoming bookings in the next 7 days.</div>
            @endforelse
        </div>
    </div>

    <div class="alvina-card p-4 space-y-4">
        <h3 class="text-sm font-bold text-slate-900">Service &amp; Artist Analytics</h3>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
                <div class="font-semibold text-slate-600 mb-2">Most Popular Services</div>
                <div class="space-y-1.5">
                    @forelse($popularServices as $ps)
                        <div class="flex items-center justify-between border-b border-slate-100 pb-1">
                            <span class="truncate pr-2">{{ $ps->service_name }}</span>
                            <span class="font-bold tabular-nums">{{ $ps->bookings_count }} (৳{{ number_format($ps->revenue, 0) }})</span>
                        </div>
                    @empty
                        <div class="text-slate-400">No service booking records yet.</div>
                    @endforelse
                </div>
            </div>
            <div>
                <div class="font-semibold text-slate-600 mb-2">Artist Performance</div>
                <div class="space-y-1.5">
                    @forelse($artistPerformance as $ap)
                        <div class="flex items-center justify-between border-b border-slate-100 pb-1">
                            <span class="truncate pr-2">{{ $ap->specialist_name }}</span>
                            <span class="font-bold tabular-nums">{{ $ap->total_jobs }} jobs · ৳{{ number_format($ap->revenue, 0) }}</span>
                        </div>
                    @empty
                        <div class="text-slate-400">No artist bookings recorded yet.</div>
                    @endforelse
                </div>
            </div>
        </div>
        <div class="grid grid-cols-2 gap-4 pt-2 border-t border-slate-200 text-xs">
            <div>
                <div class="font-semibold text-slate-600 mb-1">Booking Status Breakdown</div>
                @foreach($statusDistribution as $sd)
                    <div class="flex justify-between tabular-nums"><span>{{ $sd->status }}</span><span class="font-semibold">{{ $sd->total }}</span></div>
                @endforeach
            </div>
            <div>
                <div class="font-semibold text-slate-600 mb-1">Payment Status Breakdown</div>
                @foreach($paymentDistribution as $pd)
                    <div class="flex justify-between tabular-nums"><span>{{ $pd->payment_status }}</span><span class="font-semibold">{{ $pd->total }} (৳{{ number_format($pd->collected, 0) }})</span></div>
                @endforeach
            </div>
        </div>
    </div>
</div>
@endsection
