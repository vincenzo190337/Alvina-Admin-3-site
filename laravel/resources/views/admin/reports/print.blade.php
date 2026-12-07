@extends('layouts.app')

@section('content')
<div class="max-w-4xl mx-auto p-8 bg-white">
    <div class="flex items-center justify-between border-b border-slate-300 pb-4 mb-6">
        <div>
            <h1 class="text-2xl font-bold text-slate-900">ALVINA — {{ strtoupper($reportType) }} REPORT</h1>
            <p class="text-xs text-slate-500">Mohammadpur, Adabor, Dhaka-1207 &bull; 01956591199 &bull; Printed {{ now()->format('d M Y H:i') }}</p>
        </div>
        <button type="button" onclick="window.print()" class="no-print btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Print Report</button>
    </div>

    <h2 class="text-sm font-bold uppercase text-slate-700 mb-2">Recent Orders</h2>
    <table class="w-full text-xs border border-slate-200 mb-6">
        <thead class="bg-slate-50 border-b border-slate-200">
            <tr><th class="p-2 text-left">Order #</th><th class="p-2 text-left">Customer</th><th class="p-2 text-left">Division</th><th class="p-2 text-right">Total</th><th class="p-2 text-left">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @foreach($orders as $order)
                <tr>
                    <td class="p-2 font-mono">{{ $order->order_number }}</td>
                    <td class="p-2">{{ $order->customer_name }}</td>
                    <td class="p-2">{{ $order->division }}</td>
                    <td class="p-2 text-right font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                    <td class="p-2">{{ $order->status }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <h2 class="text-sm font-bold uppercase text-slate-700 mb-2">Recent Financial Transactions</h2>
    <table class="w-full text-xs border border-slate-200">
        <thead class="bg-slate-50 border-b border-slate-200">
            <tr><th class="p-2 text-left">Type</th><th class="p-2 text-left">Method</th><th class="p-2 text-right">Net Amount</th><th class="p-2 text-left">Reference</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @foreach($transactions as $tx)
                <tr>
                    <td class="p-2">{{ $tx->type }}</td>
                    <td class="p-2">{{ $tx->payment_method }}</td>
                    <td class="p-2 text-right font-semibold">৳{{ number_format((float) $tx->net_amount, 0) }}</td>
                    <td class="p-2 font-mono">{{ $tx->reference_no ?? '-' }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
@endsection
