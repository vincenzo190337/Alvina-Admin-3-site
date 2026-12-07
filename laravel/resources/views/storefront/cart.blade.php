@extends('layouts.storefront')

@section('title', 'Shopping Bag — ALVINA')

@section('content')
<div class="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
    <h1 class="text-2xl font-bold text-slate-900">Your Shopping Bag</h1>

    @if(empty($cart))
        <div class="border border-slate-200 rounded-xl p-10 text-center space-y-4">
            <p class="text-sm text-slate-500">Your bag is currently empty.</p>
            <a href="{{ route('storefront.dress') }}" class="btn-alvina inline-block px-5 py-2.5 rounded-lg text-sm font-medium">Continue Shopping</a>
        </div>
    @else
        @php $subtotal = 0; @endphp
        <div class="border border-slate-200 rounded-xl bg-white divide-y divide-slate-100">
            @foreach($cart as $key => $item)
                @php $subtotal += $item['unit_price'] * $item['quantity']; @endphp
                <div class="p-4 flex items-center justify-between gap-4">
                    <div>
                        <p class="text-xs text-slate-500">{{ $item['division'] }} @if(!empty($item['size'])) &middot; Size {{ $item['size'] }} @endif</p>
                        <h3 class="text-sm font-semibold text-slate-900">{{ $item['name'] }}</h3>
                        <p class="text-xs text-slate-600 mt-0.5">{{ $item['quantity'] }} &times; ৳{{ number_format($item['unit_price'], 0) }}</p>
                    </div>
                    <div class="flex items-center gap-4">
                        <span class="font-bold text-slate-900">৳{{ number_format($item['unit_price'] * $item['quantity'], 0) }}</span>
                        <form method="POST" action="{{ route('storefront.cart.remove', $key) }}">
                            @csrf
                            @method('DELETE')
                            <button type="submit" class="text-xs text-red-600 hover:underline">Remove</button>
                        </form>
                    </div>
                </div>
            @endforeach
        </div>

        <div class="flex flex-wrap items-center justify-between gap-4 border border-slate-200 rounded-xl p-5 bg-white">
            <div>
                <p class="text-sm text-slate-500">Subtotal</p>
                <p class="text-2xl font-bold text-slate-900">৳{{ number_format($subtotal, 0) }}</p>
            </div>
            <a href="{{ route('storefront.checkout') }}" class="btn-alvina px-6 py-3 rounded-lg text-sm font-semibold">Proceed to Checkout</a>
        </div>
    @endif
</div>
@endsection
