@extends('layouts.admin')
@section('page_title', 'Create Landing Page')
@section('breadcrumbs', 'Landing Pages / Create')

@section('content')
<form method="POST" action="{{ route('admin.landings.store') }}" class="alvina-card p-6 max-w-3xl space-y-5">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">New Campaign Landing Page</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input type="text" name="name" required placeholder="Page Name (e.g. Eid Silk Collection)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="slug" placeholder="Slug (auto-generated if blank)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <select name="page_category" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Dress','Skincare','Beauty Parlour','Combo Offer','Custom HTML'] as $cat)
                <option value="{{ $cat }}">{{ $cat }}</option>
            @endforeach
        </select>
        <select name="status" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
        </select>
    </div>
    <input type="text" name="page_title" placeholder="SEO / Hero Page Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <x-gallery-picker name="thumbnail" label="Landing Page Thumbnail / Hero Image" />
    <textarea name="description" rows="3" placeholder="Short campaign description..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
    <textarea name="blocks_json" rows="4" placeholder='Optional JSON blocks e.g. [{"type":"hero","title":"ALVINA Exclusive"}]' class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono">[]</textarea>
    <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Create & Save Version #1</button>
</form>
@endsection
