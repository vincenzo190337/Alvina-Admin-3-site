@extends('layouts.admin')
@section('page_title', 'Beauty Parlour Overview')
@section('breadcrumbs', 'Beauty Parlour / Overview')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Total Bookings</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalBookings }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Pending Bookings</div><div class="text-2xl font-bold text-amber-600 mt-1">{{ $pendingBookings }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Active Services</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $activeServices }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Active Artists</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $activeArtists }}</div></div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-slate-900">Recent Parlour Appointments</h2>
            <a href="{{ route('admin.parlour.bookings') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Bookings &rarr;</a>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Booking #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Service</th><th class="px-4 py-3">Date & Slot</th><th class="px-4 py-3">Fee</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($recentBookings as $booking)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $booking->booking_code }}</td>
                        <td class="px-4 py-3">{{ $booking->customer_name }}<div class="text-xs text-slate-500">{{ $booking->customer_phone }}</div></td>
                        <td class="px-4 py-3">{{ $booking->service_name }}</td>
                        <td class="px-4 py-3">{{ $booking->booking_date }} &bull; {{ $booking->time_slot }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $booking->total_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $booking->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No appointments booked yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
