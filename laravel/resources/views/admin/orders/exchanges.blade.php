@extends('layouts.admin')

@section('page_title', 'Replacement-First Exchanges')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
    <h2 class="text-base font-semibold text-slate-900">Initiate Two-Way Replacement Exchange</h2>
    <form method="POST" action="{{ route('admin.orders.exchanges.store') }}" class="grid grid-cols-1 md:grid-cols-3 gap-3">
        @csrf
        <select name="order_id" required class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="">Select Order</option>
            @foreach($orders as $order)
                <option value="{{ $order->id }}">{{ $order->order_number }} — {{ $order->customer_name }}</option>
            @endforeach
        </select>
        <input type="text" name="reason" required placeholder="Exchange Reason" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="number" name="delivery_fee" value="80" min="0" placeholder="Delivery Fee" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="returned_items[]" required placeholder="Returned Item / Size" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <input type="text" name="replacement_items[]" required placeholder="Replacement Item / Size" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <button type="submit" class="btn-alvina rounded-lg text-sm font-medium py-2">Create Exchange</button>
    </form>
</div>

<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Code</th><th class="px-4 py-3">Order</th><th class="px-4 py-3">Reason</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($exchanges as $ex)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $ex->exchange_code }}</td>
                    <td class="px-4 py-3">{{ $ex->originalOrder?->order_number ?? '—' }}</td>
                    <td class="px-4 py-3">{{ $ex->reason }}</td>
                    <td class="px-4 py-3">{{ $ex->status }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No exchange requests yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
