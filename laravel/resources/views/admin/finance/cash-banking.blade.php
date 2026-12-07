@extends('layouts.admin')
@section('page_title', 'Cash & Banking Transfers')
@section('breadcrumbs', 'Finance / Cash & Banking')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.transfer') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Internal Fund Transfer</h2>
        <input type="text" name="from_account" required placeholder="From Account (e.g. Cash Drawer)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="to_account" required placeholder="To Account (e.g. City Bank / bKash)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="amount" required placeholder="Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="notes" rows="2" placeholder="Transfer note..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Transfer Funds</button>
    </form>

    <div class="lg:col-span-2 space-y-6">
        <div class="alvina-card p-5">
            <h3 class="text-sm font-semibold text-slate-900 mb-3">Asset Accounts</h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                @forelse($accounts as $acc)
                    <div class="border border-slate-200 rounded-lg p-3 flex items-center justify-between text-xs">
                        <div><div class="font-semibold text-slate-900">{{ $acc->name }}</div><div class="text-slate-500 font-mono">{{ $acc->code }}</div></div>
                        <div class="font-bold text-slate-900">৳{{ number_format((float) ($acc->balance ?? 0), 0) }}</div>
                    </div>
                @empty
                    <p class="text-xs text-slate-400">No asset accounts defined.</p>
                @endforelse
            </div>
        </div>

        <div class="alvina-card overflow-x-auto">
            <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Recent Transfers</div>
            <table class="w-full text-sm text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Route</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Date</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($transfers as $trf)
                        <tr>
                            <td class="px-4 py-3 font-mono text-xs">{{ $trf->trx_code }}</td>
                            <td class="px-4 py-3">{{ $trf->payment_method }}</td>
                            <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $trf->net_amount, 0) }}</td>
                            <td class="px-4 py-3 text-xs text-slate-500">{{ $trf->transacted_at?->format('d M Y') }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="4" class="px-4 py-6 text-center text-slate-400">No fund transfers yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>
@endsection
