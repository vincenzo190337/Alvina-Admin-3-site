@extends('layouts.admin')
@section('page_title', 'Live Shipment Tracking')
@section('breadcrumbs', 'Couriers / Tracking')

@section('content')
<div class="space-y-4">
    <div class="flex justify-end">
        <form method="POST" action="{{ route('admin.couriers.refresh') }}">
            @csrf
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Sync All Active Parcels</button>
        </form>
    </div>
    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Tracking</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Recipient</th><th class="px-4 py-3">Courier Status</th><th class="px-4 py-3">Last Synced</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($shipments as $sh)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $sh->tracking_code }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $sh->courier_code }}</td>
                        <td class="px-4 py-3">{{ $sh->order?->order_number ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $sh->recipient_name }} ({{ $sh->recipient_phone }})</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded bg-slate-100 text-xs font-medium">{{ $sh->courier_status }}</span></td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $sh->updated_at?->diffForHumans() }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No tracking records available.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $shipments->links() }}
</div>
@endsection
