@extends('layouts.admin')
@section('page_title', 'Customer Segments')
@section('breadcrumbs', 'Customers / Segments')

@section('content')
<div class="space-y-6">
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Total Customers</div><div class="text-2xl font-bold text-slate-900 mt-1">{{ $totalCustomers }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">VIP (৳10,000+)</div><div class="text-2xl font-bold text-[#A085AB] mt-1">{{ $vipCustomers }}</div></div>
        <div class="alvina-card p-4"><div class="text-xs text-slate-500">Repeat Buyers</div><div class="text-2xl font-bold text-emerald-600 mt-1">{{ $repeatCustomers }}</div></div>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form method="POST" action="{{ route('admin.customers.segments.store') }}" class="alvina-card p-5 space-y-4">
            @csrf
            <h2 class="text-base font-semibold text-slate-900">Create Segment</h2>
            <input type="text" name="name" required placeholder="Segment Name (e.g. Bridal VIP)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <input type="number" step="0.01" name="min_spent" placeholder="Minimum Spent Threshold (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <textarea name="description" rows="2" placeholder="Description..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
            <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Create Segment</button>
        </form>

        <div class="lg:col-span-2 alvina-card p-5 space-y-3">
            <h2 class="text-base font-semibold text-slate-900">Saved Segments</h2>
            @forelse($segments as $seg)
                <div class="flex items-center justify-between border border-slate-200 rounded-lg p-3">
                    <div>
                        <div class="text-sm font-semibold text-slate-900">{{ $seg->name }}</div>
                        <div class="text-xs text-slate-500">{{ $seg->description ?? 'Min spent: ৳' . ($seg->rules['min_spent'] ?? 0) }}</div>
                    </div>
                    <form method="POST" action="{{ route('admin.customers.segments.destroy', $seg) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="px-3 py-1 rounded border border-rose-300 text-rose-700 text-xs font-semibold">Delete</button>
                    </form>
                </div>
            @empty
                <p class="text-sm text-slate-400">No custom segments defined yet.</p>
            @endforelse
        </div>
    </div>
</div>
@endsection
