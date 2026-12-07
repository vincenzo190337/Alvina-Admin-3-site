@extends('layouts.admin')
@section('page_title', 'Online Customers')
@section('breadcrumbs', 'Website / Orders & Customers / Customers')

@section('content')
<div class="space-y-4">
    <form method="GET" action="{{ route('admin.website.customers') }}" class="flex items-center gap-2 max-w-md">
        <input type="text" name="search" value="{{ request('search') }}" placeholder="Search by name or phone..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Search</button>
    </form>

    <div class="alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                    <th class="px-4 py-3">Customer</th>
                    <th class="px-4 py-3">Phone</th>
                    <th class="px-4 py-3">Loyalty Points</th>
                    <th class="px-4 py-3">Total Spent</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Action</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($customers as $customer)
                    <tr>
                        <td class="px-4 py-3 font-medium">
                            <a href="{{ route('admin.website.customers.show', $customer) }}" class="text-[#A085AB] hover:underline">{{ $customer->name }}</a>
                        </td>
                        <td class="px-4 py-3">{{ $customer->phone }}</td>
                        <td class="px-4 py-3">{{ $customer->loyalty_points ?? 0 }} pts</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($customer->total_spent ?? 0), 0) }}</td>
                        <td class="px-4 py-3">
                            <span class="px-2 py-0.5 rounded text-xs font-medium {{ $customer->is_blacklisted ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700' }}">
                                {{ $customer->is_blacklisted ? 'Blocked' : 'Active' }}
                            </span>
                        </td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.website.customers.toggle-block', $customer) }}">
                                @csrf
                                <button type="submit" class="px-3 py-1 rounded border border-slate-300 text-xs font-semibold hover:bg-slate-50">
                                    {{ $customer->is_blacklisted ? 'Unblock' : 'Block' }}
                                </button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No customers found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $customers->links() }}
</div>
@endsection
