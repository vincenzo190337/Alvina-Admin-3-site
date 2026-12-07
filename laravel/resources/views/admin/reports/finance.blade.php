@extends('layouts.admin')
@section('page_title', 'Finance Reports')
@section('breadcrumbs', 'Reports / Finance')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap gap-2">
            <a href="{{ route('admin.reports.finance.cashbook') }}" class="px-3 py-1.5 rounded-lg text-xs font-semibold {{ $subReport === 'daily_cashbook' ? 'btn-alvina' : 'border border-slate-300 bg-white' }}">Daily Cashbook</a>
            <a href="{{ route('admin.reports.finance.pnl') }}" class="px-3 py-1.5 rounded-lg text-xs font-semibold {{ $subReport === 'profit_loss' ? 'btn-alvina' : 'border border-slate-300 bg-white' }}">Profit & Loss</a>
            <a href="{{ route('admin.reports.finance.courier-cod') }}" class="px-3 py-1.5 rounded-lg text-xs font-semibold {{ $subReport === 'courier_cod' ? 'btn-alvina' : 'border border-slate-300 bg-white' }}">Courier COD</a>
            <a href="{{ route('admin.reports.finance.tax') }}" class="px-3 py-1.5 rounded-lg text-xs font-semibold {{ $subReport === 'tax_summary' ? 'btn-alvina' : 'border border-slate-300 bg-white' }}">Tax Summary</a>
        </div>
        <div class="flex gap-2">
            <a href="{{ route('admin.reports.export', 'finance') }}" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Export CSV</a>
            <a href="{{ route('admin.reports.print', 'finance') }}" target="_blank" class="btn-alvina px-3 py-2 rounded-lg text-xs font-semibold">Print</a>
        </div>
    </div>

    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total Income</div><div class="text-2xl font-bold text-emerald-600 mt-1">৳{{ number_format($income ?? 0, 0) }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total Expenses</div><div class="text-2xl font-bold text-rose-600 mt-1">৳{{ number_format($expense ?? 0, 0) }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Net Position</div><div class="text-2xl font-bold text-[#A085AB] mt-1">৳{{ number_format(($income ?? 0) - ($expense ?? 0) - ($refund ?? 0), 0) }}</div></div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Date</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Net Amount</th><th class="px-4 py-3">Reference</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($transactions as $tx)
                    <tr>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $tx->transacted_at?->format('d M Y H:i') }}</td>
                        <td class="px-4 py-3 font-medium">{{ $tx->type }}</td>
                        <td class="px-4 py-3">{{ $tx->division }}</td>
                        <td class="px-4 py-3">{{ $tx->payment_method }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $tx->net_amount, 0) }}</td>
                        <td class="px-4 py-3 font-mono text-xs">{{ $tx->reference_no ?? '-' }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No financial transactions yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
