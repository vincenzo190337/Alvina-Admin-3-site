@extends('layouts.admin')
@section('page_title', 'Customer: ' . $customer->name)
@section('breadcrumbs', 'Customers / ' . $customer->name)

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="alvina-card p-5 space-y-4">
        <div class="flex items-center justify-between">
            <div>
                <h2 class="text-base font-bold text-slate-900">{{ $customer->name }}</h2>
                <p class="text-xs text-slate-500">{{ $customer->customer_code }} &bull; {{ $customer->phone }}</p>
            </div>
            <span class="px-2.5 py-1 rounded text-xs font-semibold {{ $customer->is_blacklisted ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700' }}">
                {{ $customer->is_blacklisted ? 'Blocked' : ($customer->risk_level ?? 'Low') }}
            </span>
        </div>

        <div class="grid grid-cols-2 gap-3 text-xs border-y border-slate-100 py-3">
            <div><span class="text-slate-500">Total Orders:</span> <span class="font-bold">{{ $customer->total_orders ?? $customer->orders->count() }}</span></div>
            <div><span class="text-slate-500">Total Spent:</span> <span class="font-bold">৳{{ number_format((float) ($customer->total_spent ?? 0), 0) }}</span></div>
            <div><span class="text-slate-500">Loyalty Points:</span> <span class="font-bold text-[#A085AB]">{{ $customer->loyalty_points ?? 0 }}</span></div>
            <div><span class="text-slate-500">Referral Code:</span> <span class="font-mono font-semibold">{{ $customer->referral_code ?? '-' }}</span></div>
        </div>

        <form method="POST" action="{{ route('admin.customers.update', $customer) }}" class="space-y-3">
            @csrf
            @method('PATCH')
            <input type="text" name="name" value="{{ $customer->name }}" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="email" name="email" value="{{ $customer->email }}" placeholder="Email" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="district" value="{{ $customer->district }}" placeholder="District" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="text" name="area" value="{{ $customer->area }}" placeholder="Area / Thana" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <textarea name="address" rows="2" placeholder="Delivery address..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">{{ $customer->address }}</textarea>
            <button type="submit" class="btn-alvina w-full py-2 rounded-lg text-xs font-semibold">Update Customer Profile</button>
        </form>

        <form method="POST" action="{{ route('admin.customers.toggle-block', $customer) }}">
            @csrf
            <button type="submit" class="w-full py-2 rounded-lg border {{ $customer->is_blacklisted ? 'border-emerald-300 text-emerald-700' : 'border-rose-300 text-rose-700' }} text-xs font-semibold">
                {{ $customer->is_blacklisted ? 'Unblock Customer' : 'Block / Blacklist Customer' }}
            </button>
        </form>
    </div>

    <div class="lg:col-span-2 space-y-6">
        <div class="alvina-card overflow-x-auto">
            <div class="px-5 py-3 border-b border-slate-100 flex items-center justify-between">
                <h3 class="text-sm font-semibold text-slate-900">Order History</h3>
                <a href="{{ route('admin.customers.orders', $customer) }}" class="text-xs font-semibold text-[#A085AB] hover:underline">Full Order History &rarr;</a>
            </div>
            <table class="w-full text-sm text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr><th class="px-4 py-3">Order #</th><th class="px-4 py-3">Division</th><th class="px-4 py-3">Total</th><th class="px-4 py-3">Status</th><th class="px-4 py-3">Date</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($customer->orders->take(10) as $order)
                        <tr>
                            <td class="px-4 py-3 font-medium"><a href="{{ route('admin.orders.show', $order) }}" class="text-[#A085AB] hover:underline">{{ $order->order_number }}</a></td>
                            <td class="px-4 py-3">{{ $order->division }}</td>
                            <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $order->total_amount, 0) }}</td>
                            <td class="px-4 py-3">{{ $order->status }}</td>
                            <td class="px-4 py-3 text-xs text-slate-500">{{ $order->created_at?->format('d M Y') }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">No orders placed yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>

        <div class="alvina-card p-5 space-y-3">
            <h3 class="text-sm font-semibold text-slate-900">Internal CRM Notes</h3>
            <form method="POST" action="{{ route('admin.customers.notes.store') }}" class="flex gap-2">
                @csrf
                <input type="hidden" name="customer_id" value="{{ $customer->id }}">
                <input type="text" name="note" required placeholder="Add private note about this customer..." class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="submit" class="btn-alvina px-4 py-2 rounded-lg text-xs font-semibold">Add Note</button>
            </form>
            <div class="space-y-2">
                @forelse($customer->notes as $note)
                    <div class="border border-slate-200 rounded-lg p-3 text-xs">
                        <div class="font-semibold text-slate-700">{{ $note->author_name }} &bull; {{ $note->created_at?->diffForHumans() }}</div>
                        <p class="text-slate-600 mt-1">{{ $note->note }}</p>
                    </div>
                @empty
                    <p class="text-xs text-slate-400">No notes yet.</p>
                @endforelse
            </div>
        </div>
    </div>
</div>
@endsection
