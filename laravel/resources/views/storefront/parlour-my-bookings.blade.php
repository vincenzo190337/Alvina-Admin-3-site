@extends('layouts.storefront')

@section('title', 'My Parlour Bookings — ALVINA')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
            <h1 class="text-2xl font-bold text-slate-900">My Beauty Parlour Appointments</h1>
            <p class="text-xs text-slate-500">Enter your booking phone number to view, reschedule, or cancel appointments.</p>
        </div>
        <a href="{{ route('storefront.parlour') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Book New Appointment</a>
    </div>

    <form method="GET" action="{{ route('parlour.my-bookings') }}" class="flex gap-2 max-w-md">
        <input type="text" name="phone" value="{{ $phone }}" placeholder="01XXXXXXXXX" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Find Bookings</button>
    </form>

    <div class="space-y-3">
        @forelse($bookings as $booking)
            <div class="bg-white border border-slate-200 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                    <div class="flex items-center gap-2">
                        <span class="font-bold text-slate-900">{{ $booking->booking_code }}</span>
                        <span class="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">{{ $booking->status }}</span>
                    </div>
                    <p class="text-sm text-slate-700 mt-1">{{ $booking->service_name }} &middot; {{ $booking->booking_date }} ({{ $booking->time_slot }})</p>
                    <p class="text-xs text-slate-500">Total: ৳{{ number_format((float) $booking->total_amount, 0) }} &middot; Remaining: ৳{{ number_format((float) $booking->remaining_amount, 0) }}</p>
                </div>
                @if(!in_array($booking->status, ['Completed', 'Cancelled']))
                    <div class="flex flex-wrap items-center gap-2">
                        <form method="POST" action="{{ route('parlour.reschedule', $booking) }}" class="flex items-center gap-2">
                            @csrf
                            <input type="date" name="booking_date" value="{{ $booking->booking_date }}" required class="border border-slate-300 rounded px-2 py-1 text-xs">
                            <input type="text" name="time_slot" value="{{ $booking->time_slot }}" required class="w-28 border border-slate-300 rounded px-2 py-1 text-xs">
                            <button type="submit" class="px-3 py-1.5 rounded bg-slate-800 text-white text-xs font-medium">Reschedule</button>
                        </form>
                        <form method="POST" action="{{ route('parlour.cancel', $booking) }}">
                            @csrf
                            <button type="submit" class="px-3 py-1.5 rounded border border-red-300 text-red-600 text-xs font-medium hover:bg-red-50">Cancel</button>
                        </form>
                    </div>
                @endif
            </div>
        @empty
            <div class="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
                @if($phone !== '')
                    No appointments found for {{ $phone }}.
                @else
                    Search using your phone number above to check your appointments.
                @endif
            </div>
        @endforelse
    </div>
</div>
@endsection
