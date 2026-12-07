@extends('layouts.admin')
@section('page_title', 'Payment Reconciliation')
@section('breadcrumbs', 'Finance / Reconcile')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Pending Verification</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Ref</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3 text-right">Action</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($pendingPayments as $pmt)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $pmt->payment_ref }}</td>
                        <td class="px-4 py-3">{{ $pmt->method }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $pmt->amount, 0) }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.finance.payments.verify', $pmt) }}">
                                @csrf
                                <button type="submit" class="btn-alvina px-3 py-1 rounded text-xs font-semibold">Verify</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No pending payments.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $pendingPayments->links() }}</div>
    </div>

    <div class="alvina-card overflow-x-auto">
        <div class="px-5 py-3 border-b border-slate-100 text-sm font-semibold text-slate-900">Recently Verified</div>
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Ref</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Paid At</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($verifiedPayments as $pmt)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs">{{ $pmt->payment_ref }}</td>
                        <td class="px-4 py-3">{{ $pmt->method }}</td>
                        <td class="px-4 py-3 font-semibold text-emerald-700">৳{{ number_format((float) $pmt->amount, 0) }}</td>
                        <td class="px-4 py-3 text-xs text-slate-500">{{ $pmt->paid_at?->format('d M Y H:i') }}</td>
                    </tr>
                @empty
                    <tr><td colspan="4" class="px-4 py-8 text-center text-slate-400">No verified payments yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>
</div>
@endsection
