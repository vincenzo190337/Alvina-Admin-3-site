@extends('layouts.admin')
@section('page_title', 'Create Purchase Order')
@section('breadcrumbs', 'Purchases / Create')

@section('content')
<form method="POST" action="{{ route('admin.purchases.store') }}" class="alvina-card p-6 space-y-4 max-w-3xl">
    @csrf
    <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Supplier</label>
            <select name="supplier_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Select Supplier...</option>
                @foreach($suppliers as $s)
                    <option value="{{ $s->id }}">{{ $s->name }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Product</label>
            <select name="items[0][product_id]" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach($products as $p)
                    <option value="{{ $p->id }}">{{ $p->name }} ({{ $p->sku }})</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
            <input type="number" name="items[0][quantity]" min="1" value="10" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Unit Cost (৳)</label>
            <input type="number" name="items[0][unit_cost]" min="0" step="0.01" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
    </div>
    <textarea name="notes" rows="2" placeholder="Purchase notes..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Create Purchase Order</button>
</form>
@endsection
