@extends('layouts.admin')
@section('page_title', 'Return & Exchange Inventory History')
@section('breadcrumbs', 'Exchanges / Inventory History')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Product</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Qty Change</th><th class="px-4 py-3">Note</th><th class="px-4 py-3">Time</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($movements as $m)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $m->product?->name ?? ('Product #' . $m->product_id) }}</td>
                    <td class="px-4 py-3">{{ $m->type }}</td>
                    <td class="px-4 py-3 font-semibold">{{ $m->quantity_change > 0 ? '+' . $m->quantity_change : $m->quantity_change }}</td>
                    <td class="px-4 py-3 text-xs text-slate-600">{{ $m->note }}</td>
                    <td class="px-4 py-3 text-xs text-slate-400">{{ $m->created_at?->format('d M Y, h:i A') }}</td>
                </tr>
            @empty
                <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No return/exchange stock movements yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $movements->links() }}
@endsection
