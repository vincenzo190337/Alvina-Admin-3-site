@extends('layouts.admin')

@section('title', 'Customers — Beauty Parlour')
@section('page_title', 'Beauty Parlour Customers')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Customers</span>@endsection

@section('content')
<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach(['directory' => 'Customer Directory (CRM)', 'consultations' => 'Private Consultations', 'reviews' => 'Reviews & Ratings', 'complaints' => 'Complaints & Feedback', 'followups' => 'Follow-up Reminders'] as $k => $lbl)
        <a href="{{ route('admin.parlour.customers', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'directory') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'directory') === 'consultations')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-1">Private Skin / Hair Consultation</h3>
            <p class="text-[11px] text-slate-500 mb-3">Restricted consultation log for allergies, patch test &amp; custom color formulas.</p>
            <form method="POST" action="{{ route('admin.parlour.consultations.store') }}" class="space-y-2.5 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" required placeholder="Phone *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <div class="grid grid-cols-2 gap-2">
                    <input type="text" name="skin_type" placeholder="Skin Type" class="rounded-lg border border-slate-200 px-3 py-2">
                    <input type="text" name="hair_type" placeholder="Hair Type" class="rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <input type="text" name="allergies" placeholder="Known Allergies / Sensitivities" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="patch_test_result" placeholder="Patch Test Result (Pass/Fail/Pending)" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <textarea name="formula_notes" rows="2" placeholder="Formula / Treatment Notes" class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <label class="flex items-center gap-2"><input type="checkbox" name="consent_signed" value="1"> Client Consent Signed</label>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Save Private Consultation</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Consultation Notes</h3>
            <div class="space-y-2.5 text-xs">
                @forelse($consultations as $con)
                    <div class="p-3 rounded-lg border border-slate-200">
                        <div class="flex justify-between font-semibold">
                            <span>{{ $con->customer_name }} ({{ $con->customer_phone }})</span>
                            <span class="tabular-nums text-slate-500">{{ $con->consultation_date?->toDateString() }}</span>
                        </div>
                        <div class="text-slate-600 mt-1">Skin: {{ $con->skin_type ?: '-' }} · Hair: {{ $con->hair_type ?: '-' }} · Patch Test: {{ $con->patch_test_result ?: '-' }}</div>
                        @if($con->allergies)<div class="text-red-700 mt-0.5">Allergies: {{ $con->allergies }}</div>@endif
                        @if($con->formula_notes)<div class="text-slate-700 mt-0.5">{{ $con->formula_notes }}</div>@endif
                    </div>
                @empty
                    <div class="py-6 text-center text-slate-400">No consultation logs recorded yet.</div>
                @endforelse
            </div>
        </div>
    </div>

@elseif(($tab ?? 'directory') === 'reviews')
    <div class="alvina-card p-4">
        <h3 class="text-sm font-bold mb-3">Beauty Parlour Reviews &amp; Ratings Moderation</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Customer</th><th>Rating</th><th>Comment</th><th>Status</th><th class="text-right">Moderation</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($reviews as $rev)
                    <tr>
                        <td class="py-2 font-semibold">{{ $rev->customer_name }}</td>
                        <td class="py-2 tabular-nums font-bold">{{ $rev->rating }}/5</td>
                        <td class="py-2">{{ $rev->comment }}</td>
                        <td class="py-2 font-semibold">{{ $rev->status }}</td>
                        <td class="py-2 text-right space-x-1">
                            <form method="POST" action="{{ route('admin.parlour.reviews.moderate', $rev) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="status" value="Approved"><button class="px-2 py-1 rounded bg-emerald-700 text-white">Approve</button></form>
                            <form method="POST" action="{{ route('admin.parlour.reviews.moderate', $rev) }}" class="inline">@csrf @method('PATCH')<input type="hidden" name="status" value="Rejected"><button class="px-2 py-1 rounded border border-red-200 text-red-700">Reject</button></form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="py-6 text-center text-slate-400">No beauty service reviews yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@elseif(($tab ?? 'directory') === 'complaints')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Log Customer Complaint</h3>
            <form method="POST" action="{{ route('admin.parlour.complaints.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" placeholder="Phone" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="category" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Service Quality">Service Quality</option>
                    <option value="Wait Time">Wait Time</option>
                    <option value="Billing">Billing</option>
                    <option value="Hygiene">Hygiene</option>
                </select>
                <select name="severity" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Critical">Critical</option>
                </select>
                <input type="text" name="subject" required placeholder="Subject *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <textarea name="description" required rows="3" placeholder="Details..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Log Complaint</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Complaints Tracker</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Ticket</th><th>Customer</th><th>Category</th><th>Severity</th><th>Subject</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($complaints as $cmp)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $cmp->ticket_no }}</td>
                            <td class="py-2">{{ $cmp->customer_name }}</td>
                            <td class="py-2">{{ $cmp->category }}</td>
                            <td class="py-2 font-semibold">{{ $cmp->severity }}</td>
                            <td class="py-2">{{ $cmp->subject }}</td>
                            <td class="py-2">{{ $cmp->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="6" class="py-6 text-center text-slate-400">No complaints recorded.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@elseif(($tab ?? 'directory') === 'followups')
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div class="alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Schedule Follow-up Reminder</h3>
            <form method="POST" action="{{ route('admin.parlour.followups.store') }}" class="space-y-3 text-xs">
                @csrf
                <input type="text" name="customer_name" required placeholder="Customer Name *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="text" name="customer_phone" required placeholder="Phone *" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <input type="date" name="due_date" value="{{ now()->addDays(3)->toDateString() }}" required class="w-full rounded-lg border border-slate-200 px-3 py-2">
                <select name="channel" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                    <option value="Phone">Phone</option><option value="WhatsApp">WhatsApp</option><option value="SMS">SMS</option>
                </select>
                <textarea name="notes" rows="2" placeholder="Aftercare follow-up note..." class="w-full rounded-lg border border-slate-200 px-3 py-2"></textarea>
                <button type="submit" class="w-full py-2 rounded-lg bg-slate-900 text-white font-semibold">Schedule Reminder</button>
            </form>
        </div>
        <div class="lg:col-span-2 alvina-card p-4">
            <h3 class="text-sm font-bold mb-3">Follow-up Schedule</h3>
            <table class="w-full text-left text-xs">
                <thead><tr class="border-b border-slate-200 text-slate-500"><th>Due Date</th><th>Customer</th><th>Channel</th><th>Notes</th><th>Status</th></tr></thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($followups as $fu)
                        <tr>
                            <td class="py-2 tabular-nums">{{ $fu->due_date?->toDateString() }}</td>
                            <td class="py-2 font-semibold">{{ $fu->customer_name }} ({{ $fu->customer_phone }})</td>
                            <td class="py-2">{{ $fu->channel }}</td>
                            <td class="py-2">{{ $fu->notes }}</td>
                            <td class="py-2 font-semibold">{{ $fu->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="py-6 text-center text-slate-400">No follow-ups scheduled.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>

@else
    {{-- CRM Linked Customer Directory --}}
    <div class="alvina-card p-4 space-y-3">
        <div class="flex items-center justify-between gap-3">
            <form method="GET" action="{{ route('admin.parlour.customers') }}" class="flex gap-2 text-xs">
                <input type="text" name="q" value="{{ request('q') }}" placeholder="Search CRM customer name/phone..." class="rounded-lg border border-slate-200 px-3 py-1.5">
                <button type="submit" class="px-3 py-1.5 rounded-lg bg-slate-900 text-white font-semibold">Search</button>
            </form>
            <a href="{{ route('admin.customers.index') }}" class="text-xs font-semibold text-slate-600 hover:underline">Open Shared ALVINA CRM &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Code</th><th>Customer</th><th>Phone</th><th>Beauty Visits</th><th>Loyalty Points</th><th>Total Spent (All)</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($customers as $c)
                    <tr>
                        <td class="py-2 font-mono">{{ $c->customer_code ?: ('CUST-' . $c->id) }}</td>
                        <td class="py-2 font-semibold">{{ $c->name }}</td>
                        <td class="py-2 tabular-nums">{{ $c->phone }}</td>
                        <td class="py-2 tabular-nums font-bold">{{ $c->beauty_bookings_count }}</td>
                        <td class="py-2 tabular-nums">{{ $c->loyalty_points ?? 0 }}</td>
                        <td class="py-2 tabular-nums">৳{{ number_format($c->total_spent ?? 0, 0) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
        <div>{{ $customers->links() }}</div>
    </div>
@endif
@endsection
