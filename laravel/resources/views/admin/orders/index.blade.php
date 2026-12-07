@extends('layouts.admin')

@section('page_title', 'Orders Management')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
    <h2 class="text-base font-semibold text-slate-900">Create Manual Order</h2>
    <form method="POST" action="{{ route('admin.orders.store') }}" class="grid grid-cols-1 md:grid-cols-3 gap-3">
        @csrf
        <input type="text" name="customer_name" required placeholder="Customer Name" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="customer_phone" required placeholder="Phone (01XXXXXXXXX)" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="delivery_zone" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="Inside Dhaka">Inside Dhaka (৳80)</option>
            <option value="Sub-Dhaka">Sub-Dhaka (৳100)</option>
            <option value="Outside Dhaka">Outside Dhaka (৳150)</option>
        </select>
        <input type="text" name="shipping_address" required placeholder="Shipping Address" class="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <select name="payment_method" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="COD">COD</option>
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Cash">Cash</option>
        </select>
        <select name="items[0][product_id]" required class="md:col-span-2 border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Select Product</option>
            @foreach($products as $product)
                <option value="{{ $product->id }}">{{ $product->name }} (৳{{ number_format((float)($product->discount_price ?: $product->selling_price), 0) }} | Stock: {{ $product->stock_qty }})</option>
            @endforeach
        </select>
        <div class="flex gap-2">
            <input type="number" name="items[0][quantity]" value="1" min="1" class="w-24 border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina flex-1 rounded-lg text-sm font-medium">Create Order</button>
        </div>
    </form>
</div>

<livewire:order-status-board />
@endsection
