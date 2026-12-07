@extends('layouts.admin')
@section('page_title', 'Barcode Label Generator')
@section('breadcrumbs', 'Products / Barcodes')

@section('content')
<div class="flex justify-end no-print">
    <button onclick="window.print()" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Print Labels</button>
</div>

<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
    @forelse($products as $p)
        <div class="bg-white border border-slate-300 rounded-lg p-4 text-center space-y-1">
            <div class="text-[10px] font-bold tracking-widest uppercase">ALVINA</div>
            <div class="text-xs font-semibold truncate">{{ $p->name }}</div>
            <div class="font-mono text-xs tracking-widest bg-slate-100 py-1 rounded">{{ $p->barcode ?: $p->sku }}</div>
            <div class="text-sm font-bold text-[#A085AB]">৳{{ number_format((float) ($p->discount_price ?: $p->selling_price), 0) }}</div>
        </div>
    @empty
        <div class="col-span-full alvina-card p-8 text-center text-sm text-slate-400">No products available for barcode labels.</div>
    @endforelse
</div>
@endsection
