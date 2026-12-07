@extends('layouts.admin')
@section('page_title', 'Supplier Ledger — ' . $supplier->name)
@section('breadcrumbs', 'Purchases / Supplier Ledger')

@section('content')
<div class="alvina-card p-5 space-y-4">
    <h2 class="text-base font-bold text-slate-900">{{ $supplier->name }} ({{ $supplier->phone }})</h2>
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">PO #</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Paid</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($purchases as $po)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.purchases.show', $po) }}" class="text-[#A085AB] hover:underline">{{ $po->po_number ?? ('PO-' . $po->id) }}</a></td>
                    <td class="px-4 py-3">{{ $po->status }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float) $po->total_amount, 0) }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float) $po->paid_amount, 0) }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No purchase orders for this supplier yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
