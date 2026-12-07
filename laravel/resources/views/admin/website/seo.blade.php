@extends('layouts.admin')
@section('page_title', 'Website SEO Metadata')
@section('breadcrumbs', 'Website / Analytics & SEO / SEO')

@section('content')
<form method="POST" action="{{ route('admin.website.seo.save') }}" class="alvina-card p-6 max-w-3xl space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Storefront SEO & OpenGraph</h2>
    <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Default Meta Title</label>
        <input type="text" name="meta_title" value="{{ $seo['meta_title'] ?? 'ALVINA — Dress, Skincare & Beauty Parlour' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Meta Description</label>
        <textarea name="meta_description" rows="3" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ $seo['meta_description'] ?? 'Shop ALVINA dresses, skincare & book beauty parlour appointments in Dhaka, Bangladesh.' }}</textarea>
    </div>
    <div>
        <label class="block text-xs font-semibold text-slate-700 mb-1">Keywords</label>
        <input type="text" name="meta_keywords" value="{{ $seo['meta_keywords'] ?? 'alvina, dress, skincare, beauty parlour, dhaka' }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <x-gallery-picker name="og_image" label="Default OpenGraph Social Image" :value="$seo['og_image'] ?? ''" />
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Save SEO Settings</button>
</form>
@endsection
