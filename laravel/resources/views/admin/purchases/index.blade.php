@extends('layouts.admin')

@section('page_title', 'Purchases & Suppliers')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.purchases.suppliers.store') }}" class="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Add Supplier</h2>
        <input type="text" name="name" required placeholder="Supplier Name" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="phone" required placeholder="Phone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="address" placeholder="Address" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-sm font-medium">Save Supplier</button>
    </form>

    <form method="POST" action="{{ route('admin.purchases.store') }}" class="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-3">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Record Purchase Stock-In</h2>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select name="supplier_id" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Direct Purchase</option>
                @foreach($suppliers as $s)
                    <option value="{{ $s->id }}">{{ $s->name }}</option>
                @endforeach
            </select>
            <select name="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Dress">Dress</option>
                <option value="Skincare">Skincare</option>
                <option value="Beauty Parlour">Beauty Parlour</option>
            </select>
            <input type="date" name="purchase_date" required value="{{ now()->toDateString() }}" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <select name="items[0][product_id]" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Optional Inventory Link</option>
                @foreach($products as $p)
                    <option value="{{ $p->id }}">{{ $p->name }}</option>
                @endforeach
            </select>
            <input type="text" name="items[0][item_name]" required placeholder="Item Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <div class="flex gap-2">
                <input type="number" name="items[0][quantity]" required min="1" value="1" class="w-20 border border-slate-300 rounded-lg px-2 py-2 text-sm">
                <input type="number" name="items[0][unit_cost]" required min="0" step="0.01" placeholder="Cost (৳)" class="flex-1 border border-slate-300 rounded-lg px-2 py-2 text-sm">
            </div>
        </div>
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-medium">Receive Purchase</button>
    </form>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">PO #</th><th class="px-4 py-3">Supplier</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Date</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($purchases as $po)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $po->purchase_no }}</td>
                    <td class="px-4 py-3">{{ $po->supplier?->name ?? 'Direct' }}</td>
                    <td class="px-4 py-3">{{ $po->division }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$po->total_amount, 0) }}</td>
                    <td class="px-4 py-3">{{ $po->purchase_date?->format('d M Y') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-500">No purchase orders recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
