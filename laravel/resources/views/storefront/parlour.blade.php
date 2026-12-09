@extends('layouts.storefront')

@section('title', 'Beauty Parlour — ALVINA')

@section('content')
<div class="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-12">
    <div class="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
            <p class="text-xs font-semibold uppercase tracking-widest text-[#A085AB]">ALVINA Beauty Studio · In-Parlour Exclusive</p>
            <h1 class="text-3xl font-bold text-slate-900 mt-1">ALVINA Beauty Parlour</h1>
            <p class="text-sm text-slate-500 mt-1">{{ $brandAddress }} &middot; Bridal, Hair, Skin &amp; Makeup Studio Appointments</p>
        </div>
        <div class="flex flex-wrap gap-2 text-xs">
            <a href="{{ route('parlour.my-bookings') }}" class="px-3.5 py-2 rounded-lg border border-slate-300 font-semibold hover:border-[#A085AB]">My Bookings</a>
            <a href="{{ route('storefront.dress') }}" class="px-3.5 py-2 rounded-lg border border-slate-300 font-semibold hover:border-[#A085AB]">Shop Dress</a>
            <a href="{{ route('storefront.skincare') }}" class="px-3.5 py-2 rounded-lg border border-slate-300 font-semibold hover:border-[#A085AB]">Shop Skincare</a>
        </div>
    </div>

    @if($promos->count() > 0)
        <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            @foreach($promos->take(3) as $promo)
                <div class="rounded-xl border border-[#A085AB]/40 bg-[#A085AB]/5 px-4 py-3 flex items-center justify-between text-xs">
                    <div>
                        <span class="font-bold text-slate-900">Code: {{ $promo->code }}</span>
                        <div class="text-slate-600">{{ $promo->discount_type === 'percentage' ? $promo->discount_value.'% OFF' : '৳'.$promo->discount_value.' OFF' }} · Beauty Parlour</div>
                    </div>
                    <span class="px-2 py-0.5 rounded bg-white border border-slate-200 font-mono font-bold">{{ $promo->code }}</span>
                </div>
            @endforeach
        </div>
    @endif

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div class="lg:col-span-2 space-y-6">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 class="text-xl font-bold text-slate-900">Published Services Menu</h2>
                @if($categories->count() > 0)
                    <div class="flex flex-wrap gap-1.5 text-xs">
                        <button type="button" onclick="filterParlourCat('all')" class="px-3 py-1 rounded-lg bg-slate-900 text-white font-semibold cat-btn" data-cat="all">All</button>
                        @foreach($categories as $cat)
                            <button type="button" onclick="filterParlourCat('{{ e($cat->name_en) }}')" class="px-3 py-1 rounded-lg border border-slate-200 text-slate-700 font-semibold cat-btn" data-cat="{{ e($cat->name_en) }}">{{ $cat->name_en }}</button>
                        @endforeach
                    </div>
                @endif
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4" id="parlour-services-grid">
                @forelse($services as $service)
                    <div class="border border-slate-200 rounded-xl p-4 bg-white space-y-2 parlour-service-card" data-category="{{ e($service->category_name) }}">
                        <div class="flex items-start justify-between gap-2">
                            <div>
                                <p class="text-xs text-slate-500">{{ $service->category_name }} &middot; {{ $service->duration_minutes }} min</p>
                                <h3 class="text-base font-semibold text-slate-900 mt-0.5">{{ $service->name_en }}</h3>
                            </div>
                            <span class="text-sm font-bold text-[#A085AB] tabular-nums">৳{{ number_format((float)$service->price, 0) }}</span>
                        </div>
                        @if($service->short_desc_en)
                            <p class="text-xs text-slate-600">{{ $service->short_desc_en }}</p>
                        @endif
                        <button type="button"
                            onclick="selectBookingService('{{ $service->id }}', '{{ e($service->name_en) }}', '{{ (float)$service->price }}')"
                            class="text-xs font-semibold text-slate-900 underline hover:text-[#A085AB]">
                            Select for Appointment &rarr;
                        </button>
                    </div>
                @empty
                    <p class="text-sm text-slate-500">No published beauty services available yet.</p>
                @endforelse
            </div>

            @if($packages->count() > 0)
                <div class="space-y-3 pt-4">
                    <h2 class="text-xl font-bold text-slate-900">Beauty Packages</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        @foreach($packages as $pkg)
                            <div class="border border-slate-200 rounded-xl p-4 bg-white space-y-1.5">
                                <div class="flex items-center justify-between">
                                    <h3 class="text-sm font-bold text-slate-900">{{ $pkg->name_en }}</h3>
                                    <span class="text-sm font-bold text-[#A085AB] tabular-nums">৳{{ number_format((float)($pkg->discount_price ?: $pkg->price), 0) }}</span>
                                </div>
                                <p class="text-xs text-slate-500">{{ $pkg->total_sessions ?? 1 }} Sessions · Valid {{ $pkg->validity_days ?? 90 }} days</p>
                                @if($pkg->description_en)<p class="text-xs text-slate-600">{{ $pkg->description_en }}</p>@endif
                            </div>
                        @endforeach
                    </div>
                </div>
            @endif

            @if($artists->count() > 0)
                <div class="space-y-3 pt-4">
                    <h2 class="text-xl font-bold text-slate-900">Makeup Artists &amp; Specialists</h2>
                    <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        @foreach($artists as $artist)
                            <div class="border border-slate-200 rounded-xl p-4 bg-white text-center space-y-1">
                                @if($artist->avatar_url)
                                    <img src="{{ $artist->avatar_url }}" alt="{{ $artist->name_en }}" class="w-16 h-16 rounded-full mx-auto object-cover border border-slate-200">
                                @endif
                                <h3 class="text-sm font-bold text-slate-900">{{ $artist->name_en }}</h3>
                                <p class="text-xs text-slate-500">{{ $artist->specialty ?: 'Beauty Specialist' }}</p>
                            </div>
                        @endforeach
                    </div>
                </div>
            @endif
        </div>

        <form method="POST" action="{{ route('parlour.book') }}" class="border border-slate-200 rounded-2xl p-6 bg-white space-y-3.5 h-fit sticky top-24">
            @csrf
            <input type="hidden" name="service_location" value="in_parlour">
            <div>
                <h2 class="text-lg font-bold text-slate-900">Book In-Parlour Appointment</h2>
                <p class="text-xs text-slate-500">All treatments are performed exclusively inside ALVINA Beauty Parlour.</p>
            </div>

            @if($branches->count() > 0)
                <div>
                    <label class="block text-xs font-semibold mb-1">Parlour Branch</label>
                    <select name="branch_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                        @foreach($branches as $br)
                            <option value="{{ $br->frontend_id ?: $br->id }}">{{ $br->name_en }}</option>
                        @endforeach
                    </select>
                </div>
            @endif

            <input type="text" name="customer_name" required value="{{ old('customer_name') }}" placeholder="Your Full Name *" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="customer_phone" required value="{{ old('customer_phone') }}" placeholder="Mobile Number (e.g. 01XXXXXXXXX) *" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">

            <select name="parlour_service_id" id="bk_service_select" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                onchange="syncSelectedService(this)">
                <option value="">Choose Service *</option>
                @foreach($services as $service)
                    <option value="{{ $service->id }}" data-name="{{ $service->name_en }}" data-fee="{{ $service->price }}">
                        {{ $service->name_en }} (৳{{ number_format((float)$service->price, 0) }} · {{ $service->duration_minutes }}m)
                    </option>
                @endforeach
            </select>
            <input type="hidden" name="service_name" id="bk_service_name" value="{{ old('service_name') }}" required>
            <input type="hidden" name="service_fee" id="bk_service_fee" value="{{ old('service_fee') }}" required>

            <select name="parlour_artist_id" id="bk_artist_select" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" onchange="loadAvailableSlots()">
                <option value="">Any Available Artist</option>
                @foreach($artists as $artist)
                    <option value="{{ $artist->id }}">{{ $artist->name_en }} ({{ $artist->specialty ?: 'Specialist' }})</option>
                @endforeach
            </select>

            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-xs font-semibold mb-1">Date *</label>
                    <input type="date" name="booking_date" id="bk_date_input" required min="{{ now()->toDateString() }}" value="{{ old('booking_date', now()->toDateString()) }}" onchange="loadAvailableSlots()" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold mb-1">Available Time Slot *</label>
                    <select name="time_slot" id="bk_time_slot" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                        <option value="11:00">11:00 AM</option>
                        <option value="12:30">12:30 PM</option>
                        <option value="15:00">03:00 PM</option>
                        <option value="17:00">05:00 PM</option>
                    </select>
                </div>
            </div>

            <div class="grid grid-cols-2 gap-2">
                <div>
                    <label class="block text-xs font-semibold mb-1">Payment Option</label>
                    <select name="payment_method" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                        <option value="Pay at Parlour">Pay at Parlour</option>
                        <option value="bKash">bKash Deposit ({{ $bkashNumber }})</option>
                        <option value="Nagad">Nagad Deposit ({{ $nagadNumber }})</option>
                    </select>
                </div>
                <div>
                    <label class="block text-xs font-semibold mb-1">Advance / TrxID (opt.)</label>
                    <input type="text" name="reference_trx_id" placeholder="MFS TrxID" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs">
                </div>
            </div>

            <textarea name="special_notes" rows="2" placeholder="Special notes or preferences (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Confirm In-Parlour Booking</button>
        </form>
    </div>

    @if($gallery->count() > 0)
        <div class="space-y-4">
            <h2 class="text-xl font-bold text-slate-900">Before &amp; After Transformations (Customer Consented)</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                @foreach($gallery as $g)
                    <div class="border border-slate-200 rounded-xl p-3 bg-white space-y-2">
                        <div class="font-semibold text-sm text-slate-900">{{ $g->title }}</div>
                        <div class="grid grid-cols-2 gap-2">
                            <img src="{{ $g->before_image_url }}" alt="Before" class="w-full h-32 object-cover rounded-lg">
                            <img src="{{ $g->after_image_url }}" alt="After" class="w-full h-32 object-cover rounded-lg">
                        </div>
                    </div>
                @endforeach
            </div>
        </div>
    @endif

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 border-t border-slate-200 pt-8">
        <div class="lg:col-span-2 space-y-3">
            <h2 class="text-xl font-bold text-slate-900">Verified Beauty Client Reviews</h2>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                @forelse($reviews as $rev)
                    <div class="border border-slate-200 rounded-xl p-4 bg-white space-y-1">
                        <div class="flex justify-between text-xs font-semibold">
                            <span>{{ $rev->customer_name }}</span>
                            <span class="text-[#A085AB]">{{ $rev->rating }} / 5</span>
                        </div>
                        <p class="text-xs text-slate-600">{{ $rev->comment }}</p>
                    </div>
                @empty
                    <p class="text-sm text-slate-500">Be the first to review our Beauty Parlour services.</p>
                @endforelse
            </div>
        </div>
        <form method="POST" action="{{ route('parlour.reviews.store') }}" class="border border-slate-200 rounded-xl p-5 bg-white space-y-3 h-fit">
            @csrf
            <h3 class="text-base font-bold text-slate-900">Leave a Parlour Review</h3>
            <input type="text" name="customer_name" required placeholder="Your Name *" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="rating" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="5">5 - Excellent</option>
                <option value="4">4 - Very Good</option>
                <option value="3">3 - Good</option>
                <option value="2">2 - Fair</option>
                <option value="1">1 - Needs Improvement</option>
            </select>
            <textarea name="comment" required rows="2" placeholder="Share your experience..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
            <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Submit Review</button>
        </form>
    </div>
</div>

<script>
function syncSelectedService(sel) {
    var opt = sel.options[sel.selectedIndex];
    document.getElementById('bk_service_name').value = opt ? (opt.dataset.name || '') : '';
    document.getElementById('bk_service_fee').value = opt ? (opt.dataset.fee || '0') : '0';
}
function selectBookingService(id, name, fee) {
    var sel = document.getElementById('bk_service_select');
    sel.value = id;
    document.getElementById('bk_service_name').value = name;
    document.getElementById('bk_service_fee').value = fee;
    sel.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
function filterParlourCat(cat) {
    document.querySelectorAll('.parlour-service-card').forEach(function (card) {
        card.style.display = (cat === 'all' || card.dataset.category === cat) ? '' : 'none';
    });
}
function loadAvailableSlots() {
    var date = document.getElementById('bk_date_input').value;
    var artistId = document.getElementById('bk_artist_select').value;
    if (!date) return;
    fetch("{{ route('parlour.slots') }}?date=" + encodeURIComponent(date) + "&artist_id=" + encodeURIComponent(artistId))
        .then(function (r) { return r.json(); })
        .then(function (data) {
            var sel = document.getElementById('bk_time_slot');
            if (!data || !Array.isArray(data.slots) || data.slots.length === 0) return;
            var available = data.slots.filter(function (s) { return s.available !== false; });
            if (available.length === 0) return;
            sel.innerHTML = available.map(function (s) {
                return '<option value="' + s.time + '">' + (s.label || s.time) + '</option>';
            }).join('');
        })
        .catch(function () {});
}
document.addEventListener('DOMContentLoaded', loadAvailableSlots);
</script>
@endsection
