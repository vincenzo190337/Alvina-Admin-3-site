@extends('layouts.admin')
@section('page_title', 'Create New Order')
@section('breadcrumbs', 'Orders / Create')

@section('content')
<form method="POST" action="{{ route('admin.orders.store') }}" class="alvina-card p-6 space-y-4 max-w-4xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">New Manual Order</h2>
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Customer Name</label>
            <input type="text" name="customer_name" required value="{{ old('customer_name') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
            <input type="text" name="customer_phone" required value="{{ old('customer_phone') }}" placeholder="01XXXXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="md:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Shipping Address</label>
            <input type="text" name="shipping_address" required value="{{ old('shipping_address') }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Delivery Zone</label>
            <select name="delivery_zone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach($deliveryZones as $zone => $fee)
                    <option value="{{ $zone }}">{{ $zone }} (৳{{ $fee }})</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
            <select name="payment_method" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach(['COD', 'bKash', 'Nagad', 'Bank Transfer', 'Cash'] as $pm)
                    <option value="{{ $pm }}">{{ $pm }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Order Source</label>
            <select name="source" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach(['Manual', 'Facebook', 'WhatsApp', 'Instagram', 'Website', 'Showroom'] as $src)
                    <option value="{{ $src }}" @selected(($template['default_source'] ?? 'Manual') === $src)>{{ $src }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Advance Paid (৳)</label>
            <input type="number" name="advance_paid" min="0" step="0.01" value="0" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Product</label>
            <select name="items[0][product_id]" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Select Product...</option>
                @foreach($products as $p)
                    <option value="{{ $p->id }}">{{ $p->name }} — ৳{{ number_format((float) ($p->discount_price ?: $p->selling_price), 0) }} (Stock: {{ $p->stock_qty }})</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Quantity</label>
            <input type="number" name="items[0][quantity]" min="1" value="1" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="md:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Order Note</label>
            <textarea name="notes" rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('notes', $template['default_note'] ?? '') }}</textarea>
        </div>
    </div>
    <div class="flex gap-3">
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Create Order</button>
        <a href="{{ route('admin.orders.index') }}" class="px-5 py-2 rounded-lg border border-slate-300 text-sm text-slate-700">Cancel</a>
    </div>
</form>
@endsection
