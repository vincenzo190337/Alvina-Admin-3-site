@extends('layouts.admin')
@section('page_title', 'Dispatch Manifests')
@section('breadcrumbs', 'Couriers / Manifests')

@section('content')
<div class="space-y-4">
    <div class="flex items-center justify-between no-print">
        <h2 class="text-base font-semibold text-slate-900">Handover Manifest (Latest {{ $shipments->count() }} Parcels)</h2>
        <button type="button" onclick="window.print()" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Print Manifest</button>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">#</th><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Recipient</th><th class="px-4 py-3">Address</th><th class="px-4 py-3">COD</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($shipments as $i => $sh)
                    <tr>
                        <td class="px-4 py-3">{{ $i + 1 }}</td>
                        <td class="px-4 py-3 font-mono text-xs">{{ $sh->tracking_code }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $sh->courier_code }}</td>
                        <td class="px-4 py-3">{{ $sh->order?->order_number ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sh->recipient_name }} ({{ $sh->recipient_phone }})</td>
                        <td class="px-4 py-3 text-xs">{{ $sh->recipient_address }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $sh->cod_amount, 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No shipments for manifest.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
