@extends('layouts.admin')
@section('page_title', 'Failed & Held Deliveries')
@section('breadcrumbs', 'Couriers / Failed Deliveries')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">COD</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($shipments as $sh)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $sh->tracking_code }}</td>
                    <td class="px-4 py-3 uppercase text-xs">{{ $sh->courier_code }}</td>
                    <td class="px-4 py-3">{{ $sh->order?->order_number ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $sh->recipient_name }} ({{ $sh->recipient_phone }})</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $sh->cod_amount, 0) }}</td>
                    <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-xs">{{ $sh->courier_status }}</span></td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No failed or held deliveries.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $shipments->links() }}
@endsection
