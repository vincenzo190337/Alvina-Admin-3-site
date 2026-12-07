@extends('layouts.admin')
@section('page_title', 'Income Ledger')
@section('breadcrumbs', 'Finance / Income')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Net Amount</th><th class="px-4 py-3">Reference</th><th class="px-4 py-3">Date</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($transactions as $tx)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $tx->trx_code }}</td>
                    <td class="px-4 py-3">{{ $tx->division }}</td>
                    <td class="px-4 py-3">{{ $tx->payment_method }}</td>
                    <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) $tx->net_amount, 0) }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $tx->reference_no ?? '-' }}</td>
                    <td class="px-4 py-3 text-xs text-slate-500">{{ $tx->transacted_at?->format('d M Y H:i') }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No income entries yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $transactions->links() }}
@endsection
