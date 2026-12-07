@extends('layouts.admin')
@section('page_title', 'Customer Alerts History')
@section('breadcrumbs', 'Operations / Customer Alerts')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Template</th><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Sent At</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($alerts as $alert)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $alert->customer?->name ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $alert->template?->name ?? '-' }}</td>
                    <td class="px-4 py-3 uppercase text-xs">{{ $alert->channel ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $alert->status }}</td>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $alert->created_at?->format('d M Y H:i') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No customer alerts dispatched yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $alerts->links() }}
@endsection
