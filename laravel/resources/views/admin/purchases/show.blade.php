@extends('layouts.admin')
@section('page_title', 'Purchase Order ' . ($purchase->po_number ?? ('#' . $purchase->id)))
@section('breadcrumbs', 'Purchases / Detail')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 alvina-card p-6 space-y-4">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-lg font-bold text-slate-900">{{ $purchase->po_number ?? ('PO-' . $purchase->id) }}</h2>
                <p class="text-xs text-slate-500">Supplier: {{ $purchase->supplier?->name }} &middot; Status: {{ $purchase->status }}</p>
            </div>
            <div class="text-right">
                <p class="text-lg font-bold text-[#A085AB]">৳{{ number_format((float) $purchase->total_amount, 0) }}</p>
                <p class="text-xs text-slate-500">Paid: ৳{{ number_format((float) $purchase->paid_amount, 0) }}</p>
            </div>
        </div>

        <table class="w-full text-sm text-left border-t border-slate-100">
            <thead class="text-xs uppercase text-slate-500"><tr><th class="py-2">Product</th><th class="py-2">Qty</th><th class="py-2">Unit Cost</th><th class="py-2 text-right">Subtotal</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @foreach($purchase->items as $item)
                    <tr>
                        <td class="py-2">{{ $item->product?->name ?? ('#' . $item->product_id) }}</td>
                        <td class="py-2">{{ $item->quantity }}</td>
                        <td class="py-2">৳{{ number_format((float) $item->unit_cost, 0) }}</td>
                        <td class="py-2 text-right font-semibold">৳{{ number_format((float) $item->line_total, 0) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>

    <div class="alvina-card p-6 space-y-4">
        <form method="POST" action="{{ route('admin.purchases.receive', $purchase) }}">
            @csrf
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-xs font-semibold">Receive Goods into Stock (GRN)</button>
        </form>
        <form method="POST" action="{{ route('admin.purchases.payment', $purchase) }}" class="space-y-2 border-t border-slate-100 pt-4">
            @csrf
            <label class="block text-xs font-medium text-slate-700">Record Supplier Payment (৳)</label>
            <input type="number" name="amount" min="1" step="0.01" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="w-full py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold">Save Payment</button>
        </form>
    </div>
</div>
@endsection
