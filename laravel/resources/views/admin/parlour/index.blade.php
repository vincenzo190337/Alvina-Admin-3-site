@extends('layouts.admin')

@section('page_title', 'Beauty Parlour')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.parlour.services.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Parlour Service</h2>
        <div class="grid grid-cols-2 gap-3">
            <input type="text" name="category_name" required placeholder="Category (e.g. Bridal)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="name_en" required placeholder="Service Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="duration_minutes" required value="60" min="10" placeholder="Duration (min)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="price" required min="0" step="0.01" placeholder="Price (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <x-gallery-picker name="images[0]" label="Service Image" />
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Save Service</button>
    </form>

    <form method="POST" action="{{ route('admin.parlour.artists.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Makeup Artist / Specialist</h2>
        <div class="grid grid-cols-2 gap-3">
            <input type="text" name="name_en" required placeholder="Artist Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="specialty" placeholder="Specialty" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <x-gallery-picker name="avatar_url" label="Artist Photo" />
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Save Artist</button>
    </form>
</div>

<form method="POST" action="{{ route('admin.parlour.gallery.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Add Before &amp; After Transformation</h2>
    <input type="text" name="title" required placeholder="Transformation Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <x-gallery-picker name="before_image_url" label="Before Image" />
        <x-gallery-picker name="after_image_url" label="After Image" />
    </div>
    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Save Gallery Entry</button>
</form>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <div class="px-5 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900">Appointments</div>
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Client</th><th class="px-4 py-3">Service</th><th class="px-4 py-3">Schedule</th><th class="px-4 py-3">Fee</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($bookings as $booking)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $booking->booking_code }}</td>
                    <td class="px-4 py-3">{{ $booking->customer_name }}<div class="text-xs text-slate-500">{{ $booking->customer_phone }}</div></td>
                    <td class="px-4 py-3">{{ $booking->service_name }}</td>
                    <td class="px-4 py-3">{{ $booking->booking_date }} &middot; {{ $booking->time_slot }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$booking->service_fee, 0) }}</td>
                    <td class="px-4 py-3">
                        <form method="POST" action="{{ route('admin.parlour.bookings.status', $booking) }}">
                            @csrf @method('PATCH')
                            <select name="status" onchange="this.form.submit()" class="border border-slate-300 rounded px-2 py-1 text-xs">
                                @foreach(['Pending','Confirmed','Completed','Cancelled','No-Show'] as $st)
                                    <option value="{{ $st }}" @selected($booking->status === $st)>{{ $st }}</option>
                                @endforeach
                            </select>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">No appointments booked yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
