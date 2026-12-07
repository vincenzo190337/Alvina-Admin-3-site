@extends('layouts.admin')
@section('page_title', 'Beauty Parlour Report')
@section('breadcrumbs', 'Reports / Beauty Parlour')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4 flex-1">
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Total Bookings</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalBookings }}</div></div>
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Completed</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $completedBookings }}</div></div>
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Total Revenue</div><div class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format($totalRevenue ?? 0, 0) }}</div></div>
        </div>
        <a href="{{ route('admin.reports.export', 'parlour') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Export Parlour CSV</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Booking #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Service</th><th class="px-4 py-3">Date</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($bookings as $booking)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $booking->booking_code }}</td>
                        <td class="px-4 py-3">{{ $booking->customer_name }} ({{ $booking->customer_phone }})</td>
                        <td class="px-4 py-3">{{ $booking->service_name }}</td>
                        <td class="px-4 py-3">{{ $booking->booking_date }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $booking->total_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $booking->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No parlour bookings found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $bookings->links() }}
</div>
@endsection
