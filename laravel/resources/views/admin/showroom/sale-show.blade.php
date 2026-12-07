@extends('layouts.admin')
@section('page_title', 'POS Invoice ' . $sale->invoice_no)
@section('breadcrumbs', 'Showroom POS / ' . $sale->invoice_no)

@section('content')
<div class="alvina-card p-6 space-y-4 max-w-3xl">
    <div class="flex items-center justify-between">
        <div>
            <h2 class="text-lg font-bold text-slate-900">{{ $sale->invoice_no }}</h2>
            <p class="text-xs text-slate-500">Customer: {{ $sale->customer_name }} &middot; Cashier: {{ $sale->cashier_name }}</p>
        </div>
        <a href="{{ route('admin.showroom.sales.receipt', $sale) }}" target="_blank" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Print 80mm Receipt</a>
    </div>
    <table class="w-full text-sm text-left border-t border-slate-100">
        <thead class="text-xs uppercase text-slate-500"><tr><th class="py-2">Item</th><th class="py-2">Qty</th><th class="py-2 text-right">Amount</th></tr></thead>
        <tbody class="divide-y divide-slate-100">
            @foreach(($sale->items ?? []) as $line)
                <tr>
                    <td class="py-2">{{ $line['name'] ?? 'Item' }}</td>
                    <td class="py-2">{{ $line['quantity'] ?? 1 }}</td>
                    <td class="py-2 text-right font-semibold">৳{{ number_format((float) (($line['unit_price'] ?? 0) * ($line['quantity'] ?? 1)), 0) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
    <div class="border-t border-slate-100 pt-3 flex justify-between font-bold text-base">
        <span>Total Paid ({{ $sale->payment_method }})</span>
        <span class="text-[#A085AB]">৳{{ number_format((float) $sale->total_amount, 0) }}</span>
    </div>
</div>
@endsection
