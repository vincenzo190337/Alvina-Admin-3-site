@extends('layouts.admin')
@section('page_title', 'Marketing Campaign Calendar')
@section('breadcrumbs', 'Marketing / Calendar')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Scheduled Date</th><th class="px-4 py-3">Campaign</th><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($campaigns as $cmp)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $cmp->scheduled_at ?? 'Unscheduled' }}</td>
                    <td class="px-4 py-3 font-medium">{{ $cmp->name }}</td>
                    <td class="px-4 py-3">{{ $cmp->channel }}</td>
                    <td class="px-4 py-3">{{ $cmp->division }}</td>
                    <td class="px-4 py-3">{{ $cmp->status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No scheduled campaigns yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
