@extends('layouts.admin')
@section('page_title', 'Payment Refunds')
@section('breadcrumbs', 'Finance / Refunds')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <div class="alvina-card p-5 space-y-4">
        <h2 class="text-base font-semibold text-slate-900">Issue Refund Against Payment</h2>
        @if($payments->isNotEmpty())
            <form method="POST" action="{{ route('admin.finance.refunds.store', $payments->first()) }}" id="refundForm" class="space-y-3">
                @csrf
                <select onchange="document.getElementById('refundForm').action = '{{ url('admin/finance/payments') }}/' + this.value + '/refund'" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
                    @foreach($payments as $pmt)
                        <option value="{{ $pmt->id }}">{{ $pmt->payment_ref }} — ৳{{ number_format((float) $pmt->amount, 0) }} ({{ $pmt->method }})</option>
                    @endforeach
                </select>
                <input type="number" step="0.01" name="amount" required placeholder="Refund Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <input type="text" name="reason" placeholder="Reason..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
                <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Record Refund</button>
            </form>
        @else
            <p class="text-sm text-slate-400">No payments available to refund.</p>
        @endif
    </div>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Refund #</th><th class="px-4 py-3">Payment #</th><th class="px-4 py-3">Method</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Status</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($refunds as $rfd)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $rfd->refund_ref }}</td>
                        <td class="px-4 py-3 font-mono text-xs">{{ $rfd->payment?->payment_ref ?? '-' }}</td>
                        <td class="px-4 py-3">{{ $rfd->method }}</td>
                        <td class="px-4 py-3 font-semibold text-rose-600">৳{{ number_format((float) $rfd->amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $rfd->status }}</td>
                    </tr>
                @empty
                    <tr><td colspan="5" class="px-4 py-8 text-center text-slate-400">No refunds recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $refunds->links() }}</div>
    </div>
</div>
@endsection
