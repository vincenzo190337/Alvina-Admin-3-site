@extends('layouts.admin')
@section('page_title', 'Sales Summary')
@section('breadcrumbs', 'Dashboard / Sales Summary')

@section('content')
<div class="alvina-card p-5 flex items-center justify-between">
    <div>
        <p class="text-xs text-slate-500">Total Validated Sales Revenue</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">৳{{ number_format((float) $totalRevenue, 0) }}</p>
    </div>
    <a href="{{ route('admin.orders.export') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Export CSV</a>
</div>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Amount</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($orders as $order)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                    <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                    <td class="px-4 py-3">{{ $order->division }}</td>
                    <td class="px-4 py-3">{{ $order->status }}</td>
                    <td class="px-4 py-3 text-right font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No sales recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $orders->links() }}
@endsection
