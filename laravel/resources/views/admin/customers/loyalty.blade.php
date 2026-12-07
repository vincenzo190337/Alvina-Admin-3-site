@extends('layouts.admin')

@section('page_title', 'Loyalty & Referrals')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl p-5">
    <p class="text-sm text-slate-600">Redemption Policy: <strong>100 points = ৳50</strong> discount at checkout.</p>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Points Delta</th><th class="px-4 py-3">Balance</th><th class="px-4 py-3">Description</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($ledgers as $row)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $row->customer?->name ?? '—' }}</td>
                    <td class="px-4 py-3">{{ $row->type }}</td>
                    <td class="px-4 py-3">{{ $row->points_delta > 0 ? '+' . $row->points_delta : $row->points_delta }}</td>
                    <td class="px-4 py-3 font-semibold">{{ $row->balance_after }}</td>
                    <td class="px-4 py-3 text-slate-600">{{ $row->description }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No loyalty activity yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
