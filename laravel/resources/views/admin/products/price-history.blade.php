@extends('layouts.admin')
@section('page_title', 'Price Change History')
@section('breadcrumbs', 'Products / Price History')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Action</th><th class="px-4 py-3">Actor</th><th class="px-4 py-3">Date</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($entries as $e)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $e->action }}</td>
                    <td class="px-4 py-3">{{ $e->actor_name }}</td>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $e->created_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No price change history logged yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $entries->links() }}
@endsection
