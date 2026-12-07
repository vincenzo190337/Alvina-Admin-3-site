@extends('layouts.storefront')

@section('title', $product->name . ' — ALVINA')

@section('content')
<div class="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-12">
    <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div class="border border-slate-200 rounded-2xl overflow-hidden bg-slate-50 aspect-[4/5]">
            @if(is_array($product->images) && !empty($product->images[0]))
                <img src="{{ $product->images[0] }}" alt="{{ $product->name }}" class="w-full h-full object-cover">
            @endif
        </div>
        <div class="space-y-5">
            <p class="text-xs uppercase tracking-wider text-slate-500">{{ $product->division }} &middot; {{ $product->category }}</p>
            <h1 class="text-2xl font-bold text-slate-900">{{ $product->name }}</h1>
            <div class="flex items-baseline gap-3">
                <span class="text-2xl font-bold text-[#A085AB]">৳{{ number_format((float)($product->discount_price ?: $product->selling_price), 0) }}</span>
                @if($product->discount_price && $product->discount_price < $product->selling_price)
                    <span class="text-sm line-through text-slate-400">৳{{ number_format((float)$product->selling_price, 0) }}</span>
                @endif
            </div>
            @if($product->description)
                <p class="text-sm text-slate-600 leading-relaxed">{{ $product->description }}</p>
            @endif
            <div class="text-xs text-slate-600 space-y-1 border-y border-slate-200 py-3">
                <p>SKU: {{ $product->sku }}</p>
                <p>Availability: {{ $product->stock_qty > 0 ? 'In Stock (' . $product->stock_qty . ')' : 'Out of Stock' }}</p>
                <p>Order Processing: 6–7 Days</p>
            </div>

            <form method="POST" action="{{ route('storefront.cart.add') }}" class="flex flex-wrap gap-3 items-end">
                @csrf
                <input type="hidden" name="product_id" value="{{ $product->id }}">
                @if($product->division === 'Dress')
                    <div>
                        <label class="block text-xs text-slate-600 mb-1">Size</label>
                        <select name="size" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
                            <option value="S">S</option>
                            <option value="M">M</option>
                            <option value="L">L</option>
                            <option value="XL">XL</option>
                        </select>
                    </div>
                @endif
                <div>
                    <label class="block text-xs text-slate-600 mb-1">Quantity</label>
                    <input type="number" name="quantity" value="1" min="1" max="{{ max(1, $product->stock_qty) }}" class="w-20 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                </div>
                <button type="submit" class="btn-alvina px-6 py-2.5 rounded-lg text-sm font-semibold" @disabled($product->stock_qty < 1)>
                    Add to Bag
                </button>
            </form>
        </div>
    </div>

    <div class="border-t border-slate-200 pt-8 space-y-4">
        <h2 class="text-lg font-bold text-slate-900">Customer Reviews</h2>
        @forelse($reviews as $review)
            <div class="border border-slate-200 rounded-xl p-4 bg-white">
                <div class="flex items-center justify-between text-sm font-semibold">
                    <span>{{ $review->customer_name }}</span>
                    <span class="text-[#A085AB]">{{ $review->rating }} / 5</span>
                </div>
                <p class="text-sm text-slate-600 mt-1">{{ $review->comment }}</p>
            </div>
        @empty
            <p class="text-sm text-slate-500">No reviews yet.</p>
        @endforelse
    </div>
</div>
@endsection
