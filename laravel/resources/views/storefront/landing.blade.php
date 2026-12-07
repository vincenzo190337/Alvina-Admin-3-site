@extends('layouts.storefront')

@section('title', ($page->seo_title ?: $page->page_title ?: $page->name) . ' — ALVINA')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
    <div class="border border-slate-200 rounded-2xl p-8 bg-white space-y-4">
        @if($page->thumbnail)
            <img src="{{ $page->thumbnail }}" alt="{{ $page->name }}" class="w-full max-h-96 object-cover rounded-xl">
        @endif
        <h1 class="text-3xl font-bold text-slate-900">{{ $page->page_title ?: $page->name }}</h1>
        @if($page->description)
            <p class="text-base text-slate-600">{{ $page->description }}</p>
        @endif
    </div>

    @foreach(($page->blocks ?? []) as $block)
        <section class="border border-slate-200 rounded-xl p-6 bg-white space-y-3">
            @if(!empty($block['title']))
                <h2 class="text-xl font-bold text-slate-900">{{ $block['title'] }}</h2>
            @endif
            @if(!empty($block['image']))
                <img src="{{ $block['image'] }}" alt="{{ $block['title'] ?? $page->name }}" class="w-full max-h-80 object-cover rounded-lg">
            @endif
            @if(!empty($block['body']))
                <p class="text-sm text-slate-600 whitespace-pre-line">{{ $block['body'] }}</p>
            @endif
        </section>
    @endforeach
</div>
@endsection
