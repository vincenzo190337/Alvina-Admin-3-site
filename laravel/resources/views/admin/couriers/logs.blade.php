@extends('layouts.admin')
@section('page_title', 'Courier API Logs')
@section('breadcrumbs', 'Couriers / API Logs')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Time</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Endpoint / Action</th><th class="px-4 py-3">HTTP</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($apiLogs as $log)
                <tr>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $log->created_at?->toDateTimeString() }}</td>
                    <td class="px-4 py-3 uppercase text-xs font-semibold">{{ $log->courier_code }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $log->endpoint ?? $log->action ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $log->status_code ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $log->is_success ? 'Success' : 'Failed' }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No courier API logs yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $apiLogs->links() }}
@endsection
