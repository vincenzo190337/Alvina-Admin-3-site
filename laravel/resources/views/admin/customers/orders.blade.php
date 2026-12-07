@extends('layouts.admin')
@section('page_title', 'Orders for ' . $customer->name)
@section('breadcrumbs', 'Customers / ' . $customer->name . ' / Orders')

@section('content')
<div class="space-y-4">
    <div class="flex items-center justify-between">
        <div class="text-sm text-slate-600">Phone: <span class="font-semibold text-slate-900">{{ $customer->phone }}</span></div>
        <a href="{{ route('admin.customers.show', $customer) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">&larr; Back to Profile</a>
    </div>
    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Source</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Items</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($orders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                        <td class="px-4 py-3">{{ $order->source }}</td>
                        <td class="px-4 py-3">{{ $order->division }}</td>
                        <td class="px-4 py-3">{{ $order->items->count() }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $order->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No orders found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $orders->links() }}
</div>
@endsection
