@extends('layouts.admin')
@section('page_title', 'Sales & Orders Report')
@section('breadcrumbs', 'Reports / Sales & Orders')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <form method="GET" action="{{ route('admin.reports.sales') }}" class="flex flex-wrap items-center gap-2">
            <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="All">All Divisions</option>
                @foreach(['Dress','Skincare','Beauty Parlour'] as $div)
                    <option value="{{ $div }}" @selected(request('division') === $div)>{{ $div }}</option>
                @endforeach
            </select>
            <select name="status" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="All">All Statuses</option>
                @foreach(['New','Confirmed','Packaging','Shipped','Delivered','Returned','Cancelled'] as $st)
                    <option value="{{ $st }}" @selected(request('status') === $st)>{{ $st }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Filter</button>
        </form>
        <div class="flex gap-2">
            <a href="{{ route('admin.reports.export', 'orders') }}" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Export CSV</a>
            <a href="{{ route('admin.reports.print', 'sales') }}" target="_blank" class="btn-alvina px-3 py-2 rounded-lg text-xs font-semibold">Print</a>
        </div>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        @foreach($statusBreakdown as $row)
            <div class="alvina-card p-3">
                <div class="text-xs text-slate-500">{{ $row->status }}</div>
                <div class="text-lg font-bold text-slate-900">{{ $row->total }}</div>
                <div class="text-xs text-[#A085AB]">৳{{ number_format((float) $row->amount, 0) }}</div>
            </div>
        @endforeach
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Payment</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($orders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                        <td class="px-4 py-3">{{ $order->customer_name }}</td>
                        <td class="px-4 py-3">{{ $order->division }}</td>
                        <td class="px-4 py-3">{{ $order->payment_method }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $order->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No orders match filters.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $orders->links() }}
</div>
@endsection
