@extends('layouts.admin')
@section('page_title', 'Courier Pickup Requests')
@section('breadcrumbs', 'Couriers / Pickups')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.couriers.pickups.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Request Courier Pickup</h2>
        <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($supportedCouriers as $code => $name)
                <option value="{{ $code }}">{{ $name }}</option>
            @endforeach
        </select>
        <select name="store_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Main Warehouse (Mohammadpur, Adabor, Dhaka-1207)</option>
            @foreach($stores as $store)
                <option value="{{ $store->id }}">{{ $store->name }}</option>
            @endforeach
        </select>
        <input type="number" name="parcel_count" min="1" value="1" required placeholder="Parcel Count" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="date" name="pickup_date" value="{{ now()->toDateString() }}" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="notes" rows="2" placeholder="Pickup notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Request Pickup</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Request #</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Branch</th><th class="px-4 py-3">Parcels</th><th class="px-4 py-3">Date</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($pickups as $pk)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $pk->request_code }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $pk->courier_code }}</td>
                        <td class="px-4 py-3">{{ $pk->store?->name ?? 'Main Hub' }}</td>
                        <td class="px-4 py-3 font-semibold">{{ $pk->parcel_count }}</td>
                        <td class="px-4 py-3">{{ $pk->pickup_date }}</td>
                        <td class="px-4 py-3">{{ $pk->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No pickup requests yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $pickups->links() }}</div>
    </div>
</div>
@endsection
