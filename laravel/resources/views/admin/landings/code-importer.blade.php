@extends('layouts.admin')
@section('page_title', 'Sandboxed HTML / Code Importer')
@section('breadcrumbs', 'Landing Pages / Code Importer')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.landings.code-importer.import') }}" class="lg:col-span-2 alvina-card p-6 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Import HTML Landing Page (Sanitized)</h2>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input type="text" name="name" required placeholder="Landing Page Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="slug" placeholder="Custom Slug (optional)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        </div>
        <textarea name="raw_html" rows="10" required placeholder="<section>Paste safe HTML markup here...</section>" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"></textarea>
        <textarea name="custom_css" rows="4" placeholder="Optional CSS styles..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"></textarea>
        <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold">Sanitize & Import Page</button>
    </form>

    <form method="POST" action="{{ route('admin.landings.restore') }}" enctype="multipart/form-data" class="alvina-card p-6 space-y-4 h-fit">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Restore from JSON Export</h2>
        <input type="file" name="file" accept=".json,.txt" required class="w-full text-xs">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Restore Landing JSON</button>
    </form>
</div>
@endsection
