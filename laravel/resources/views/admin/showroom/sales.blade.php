@extends('layouts.admin')
@section('page_title', 'Showroom Sales History')
@section('breadcrumbs', 'Showroom POS / Sales')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Invoice #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Cashier</th><th class="px-4 py-3">Total</th><th class="px-4 py-3 text-right">Actions</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($sales as $sale)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.showroom.sales.show', $sale) }}" class="text-[#A085AB] hover:underline">{{ $sale->invoice_no }}</a></td>
                    <td class="px-4 py-3">{{ $sale->customer_name }} {{ $sale->customer_phone ? '(' . $sale->customer_phone . ')' : '' }}</td>
                    <td class="px-4 py-3">{{ $sale->payment_method }}</td>
                    <td class="px-4 py-3 text-xs">{{ $sale->cashier_name }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $sale->total_amount, 0) }}</td>
                    <td class="px-4 py-3 text-right space-x-2">
                        <a href="{{ route('admin.showroom.sales.show', $sale) }}" class="text-xs text-[#A085AB] hover:underline">View</a>
                        <a href="{{ route('admin.showroom.sales.receipt', $sale) }}" target="_blank" class="text-xs text-slate-600 hover:underline">80mm Receipt</a>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No showroom sales recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $sales->links() }}
@endsection
