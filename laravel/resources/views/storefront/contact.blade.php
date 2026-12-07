@extends('layouts.storefront')

@section('title', 'Contact Us — ALVINA')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
    <div class="space-y-4">
        <p class="text-xs uppercase tracking-widest text-[#A085AB] font-semibold">Showroom &amp; Support</p>
        <h1 class="text-2xl font-bold text-slate-900">Contact ALVINA</h1>
        <p class="text-sm text-slate-600">Visit our showroom &amp; beauty studio or send us an inquiry below.</p>
        <div class="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2 text-sm text-slate-700">
            <p><span class="font-semibold">Address:</span> {{ $brandAddress }}</p>
            <p><span class="font-semibold">Phone:</span> {{ $brandPhone }}</p>
            <p><span class="font-semibold">bKash / Nagad:</span> {{ $bkashNumber }}</p>
            <p><span class="font-semibold">Processing Time:</span> 6–7 Days</p>
        </div>
    </div>

    <form method="POST" action="{{ route('storefront.contact.submit') }}" class="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        @csrf
        <h2 class="text-base font-bold text-slate-900">Send a Message</h2>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Your Name</label>
            <input type="text" name="name" required value="{{ old('name') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input type="text" name="phone" required value="{{ old('phone') }}" placeholder="01XXXXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Email (optional)</label>
            <input type="email" name="email" value="{{ old('email') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Subject</label>
            <input type="text" name="subject" required value="{{ old('subject') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Message</label>
            <textarea name="message" rows="4" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('message') }}</textarea>
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Send Inquiry</button>
    </form>
</div>
@endsection
