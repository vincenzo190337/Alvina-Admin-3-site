@extends('layouts.admin')
@section('page_title', 'Exchanges & Returns Hub')
@section('breadcrumbs', 'Orders / Exchanges')

@section('content')
<div class="flex flex-wrap items-center justify-between gap-3">
    <div class="flex gap-2">
        <a href="{{ route('admin.exchanges.create') }}" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">+ New Exchange</a>
        <a href="{{ route('admin.returns.index') }}" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700">Return Requests</a>
        <a href="{{ route('admin.returns.inventory-history') }}" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700">Inventory History</a>
        <a href="{{ route('admin.exchanges.policy') }}" class="px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700">Exchange Policy</a>
    </div>
</div>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Exchange #</th><th class="px-4 py-3">Order</th><th class="px-4 py-3">Reason</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($exchanges as $ex)
                <tr>
                    <td class="px-4 py-3 font-medium"><a href="{{ route('admin.exchanges.show', $ex) }}" class="text-[#A085AB] hover:underline">{{ $ex->exchange_code ?? ('EX-' . $ex->id) }}</a></td>
                    <td class="px-4 py-3">{{ $ex->originalOrder?->order_number ?? ('#' . $ex->original_order_id) }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ $ex->reason }}</td>
                    <td class="px-4 py-3">{{ $ex->status }}</td>
                    <td class="px-4 py-3 text-right"><a href="{{ route('admin.exchanges.show', $ex) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Inspect / Manage</a></td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No exchange requests yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $exchanges->links() }}
@endsection
