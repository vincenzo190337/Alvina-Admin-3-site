@extends('layouts.admin')
@section('page_title', 'Landing Pages Overview')
@section('breadcrumbs', 'Landing Pages / Overview')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 flex-1">
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Total Pages</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalPages }}</div></div>
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Published Live</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $publishedPages }}</div></div>
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Captured Leads</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $totalLeads }}</div></div>
            <div class="alvina-card p-4"><div class="text-xs text-slate-500">Active A/B Tests</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $runningExperiments }}</div></div>
        </div>
        <a href="{{ route('admin.landings.create') }}" class="btn-alvina px-4 py-2.5 rounded-lg text-xs font-semibold">+ Create Landing Page</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Page Name</th><th class="px-4 py-3">Slug</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($recentPages as $page)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $page->name }}</td>
                        <td class="px-4 py-3 font-mono text-xs">/p/{{ $page->slug }}</td>
                        <td class="px-4 py-3">{{ $page->page_category }}</td>
                        <td class="px-4 py-3">{{ $page->status }}</td>
                        <td class="px-4 py-3 text-right space-x-2">
                            <a href="{{ route('admin.landings.builder', $page) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Builder</a>
                            <a href="{{ route('storefront.landing', $page->slug) }}" target="_blank" class="text-xs text-slate-600 hover:underline">Preview</a>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No landing pages created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
