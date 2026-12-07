@extends('layouts.admin')
@section('page_title', 'Skincare Division Overview')
@section('breadcrumbs', 'Skincare Division / Overview')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
    <div class="alvina-card p-4"><p class="text-xs text-slate-500">Total Products</p><p class="text-2xl font-bold mt-1">{{ $kpis['totalProducts'] }}</p></div>
    <div class="alvina-card p-4"><p class="text-xs text-slate-500">Active Products</p><p class="text-2xl font-bold text-[#A085AB] mt-1">{{ $kpis['activeProducts'] }}</p></div>
    <div class="alvina-card p-4"><p class="text-xs text-slate-500">Low Stock</p><p class="text-2xl font-bold text-red-600 mt-1">{{ $kpis['lowStock'] }}</p></div>
    <div class="alvina-card p-4"><p class="text-xs text-slate-500">Skincare Orders</p><p class="text-2xl font-bold mt-1">{{ $kpis['totalOrders'] }}</p></div>
    <div class="alvina-card p-4"><p class="text-xs text-slate-500">Revenue</p><p class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format((float) $kpis['revenue'], 0) }}</p></div>
</div>

<div class="alvina-card p-5 space-y-3">
    <h2 class="text-base font-semibold text-slate-900">Recent Skincare Orders</h2>
    <div class="divide-y divide-slate-100 text-sm">
        @forelse($recentOrders as $order)
            <div class="py-2 flex items-center justify-between">
                <span>{{ $order->order_number }} &middot; {{ $order->customer_name }} ({{ $order->status }})</span>
                <span class="font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</span>
            </div>
        @empty
            <p class="py-6 text-center text-slate-400">No skincare orders yet.</p>
        @endforelse
    </div>
</div>
@endsection
