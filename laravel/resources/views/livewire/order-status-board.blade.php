<div class="space-y-4">
    <div class="flex flex-wrap gap-3 items-center justify-between bg-white border border-slate-200 rounded-xl p-4">
        <input type="text" wire:model.live.debounce.250ms="search" placeholder="Search order #, customer name, or phone..."
            class="flex-1 min-w-[220px] border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
        <select wire:model.live="division" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="All">All Divisions</option>
            <option value="Dress">Dress</option>
            <option value="Skincare">Skincare</option>
            <option value="Mixed">Mixed</option>
        </select>
        <select wire:model.live="source" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="All">All Sources</option>
            <option value="Website">Website</option>
            <option value="Landing">Landing</option>
            <option value="Facebook">Facebook</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Instagram">Instagram</option>
            <option value="Manual">Manual</option>
        </select>
        <select wire:model.live="status" class="border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <option value="All">All 17 Statuses</option>
            @foreach($statuses as $st)
                <option value="{{ $st }}">{{ $st }}</option>
            @endforeach
        </select>
    </div>

    <div class="bg-white border border-slate-200 rounded-xl overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr>
                    <th class="px-4 py-3">Order</th>
                    <th class="px-4 py-3">Customer</th>
                    <th class="px-4 py-3">Division / Source</th>
                    <th class="px-4 py-3">Zone / Payment</th>
                    <th class="px-4 py-3">Total</th>
                    <th class="px-4 py-3">Status (17)</th>
                    <th class="px-4 py-3 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($orders as $order)
                    <tr class="hover:bg-slate-50/60">
                        <td class="px-4 py-3 font-medium text-slate-900">
                            <a href="{{ route('admin.orders.show', $order) }}" class="hover:text-[#A085AB]">{{ $order->order_number }}</a>
                            <div class="text-xs text-slate-400">{{ $order->created_at?->format('d M Y, h:i A') }}</div>
                        </td>
                        <td class="px-4 py-3">
                            <div class="font-medium text-slate-800">{{ $order->customer_name }}</div>
                            <div class="text-xs text-slate-500">{{ $order->customer_phone }}</div>
                        </td>
                        <td class="px-4 py-3 text-xs text-slate-700">
                            <span class="font-medium">{{ $order->division }}</span>
                            <div class="text-slate-400">{{ $order->source }}</div>
                        </td>
                        <td class="px-4 py-3 text-xs text-slate-600">
                            {{ $order->delivery_zone }} &middot; {{ $order->payment_method }}
                        </td>
                        <td class="px-4 py-3 font-semibold text-slate-900">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                        <td class="px-4 py-3">
                            <select wire:change="setStatus({{ $order->id }}, $event.target.value)" class="border border-slate-300 rounded px-2 py-1 text-xs">
                                @foreach($statuses as $st)
                                    <option value="{{ $st }}" @selected($order->status === $st)>{{ $st }}</option>
                                @endforeach
                            </select>
                        </td>
                        <td class="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                            <a href="{{ route('admin.orders.show', $order) }}" class="text-xs font-medium text-[#A085AB] hover:underline">View</a>
                            <a href="{{ route('admin.orders.edit', $order) }}" class="text-xs font-medium text-slate-600 hover:underline">Edit</a>
                            <a href="{{ route('admin.orders.invoice', $order) }}" target="_blank" class="text-xs font-medium text-slate-600 hover:underline">Invoice</a>
                            <a href="{{ route('admin.orders.label', $order) }}" target="_blank" class="text-xs font-medium text-slate-600 hover:underline">Label</a>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="7" class="px-4 py-8 text-center text-slate-500">No orders found.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
    {{ $orders->links() }}
</div>
