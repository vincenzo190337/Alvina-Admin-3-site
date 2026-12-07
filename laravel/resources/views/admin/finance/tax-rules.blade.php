@extends('layouts.admin')
@section('page_title', 'Tax & VAT Rules')
@section('breadcrumbs', 'Finance / Accounting / Tax Rules')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.finance.tax-rules.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Create Tax / VAT Rule</h2>
        <input type="text" name="name" required placeholder="Rule Name (e.g. Standard VAT 7.5%)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="division" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                <option value="{{ $div }}">{{ $div }}</option>
            @endforeach
        </select>
        <input type="number" step="0.01" name="rate_pct" required placeholder="Rate (%)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <label class="flex items-center gap-2 text-xs"><input type="checkbox" name="is_inclusive" value="1"> Tax inclusive in price</label>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Tax Rule</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Rule</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Rate</th><th class="px-4 py-3">Mode</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($rules as $rule)
                    <tr>
                        <td class="px-4 py-3 font-medium">{{ $rule->name }}</td>
                        <td class="px-4 py-3">{{ $rule->division }}</td>
                        <td class="px-4 py-3 font-semibold">{{ $rule->rate_pct }}%</td>
                        <td class="px-4 py-3">{{ $rule->is_inclusive ? 'Inclusive' : 'Exclusive' }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.finance.tax-rules.destroy', $rule) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No tax rules configured.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
