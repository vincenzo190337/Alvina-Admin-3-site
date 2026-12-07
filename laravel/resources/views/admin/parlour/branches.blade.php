@extends('layouts.admin')
@section('page_title', 'Parlour Branches')
@section('breadcrumbs', 'Beauty Parlour / Branches')

@section('content')
<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    <div class="alvina-card p-5 space-y-1">
        <div class="text-xs font-semibold uppercase text-[#A085AB]">Flagship Parlour & Showroom</div>
        <div class="text-base font-bold text-slate-900">ALVINA Flagship — Mohammadpur</div>
        <p class="text-xs text-slate-600">Mohammadpur, Adabor, Dhaka-1207</p>
        <p class="text-xs text-slate-600">Phone: 01956591199</p>
    </div>
    @foreach($stores as $store)
        <div class="alvina-card p-5 space-y-1">
            <div class="text-xs font-semibold uppercase text-slate-500">{{ $store->code ?? 'Branch' }}</div>
            <div class="text-base font-bold text-slate-900">{{ $store->name }}</div>
            <p class="text-xs text-slate-600">{{ $store->address ?? '-' }}</p>
            <p class="text-xs text-slate-600">{{ $store->phone ?? '01956591199' }}</p>
        </div>
    @endforeach
</div>
@endsection
