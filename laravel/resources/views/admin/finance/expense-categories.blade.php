@extends('layouts.admin')
@section('page_title', 'Expense Categories Breakdown')
@section('breadcrumbs', 'Finance / Expense Categories')

@section('content')
<div class="alvina-card overflow-x-auto max-w-3xl">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Category</th><th class="px-4 py-3">Entries</th><th class="px-4 py-3 text-right">Total Amount</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($categories as $cat)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $cat->category ?? 'Uncategorized' }}</td>
                    <td class="px-4 py-3">{{ $cat->total_count }}</td>
                    <td class="px-4 py-3 text-right font-semibold text-rose-600">৳{{ number_format((float) $cat->total_amount, 0) }}</td>
                </tr>
            @empty
                <tr><td colspan="3" class="px-4 py-8 text-center text-slate-400">No expense categories recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
