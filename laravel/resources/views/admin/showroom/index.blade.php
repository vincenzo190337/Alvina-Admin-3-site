@extends('layouts.admin')

@section('page_title', 'Showroom POS')

@section('content')
<livewire:pos-terminal />

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <div class="px-5 py-3 border-b border-slate-200 font-semibold text-sm text-slate-900">Recent Showroom Sales</div>
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Invoice</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Payment</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Sold At</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($sales as $sale)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $sale->invoice_no }}</td>
                    <td class="px-4 py-3">{{ $sale->customer_name ?: 'Walk-in' }}</td>
                    <td class="px-4 py-3">{{ $sale->payment_method }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$sale->total_amount, 0) }}</td>
                    <td class="px-4 py-3 text-slate-500">{{ $sale->sold_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No showroom sales recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
