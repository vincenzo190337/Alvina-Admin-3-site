@extends('layouts.storefront')

@section('title', 'Track Order — ALVINA')

@section('content')
<div class="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
        <h1 class="text-xl font-bold text-slate-900">Track Your Order</h1>
        <form method="GET" action="{{ route('storefront.track') }}" class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input type="text" name="order_number" required value="{{ request('order_number') }}" placeholder="Order # (e.g. ALV-...)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="phone" required value="{{ request('phone') }}" placeholder="Phone Number" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Track</button>
        </form>
    </div>

    @if(request()->filled('order_number') && !$order)
        <div class="border border-amber-200 bg-amber-50 rounded-xl p-4 text-sm text-amber-800">
            No matching order found for those details.
        </div>
    @elseif($order)
        <div class="border border-slate-200 rounded-xl p-6 bg-white space-y-4">
            <div class="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-3">
                <div>
                    <h2 class="text-lg font-bold text-slate-900">{{ $order->order_number }}</h2>
                    <p class="text-xs text-slate-500">Placed {{ $order->created_at?->format('d M Y, h:i A') }}</p>
                </div>
                <span class="px-3 py-1 rounded-lg bg-[#A085AB]/15 text-[#A085AB] text-xs font-semibold">{{ $order->status }}</span>
            </div>
            <div class="text-sm text-slate-700 space-y-1">
                <p>Courier: {{ $order->courier_name ?: 'Pending Dispatch' }}</p>
                <p>Tracking Code: {{ $order->tracking_code ?: '—' }}</p>
                <p>Total: ৳{{ number_format((float)$order->total_amount, 0) }} ({{ $order->payment_method }})</p>
            </div>
        </div>
    @endif
</div>
@endsection
