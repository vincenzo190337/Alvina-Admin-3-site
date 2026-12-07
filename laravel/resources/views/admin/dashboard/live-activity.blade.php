@extends('layouts.admin')
@section('page_title', 'Live Activity Feed')
@section('breadcrumbs', 'Dashboard / Live Activity')

@section('content')
<div class="alvina-card divide-y divide-slate-100">
    @forelse($logs as $log)
        <div class="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
                <p class="font-medium text-slate-900">{{ $log->action }}</p>
                <p class="text-xs text-slate-500">{{ $log->module }} &middot; {{ $log->actor_name }} ({{ $log->ip_address }})</p>
            </div>
            <span class="text-xs text-slate-400 shrink-0">{{ $log->created_at?->diffForHumans() }}</span>
        </div>
    @empty
        <div class="p-8 text-center text-sm text-slate-400">No activity logs recorded yet.</div>
    @endforelse
</div>
{{ $logs->links() }}
@endsection
