<div class="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
    <div>
        <h3 class="text-base font-semibold text-slate-900">BD Courier Live Fraud Check</h3>
        <p class="text-xs text-slate-500">Orders with delivery success below 60% are flagged High Risk.</p>
    </div>

    <div class="flex gap-2">
        <input type="text" wire:model="phone" placeholder="Enter 11-digit BD phone (e.g. 01XXXXXXXXX)"
            class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#A085AB]">
        <button type="button" wire:click="check" class="btn-alvina px-4 py-2 rounded-lg text-sm font-medium">
            Check Customer
        </button>
    </div>

    @if($error)
        <div class="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">{{ $error }}</div>
    @endif

    @if($result)
        <div class="p-4 rounded-lg border {{ ($result['status'] ?? '') === 'High Risk' ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200' }}">
            <div class="flex items-center justify-between text-sm font-semibold">
                <span>{{ $result['phone'] }}</span>
                <span>{{ $result['status'] }} ({{ number_format((float)$result['success_ratio_pct'], 1) }}%)</span>
            </div>
            <p class="text-xs mt-1 text-slate-700">
                Total: {{ $result['total_parcels'] }} &middot; Delivered: {{ $result['delivered_parcels'] }} &middot; Cancelled: {{ $result['cancelled_parcels'] }}
            </p>
        </div>
    @endif
</div>
