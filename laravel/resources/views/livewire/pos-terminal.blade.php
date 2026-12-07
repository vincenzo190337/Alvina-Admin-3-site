<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div class="flex flex-wrap gap-3 items-center justify-between">
            <h3 class="text-base font-semibold text-slate-900">Showroom POS Catalog</h3>
            <input type="text" wire:model.live.debounce.250ms="search" placeholder="Scan barcode or search SKU / name..."
                class="w-full sm:w-72 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-3 gap-3">
            @forelse($products as $product)
                <button type="button" wire:click="addItem({{ $product->id }})"
                    class="text-left border border-slate-200 rounded-lg p-3 hover:border-[#A085AB] transition bg-white">
                    <p class="text-xs text-slate-500">{{ $product->division }} &middot; {{ $product->sku }}</p>
                    <p class="text-sm font-semibold text-slate-900 truncate mt-0.5">{{ $product->name }}</p>
                    <div class="flex items-center justify-between mt-2">
                        <span class="text-sm font-bold text-[#A085AB]">৳{{ number_format((float)($product->discount_price ?: $product->selling_price), 0) }}</span>
                        <span class="text-xs text-slate-500">Stock: {{ $product->stock_qty }}</span>
                    </div>
                </button>
            @empty
                <div class="col-span-full text-center py-8 text-sm text-slate-500">No active in-stock products found.</div>
            @endforelse
        </div>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div class="flex items-center justify-between">
            <h3 class="text-base font-semibold text-slate-900">POS Receipt Builder</h3>
            <button type="button" wire:click="holdCurrentBill" class="px-2.5 py-1 rounded border border-slate-300 text-xs font-medium text-slate-700 hover:border-[#A085AB]">
                Hold Bill
            </button>
        </div>

        @if($error)
            <div class="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{{ $error }}</div>
        @endif
        @if($message)
            <div class="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">{{ $message }}</div>
        @endif

        <div class="space-y-2">
            <select wire:model="storeId" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="">Main Showroom</option>
                @foreach($stores as $store)
                    <option value="{{ $store->id }}">{{ $store->name }}</option>
                @endforeach
            </select>
            <input type="text" wire:model="customerName" placeholder="Customer Name (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" wire:model="customerPhone" placeholder="Customer Phone (optional)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>

        <div class="divide-y divide-slate-100 border-y border-slate-100 py-2 max-h-56 overflow-y-auto">
            @php $subtotal = 0; @endphp
            @forelse($cart as $key => $item)
                @php $subtotal += $item['unit_price'] * $item['quantity']; @endphp
                <div class="py-2 flex items-center justify-between gap-2 text-sm">
                    <div class="min-w-0">
                        <p class="font-medium text-slate-900 truncate">{{ $item['name'] }}</p>
                        <p class="text-xs text-slate-500">৳{{ number_format($item['unit_price'], 0) }} each</p>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" wire:click="decrementItem('{{ $key }}')" class="w-6 h-6 rounded border border-slate-300 text-xs font-bold">-</button>
                        <span class="text-xs font-semibold w-5 text-center">{{ $item['quantity'] }}</span>
                        <button type="button" wire:click="incrementItem('{{ $key }}')" class="w-6 h-6 rounded border border-slate-300 text-xs font-bold">+</button>
                        <button type="button" wire:click="removeItem('{{ $key }}')" class="text-xs text-red-600 hover:underline ml-1">&times;</button>
                    </div>
                </div>
            @empty
                <p class="py-4 text-center text-xs text-slate-400">Select items from the catalog.</p>
            @endforelse
        </div>

        <div class="space-y-2 text-sm">
            <div class="flex justify-between"><span class="text-slate-600">Subtotal</span><span class="font-medium">৳{{ number_format($subtotal, 0) }}</span></div>
            <div class="flex items-center justify-between gap-2">
                <span class="text-slate-600">Discount (৳)</span>
                <input type="number" min="0" wire:model.live="discount" class="w-24 border border-slate-300 rounded px-2 py-1 text-right text-sm">
            </div>
            <div class="flex justify-between text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
                <span>Payable</span><span>৳{{ number_format(max(0, $subtotal - $discount), 0) }}</span>
            </div>
            <select wire:model="paymentMethod" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <option value="Cash">Cash</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Card">Card</option>
            </select>
            <button type="button" wire:click="completeSale" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">
                Complete POS Sale
            </button>
        </div>
    </div>
</div>
