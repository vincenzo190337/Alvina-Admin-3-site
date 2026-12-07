@extends('layouts.admin')

@section('page_title', 'Finance & Expenses')

@section('content')
<div class="grid grid-cols-1 sm:grid-cols-4 gap-4">
    <div class="bg-white border border-slate-200 rounded-xl p-4"><p class="text-xs text-slate-500">Total Income</p><p class="text-xl font-bold text-slate-900 mt-1">৳{{ number_format($summary['income'], 0) }}</p></div>
    <div class="bg-white border border-slate-200 rounded-xl p-4"><p class="text-xs text-slate-500">Total Expenses</p><p class="text-xl font-bold text-slate-900 mt-1">৳{{ number_format($summary['expense'], 0) }}</p></div>
    <div class="bg-white border border-slate-200 rounded-xl p-4"><p class="text-xs text-slate-500">Total Refunds</p><p class="text-xl font-bold text-slate-900 mt-1">৳{{ number_format($summary['refund'], 0) }}</p></div>
    <div class="bg-white border border-slate-200 rounded-xl p-4"><p class="text-xs text-slate-500">Net Profit</p><p class="text-xl font-bold text-[#A085AB] mt-1">৳{{ number_format($summary['netProfit'], 0) }}</p></div>
</div>

<form method="POST" action="{{ route('admin.finance.expenses.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Record Expense</h2>
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="All">All Divisions</option>
            <option value="Dress">Dress</option>
            <option value="Skincare">Skincare</option>
            <option value="Beauty Parlour">Beauty Parlour</option>
        </select>
        <input type="text" name="category" required placeholder="Expense Category" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="title" required placeholder="Expense Title" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" name="amount" required min="1" step="0.01" placeholder="Amount (৳)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="payment_method" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Cash">Cash</option>
            <option value="Bank">Bank</option>
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
        </select>
        <input type="date" name="expense_date" required value="{{ now()->toDateString() }}" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <x-gallery-picker name="receipt_url" label="Receipt / Voucher Image" />
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-medium">Save Expense</button>
</form>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Ref</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Category</th><th class="px-4 py-3">Net Amount</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($transactions as $tx)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $tx->reference_no }}</td>
                    <td class="px-4 py-3">{{ $tx->type }}</td>
                    <td class="px-4 py-3">{{ $tx->division }}</td>
                    <td class="px-4 py-3">{{ $tx->category }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$tx->net_amount, 0) }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No financial transactions yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
