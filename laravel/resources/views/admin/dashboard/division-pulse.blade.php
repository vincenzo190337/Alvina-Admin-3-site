@extends('layouts.admin')
@section('page_title', 'Division Pulse — Dress, Skincare & Beauty Parlour')
@section('breadcrumbs', 'Dashboard / Division Pulse')

@section('content')
<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div class="alvina-card p-5 space-y-2">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Dress Division</p>
        <p class="text-3xl font-bold text-slate-900">{{ $dressOrders }}</p>
        <a href="{{ route('admin.divisions.dress.overview') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Dress Division &rarr;</a>
    </div>
    <div class="alvina-card p-5 space-y-2">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Skincare Division</p>
        <p class="text-3xl font-bold text-[#A085AB]">{{ $skincareOrders }}</p>
        <a href="{{ route('admin.divisions.skincare.overview') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Skincare Division &rarr;</a>
    </div>
    <div class="alvina-card p-5 space-y-2">
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Beauty Parlour</p>
        <p class="text-3xl font-bold text-slate-900">{{ $parlourBookings }}</p>
        <a href="{{ route('admin.parlour.overview') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Parlour Bookings &rarr;</a>
    </div>
</div>
@endsection
