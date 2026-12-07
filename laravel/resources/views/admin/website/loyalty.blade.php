@extends('layouts.admin')
@section('page_title', 'Website Loyalty Program')
@section('breadcrumbs', 'Website / Offers & Loyalty / Loyalty')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form method="POST" action="{{ route('admin.website.loyalty.config') }}" class="alvina-card p-5 space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Loyalty Rules (100 points = ৳50)</h2>
            <div class="grid grid-cols-2 gap-3">
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">Points Earned per ৳100</label>
                    <input type="number" name="points_per_100_bdt" value="{{ $config['points_per_100_bdt'] ?? 1 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <div>
                    <label class="block text-xs font-semibold text-slate-700 mb-1">100 Points Value (৳)</label>
                    <input type="number" name="redeem_100_points_bdt" value="{{ $config['redeem_100_points_bdt'] ?? 50 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
            </div>
            <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Loyalty Config</button>
        </form>

        <form method="POST" action="{{ route('admin.website.loyalty.adjust') }}" class="alvina-card p-5 space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Manual Points Adjustment</h2>
            <select name="customer_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                <option value="">Select Customer</option>
                @foreach($customers as $cust)
                    <option value="{{ $cust->id }}">{{ $cust->name }} ({{ $cust->phone }}) — {{ $cust->loyalty_points ?? 0 }} pts</option>
                @endforeach
            </select>
            <div class="grid grid-cols-2 gap-3">
                <input type="number" name="points_delta" required placeholder="Points (+/- e.g. 100 or -50)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="text" name="description" placeholder="Reason / Note" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            </div>
            <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Adjust Points</button>
        </form>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Points Delta</th><th class="px-4 py-3">Balance After</th><th class="px-4 py-3">Description</th><th class="px-4 py-3">By</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($ledgers as $entry)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $entry->customer?->name ?? 'Customer #' . $entry->customer_id }}</td>
                        <td class="px-4 py-3">{{ $entry->type }}</td>
                        <td class="px-4 py-3 font-semibold {{ $entry->points_delta >= 0 ? 'text-emerald-600' : 'text-rose-600' }}">{{ $entry->points_delta > 0 ? '+' . $entry->points_delta : $entry->points_delta }}</td>
                        <td class="px-4 py-3">{{ $entry->balance_after }}</td>
                        <td class="px-4 py-3 text-xs">{{ $entry->description }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $entry->created_by }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No loyalty ledger transactions yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $ledgers->links() }}
</div>
@endsection
