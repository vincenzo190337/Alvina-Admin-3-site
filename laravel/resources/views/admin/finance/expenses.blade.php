@extends('layouts.admin')
@section('page_title', 'Expenses')
@section('breadcrumbs', 'Finance / Expenses')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.expenses.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Record Expense</h2>
        <input type="text" name="title" required placeholder="Expense Title" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="category" required placeholder="Category (Rent, Ads, Utility, Packaging)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="number" step="0.01" name="amount" required placeholder="Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="payment_method" value="Cash" placeholder="Payment Method" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="date" name="incurred_at" value="{{ now()->toDateString() }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Record Expense</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Expense #</th><th class="px-4 py-3">Title</th><th class="px-4 py-3">Category</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($expenses as $exp)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $exp->expense_no }}</td>
                        <td class="px-4 py-3 font-medium">{{ $exp->title }}</td>
                        <td class="px-4 py-3">{{ $exp->category }}</td>
                        <td class="px-4 py-3">{{ $exp->division }}</td>
                        <td class="px-4 py-3 font-semibold text-rose-600">৳{{ number_format((float) $exp->amount, 0) }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.finance.expenses.destroy', $exp) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No expenses recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $expenses->links() }}</div>
    </div>
</div>
@endsection
