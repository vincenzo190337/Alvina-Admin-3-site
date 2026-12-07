@extends('layouts.storefront')

@section('title', ($cmsPage['title'] ?? 'Page') . ' — ALVINA')

@section('content')
<div class="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
    <h1 class="text-3xl font-bold text-slate-900">{{ $cmsPage['title'] ?? 'Information' }}</h1>
    <div class="bg-white border border-slate-200 rounded-2xl p-6 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
        {{ $cmsPage['content'] ?? '' }}
    </div>
</div>
@endsection
