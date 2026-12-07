@extends('layouts.admin')
@section('page_title', 'Personal Rider Delivery')
@section('breadcrumbs', 'Couriers / Personal Delivery')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.couriers.personal.assign') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Assign ALVINA Rider</h2>
        <select name="order_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Select Order</option>
            @foreach($pendingOrders as $order)
                <option value="{{ $order->id }}">{{ $order->order_number }} — {{ $order->customer_name }} (৳{{ number_format((float) $order->total_amount, 0) }})</option>
            @endforeach
        </select>
        <input type="text" name="rider_name" required placeholder="Rider Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="rider_phone" required placeholder="Rider Phone (e.g. 017...)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Dispatch Personal Rider</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Recipient</th><th class="px-4 py-3">Rider</th><th class="px-4 py-3">COD</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($shipments as $sh)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $sh->tracking_code }}</td>
                        <td class="px-4 py-3">{{ $sh->order?->order_number ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sh->recipient_name }}<div class="text-xs text-slate-500">{{ $sh->recipient_phone }}</div></td>
                        <td class="px-4 py-3 text-xs">{{ $sh->raw_response['rider_name'] ?? '-' }} ({{ $sh->raw_response['rider_phone'] ?? '-' }})</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $sh->cod_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $sh->courier_status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No personal deliveries assigned yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $shipments->links() }}</div>
    </div>
</div>
@endsection
