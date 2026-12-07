@extends('layouts.admin')
@section('page_title', 'Financial Transactions')
@section('breadcrumbs', 'Finance / Transactions')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.transactions.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Post Manual Transaction</h2>
        <select name="type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Income','Expense','Refund','Transfer'] as $type)
                <option value="{{ $type }}">{{ $type }}</option>
            @endforeach
        </select>
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="text" name="payment_method" value="Cash" required placeholder="Payment Method (Cash, bKash, Nagad, Bank)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" step="0.01" name="amount" required placeholder="Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="reference_no" placeholder="Reference / Slip #" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="notes" rows="2" placeholder="Notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Post Transaction</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
            <h3 class="text-sm font-semibold text-slate-900">Ledger Entries</h3>
            <a href="{{ route('admin.finance.export') }}" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold">Export CSV</a>
        </div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Date</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($transactions as $tx)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $tx->trx_code }}</td>
                        <td class="px-4 py-3">{{ $tx->type }}</td>
                        <td class="px-4 py-3">{{ $tx->division }}</td>
                        <td class="px-4 py-3">{{ $tx->payment_method }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $tx->net_amount, 0) }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $tx->transacted_at?->format('d M Y H:i') }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No financial transactions yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $transactions->links() }}</div>
    </div>
</div>
@endsection
