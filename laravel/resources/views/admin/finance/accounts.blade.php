@extends('layouts.admin')
@section('page_title', 'Chart of Accounts')
@section('breadcrumbs', 'Finance / Accounting / Chart of Accounts')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.accounts.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Ledger Account</h2>
        <input type="text" name="code" required placeholder="Code (e.g. 1010)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-mono">
        <input type="text" name="name" required placeholder="Account Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Asset','Liability','Equity','Income','Expense'] as $type)
                <option value="{{ $type }}">{{ $type }}</option>
            @endforeach
        </select>
        <input type="text" name="sub_type" placeholder="Sub-type (e.g. Current Asset)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Add Account</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Account Name</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Sub-Type</th><th class="px-4 py-3 text-right">Balance</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($accounts as $acc)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $acc->code }}</td>
                        <td class="px-4 py-3 font-medium">{{ $acc->name }}</td>
                        <td class="px-4 py-3">{{ $acc->type }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $acc->sub_type ?? '-' }}</td>
                        <td class="px-4 py-3 text-right font-semibold">৳{{ number_format((float) ($acc->balance ?? 0), 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No ledger accounts yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
