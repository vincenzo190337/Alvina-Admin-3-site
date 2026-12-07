@extends('layouts.admin')
@section('page_title', 'Business Overview Report')
@section('breadcrumbs', 'Reports / Business Overview')

@section('content')
<div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-3">
        <form method="GET" action="{{ route('admin.reports.overview') }}" class="flex items-center gap-2">
            <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                @foreach(['All','Dress','Skincare','Beauty Parlour'] as $div)
                    <option value="{{ $div }}" @selected($division === $div)>{{ $div }} Division</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-sm font-semibold">Apply Filter</button>
        </form>
        <div class="flex gap-2">
            <a href="{{ route('admin.reports.export', 'orders') }}" class="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold">Export CSV</a>
            <a href="{{ route('admin.reports.print', 'overview') }}" target="_blank" class="btn-alvina px-3 py-2 rounded-lg text-xs font-semibold">Print Report</a>
        </div>
    </div>

    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Gross Sales</div><div class="text-xl font-bold text-slate-900 mt-1">৳{{ number_format($kpis['grossSales'] ?? 0, 0) }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Orders</div><div class="text-xl font-bold text-[#A085AB] mt-1">{{ $kpis['ordersCount'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Delivered</div><div class="text-xl font-bold text-emerald-600 mt-1">{{ $kpis['deliveredOrders'] ?? 0 }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">POS Sales</div><div class="text-xl font-bold text-slate-900 mt-1">৳{{ number_format($kpis['posSales'] ?? 0, 0) }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Parlour Revenue</div><div class="text-xl font-bold text-[#A085AB] mt-1">৳{{ number_format($kpis['parlourRevenue'] ?? 0, 0) }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Expenses</div><div class="text-xl font-bold text-rose-600 mt-1">৳{{ number_format($kpis['expenses'] ?? 0, 0) }}</div></div>
    </div>
</div>
@endsection
