@extends('layouts.admin')
@section('page_title', 'Accounting General Ledger')
@section('breadcrumbs', 'Finance / Accounting')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap gap-2">
        <a href="{{ route('admin.finance.accounts') }}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Chart of Accounts</a>
        <a href="{{ route('admin.finance.journals') }}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Journal Entries</a>
        <a href="{{ route('admin.finance.tax-rules') }}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Tax Rules</a>
        <a href="{{ route('admin.finance.budgets') }}" class="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Budgets</a>
        <a href="{{ route('admin.finance.statements') }}" class="btn-alvina px-3 py-1.5 rounded-lg text-xs font-semibold">Financial Statements</a>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Posted Journal Entries</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Entry #</th><th class="px-4 py-3">Description</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Lines</th><th class="px-4 py-3">Posted By</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($journals as $entry)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold"><a href="{{ route('admin.finance.journals.show', $entry) }}" class="text-[#A085AB] hover:underline">{{ $entry->entry_no }}</a></td>
                        <td class="px-4 py-3">{{ $entry->description }}</td>
                        <td class="px-4 py-3">{{ $entry->division }}</td>
                        <td class="px-4 py-3">{{ $entry->lines->count() }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $entry->created_by }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No journal entries posted yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $journals->links() }}
</div>
@endsection
