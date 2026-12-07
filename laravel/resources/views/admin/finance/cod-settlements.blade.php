@extends('layouts.admin')
@section('page_title', 'COD Settlements')
@section('breadcrumbs', 'Finance / COD Settlements')

@section('content')
<div class="space-y-4">
    <div class="flex justify-end">
        <a href="{{ route('admin.couriers.settlements') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Record New Courier Settlement</a>
    </div>
    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Settlement #</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">COD Collected</th><th class="px-4 py-3">Charges</th><th class="px-4 py-3">Received</th><th class="px-4 py-3">Status</th></tr>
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
    </div>
    {{ $settlements->links() }}
</div>
@endsection
