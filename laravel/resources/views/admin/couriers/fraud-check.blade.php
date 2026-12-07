@extends('layouts.admin')
@section('page_title', 'BD Courier Fraud Check')
@section('breadcrumbs', 'Couriers / Fraud Check')

@section('content')
<div class="space-y-6">
    <div class="alvina-card p-5">
        <h2 class="text-base font-semibold text-slate-900 mb-3">Live BD Courier Customer Fraud Lookup</h2>
        <livewire:bd-courier-fraud-lookup />
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Recent Fraud Check History</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Total Parcels</th><th class="px-4 py-3">Delivered</th><th class="px-4 py-3">Returned</th><th class="px-4 py-3">Success %</th><th class="px-4 py-3">Risk</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($fraudChecks as $chk)
                    <tr>
                        <td class="px-4 py-3 font-mono font-semibold">{{ $chk->phone }}</td>
                        <td class="px-4 py-3">{{ $chk->total_parcels ?? 0 }}</td>
                        <td class="px-4 py-3 text-emerald-700">{{ $chk->delivered_parcels ?? 0 }}</td>
                        <td class="px-4 py-3 text-rose-700">{{ $chk->returned_parcels ?? 0 }}</td>
                        <td class="px-4 py-3 font-semibold">{{ $chk->success_ratio_pct ?? 0 }}%</td>
                        <td class="px-4 py-3"><span class="px-2 py-0.5 rounded text-xs {{ $chk->status === 'High Risk' ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700' }}">{{ $chk->status }}</span></td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No fraud checks recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $fraudChecks->links() }}
</div>
@endsection
