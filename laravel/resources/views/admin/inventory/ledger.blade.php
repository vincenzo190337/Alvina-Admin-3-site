@extends('layouts.admin')
@section('page_title', 'Stock Ledger & Movements')
@section('breadcrumbs', 'Inventory / Stock Ledger')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Change</th><th class="px-4 py-3">Before &rarr; After</th><th class="px-4 py-3">By / Note</th><th class="px-4 py-3">Time</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($movements as $m)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $m->product?->name ?? ('#' . $m->product_id) }}</td>
                    <td class="px-4 py-3">{{ $m->type }}</td>
                    <td class="px-4 py-3 font-bold {{ $m->quantity_change >= 0 ? 'text-emerald-600' : 'text-red-600' }}">{{ $m->quantity_change > 0 ? '+' . $m->quantity_change : $m->quantity_change }}</td>
                    <td class="px-4 py-3 text-xs">{{ $m->before_qty }} &rarr; {{ $m->after_qty }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ $m->performed_by }} &middot; {{ $m->note }}</td>
                    <td class="px-4 py-3 text-xs text-slate-400">{{ $m->created_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No stock movements logged yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $movements->links() }}
@endsection
