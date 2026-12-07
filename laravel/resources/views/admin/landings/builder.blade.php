@extends('layouts.admin')
@section('page_title', 'Landing Builder: ' . $page->name)
@section('breadcrumbs', 'Landing Pages / Builder / ' . $page->name)

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.store') }}" class="lg:col-span-2 alvina-card p-6 space-y-4">
        @csrf
        <input type="hidden" name="id" value="{{ $page->id }}">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <h2 class="text-base font-bold text-slate-900">Visual & Block Editor ({{ $page->status }})</h2>
            <div class="flex gap-2">
                <a href="{{ route('storefront.landing', $page->slug) }}" target="_blank" class="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold">Preview Live</a>
                <a href="{{ route('admin.landings.export', $page) }}" class="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold">Export JSON</a>
            </div>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="text" name="name" value="{{ $page->name }}" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="slug" value="{{ $page->slug }}" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
            <input type="text" name="page_title" value="{{ $page->page_title }}" placeholder="Page Title" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="status" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                @foreach(['Draft','Published','Scheduled'] as $st)
                    <option value="{{ $st }}" @selected($page->status === $st)>{{ $st }}</option>
                @endforeach
            </select>
        </div>
        <x-gallery-picker name="thumbnail" label="Featured Hero / Thumbnail Image" :value="$page->thumbnail ?? ''" />
        <textarea name="description" rows="2" placeholder="Description..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ $page->description }}</textarea>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">Builder Blocks JSON</label>
            <textarea name="blocks_json" rows="10" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">{{ json_encode($page->blocks ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) }}</textarea>
        </div>
        <div class="flex gap-3">
            <button type="submit" class="btn-alvina px-5 py-2.5 rounded-lg text-sm font-semibold">Save New Version</button>
        </div>
    </form>

    <div class="space-y-4">
        <div class="alvina-card p-5 space-y-3">
            <h3 class="text-sm font-semibold text-slate-900">Publish Controls</h3>
            <form method="POST" action="{{ route('admin.landings.publish', $page) }}">
                @csrf
                <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-xs font-semibold">Publish Landing Page Live</button>
            </form>
        </div>

        <div class="alvina-card p-5 space-y-3">
            <h3 class="text-sm font-semibold text-slate-900">Version History & Rollback</h3>
            @forelse($page->versions as $ver)
                <div class="flex items-center justify-between border border-slate-200 rounded-lg p-2.5 text-xs">
                    <div><div class="font-semibold">Version #{{ $ver->version_number }}</div><div class="text-slate-500">{{ $ver->saved_by }} &bull; {{ $ver->created_at?->diffForHumans() }}</div></div>
                    <form method="POST" action="{{ route('admin.landings.rollback', [$page, $ver]) }}">
                        @csrf
                        <button type="submit" class="px-2.5 py-1 rounded border border-slate-300 font-semibold hover:bg-slate-50">Restore</button>
                    </form>
                </div>
            @empty
                <p class="text-xs text-slate-400">No saved versions yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
