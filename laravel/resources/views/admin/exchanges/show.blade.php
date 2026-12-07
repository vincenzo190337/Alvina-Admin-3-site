@extends('layouts.admin')
@section('page_title', 'Exchange #' . ($exchange->exchange_code ?? $exchange->id))
@section('breadcrumbs', 'Exchanges / Detail')

@section('content')
<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
    <div class="alvina-card p-6 space-y-3 text-sm">
        <h2 class="text-base font-bold text-slate-900">Exchange Details</h2>
        <p><span class="text-slate-500">Order:</span> {{ $exchange->originalOrder?->order_number ?? ('#' . $exchange->original_order_id) }}</p>
        <p><span class="text-slate-500">Customer:</span> {{ $exchange->originalOrder?->customer_name ?? $exchange->customer?->name }} ({{ $exchange->originalOrder?->customer_phone ?? $exchange->customer?->phone }})</p>
        <p><span class="text-slate-500">Status:</span> <span class="font-semibold text-[#A085AB]">{{ $exchange->status }}</span></p>
        <p><span class="text-slate-500">Reason:</span> {{ $exchange->reason }}</p>
        <p><span class="text-slate-500">Difference:</span> ৳{{ number_format((float) ($exchange->price_difference ?? 0), 0) }}</p>
        @if($exchange->notes)
            <p class="text-xs text-slate-600"><span class="text-slate-500">Notes:</span> {{ $exchange->notes }}</p>
        @endif
    </div>

    <div class="alvina-card p-6 space-y-4">
        <h2 class="text-base font-bold text-slate-900">Two-Way Receive &amp; Inspection</h2>
        <form method="POST" action="{{ route('admin.exchanges.status', $exchange) }}" class="flex gap-2">
            @csrf
            @method('PATCH')
            <select name="status" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach(['Requested', 'Approved', 'In Transit', 'Received', 'Inspected', 'Completed', 'Rejected'] as $st)
                    <option value="{{ $st }}" @selected($exchange->status === $st)>{{ $st }}</option>
                @endforeach
            </select>
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Update Status</button>
        </form>

        <form method="POST" action="{{ route('admin.exchanges.receive-accept', $exchange) }}" class="space-y-2 border-t border-slate-100 pt-3">
            @csrf
            <p class="text-xs font-semibold text-slate-700">Receive &amp; Accept Return Parcel</p>
            <button type="submit" class="px-4 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold">Mark Received &amp; Accepted</button>
        </form>

        <form method="POST" action="{{ route('admin.exchanges.inspect', $exchange) }}" class="space-y-2 border-t border-slate-100 pt-3">
            @csrf
            <p class="text-xs font-semibold text-slate-700">Quality Inspection</p>
            <select name="condition" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Good">Good — Restockable</option>
                <option value="Damaged">Damaged — Write-Off</option>
                <option value="Wrong Item">Wrong Item Returned</option>
            </select>
            <label class="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" name="restock" value="1" checked class="rounded border-slate-300 text-[#A085AB]">
                <span>Auto-restock returned items if condition is Good</span>
            </label>
            <input type="text" name="notes" placeholder="Inspection notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Save Inspection</button>
        </form>

        <form method="POST" action="{{ route('admin.exchanges.dispatch', $exchange) }}" class="border-t border-slate-100 pt-3">
            @csrf
            <button type="submit" class="w-full py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 hover:bg-slate-50">Dispatch Replacement &amp; Complete</button>
        </form>
    </div>
</div>
@endsection
