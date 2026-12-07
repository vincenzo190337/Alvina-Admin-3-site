@extends('layouts.admin')
@section('page_title', 'Pending Operational Queues')
@section('breadcrumbs', 'Dashboard / Pending Queues')

@section('content')
<div class="grid grid-cols-1 md:grid-cols-3 gap-4">
    <div class="alvina-card p-5 space-y-3">
        <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Pending Orders ({{ $pendingOrders->count() }})</h2>
            <a href="{{ route('admin.orders.index') }}" class="text-xs text-[#A085AB] hover:underline">All</a>
        </div>
        <div class="divide-y divide-slate-100 text-xs">
            @forelse($pendingOrders as $o)
                <div class="py-2 flex justify-between">
                    <a href="{{ route('admin.orders.show', $o) }}" class="font-medium text-slate-800 hover:text-[#A085AB]">{{ $o->order_number }} &middot; {{ $o->customer_name }}</a>
                    <span class="font-semibold">৳{{ number_format((float) $o->total_amount, 0) }}</span>
                </div>
            @empty
                <p class="py-4 text-slate-400">No pending orders.</p>
            @endforelse
        </div>
    </div>

    <div class="alvina-card p-5 space-y-3">
        <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Pending Parlour Bookings ({{ $pendingBookings->count() }})</h2>
            <a href="{{ route('admin.parlour.bookings') }}" class="text-xs text-[#A085AB] hover:underline">All</a>
        </div>
        <div class="divide-y divide-slate-100 text-xs">
            @forelse($pendingBookings as $b)
                <div class="py-2 flex justify-between">
                    <span>{{ $b->booking_code }} &middot; {{ $b->customer_name }}</span>
                    <span class="text-slate-500">{{ $b->booking_date }}</span>
                </div>
            @empty
                <p class="py-4 text-slate-400">No pending bookings.</p>
            @endforelse
        </div>
    </div>

    <div class="alvina-card p-5 space-y-3">
        <div class="flex items-center justify-between">
            <h2 class="text-sm font-bold text-slate-900">Open Tasks ({{ $openTasks->count() }})</h2>
            <a href="{{ route('admin.operations.tasks') }}" class="text-xs text-[#A085AB] hover:underline">All</a>
        </div>
        <div class="divide-y divide-slate-100 text-xs">
            @forelse($openTasks as $t)
                <div class="py-2 flex justify-between">
                    <span>{{ $t->title }}</span>
                    <span class="text-slate-500">{{ $t->priority }}</span>
                </div>
            @empty
                <p class="py-4 text-slate-400">No open operational tasks.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
