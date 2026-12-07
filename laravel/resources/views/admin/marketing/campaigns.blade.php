@extends('layouts.admin')
@section('page_title', 'Marketing Campaigns')
@section('breadcrumbs', 'Marketing / Campaigns')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.marketing.campaigns.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Launch Campaign</h2>
        <input type="text" name="name" required placeholder="Campaign Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="channel" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['SMS','WhatsApp','Email','Meta Ads','TikTok Ads','Flash Sale'] as $ch)
                <option value="{{ $ch }}">{{ $ch }}</option>
            @endforeach
        </select>
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="text" name="utm_campaign" placeholder="UTM Campaign Tag" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <div class="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" name="budget" placeholder="Budget (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="date" name="scheduled_at" value="{{ now()->toDateString() }}" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Campaign</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Name</th><th class="px-4 py-3">Channel</th><th class="px-4 py-3">Budget</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Toggle</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($campaigns as $cmp)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $cmp->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $cmp->name }}</td>
                        <td class="px-4 py-3">{{ $cmp->channel }}</td>
                        <td class="px-4 py-3">৳{{ number_format((float) ($cmp->budget ?? 0), 0) }}</td>
                        <td class="px-4 py-3">{{ $cmp->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.marketing.campaigns.toggle', $cmp) }}">
                                @csrf
                                <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold">{{ $cmp->status === 'Active' ? 'Pause' : 'Activate' }}</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No campaigns created yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $campaigns->links() }}</div>
    </div>
</div>
@endsection
