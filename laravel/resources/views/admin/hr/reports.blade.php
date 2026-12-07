@extends('layouts.admin')
@section('page_title', 'Staff Activity Audit Reports')
@section('breadcrumbs', 'HR & Staff / Activity Reports')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Time</th><th class="px-4 py-3">Actor</th><th class="px-4 py-3">Module</th><th class="px-4 py-3">Action</th><th class="px-4 py-3">IP</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($logs as $log)
                <tr>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $log->occurred_at ?? $log->created_at }}</td>
                    <td class="px-4 py-3 font-medium">{{ $log->actor_name ?? 'System' }}</td>
                    <td class="px-4 py-3 uppercase text-xs">{{ $log->module }}</td>
                    <td class="px-4 py-3">{{ $log->action }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $log->ip_address ?? '-' }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No staff activity logs recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $logs->links() }}
@endsection
