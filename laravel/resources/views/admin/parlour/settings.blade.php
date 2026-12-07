@extends('layouts.admin')
@section('page_title', 'Beauty Parlour Settings')
@section('breadcrumbs', 'Beauty Parlour / Settings')

@section('content')
<form method="POST" action="{{ route('admin.parlour.settings.save') }}" class="alvina-card p-6 max-w-2xl space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Parlour Booking & Studio Settings</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Opening Hours</label>
            <input type="text" name="opening_hours" value="{{ $settings['opening_hours'] ?? '10:00 AM – 09:00 PM' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Default Booking Advance (%)</label>
            <input type="number" name="advance_pct" value="{{ $settings['advance_pct'] ?? 30 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>
    <x-gallery-picker name="banner_url" label="Parlour Booking Page Hero Banner" :value="$settings['banner_url'] ?? ''" />
    <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="accept_online_booking" value="1" @checked($settings['accept_online_booking'] ?? true)> Accept Online Appointments</label>
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save Parlour Settings</button>
</form>
@endsection
