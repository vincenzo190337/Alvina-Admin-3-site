@extends('layouts.admin')
@section('page_title', 'Customer Blocklist Rules')
@section('breadcrumbs', 'Customers / Blocklist')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.customers.blocklist.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Blocklist Rule</h2>
        <select name="type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="phone">Phone Number</option>
            <option value="email">Email Address</option>
            <option value="ip">IP Address</option>
        </select>
        <input type="text" name="value" required placeholder="e.g. 017XXXXXXXX or IP" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="reason" placeholder="Reason (e.g. Fake order history)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Add to Blocklist</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Type</th><th class="px-4 py-3">Value</th><th class="px-4 py-3">Reason</th><th class="px-4 py-3">Blocked By</th><th class="px-4 py-3 text-right">Remove</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($blockList as $rule)
                    <tr>
                        <td class="px-4 py-3 uppercase text-xs font-semibold">{{ $rule->type }}</td>
                        <td class="px-4 py-3 font-mono">{{ $rule->value }}</td>
                        <td class="px-4 py-3 text-xs">{{ $rule->reason ?? '-' }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $rule->blocked_by ?? 'Admin' }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.customers.blocklist.destroy', $rule) }}">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Remove</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No blocklist rules active.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $blockList->links() }}</div>
    </div>
</div>
@endsection
