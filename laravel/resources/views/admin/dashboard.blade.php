@extends('layouts.admin')

@section('page_title', 'Dashboard Overview')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
    <div class="bg-white border border-slate-200 rounded-xl p-5">
        <p class="text-xs text-slate-500">Total Revenue</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">৳{{ number_format((float)$kpis['totalRevenue'], 0) }}</p>
    </div>
    <div class="bg-white border border-slate-200 rounded-xl p-5">
        <p class="text-xs text-slate-500">Pending Orders</p>
        <p class="text-2xl font-bold text-[#A085AB] mt-1">{{ $kpis['pendingOrders'] }}</p>
    </div>
    <div class="bg-white border border-slate-200 rounded-xl p-5">
        <p class="text-xs text-slate-500">Dress / Skincare Orders</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">{{ $kpis['dressOrders'] }} / {{ $kpis['skincareOrders'] }}</p>
    </div>
    <div class="bg-white border border-slate-200 rounded-xl p-5">
        <p class="text-xs text-slate-500">Parlour Bookings</p>
        <p class="text-2xl font-bold text-slate-900 mt-1">{{ $kpis['parlourBookings'] }}</p>
    </div>
</div>

<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Recent Orders</h2>
            <a href="{{ route('admin.orders.index') }}" class="text-xs text-[#A085AB] hover:underline">Manage All</a>
        </div>
        <div class="divide-y divide-slate-100 text-sm">
            @forelse($recentOrders as $order)
                <div class="py-2.5 flex items-center justify-between">
                    <div>
                        <p class="font-medium text-slate-900">{{ $order->order_number }} &middot; {{ $order->customer_name }}</p>
                        <p class="text-xs text-slate-500">{{ $order->division }} &middot; {{ $order->status }}</p>
                    </div>
                    <span class="font-semibold">৳{{ number_format((float)$order->total_amount, 0) }}</span>
                </div>
            @empty
                <p class="py-6 text-center text-slate-400">No orders yet.</p>
            @endforelse
        </div>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        <div class="flex items-center justify-between">
            <h2 class="text-base font-semibold text-slate-900">Low Stock Alerts</h2>
            <a href="{{ route('admin.products.index') }}" class="text-xs text-[#A085AB] hover:underline">View Inventory</a>
        </div>
        <div class="divide-y divide-slate-100 text-sm">
            @forelse($lowStockProducts as $item)
                <div class="py-2.5 flex items-center justify-between">
                    <div>
                        <p class="font-medium text-slate-900">{{ $item->name }}</p>
                        <p class="text-xs text-slate-500">{{ $item->division }} &middot; {{ $item->sku }}</p>
                    </div>
                    <span class="text-xs font-semibold text-red-600">{{ $item->stock_qty }} left</span>
                </div>
            @empty
                <p class="py-6 text-center text-slate-400">All products have healthy stock levels.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
