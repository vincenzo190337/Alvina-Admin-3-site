@extends('layouts.admin')
@section('page_title', 'Financial Statements')
@section('breadcrumbs', 'Finance / Accounting / Financial Statements')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Gross Income</div><div class="text-2xl font-bold text-emerald-600 mt-1">৳{{ number_format($income ?? 0, 0) }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total Expenses</div><div class="text-2xl font-bold text-rose-600 mt-1">৳{{ number_format($expense ?? 0, 0) }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Refunds</div><div class="text-2xl font-bold text-amber-600 mt-1">৳{{ number_format($refund ?? 0, 0) }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Net Profit</div><div class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format($netProfit ?? 0, 0) }}</div></div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Trial Balance Summary</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Account</th><th class="px-4 py-3">Type</th><th class="px-4 py-3 text-right">Balance</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($accounts as $acc)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $acc->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $acc->name }}</td>
                        <td class="px-4 py-3">{{ $acc->type }}</td>
                        <td class="px-4 py-3 text-right font-semibold">৳{{ number_format((float) ($acc->balance ?? 0), 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No ledger accounts yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
