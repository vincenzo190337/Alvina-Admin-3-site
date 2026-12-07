@extends('layouts.admin')
@section('page_title', 'Customer Advance Payments')
@section('breadcrumbs', 'Finance / Advances')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Order Total</th><th class="px-4 py-3">Advance Paid</th><th class="px-4 py-3">Remaining Due</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($advanceOrders as $order)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                    <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                    <td class="px-4 py-3">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                    <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) $order->advance_paid, 0) }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float) $order->due_amount, 0) }}</td>
                    <td class="px-4 py-3">{{ $order->status }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No advance-paid orders yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $advanceOrders->links() }}
@endsection
