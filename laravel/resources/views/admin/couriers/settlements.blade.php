@extends('layouts.admin')
@section('page_title', 'Courier COD Settlements')
@section('breadcrumbs', 'Couriers / COD Settlements')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.couriers.settlements.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Record COD Settlement</h2>
        <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($supportedCouriers as $code => $name)
                <option value="{{ $code }}">{{ $name }}</option>
            @endforeach
        </select>
        <input type="number" step="0.01" name="total_cod_collected" required placeholder="Total COD Collected (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="courier_charges" required placeholder="Courier Charges (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="received_amount" required placeholder="Net Received in Bank (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="reference_no" placeholder="Bank / Transfer Reference" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="notes" rows="2" placeholder="Notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Record Settlement</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Settlement #</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">COD</th><th class="px-4 py-3">Charges</th><th class="px-4 py-3">Received</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($settlements as $set)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $set->settlement_no }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $set->courier_code }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) $set->total_cod_collected, 0) }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) $set->courier_charges, 0) }}</td>
                        <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) $set->received_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $set->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No COD settlements recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $settlements->links() }}</div>
    </div>
</div>
@endsection
