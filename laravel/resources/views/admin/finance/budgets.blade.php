@extends('layouts.admin')
@section('page_title', 'Divisional Budgets')
@section('breadcrumbs', 'Finance / Accounting / Budgets')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.budgets.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Set Monthly Budget</h2>
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="text" name="period_month" value="{{ now()->format('Y-m') }}" required placeholder="YYYY-MM" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="limit_amount" required placeholder="Budget Limit (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Budget</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Division</th><th class="px-4 py-3">Month</th><th class="px-4 py-3 text-right">Budget Limit</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($budgets['items'] ?? [] as $item)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $item['division'] ?? 'All' }}</td>
                        <td class="px-4 py-3">{{ $item['period_month'] ?? '-' }}</td>
                        <td class="px-4 py-3 text-right font-semibold">৳{{ number_format((float) ($item['limit_amount'] ?? 0), 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No monthly budgets configured yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
