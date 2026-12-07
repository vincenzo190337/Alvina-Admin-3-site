@extends('layouts.admin')
@section('page_title', 'Showroom Stock Requests')
@section('breadcrumbs', 'Showroom POS / Stock Requests')

@section('content')
<form method="POST" action="{{ route('admin.showroom.stock-requests.store') }}" class="alvina-card p-5 space-y-3 max-w-2xl">
    @csrf
    <h2 class="text-base font-semibold text-slate-900">Request Stock from Warehouse</h2>
    <input type="text" name="product_name" required placeholder="Product Name or SKU" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <input type="number" name="quantity" required min="1" value="5" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <input type="text" name="note" placeholder="Urgency / Showroom Note" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
    <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Submit Stock Request</button>
</form>

<div class="alvina-card p-5 space-y-2">
    <h3 class="text-sm font-bold text-slate-900">Recent Stock Requests</h3>
    @forelse($transfers as $tr)
        <div class="border border-slate-200 rounded-lg p-3 text-sm flex justify-between">
            <span>{{ $tr['product_name'] ?? 'Product' }} &times; {{ $tr['quantity'] ?? 1 }}</span>
            <span class="text-xs text-slate-500">{{ $tr['status'] ?? 'Requested' }}</span>
        </div>
    @empty
        <p class="text-sm text-slate-400">No showroom stock requests yet.</p>
    @endforelse
</div>
@endsection
