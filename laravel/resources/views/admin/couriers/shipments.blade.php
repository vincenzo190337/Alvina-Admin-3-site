@extends('layouts.admin')
@section('page_title', 'Courier Shipments & Dispatch')
@section('breadcrumbs', 'Couriers / Shipments')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form method="POST" action="{{ route('admin.couriers.dispatch') }}" class="alvina-card p-5 space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Dispatch Single Order</h2>
            <select name="order_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="">Select Confirmed / RTS Order</option>
                @foreach($dispatchableOrders as $order)
                    <option value="{{ $order->id }}">{{ $order->order_number }} — {{ $order->customer_name }} (৳{{ number_format((float) $order->total_amount, 0) }})</option>
                @endforeach
            </select>
            <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                @foreach($supportedCouriers as $code => $name)
                    <option value="{{ $code }}">{{ $name }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Dispatch Shipment</button>
        </form>

        <form method="POST" action="{{ route('admin.couriers.bulk-dispatch') }}" class="lg:col-span-2 alvina-card p-5 space-y-4">
            @csrf
            <div class="flex flex-wrap items-center justify-between gap-2">
                <h2 class="text-base font-semibold text-slate-900">Bulk Dispatch Ready Orders</h2>
                <div class="flex items-center gap-2">
                    <select name="courier_code" required class="border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white">
                        @foreach($supportedCouriers as $code => $name)
                            <option value="{{ $code }}">{{ $name }}</option>
                        @endforeach
                    </select>
                    <button type="submit" class="btn-alvina px-4 py-1.5 rounded-lg text-xs font-semibold">Bulk Dispatch</button>
                </div>
            </div>
            <div class="max-h-48 overflow-y-auto border border-slate-200 rounded-lg divide-y divide-slate-100">
                @forelse($dispatchableOrders as $order)
                    <label class="flex items-center justify-between px-3 py-2 text-xs hover:bg-slate-50 cursor-pointer">
                        <span class="flex items-center gap-2">
                            <input type="checkbox" name="order_ids[]" value="{{ $order->id }}">
                            <span class="font-semibold">{{ $order->order_number }}</span> — {{ $order->customer_name }}
                        </span>
                        <span class="text-slate-500">৳{{ number_format((float) $order->total_amount, 0) }} ({{ $order->status }})</span>
                    </label>
                @empty
                    <div class="p-4 text-center text-xs text-slate-400">No confirmed/RTS orders waiting dispatch.</div>
                @endforelse
            </div>
        </form>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-900">All Shipments</h3>
            <form method="POST" action="{{ route('admin.couriers.refresh') }}">
                @csrf
                <button type="submit" class="px-3 py-1.5 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50">Refresh Live Statuses</button>
            </form>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Recipient</th><th class="px-4 py-3">COD</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($shipments as $sh)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $sh->tracking_code }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $sh->courier_code }}</td>
                        <td class="px-4 py-3">{{ $sh->order?->order_number ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sh->recipient_name }}<div class="text-xs text-slate-500">{{ $sh->recipient_phone }}</div></td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $sh->cod_amount, 0) }}</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-xs">{{ $sh->courier_status }}</span></td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No shipments booked yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $shipments->links() }}
</div>
@endsection
