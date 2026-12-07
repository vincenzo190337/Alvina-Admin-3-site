@extends('layouts.app')
@section('title', '80mm Thermal Receipt — ' . $sale->invoice_no)

@section('content')
<div class="max-w-xs mx-auto my-6 p-4 border border-slate-300 bg-white font-mono text-xs space-y-3">
    <div class="text-center border-b border-dashed border-slate-400 pb-2">
        <div class="text-base font-extrabold tracking-widest">ALVINA</div>
        <div>Mohammadpur, Adabor, Dhaka-1207</div>
        <div>Phone: 01956591199</div>
        <button onclick="window.print()" class="btn-alvina px-3 py-1 rounded mt-2 no-print">Print Receipt</button>
    </div>
    <div class="space-y-0.5">
        <div>Invoice: {{ $sale->invoice_no }}</div>
        <div>Date: {{ $sale->sold_at?->format('d M Y H:i') }}</div>
        <div>Customer: {{ $sale->customer_name }}</div>
    </div>
    <div class="border-y border-dashed border-slate-400 py-2 space-y-1">
        @foreach(($sale->items ?? []) as $item)
            <div class="flex justify-between">
                <span>{{ $item['name'] ?? 'Item' }} x{{ $item['quantity'] ?? 1 }}</span>
                <span>৳{{ number_format((float) (($item['unit_price'] ?? 0) * ($item['quantity'] ?? 1)), 0) }}</span>
            </div>
        @endforeach
    </div>
    <div class="flex justify-between font-bold text-sm">
        <span>TOTAL ({{ $sale->payment_method }})</span>
        <span>৳{{ number_format((float) $sale->total_amount, 0) }}</span>
    </div>
    <div class="text-center text-[10px] text-slate-500 pt-2">Thank you for shopping at ALVINA!</div>
</div>
@endsection
