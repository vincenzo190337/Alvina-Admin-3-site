@extends('layouts.admin')
@section('page_title', 'Courier Zones & Rates')
@section('breadcrumbs', 'Couriers / Zones & Rates')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.couriers.zones.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Zone Rate</h2>
        <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($supportedCouriers as $code => $name)
                <option value="{{ $code }}">{{ $name }}</option>
            @endforeach
        </select>
        <select name="zone_type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="Inside Dhaka">Inside Dhaka (Default ৳80)</option>
            <option value="Sub-Dhaka">Sub-Dhaka (Default ৳100)</option>
            <option value="Outside Dhaka">Outside Dhaka (Default ৳150)</option>
        </select>
        <input type="text" name="district" required placeholder="District (e.g. Dhaka)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="thana_area" placeholder="Thana / Area (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <div class="grid grid-cols-2 gap-3">
            <input type="number" step="0.01" name="base_fee" value="80" required placeholder="Base Fee (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.1" name="cod_pct" value="1" placeholder="COD %" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Zone Rate</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Zone</th><th class="px-4 py-3">District / Area</th><th class="px-4 py-3">Base Fee</th><th class="px-4 py-3">COD %</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($zones as $zone)
                    <tr>
                        <td class="px-4 py-3 uppercase text-xs font-semibold">{{ $zone->courier_code }}</td>
                        <td class="px-4 py-3">{{ $zone->zone_type }}</td>
                        <td class="px-4 py-3">{{ $zone->district }}{{ $zone->thana_area ? ' — ' . $zone->thana_area : '' }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $zone->base_fee, 0) }}</td>
                        <td class="px-4 py-3">{{ $zone->cod_pct ?? 0 }}%</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No custom courier zones saved (defaults: ৳80 / ৳100 / ৳150).</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $zones->links() }}</div>
    </div>
</div>
@endsection
