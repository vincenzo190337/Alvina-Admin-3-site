@extends('layouts.admin')
@section('page_title', 'Staff Sales & Parlour Commissions')
@section('breadcrumbs', 'HR & Staff / Commissions')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Staff Member</th><th class="px-4 py-3">Source</th><th class="px-4 py-3">Commission Amount</th><th class="px-4 py-3">Status</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($commissions as $com)
                <tr>
                    <td class="px-4 py-3 font-medium">{{ $com->staffMember?->name ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $com->source_type ?? 'Order/Service' }}</td>
                    <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) ($com->commission_amount ?? 0), 0) }}</td>
                    <td class="px-4 py-3">{{ $com->status ?? 'Pending' }}</td>
                </tr>
            @empty
                <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No staff commissions recorded yet.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $commissions->links() }}
@endsection
