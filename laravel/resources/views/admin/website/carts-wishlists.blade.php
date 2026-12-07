@extends('layouts.admin')
@section('page_title', 'Abandoned Carts & Wishlists')
@section('breadcrumbs', 'Website / Orders & Customers / Carts & Wishlists')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 font-semibold text-sm text-slate-900">Abandoned Carts</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Customer / Phone</th><th class="px-4 py-3">Cart Total</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Actions</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($carts as $cart)
                    <tr>
                        <td class="px-4 py-3">{{ $cart->customer_name ?? 'Guest' }}<div class="text-xs text-slate-500">{{ $cart->customer_phone ?? $cart->customer_email }}</div></td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) ($cart->cart_total ?? 0), 0) }}</td>
                        <td class="px-4 py-3">{{ $cart->status }}</td>
                        <td class="px-4 py-3 text-right space-x-2">
                            <form method="POST" action="{{ route('admin.website.carts.remind', $cart) }}" class="inline">
                                @csrf
                                <button type="submit" class="btn-alvina px-2.5 py-1 rounded text-xs font-semibold">Remind</button>
                            </form>
                            <form method="POST" action="{{ route('admin.website.carts.destroy', $cart) }}" class="inline">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="px-2.5 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No abandoned carts recorded.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $carts->links() }}</div>
    </div>

    <div class="alvina-card p-5 space-y-3">
        <h3 class="text-sm font-semibold text-slate-900">Top Wishlisted Items</h3>
        @forelse($wishlists as $item)
            <div class="border border-slate-200 rounded-lg p-3 text-xs">
                <div class="font-semibold text-slate-900">{{ $item->product?->name ?? 'Product' }}</div>
                <div class="text-slate-500">Customer: {{ $item->customer?->name ?? 'Guest' }}</div>
            </div>
        @empty
            <p class="text-xs text-slate-400">No wishlist entries yet.</p>
        @endforelse
    </div>
</div>
@endsection
