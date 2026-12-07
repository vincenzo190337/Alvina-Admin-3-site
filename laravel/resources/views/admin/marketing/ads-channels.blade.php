@extends('layouts.admin')
@section('page_title', 'Paid Ads & Acquisition Channels')
@section('breadcrumbs', 'Marketing / Ads Channels')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Campaign</th><th class="px-4 py-3">Ad Platform</th><th class="px-4 py-3">UTM</th><th class="px-4 py-3">Budget</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($campaigns as $cmp)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs">{{ $cmp->code }}</td>
                    <td class="px-4 py-3 font-medium">{{ $cmp->name }}</td>
                    <td class="px-4 py-3">{{ $cmp->channel }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $cmp->utm_campaign ?? '-' }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($cmp->budget ?? 0), 0) }}</td>
                    <td class="px-4 py-3">{{ $cmp->status }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No Meta Ads or TikTok Ads campaigns created yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
