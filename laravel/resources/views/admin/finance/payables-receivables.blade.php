@extends('layouts.admin')
@section('page_title', 'Payables & Receivables')
@section('breadcrumbs', 'Finance / Payables & Receivables')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Customer Receivables (Order Dues)</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Due</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($receivables as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                        <td class="px-4 py-3">{{ $order->customer_name }}</td>
                        <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) $order->due_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $order->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No receivables pending.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Supplier Payables (Purchase Dues)</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Purchase #</th><th class="px-4 py-3">Supplier</th><th class="px-4 py-3">Due Amount</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($payables as $pur)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $pur->purchase_no }}</td>
                        <td class="px-4 py-3">{{ $pur->supplier?->name ?? '-' }}</td>
                        <td class="px-4 py-3 font-semibold text-rose-700">৳{{ number_format((float) $pur->due_amount, 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No supplier dues pending.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
