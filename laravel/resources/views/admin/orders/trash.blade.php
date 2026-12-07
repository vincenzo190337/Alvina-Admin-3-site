@extends('layouts.admin')
@section('page_title', 'Deleted Orders (Trash)')
@section('breadcrumbs', 'Orders / Trash')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Deleted At</th><th class="px-4 py-3 text-right">Actions</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($orders as $order)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $order->order_number }}</td>
                    <td class="px-4 py-3">{{ $order->customer_name }} ({{ $order->customer_phone }})</td>
                    <td class="px-4 py-3">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $order->deleted_at?->format('d M Y, h:i A') }}</td>
                    <td class="px-4 py-3 text-right space-x-2">
                        <form method="POST" action="{{ route('admin.orders.restore', $order->id) }}" class="inline">
                            @csrf
                            <button type="submit" class="text-xs font-semibold text-[#A085AB] hover:underline">Restore</button>
                        </form>
                        <form method="POST" action="{{ route('admin.orders.purge', $order->id) }}" class="inline">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="text-xs font-semibold text-red-600 hover:underline">Purge</button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">Trash is empty.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $orders->links() }}
@endsection
