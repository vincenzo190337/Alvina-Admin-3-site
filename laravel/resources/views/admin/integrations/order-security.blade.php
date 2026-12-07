@extends('layouts.admin')
@section('page_title', 'Order Security & Fraud Protection')
@section('breadcrumbs', 'Integrations / Order Security')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.integrations.order-security.save') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Checkout Guard Rules</h2>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="blocklist_enabled" value="1" @checked($security['blocklist_enabled'] ?? true)> Enforce Phone / IP Blocklist</label>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="duplicate_order_lock" value="1" @checked($security['duplicate_order_lock'] ?? true)> Block Duplicate Orders Within 15 Minutes</label>
        <label class="flex items-center gap-2 text-sm"><input type="checkbox" name="bd_courier_auto_check" value="1" @checked($security['bd_courier_auto_check'] ?? false)> Auto-Run BD Courier Check on New Orders</label>
        <div>
            <label class="block text-xs font-semibold text-slate-700 mb-1">High-Risk Return Ratio Alert (%)</label>
            <input type="number" name="min_success_ratio_pct" value="{{ $security['min_success_ratio_pct'] ?? 60 }}" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        </div>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Save Security Rules</button>
    </form>

    <div class="lg:col-span-2 space-y-5">
        <form method="POST" action="{{ route('admin.integrations.order-security.evaluate') }}" class="alvina-card p-5 flex gap-2">
            @csrf
            <input type="text" name="phone" required placeholder="Evaluate customer phone (e.g. 017XXXXXXXX)" class="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm">
            <button type="submit" class="btn-alvina px-5 py-2 rounded-lg text-sm font-semibold">Evaluate Risk</button>
        </form>

        <div class="alvina-card overflow-x-auto">
            <table class="w-full text-sm text-left">
                <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                    <tr><th class="px-4 py-3">Phone</th><th class="px-4 py-3">Success %</th><th class="px-4 py-3">Status</th></tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                    @forelse($fraudChecks as $chk)
                        <tr>
                            <td class="px-4 py-3 font-mono">{{ $chk->phone }}</td>
                            <td class="px-4 py-3 font-semibold">{{ $chk->success_ratio_pct }}%</td>
                            <td class="px-4 py-3">{{ $chk->status }}</td>
                        </tr>
                    @empty
                        <tr><td colspan="3" class="px-4 py-6 text-center text-slate-400">No security evaluations yet.</td></tr>
                    @endforelse
                </tbody>
            </table>
        </div>
    </div>
</div>
@endsection
