@extends('layouts.admin')
@section('page_title', 'Order Audit History')
@section('breadcrumbs', 'Orders / Audit History')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order</th><th class="px-4 py-3">From &rarr; To</th><th class="px-4 py-3">Changed By</th><th class="px-4 py-3">Note</th><th class="px-4 py-3">Time</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($history as $h)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $h->order?->order_number ?? ('#' . $h->order_id) }}</td>
                    <td class="px-4 py-3">{{ $h->from_status ?? 'New' }} &rarr; <span class="font-semibold text-[#A085AB]">{{ $h->to_status }}</span></td>
                    <td class="px-4 py-3">{{ $h->changed_by ?? 'System' }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ $h->note }}</td>
                    <td class="px-4 py-3 text-xs text-slate-400">{{ $h->created_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No order status transitions logged yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $history->links() }}
@endsection
