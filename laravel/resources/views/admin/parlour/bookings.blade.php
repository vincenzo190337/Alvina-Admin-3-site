@extends('layouts.admin')
@section('page_title', 'Parlour Appointments & Bookings')
@section('breadcrumbs', 'Beauty Parlour / Bookings')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.parlour.bookings.store') }}" class="alvina-card p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">New Appointment Booking</h2>
        <input type="text" name="customer_name" required placeholder="Customer Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="customer_phone" required placeholder="Customer Phone (e.g. 017...)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="service_name" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($services as $svc)
                <option value="{{ $svc->name_en }}">{{ $svc->name_en }} (৳{{ number_format((float) $svc->price, 0) }})</option>
            @endforeach
            @if($services->isEmpty())
                <option value="Bridal Makeover">Bridal Makeover</option>
                <option value="Party Makeup">Party Makeup</option>
                <option value="Hydra Facial">Hydra Facial</option>
            @endif
        </select>
        <div class="grid grid-cols-2 gap-2">
            <input type="date" name="booking_date" value="{{ now()->toDateString() }}" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="time_slot" value="11:00 AM" required placeholder="Time Slot" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" name="service_fee" required placeholder="Service Fee (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="advance_paid" value="0" placeholder="Advance Paid (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Confirm Booking</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Service</th><th class="px-4 py-3">Date & Slot</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Update</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($bookings as $booking)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $booking->booking_code }}</td>
                        <td class="px-4 py-3">{{ $booking->customer_name }}<div class="text-xs text-slate-500">{{ $booking->customer_phone }}</div></td>
                        <td class="px-4 py-3">{{ $booking->service_name }}</td>
                        <td class="px-4 py-3 text-xs">{{ $booking->booking_date }}<br>{{ $booking->time_slot }}</td>
                        <td class="px-4 py-3">{{ $booking->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.parlour.bookings.status', $booking) }}" class="inline-flex gap-1">
                                @csrf
                                @method('PATCH')
                                <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                    @foreach(['Pending','Confirmed','Completed','Cancelled','No-Show'] as $st)
                                        <option value="{{ $st }}" @selected($booking->status === $st)>{{ $st }}</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="btn-alvina px-2 py-1 rounded text-xs font-semibold">Save</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No bookings recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $bookings->links() }}</div>
    </div>
</div>
@endsection
