@extends('layouts.admin')
@section('page_title', 'Order Return Requests')
@section('breadcrumbs', 'Exchanges / Returns')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Total</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($returnOrders as $order)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                    <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                    <td class="px-4 py-3">{{ $order->status }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                    <td class="px-4 py-3 text-right">
                        <form method="POST" action="{{ route('admin.returns.restock', $order) }}" class="inline">
                            @csrf
                            <button type="submit" class="btn-alvina px-3 py-1 rounded text-xs font-semibold">Approve &amp; Restock</button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No pending or processed returns.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $returnOrders->links() }}
@endsection
