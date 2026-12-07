@extends('layouts.admin')
@section('page_title', 'Website Search Logs')
@section('breadcrumbs', 'Website / Analytics & SEO / Search Logs')

@section('content')
<div class="space-y-4">
    <div class="flex items-center justify-between">
        <h2 class="text-base font-semibold text-slate-900">Storefront Search Queries</h2>
        <form method="POST" action="{{ route('admin.website.search-logs.clear') }}">
            @csrf
            @method('DELETE')
            <button type="submit" class="px-4 py-2 rounded-lg border border-rose-300 text-rose-700 text-xs font-semibold">Clear Search Logs</button>
        </form>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Query</th><th class="px-4 py-3">Hits</th><th class="px-4 py-3">Last Searched</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($logs as $log)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $log['query'] ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $log['count'] ?? 1 }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $log['searched_at'] ?? '-' }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No search logs recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
