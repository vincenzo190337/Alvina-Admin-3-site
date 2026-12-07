@extends('layouts.admin')

@section('page_title', 'Order ' . $order->order_number)

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div class="flex justify-between items-center border-b border-slate-100 pb-3">
            <div>
                <h2 class="text-lg font-bold text-slate-900">{{ $order->order_number }}</h2>
                <p class="text-xs text-slate-500">{{ $order->division }} &middot; {{ $order->channel_type }}</p>
            </div>
            <a href="{{ route('admin.orders.invoice', $order) }}" target="_blank" class="btn-alvina px-4 py-2 rounded-lg text-xs font-medium">Print Invoice</a>
        </div>

        <table class="w-full text-sm">
            <thead class="text-xs uppercase text-slate-500 border-b border-slate-200">
                <tr><th class="py-2 text-left">Item</th><th class="py-2">Qty</th><th class="py-2 text-right">Total</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($order->items as $item)
                    <tr>
                        <td class="py-2">{{ $item->product_name }} @if($item->size) ({{ $item->size }}) @endif</td>
                        <td class="py-2 text-center">{{ $item->quantity }}</td>
                        <td class="py-2 text-right">৳{{ number_format((float)$item->line_total, 0) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h3 class="text-base font-semibold text-slate-900">Dispatch via Courier</h3>
        <form method="POST" action="{{ route('admin.couriers.dispatch') }}" class="space-y-3">
            @csrf
            <input type="hidden" name="order_id" value="{{ $order->id }}">
            <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach($couriers as $code => $name)
                    <option value="{{ $code }}">{{ $name }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-sm font-medium">Book Parcel</button>
        </form>
        @if($order->tracking_code)
            <div class="text-xs text-slate-600 pt-2 border-t border-slate-100">
                Courier: {{ $order->courier_name }}<br>
                Tracking: {{ $order->tracking_code }}
            </div>
        @endif
    </div>
</div>
@endsection
