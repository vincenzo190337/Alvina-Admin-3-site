@extends('layouts.admin')
@section('page_title', 'Pending Approvals Queue')
@section('breadcrumbs', 'Operations / Approvals')

@section('content')
<div class="space-y-6">
    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Orders Pending Supervisor Decision</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Total</th><th class="px-4 py-3 text-right">Decision</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($pendingOrders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                        <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                        <td class="px-4 py-3">{{ $order->status }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.operations.approvals.decide', $order->id) }}" class="inline-flex gap-2">
                                @csrf
                                <button type="submit" name="decision" value="approve" class="px-3 py-1 rounded bg-emerald-600 text-white text-xs font-semibold">Approve</button>
                                <button type="submit" name="decision" value="reject" class="px-3 py-1 rounded bg-rose-600 text-white text-xs font-semibold">Cancel</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No orders waiting supervisor approval.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
