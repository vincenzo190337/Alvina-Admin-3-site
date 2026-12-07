@extends('layouts.admin')
@section('page_title', 'Journal Entry ' . $entry->entry_no)
@section('breadcrumbs', 'Finance / Accounting / Journals / ' . $entry->entry_no)

@section('content')
<div class="alvina-card p-6 max-w-3xl space-y-5">
    <div class="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
            <h2 class="text-lg font-bold text-slate-900">{{ $entry->entry_no }}</h2>
            <p class="text-xs text-slate-500">{{ $entry->description }} &bull; Division: {{ $entry->division }}</p>
        </div>
        <a href="{{ route('admin.finance.journals') }}" class="text-xs font-semibold text-[#A085AB] hover:underline">&larr; All Journals</a>
    </div>

    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-2">Account</th><th class="px-4 py-2">Memo</th><th class="px-4 py-2 text-right">Debit</th><th class="px-4 py-2 text-right">Credit</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @foreach($entry->lines as $line)
                <tr>
                    <td class="px-4 py-2 font-medium">{{ $line->account?->code }} — {{ $line->account?->name }}</td>
                    <td class="px-4 py-2 text-xs text-slate-500">{{ $line->memo ?? '-' }}</td>
                    <td class="px-4 py-2 text-right">৳{{ number_format((float) $line->debit, 2) }}</td>
                    <td class="px-4 py-2 text-right">৳{{ number_format((float) $line->credit, 2) }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>
</div>
@endsection
