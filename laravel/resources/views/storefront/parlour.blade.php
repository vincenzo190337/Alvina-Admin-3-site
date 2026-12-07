@extends('layouts.storefront')

@section('title', 'Beauty Parlour — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
    <div class="border-b border-slate-200 pb-4">
        <h1 class="text-2xl font-bold text-slate-900">ALVINA Beauty Parlour</h1>
        <p class="text-sm text-slate-500">Mohammadpur, Adabor, Dhaka-1207 &middot; Bridal, Hair, Skin &amp; Makeup Appointments</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-6">
            <h2 class="text-lg font-bold text-slate-900">Services Menu</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                @forelse($services as $service)
                    <div class="border border-slate-200 rounded-xl p-4 bg-white space-y-1.5">
                        <p class="text-xs text-slate-500">{{ $service->category_name }} &middot; {{ $service->duration_minutes }} min</p>
                        <h3 class="text-base font-semibold text-slate-900">{{ $service->name_en }}</h3>
                        <p class="text-sm font-bold text-[#A085AB]">৳{{ number_format((float)$service->price, 0) }}</p>
                    </div>
                @empty
                    <p class="text-sm text-slate-500">No services listed yet.</p>
                @endforelse
            </div>
        </div>

        <form method="POST" action="{{ route('parlour.book') }}" class="border border-slate-200 rounded-xl p-6 bg-white space-y-4 h-fit">
            @csrf
            <h2 class="text-lg font-bold text-slate-900">Book Appointment</h2>
            <input type="text" name="customer_name" required placeholder="Your Full Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="customer_phone" required placeholder="Phone (e.g. 01XXXXXXXXX)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="parlour_service_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                onchange="
                    var opt = this.options[this.selectedIndex];
                    document.getElementById('bk_service_name').value = opt.dataset.name || '';
                    document.getElementById('bk_service_fee').value = opt.dataset.fee || '0';
                ">
                <option value="">Choose Service</option>
                @foreach($services as $service)
                    <option value="{{ $service->id }}" data-name="{{ $service->name_en }}" data-fee="{{ $service->price }}">
                        {{ $service->name_en }} (৳{{ number_format((float)$service->price, 0) }})
                    </option>
                @endforeach
            </select>
            <input type="hidden" name="service_name" id="bk_service_name" required>
            <input type="hidden" name="service_fee" id="bk_service_fee" required>
            <input type="date" name="booking_date" required min="{{ now()->toDateString() }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="time_slot" required placeholder="Preferred Time (e.g. 11:00 AM)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <textarea name="special_notes" rows="2" placeholder="Notes (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Confirm Booking</button>
        </form>
    </div>
</div>
@endsection
