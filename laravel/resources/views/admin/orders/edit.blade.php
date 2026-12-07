@extends('layouts.admin')
@section('page_title', 'Edit Order ' . $order->order_number)
@section('breadcrumbs', 'Orders / Edit')

@section('content')
<form method="POST" action="{{ route('admin.orders.update', $order) }}" class="alvina-card p-6 space-y-4 max-w-3xl">
    @csrf
    @method('PUT')
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Customer Name</label>
            <input type="text" name="customer_name" required value="{{ old('customer_name', $order->customer_name) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Phone</label>
            <input type="text" name="customer_phone" required value="{{ old('customer_phone', $order->customer_phone) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="md:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Shipping Address</label>
            <input type="text" name="shipping_address" required value="{{ old('shipping_address', $order->shipping_address) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">District</label>
            <input type="text" name="district" value="{{ old('district', $order->district) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Area</label>
            <input type="text" name="area" value="{{ old('area', $order->area) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Delivery Zone</label>
            <select name="delivery_zone" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                @foreach(['Inside Dhaka', 'Sub-Dhaka', 'Outside Dhaka'] as $z)
                    <option value="{{ $z }}" @selected($order->delivery_zone === $z)>{{ $z }}</option>
                @endforeach
            </select>
        </div>
        <div>
            <label class="block text-xs font-medium text-slate-700 mb-1">Discount Amount (৳)</label>
            <input type="number" name="discount_amount" min="0" step="0.01" value="{{ old('discount_amount', $order->discount_amount) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <div class="md:col-span-2">
            <label class="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea name="notes" rows="3" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('notes', $order->notes) }}</textarea>
        </div>
    </div>
    <div class="flex gap-3">
        <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Save Changes</button>
        <a href="{{ route('admin.orders.show', $order) }}" class="px-5 py-2 rounded-lg border border-slate-300 text-sm text-slate-700">Cancel</a>
    </div>
</form>
@endsection
