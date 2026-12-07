@extends('layouts.storefront')

@section('title', 'My Account — ALVINA')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4 border border-slate-200 rounded-xl p-6 bg-white">
        <div>
            <h1 class="text-xl font-bold text-slate-900">{{ $customer->name }}</h1>
            <p class="text-sm text-slate-500">{{ $customer->phone }} &middot; Member ID: {{ $customer->customer_code }}</p>
            @if(!empty($features['loyalty']))
                <p class="text-xs text-[#A085AB] font-medium mt-1">Loyalty Balance: {{ $customer->loyalty_points }} pts (100 pts = ৳50)</p>
            @endif
        </div>
        <form method="POST" action="{{ route('customer.logout') }}">
            @csrf
            <button type="submit" class="px-4 py-2 rounded-lg border border-slate-300 text-sm font-medium hover:border-red-400">Sign Out</button>
        </form>
    </div>

    <div class="border border-slate-200 rounded-xl bg-white overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                    <th class="px-4 py-3">Order</th>
                    <th class="px-4 py-3">Date</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3">Total</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($orders as $order)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $order->order_number }}</td>
                        <td class="px-4 py-3 text-slate-500">{{ $order->created_at?->format('d M Y') }}</td>
                        <td class="px-4 py-3">{{ $order->status }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$order->total_amount, 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No orders yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
