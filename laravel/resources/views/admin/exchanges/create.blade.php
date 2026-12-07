@extends('layouts.admin')
@section('page_title', 'New Order Exchange')
@section('breadcrumbs', 'Exchanges / Create')

@section('content')
<form method="POST" action="{{ route('admin.exchanges.store') }}" class="alvina-card p-6 space-y-4 max-w-2xl">
    @csrf
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Original Order</label>
        <select name="order_id" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Select Order...</option>
            @foreach($orders as $o)
                <option value="{{ $o->id }}">{{ $o->order_number }} — {{ $o->customer_name }} ({{ $o->customer_phone }})</option>
            @endforeach
        </select>
    </div>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Replacement Product</label>
        <select name="new_product_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Optional (Same / Other Item)</option>
            @foreach($products as $p)
                <option value="{{ $p->id }}">{{ $p->name }} (৳{{ number_format((float) $p->selling_price, 0) }})</option>
            @endforeach
        </select>
    </div>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Exchange Reason</label>
        <textarea name="reason" rows="3" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
    </div>
    <div>
        <label class="block text-xs font-medium text-slate-700 mb-1">Price Difference / Fee (৳)</label>
        <input type="number" name="price_difference" step="0.01" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    </div>
    <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Submit Exchange</button>
</form>
@endsection
