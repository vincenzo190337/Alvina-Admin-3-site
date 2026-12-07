@extends('layouts.admin')
@section('page_title', 'Landing Page Analytics')
@section('breadcrumbs', 'Landing Pages / Analytics')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Time</th><th class="px-4 py-3">Landing Page</th><th class="px-4 py-3">Event</th><th class="px-4 py-3">Session / Source</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($events as $ev)
                <tr>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $ev->created_at?->toDateTimeString() }}</td>
                    <td class="px-4 py-3 font-medium">{{ $ev->landingPage?->name ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $ev->event_type ?? 'view' }}</td>
                    <td class="px-4 py-3 text-xs font-mono">{{ $ev->utm_source ?? $ev->session_id ?? '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No landing page analytics events yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $events->links() }}
@endsection
