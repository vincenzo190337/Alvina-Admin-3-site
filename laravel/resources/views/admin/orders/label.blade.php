@extends('layouts.app')
@section('title', 'Shipping Label — ' . $order->order_number)

@section('content')
<div class="max-w-md mx-auto my-8 border-2 border-slate-900 p-5 bg-white space-y-4">
    <div class="flex items-center justify-between border-b border-slate-300 pb-3">
        <div>
            <div class="text-lg font-extrabold tracking-widest">ALVINA</div>
            <div class="text-[11px] text-slate-500">Mohammadpur, Adabor, Dhaka-1207 &middot; 01956591199</div>
        </div>
        <button onclick="window.print()" class="btn-alvina px-3 py-1.5 rounded text-xs font-semibold no-print">Print Label</button>
    </div>

    <div class="space-y-1 text-sm">
        <div class="text-xs uppercase text-slate-500 font-semibold">Order #</div>
        <div class="text-xl font-bold font-mono">{{ $order->order_number }}</div>
        <div class="text-xs text-slate-500">{{ $order->division }} &middot; {{ $order->delivery_zone }}</div>
    </div>

    <div class="border-t border-slate-200 pt-3 text-sm space-y-1">
        <div class="text-xs uppercase text-slate-500 font-semibold">Deliver To</div>
        <div class="font-bold">{{ $order->customer_name }}</div>
        <div>{{ $order->customer_phone }}</div>
        <div class="text-xs text-slate-700">{{ $order->shipping_address }}</div>
    </div>

    <div class="border-t border-slate-200 pt-3 flex items-center justify-between text-sm">
        <span class="font-semibold">COD / Payable:</span>
        <span class="text-lg font-extrabold">৳{{ number_format((float) $order->due_amount, 0) }}</span>
    </div>

    @if($order->shipments->isNotEmpty())
        <div class="border-t border-slate-200 pt-2 text-xs text-slate-600">
            Courier: {{ $order->shipments->first()->courier_code }} &middot; Tracking: {{ $order->shipments->first()->tracking_code ?? 'Pending' }}
        </div>
    @endif
</div>
@endsection
