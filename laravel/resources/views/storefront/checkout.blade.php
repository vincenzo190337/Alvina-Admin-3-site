@extends('layouts.storefront')

@section('title', 'Checkout — ALVINA')

@section('content')
<div class="max-w-6xl mx-auto px-4 sm:px-6 py-10">
    <h1 class="text-2xl font-bold text-slate-900 mb-6">Checkout</h1>

    @if(empty($cart))
        <div class="border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Your bag is empty. <a href="{{ route('storefront.home') }}" class="text-[#A085AB] font-medium hover:underline">Return to shop</a>
        </div>
    @else
        @php $subtotal = collect($cart)->sum(fn($i) => $i['unit_price'] * $i['quantity']); @endphp
        <form method="POST" action="{{ route('storefront.checkout.place') }}" class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            @csrf
            <div class="lg:col-span-2 border border-slate-200 rounded-xl p-6 bg-white space-y-4">
                <h2 class="text-base font-semibold text-slate-900">Delivery &amp; Payment Information</h2>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                        <input type="text" name="customer_name" required value="{{ old('customer_name', auth('customer')->user()?->name) }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
                        <input type="text" name="customer_phone" required value="{{ old('customer_phone', auth('customer')->user()?->phone) }}" placeholder="01XXXXXXXXX" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                </div>
                <div>
                    <label class="block text-xs font-medium text-slate-700 mb-1">Full Delivery Address</label>
                    <textarea name="shipping_address" required rows="2" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ old('shipping_address', auth('customer')->user()?->address) }}</textarea>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Delivery Zone</label>
                        <select name="delivery_zone" id="chk_zone" onchange="updateCheckoutTotal()" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                            <option value="Inside Dhaka" data-fee="80">Inside Dhaka (৳80)</option>
                            <option value="Sub-Dhaka" data-fee="100">Sub-Dhaka (৳100)</option>
                            <option value="Outside Dhaka" data-fee="150">Outside Dhaka (৳150)</option>
                        </select>
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Payment Method</label>
                        <select name="payment_method" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                            <option value="COD">Cash on Delivery (COD)</option>
                            <option value="bKash">bKash (01956-591199)</option>
                            <option value="Nagad">Nagad (01956-591199)</option>
                            <option value="SSLCommerz">SSLCommerz</option>
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Transaction ID (if paid via bKash/Nagad)</label>
                        <input type="text" name="trx_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">Coupon Code</label>
                        <input type="text" name="coupon_code" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm" placeholder="Optional">
                    </div>
                </div>
                @if(!empty($features['loyalty']) && auth('customer')->check())
                    <div>
                        <label class="block text-xs font-medium text-slate-700 mb-1">
                            Redeem Loyalty Points (Available: {{ auth('customer')->user()->loyalty_points }} pts &middot; 100 pts = ৳50)
                        </label>
                        <input type="number" name="redeem_points" min="0" step="100" max="{{ auth('customer')->user()->loyalty_points }}" class="w-44 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                    </div>
                @endif
                @foreach(array_values($cart) as $idx => $item)
                    <input type="hidden" name="items[{{ $idx }}][product_id]" value="{{ $item['product_id'] }}">
                    <input type="hidden" name="items[{{ $idx }}][product_name]" value="{{ $item['name'] }}">
                    <input type="hidden" name="items[{{ $idx }}][size]" value="{{ $item['size'] }}">
                    <input type="hidden" name="items[{{ $idx }}][quantity]" value="{{ $item['quantity'] }}">
                    <input type="hidden" name="items[{{ $idx }}][unit_price]" value="{{ $item['unit_price'] }}">
                @endforeach
            </div>

            <div class="border border-slate-200 rounded-xl p-6 bg-white space-y-4 h-fit">
                <h2 class="text-base font-semibold text-slate-900">Order Summary</h2>
                <div class="space-y-2 text-sm">
                    <div class="flex justify-between"><span class="text-slate-600">Items Subtotal</span><span>৳{{ number_format($subtotal, 0) }}</span></div>
                    <div class="flex justify-between"><span class="text-slate-600">Delivery Fee</span><span id="chk_fee_label">৳80</span></div>
                    <div class="flex justify-between text-base font-bold text-slate-900 border-t border-slate-200 pt-2">
                        <span>Total</span><span id="chk_total_label">৳{{ number_format($subtotal + 80, 0) }}</span>
                    </div>
                </div>
                <p class="text-xs text-slate-500">Estimated processing time: 6–7 days.</p>
                <button type="submit" class="btn-alvina w-full py-3 rounded-lg text-sm font-semibold">Confirm Order</button>
            </div>
        </form>
        <script>
            function updateCheckoutTotal() {
                var sel = document.getElementById('chk_zone');
                var fee = parseFloat(sel.options[sel.selectedIndex].dataset.fee || '80');
                var sub = {{ (float) $subtotal }};
                document.getElementById('chk_fee_label').textContent = '৳' + fee;
                document.getElementById('chk_total_label').textContent = '৳' + Math.round(sub + fee);
            }
        </script>
    @endif
</div>
@endsection
