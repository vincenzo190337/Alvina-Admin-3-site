@extends('layouts.admin')
@section('page_title', 'Customers & Growth Report')
@section('breadcrumbs', 'Reports / Customers & Growth')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Total Customers</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalCustomers }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Repeat Buyers</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $repeatCustomers }}</div></div>
        <div class="alvina-card p-5"><div class="text-xs text-slate-500">Blocked / Blacklisted</div><div class="text-2xl font-bold text-rose-600 mt-1">{{ $blockedCustomers }}</div></div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Top 25 Customers by Spend</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Orders</th><th class="px-4 py-3">Loyalty Points</th><th class="px-4 py-3">Total Spent</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($topCustomers as $cust)
                    <tr>
                        <td class="px-4 py-3 font-medium"><a href="{{ route('admin.customers.show', $cust) }}" class="text-[#A085AB] hover:underline">{{ $cust->name }}</a></td>
                        <td class="px-4 py-3">{{ $cust->phone }}</td>
                        <td class="px-4 py-3">{{ $cust->total_orders }}</td>
                        <td class="px-4 py-3">{{ $cust->loyalty_points }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $cust->total_spent, 0) }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No customers yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
