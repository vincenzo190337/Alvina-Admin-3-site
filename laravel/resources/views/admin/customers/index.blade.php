@extends('layouts.admin')

@section('page_title', 'Customers & Blocklist')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
    <h2 class="text-base font-semibold text-slate-900">Add Blocklist Rule</h2>
    <form method="POST" action="{{ route('admin.customers.blocklist.store') }}" class="flex flex-wrap gap-3">
        @csrf
        <select name="type" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="phone">Phone</option>
            <option value="email">Email</option>
            <option value="ip">IP Address</option>
        </select>
        <input type="text" name="value" required placeholder="Value to block" class="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="reason" placeholder="Reason" class="flex-1 min-w-[180px] border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">Block</button>
    </form>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Orders</th><th class="px-4 py-3">Spent</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($customers as $customer)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $customer->name }}</td>
                    <td class="px-4 py-3">{{ $customer->phone }}</td>
                    <td class="px-4 py-3">{{ $customer->total_orders }}</td>
                    <td class="px-4 py-3">৳{{ number_format((float)$customer->total_spent, 0) }}</td>
                    <td class="px-4 py-3">{{ $customer->is_blacklisted ? 'Blocked' : 'Active' }}</td>
                    <td class="px-4 py-3 text-right">
                        <form method="POST" action="{{ route('admin.customers.toggle-block', $customer) }}">
                            @csrf
                            <button type="submit" class="text-xs font-medium {{ $customer->is_blacklisted ? 'text-emerald-600' : 'text-red-600' }} hover:underline">
                                {{ $customer->is_blacklisted ? 'Unblock' : 'Block' }}
                            </button>
                        </form>
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500">No customers yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
