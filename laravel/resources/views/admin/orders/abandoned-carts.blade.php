@extends('layouts.admin')

@section('page_title', 'Abandoned Carts')

@section('content')
<div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Customer</th><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Subtotal</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($carts as $cart)
                <tr>
                    <td class="px-4 py-3">{{ $cart->customer_name ?: '—' }}</td>
                    <td class="px-4 py-3">{{ $cart->customer_phone ?: '—' }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float)$cart->subtotal, 0) }}</td>
                    <td class="px-4 py-3">{{ $cart->status }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-500">No abandoned carts recorded.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
@endsection
