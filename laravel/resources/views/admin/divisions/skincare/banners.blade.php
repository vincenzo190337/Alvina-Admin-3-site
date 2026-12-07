@extends('layouts.admin')
@section('page_title', 'Skincare Header & Banners')
@section('breadcrumbs', 'Skincare Division / Banners')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <form method="POST" action="{{ route('admin.divisions.skincare.banners.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Skincare Banner</h2>
        <input type="text" name="title" required placeholder="Banner Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="placement" value="division_hero" placeholder="Placement" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <x-gallery-picker name="image_url" label="Banner Image" />
        <input type="text" name="cta_label" placeholder="Button Label (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="cta_url" value="/skincare" placeholder="Target URL" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Skincare Banner</button>
    </form>

    <div class="alvina-card p-5 space-y-3">
        <h2 class="text-base font-semibold text-slate-900">Active Skincare Banners</h2>
        @forelse($banners as $b)
            <div class="flex items-center gap-3 border border-slate-200 rounded-lg p-3">
                <img src="{{ $b->image_url }}" alt="{{ $b->title }}" class="w-16 h-12 rounded object-cover border">
                <div class="text-sm"><div class="font-semibold">{{ $b->title }}</div><div class="text-xs text-slate-500">{{ $b->placement }}</div></div>
            </div>
        @empty
            <p class="text-sm text-slate-400">No skincare banners published yet.</p>
        @endforelse
    </div>
</div>
@endsection
