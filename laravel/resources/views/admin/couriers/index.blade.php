@extends('layouts.admin')

@section('page_title', 'Couriers & Fraud Check')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <livewire:bd-courier-fraud-lookup />

    <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <h3 class="text-base font-semibold text-slate-900">Record COD Settlement</h3>
        <form method="POST" action="{{ route('admin.couriers.settlements.store') }}" class="grid grid-cols-2 gap-3">
            @csrf
            <select name="courier_code" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach($supportedCouriers as $code => $name)
                    <option value="{{ $code }}">{{ $name }}</option>
                @endforeach
            </select>
            <input type="text" name="reference_no" placeholder="Bank / Trx Ref" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="total_cod_collected" required step="0.01" placeholder="Collected COD (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="courier_charges" required step="0.01" placeholder="Charges (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" name="received_amount" required step="0.01" placeholder="Received Amount (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina rounded-lg text-sm font-medium py-2">Save Settlement</button>
        </form>
    </div>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <div class="px-5 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900">Recent Shipments (7 BD Couriers)</div>
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">COD</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($shipments as $ship)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $ship->order?->order_number ?? '—' }}</td>
                    <td class="px-4 py-3 uppercase">{{ $ship->courier_code }}</td>
                    <td class="px-4 py-3">{{ $ship->tracking_code }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float)$ship->cod_amount, 0) }}</td>
                    <td class="px-4 py-3">{{ $ship->courier_status }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No courier shipments dispatched yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
