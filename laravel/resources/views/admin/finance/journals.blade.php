@extends('layouts.admin')
@section('page_title', 'Double-Entry Journals')
@section('breadcrumbs', 'Finance / Accounting / Journals')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.journals.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Post Balanced Journal Entry</h2>
        <input type="text" name="description" required placeholder="Journal Description" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <div class="border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
            <div class="font-semibold text-slate-700">Debit Line (Line 1)</div>
            <select name="lines[0][account_id]" required class="w-full border border-slate-300 rounded px-2 py-1.5 bg-white">
                @foreach($accounts as $acc)
                    <option value="{{ $acc->id }}">{{ $acc->code }} — {{ $acc->name }}</option>
                @endforeach
            </select>
            <input type="number" step="0.01" name="lines[0][debit]" required placeholder="Debit Amount (৳)" class="w-full border border-slate-300 rounded px-2 py-1.5">
            <input type="hidden" name="lines[0][credit]" value="0">
        </div>
        <div class="border border-slate-200 rounded-lg p-3 space-y-2 text-xs">
            <div class="font-semibold text-slate-700">Credit Line (Line 2)</div>
            <select name="lines[1][account_id]" required class="w-full border border-slate-300 rounded px-2 py-1.5 bg-white">
                @foreach($accounts as $acc)
                    <option value="{{ $acc->id }}">{{ $acc->code }} — {{ $acc->name }}</option>
                @endforeach
            </select>
            <input type="number" step="0.01" name="lines[1][credit]" required placeholder="Credit Amount (৳)" class="w-full border border-slate-300 rounded px-2 py-1.5">
            <input type="hidden" name="lines[1][debit]" value="0">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Post Journal Entry</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Entry #</th><th class="px-4 py-3">Description</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Lines</th><th class="px-4 py-3">Date</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($journals as $entry)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold"><a href="{{ route('admin.finance.journals.show', $entry) }}" class="text-[#A085AB] hover:underline">{{ $entry->entry_no }}</a></td>
                        <td class="px-4 py-3">{{ $entry->description }}</td>
                        <td class="px-4 py-3">{{ $entry->division }}</td>
                        <td class="px-4 py-3">{{ $entry->lines->count() }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $entry->created_at?->format('d M Y') }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No journal entries posted yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $journals->links() }}</div>
    </div>
</div>
@endsection
