@extends('layouts.admin')
@section('page_title', 'System & Order Alerts')
@section('breadcrumbs', 'Dashboard / Alerts')

@section('content')
<div class="alvina-card divide-y divide-slate-100">
    @forelse($notifications as $note)
        <div class="p-4 flex items-center justify-between gap-4 text-sm">
            <div>
                <p class="font-semibold text-slate-900">{{ $note->title }}</p>
                <p class="text-xs text-slate-600 mt-0.5">{{ $note->body }}</p>
            </div>
            <span class="text-xs text-slate-400">{{ $note->created_at?->diffForHumans() }}</span>
        </div>
    @empty
        <div class="p-8 text-center text-sm text-slate-400">No alerts at the moment.</div>
    @endforelse
</div>
{{ $notifications->links() }}
@endsection
