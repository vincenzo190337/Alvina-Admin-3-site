@extends('layouts.admin')
@section('page_title', 'Website Orders')
@section('breadcrumbs', 'Website / Orders & Customers / Orders')

@section('content')
<div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <form method="GET" action="{{ route('admin.website.orders') }}" class="flex items-center gap-2">
            <select name="status" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="All">All Statuses</option>
                @foreach(['New','Confirmed','Packaging','Shipped','Delivered','Returned','Cancelled'] as $st)
                    <option value="{{ $st }}" @selected(request('status') === $st)>{{ $st }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Filter</button>
        </form>
        <a href="{{ route('admin.website.orders.export') }}" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50">Export CSV</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                    <th class="px-4 py-3">Order #</th>
                    <th class="px-4 py-3">Customer</th>
                    <th class="px-4 py-3">Source</th>
                    <th class="px-4 py-3">Division</th>
                    <th class="px-4 py-3">Total</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Quick Status</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($orders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium">
                            <a href="{{ route('admin.website.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a>
                        </td>
                        <td class="px-4 py-3">{{ $order->customer_name }}<div class="text-xs text-slate-500">{{ $order->customer_phone }}</div></td>
                        <td class="px-4 py-3">{{ $order->source }}</td>
                        <td class="px-4 py-3">{{ $order->division }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-xs">{{ $order->status }}</span></td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.website.orders.status', $order) }}" class="inline-flex items-center gap-1">
                                @csrf
                                @method('PATCH')
                                <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                    @foreach(['New','Confirmed','Packaging','Shipped','Delivered','Returned','Cancelled'] as $st)
                                        <option value="{{ $st }}" @selected($order->status === $st)>{{ $st }}</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="btn-alvina px-2.5 py-1 rounded text-xs font-semibold">Save</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="px-4 py-8 text-center text-slate-400">No website or landing orders found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $orders->links() }}
</div>
@endsection
