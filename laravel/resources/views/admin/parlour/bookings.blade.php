@extends('layouts.admin')

@section('title', 'Bookings — Beauty Parlour')
@section('page_title', 'Beauty Parlour Bookings')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Bookings</span>@endsection

@section('content')
{{-- Internal Sub-navigation Tabs (No nested sidebar menus) --}}
<div class="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
    <div class="flex flex-wrap gap-1.5 text-xs">
        @foreach(['all' => 'Booking List', 'new' => 'New Booking', 'calendar' => 'Calendar & Slots', 'walkin' => 'Walk-in Queue', 'waiting' => 'Waiting List'] as $tKey => $tLabel)
            <a href="{{ route('admin.parlour.bookings', ['tab' => $tKey]) }}"
               class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'all') === $tKey ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
                {{ $tLabel }}
            </a>
        @endforeach
    </div>
    <div class="flex items-center gap-2 text-xs no-print">
        <a href="{{ route('admin.parlour.bookings.export') }}" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50">Export CSV</a>
        <button type="button" onclick="window.print()" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold hover:bg-slate-50">Print</button>
    </div>
</div>

@if(($tab ?? 'all') === 'new')
    {{-- C. New In-Parlour Booking Form --}}
    <div class="alvina-card p-5 max-w-4xl">
        <h3 class="text-sm font-bold text-slate-900 mb-1">Create In-Parlour Appointment</h3>
        <p class="text-xs text-slate-500 mb-4">Appointments are strictly In-Parlour. Artist availability, working hours, buffers &amp; double-booking protection are enforced on save.</p>
        <form method="POST" action="{{ route('admin.parlour.bookings.store') }}" class="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            @csrf
            <input type="hidden" name="service_location" value="in_parlour">
            <label class="space-y-1">
                <span class="font-semibold">Customer (CRM Link)</span>
                <select name="customer_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">-- Walk-in / New Customer --</option>
                    @foreach($customers as $cust)
                        <option value="{{ $cust->id }}">{{ $cust->name }} ({{ $cust->phone }})</option>
                    @endforeach
                </select>
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Customer Name *</span>
                <input type="text" name="customer_name" required class="w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="Full Name">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Mobile Number *</span>
                <input type="text" name="customer_phone" required class="w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="017XXXXXXXX">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Email (Optional)</span>
                <input type="email" name="customer_email" class="w-full rounded-lg border border-slate-200 px-3 py-2">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Service Selection *</span>
                <select name="parlour_service_id" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Select service...</option>
                    @foreach($services as $srv)
                        <option value="{{ $srv->id }}">{{ $srv->name_en }} (৳{{ number_format($srv->price, 0) }} · {{ $srv->duration_minutes }}m)</option>
                    @endforeach
                </select>
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Preferred Artist</span>
                <select name="parlour_artist_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Any Available Artist</option>
                    @foreach($artists as $art)
                        <option value="{{ $art->id }}">{{ $art->name_en }} ({{ $art->specialty ?: 'Artist' }})</option>
                    @endforeach
                </select>
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Appointment Date *</span>
                <input type="date" name="booking_date" value="{{ now()->toDateString() }}" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Time Slot (HH:MM) *</span>
                <input type="text" name="time_slot" value="11:00" required class="w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="11:00">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Branch</span>
                <select name="branch_id_ref" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    @foreach($branches as $br)
                        <option value="{{ $br->frontend_id ?: ('branch-' . $br->id) }}">{{ $br->name_en }}</option>
                    @endforeach
                </select>
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Discount (৳)</span>
                <input type="number" step="0.01" min="0" name="discount_amount" value="0" class="w-full rounded-lg border border-slate-200 px-3 py-2">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Advance Paid (৳)</span>
                <input type="number" step="0.01" min="0" name="advance_paid" value="0" class="w-full rounded-lg border border-slate-200 px-3 py-2">
            </label>
            <label class="space-y-1">
                <span class="font-semibold">Booking Source</span>
                <select name="source" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Admin">Admin</option>
                    <option value="Walk-in">Walk-in</option>
                    <option value="Phone">Phone</option>
                    <option value="Website">Website</option>
                </select>
            </label>
            <label class="space-y-1 md:col-span-3">
                <span class="font-semibold">Special Instructions &amp; Internal Staff Note</span>
                <input type="text" name="special_notes" class="w-full rounded-lg border border-slate-200 px-3 py-2" placeholder="Client sensitivity, bridal prep or room notes...">
            </label>
            <div class="md:col-span-3 flex flex-wrap gap-2 pt-2">
                <button type="submit" name="save_mode" value="draft" class="px-4 py-2 rounded-lg border border-slate-300 font-semibold hover:bg-slate-50">Save Booking</button>
                <button type="submit" name="save_mode" value="confirm" class="px-4 py-2 rounded-lg bg-slate-900 text-white font-semibold hover:bg-slate-800">Save &amp; Confirm</button>
                <button type="submit" name="save_mode" value="invoice" class="px-4 py-2 rounded-lg bg-emerald-700 text-white font-semibold hover:bg-emerald-800">Save &amp; Create Invoice</button>
            </div>
        </form>
    </div>

@elseif(($tab ?? 'all') === 'walkin')
    {{-- E. Walk-in Queue --}}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Add Walk-in Customer to Queue</h3>
            <form method="POST" action="{{ route('admin.parlour.walkin.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" required placeholder="Mobile Number" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="parlour_service_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Select Service...</option>
                    @foreach($services as $srv)<option value="{{ $srv->id }}">{{ $srv->name_en }}</option>@endforeach
                </select>
                <select name="parlour_artist_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Assign Artist...</option>
                    @foreach($artists as $art)<option value="{{ $art->id }}">{{ $art->name_en }}</option>@endforeach
                </select>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Issue Queue Ticket</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Live Walk-in Queue</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Queue #</th><th>Customer</th><th>Service</th><th>Artist</th><th>Status</th><th class="text-right">Action</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($walkinQueue as $wq)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $wq->queue_number }}</td>
                            <td class="py-2">{{ $wq->customer_name }} ({{ $wq->customer_phone }})</td>
                            <td class="py-2">{{ $wq->service_name }}</td>
                            <td class="py-2">{{ $wq->artist_name ?: 'Any' }}</td>
                            <td class="py-2 font-semibold">{{ $wq->status }}</td>
                            <td class="py-2 text-right space-x-1">
                                @if($wq->status === 'Waiting')
                                    <form method="POST" action="{{ route('admin.parlour.walkin.advance', $wq) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="status" value="In Service"><button class="px-2 py-1 rounded bg-slate-900 text-white">Start</button></form>
                                @elseif($wq->status === 'In Service')
                                    <form method="POST" action="{{ route('admin.parlour.walkin.advance', $wq) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="status" value="Completed"><button class="px-2 py-1 rounded bg-emerald-700 text-white">Complete</button></form>
                                @endif
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No walk-in queue tickets active.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'all') === 'waiting')
    {{-- F. Waiting List --}}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Add to Waiting List</h3>
            <form method="POST" action="{{ route('admin.parlour.waiting.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="contact_number" required placeholder="Contact Number" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="parlour_service_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    @foreach($services as $srv)<option value="{{ $srv->id }}">{{ $srv->name_en }}</option>@endforeach
                </select>
                <select name="preferred_artist_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Any Preferred Artist</option>
                    @foreach($artists as $art)<option value="{{ $art->id }}">{{ $art->name_en }}</option>@endforeach
                </select>
                <input type="date" name="preferred_date" value="{{ now()->toDateString() }}" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="preferred_time" placeholder="Preferred Time (e.g. 15:00)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Waiting Request</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Waiting List Queue</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Customer</th><th>Requested Service</th><th>Artist</th><th>Preferred Date/Time</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($waitingList as $wl)
                        <tr>
                            <td class="py-2">{{ $wl->customer_name }} ({{ $wl->contact_number }})</td>
                            <td class="py-2">{{ $wl->requested_service }}</td>
                            <td class="py-2">{{ $wl->preferred_artist_name ?: 'Any' }}</td>
                            <td class="py-2 tabular-nums">{{ $wl->preferred_date?->toDateString() }} {{ $wl->preferred_time }}</td>
                            <td class="py-2 font-semibold">{{ $wl->waiting_status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">Waiting list is empty.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'all') === 'calendar')
    {{-- D. Calendar & Slot Blocks --}}
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Create / Configure Artist Time Slot</h3>
            <form method="POST" action="{{ route('admin.parlour.slots.store') }}" class="space-y-3 text-xs">
                @csrf
                <select name="artist_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="">Any Artist / General Slot</option>
                    @foreach($artists as $art)<option value="{{ $art->id }}">{{ $art->name_en }}</option>@endforeach
                </select>
                <input type="date" name="slot_date" value="{{ now()->toDateString() }}" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <div class="grid grid-cols-2 gap-2">
                    <input type="text" name="start_time" value="10:00" required placeholder="Start" class="rounded-lg border border-slate-200 px-3 py-2">
                    <input type="text" name="end_time" value="11:00" required placeholder="End" class="rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <input type="number" name="capacity" value="1" min="1" max="10" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Add Schedule Slot</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Scheduled &amp; Blocked Slots</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Date</th><th>Time Window</th><th>Artist</th><th>Capacity</th><th>State</th><th class="text-right">Action</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($slots as $sl)
                        <tr>
                            <td class="py-2 tabular-nums">{{ $sl->slot_date }}</td>
                            <td class="py-2 tabular-nums">{{ $sl->start_time }} - {{ $sl->end_time }}</td>
                            <td class="py-2">{{ $sl->artist?->name_en ?: 'Studio Floor' }}</td>
                            <td class="py-2 tabular-nums">{{ $sl->booked_count }}/{{ $sl->capacity }}</td>
                            <td class="py-2 font-semibold">{{ $sl->is_blocked ? 'Blocked' : 'Available' }}</td>
                            <td class="py-2 text-right">
                                <form method="POST" action="{{ route('admin.parlour.slots.toggle-block', $sl) }}">@csrf
                                    <button type="submit" class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50">{{ $sl->is_blocked ? 'Unblock' : 'Block' }}</button>
                                </form>
                            </td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No explicit slot overrides defined yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@else
    {{-- B. 9 Booking Status Tabs --}}
    <div class="flex flex-wrap gap-1.5 text-xs">
        @foreach($statusCounts as $sName => $sCount)
            <a href="{{ route('admin.parlour.bookings', ['status' => $sName]) }}"
               class="px-2.5 py-1 rounded-md font-medium {{ $statusFilter === $sName ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700' }}">
                {{ $sName }} ({{ $sCount }})
            </a>
        @endforeach
    </div>

    {{-- Filters --}}
    <form method="GET" action="{{ route('admin.parlour.bookings') }}" class="alvina-card p-3 grid grid-cols-2 md:grid-cols-6 gap-2 text-xs no-print">
        <input type="text" name="q" value="{{ request('q') }}" placeholder="Search ID, name, phone..." class="rounded-lg border border-slate-200 px-2.5 py-1.5">
        <select name="range" class="rounded-lg border border-slate-200 px-2.5 py-1.5">
            <option value="">All Dates</option>
            <option value="today" {{ request('range') === 'today' ? 'selected' : '' }}>Today</option>
            <option value="tomorrow" {{ request('range') === 'tomorrow' ? 'selected' : '' }}>Tomorrow</option>
            <option value="week" {{ request('range') === 'week' ? 'selected' : '' }}>This Week</option>
            <option value="month" {{ request('range') === 'month' ? 'selected' : '' }}>This Month</option>
        </select>
        <select name="artist_id" class="rounded-lg border border-slate-200 px-2.5 py-1.5">
            <option value="">All Artists</option>
            @foreach($artists as $art)<option value="{{ $art->id }}" {{ (string) request('artist_id') === (string) $art->id ? 'selected' : '' }}>{{ $art->name_en }}</option>@endforeach
        </select>
        <select name="service_id" class="rounded-lg border border-slate-200 px-2.5 py-1.5">
            <option value="">All Services</option>
            @foreach($services as $srv)<option value="{{ $srv->id }}" {{ (string) request('service_id') === (string) $srv->id ? 'selected' : '' }}>{{ $srv->name_en }}</option>@endforeach
        </select>
        <select name="payment_status" class="rounded-lg border border-slate-200 px-2.5 py-1.5">
            <option value="">All Payment Status</option>
            <option value="Pending Payment">Pending Payment</option>
            <option value="Partially Paid">Partially Paid</option>
            <option value="Paid">Paid</option>
        </select>
        <button type="submit" class="rounded-lg bg-slate-900 text-white font-semibold py-1.5">Apply Filters</button>
    </form>

    {{-- A. Booking List Table --}}
    <div class="alvina-card p-4 overflow-x-auto">
        <table class="w-full text-left text-xs border-collapse">
            <thead>
                <tr class="border-b border-slate-200 text-slate-500 uppercase text-[10px]">
                    <th class="py-2 pr-3">Booking ID</th>
                    <th class="py-2 pr-3">Customer</th>
                    <th class="py-2 pr-3">Service</th>
                    <th class="py-2 pr-3">Artist</th>
                    <th class="py-2 pr-3">Date &amp; Time</th>
                    <th class="py-2 pr-3">Source</th>
                    <th class="py-2 pr-3">Status</th>
                    <th class="py-2 pr-3">Payment</th>
                    <th class="py-2 text-right">Workflow Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($bookings as $bk)
                    <tr>
                        <td class="py-2.5 pr-3 font-mono font-bold tabular-nums">{{ $bk->booking_code }}</td>
                        <td class="py-2.5 pr-3">{{ $bk->customer_name }}<div class="text-[10px] text-slate-400">{{ $bk->customer_phone }}</div></td>
                        <td class="py-2.5 pr-3">{{ $bk->service_name }}</td>
                        <td class="py-2.5 pr-3">{{ $bk->specialist_name ?: 'Any' }}</td>
                        <td class="py-2.5 pr-3 tabular-nums">{{ $bk->booking_date?->toDateString() }}<div class="text-[10px] text-slate-400">{{ $bk->time_slot }} - {{ $bk->end_time }} ({{ $bk->total_duration_minutes }}m)</div></td>
                        <td class="py-2.5 pr-3">{{ $bk->source }}</td>
                        <td class="py-2.5 pr-3 font-semibold">{{ $bk->status }}</td>
                        <td class="py-2.5 pr-3 tabular-nums">{{ $bk->payment_status }}<div class="text-[10px] text-slate-400">৳{{ number_format($bk->total_amount, 0) }}</div></td>
                        <td class="py-2.5 text-right whitespace-nowrap space-x-1">
                            @if(in_array($bk->status, ['Pending', 'Requested']))
                                <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="action" value="confirm"><button class="px-2 py-1 rounded bg-slate-900 text-white">Confirm</button></form>
                            @endif
                            @if($bk->status === 'Confirmed')
                                <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="action" value="checkin"><button class="px-2 py-1 rounded bg-slate-900 text-white">Check In</button></form>
                            @endif
                            @if($bk->status === 'Checked In')
                                <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="action" value="start_service"><button class="px-2 py-1 rounded bg-slate-900 text-white">Start Service</button></form>
                            @endif
                            @if(in_array($bk->status, ['In Service', 'In Progress', 'Confirmed', 'Checked In']))
                                <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="action" value="complete"><button class="px-2 py-1 rounded bg-emerald-700 text-white">Complete</button></form>
                            @endif
                            @if(! in_array($bk->status, ['Completed', 'Cancelled']))
                                <form method="POST" action="{{ route('admin.parlour.bookings.status', $bk) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="action" value="cancel"><input type="hidden" name="reason" value="Cancelled by desk"><button class="px-2 py-1 rounded border border-red-300 text-red-700">Cancel</button></form>
                            @endif
                            <a href="{{ route('admin.parlour.billing', ['tab' => 'pos', 'booking_id' => $bk->id]) }}" class="px-2 py-1 rounded border border-slate-200 hover:bg-slate-50">Bill</a>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="9" class="py-8 text-center text-slate-400">No bookings match your selected filters.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="mt-4">{{ $bookings->links() }}</div>
    </div>
@endif
@endsection
