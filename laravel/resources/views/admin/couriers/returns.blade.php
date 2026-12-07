@extends('layouts.admin')
@section('page_title', 'Courier Returns')
@section('breadcrumbs', 'Couriers / Returns')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Return #</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Reason</th><th class="px-4 py-3">Charge</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($returns as $ret)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $ret->return_code ?? ('RET-' . $ret->id) }}</td>
                    <td class="px-4 py-3">{{ $ret->order?->order_number ?? '-' }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $ret->shipment?->tracking_code ?? '-' }}</td>
                    <td class="px-4 py-3 text-xs">{{ $ret->reason ?? '-' }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float) ($ret->return_charge ?? 0), 0) }}</td>
                    <td class="px-4 py-3">{{ $ret->status ?? 'Returned' }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No courier returns recorded.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $returns->links() }}
@endsection
