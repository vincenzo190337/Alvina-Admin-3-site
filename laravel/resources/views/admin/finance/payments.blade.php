@extends('layouts.admin')
@section('page_title', 'Customer Payments')
@section('breadcrumbs', 'Finance / Payments')

@section('content')
<div class="alvina-card overflow-x-auto">
    <table class="w-full text-sm text-left">
        <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
            <tr><th class="px-4 py-3">Ref #</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Trx ID</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Action</th></tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
            @forelse($payments as $pmt)
                <tr>
                    <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $pmt->payment_ref }}</td>
                    <td class="px-4 py-3">{{ $pmt->method }}</td>
                    <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $pmt->amount, 0) }}</td>
                    <td class="px-4 py-3 font-mono text-xs">{{ $pmt->gateway_trx_id ?? '-' }}</td>
                    <td class="px-4 py-3">{{ $pmt->status }}</td>
                    <td class="px-4 py-3 text-right">
                        @if($pmt->status !== 'Verified')
                            <form method="POST" action="{{ route('admin.finance.payments.verify', $pmt) }}">
                                @csrf
                                <button type="submit" class="btn-alvina px-3 py-1 rounded text-xs font-semibold">Verify</button>
                            </form>
                        @else
                            <span class="text-xs text-emerald-600 font-semibold">Verified</span>
                        @endif
                    </td>
                </tr>
            @empty
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No payment records found.</td></tr>
            @endforelse
        </tbody>
    </table>
</div>
{{ $payments->links() }}
@endsection
