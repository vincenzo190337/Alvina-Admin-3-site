@extends('layouts.admin')
@section('page_title', 'Stock Adjustments')
@section('breadcrumbs', 'Inventory / Adjustments')

@section('content')
<form method="POST" action="{{ route('admin.inventory.adjustments.store') }}" class="alvina-card p-5 space-y-4">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Record Stock Adjustment</h2>
    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <select name="product_id" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            @foreach($products as $p)
                <option value="{{ $p->id }}">{{ $p->name }} (Current: {{ $p->stock_qty }})</option>
            @endforeach
        </select>
        <input type="number" name="quantity_change" required placeholder="Qty Change (+10 or -2)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="type" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Adjustment">Manual Adjustment</option>
            <option value="Purchase">Restock / Inward</option>
            <option value="Damage">Damage / Loss</option>
        </select>
        <input type="text" name="note" required placeholder="Reason / Note" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-xs font-semibold">Apply Adjustment</button>
</form>

<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Change</th><th class="px-4 py-3">Note</th><th class="px-4 py-3">Date</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($movements as $m)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $m->product?->name }}</td>
                    <td class="px-4 py-3">{{ $m->type }}</td>
                    <td class="px-4 py-3 font-bold">{{ $m->quantity_change > 0 ? '+' . $m->quantity_change : $m->quantity_change }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ $m->note }}</td>
                    <td class="px-4 py-3 text-xs text-slate-400">{{ $m->created_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No adjustments recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $movements->links() }}
@endsection
