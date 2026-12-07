@extends('layouts.admin')
@section('page_title', 'Website CMS Pages')
@section('breadcrumbs', 'Website / Design & Content / Pages')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.website.pages.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create / Update Page</h2>
        <input type="text" name="slug" required placeholder="Slug (e.g. about, shipping-policy, faq)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="title" required placeholder="Page Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="content" rows="8" required placeholder="Page content (HTML or text)..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save CMS Page</button>
    </form>

    <div class="lg:col-span-2 space-y-3">
        @forelse($pages as $slug => $page)
            <div class="alvina-card p-4 flex items-start justify-between gap-4">
                <div>
                    <div class="text-sm font-semibold text-slate-900">{{ $page['title'] ?? $slug }}</div>
                    <div class="text-xs text-[#A085AB] font-mono">/page/{{ $page['slug'] ?? $slug }}</div>
                    <p class="text-xs text-slate-600 mt-2 line-clamp-3">{{ strip_tags($page['content'] ?? '') }}</p>
                </div>
                <form method="POST" action="{{ route('admin.website.pages.destroy', $page['slug'] ?? $slug) }}">
                    @csrf
                    @method('DELETE')
                    <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                </form>
            </div>
        @empty
            <div class="alvina-card p-8 text-center text-sm text-slate-400">No custom CMS pages yet.</div>
        @endforelse
    </div>
</div>
@endsection
