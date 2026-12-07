@extends('layouts.admin')
@section('page_title', 'Marketing Dashboard')
@section('breadcrumbs', 'Marketing / Dashboard')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Active Coupons</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $activeCoupons }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total Campaigns</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $campaignsCount }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Newsletter Subscribers</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $subscribersCount }}</div></div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h2 class="text-sm font-semibold text-slate-900">Recent Campaigns</h2>
            <a href="{{ route('admin.marketing.campaigns') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Manage Campaigns &rarr;</a>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($recentCampaigns as $cmp)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $cmp->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $cmp->name }}</td>
                        <td class="px-4 py-3">{{ $cmp->channel }}</td>
                        <td class="px-4 py-3">{{ $cmp->division }}</td>
                        <td class="px-4 py-3">{{ $cmp->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No campaigns created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
