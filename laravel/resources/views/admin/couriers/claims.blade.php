@extends('layouts.admin')
@section('page_title', 'Courier Claims & Compensation')
@section('breadcrumbs', 'Couriers / Claims')

@section('content')
<div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
    <form method="POST" action="{{ route('admin.couriers.claims.store') }}" class="alvina-card p-5 space-y-4">
        @csrf
        <h2 class="text-base font-semibold text-slate-900">Open Courier Claim</h2>
        <select name="courier_code" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach($supportedCouriers as $code => $name)
                <option value="{{ $code }}">{{ $name }}</option>
            @endforeach
        </select>
        <select name="order_id" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            <option value="">Linked Order (optional)</option>
            @foreach($orders as $order)
                <option value="{{ $order->id }}">{{ $order->order_number }} — {{ $order->customer_name }}</option>
            @endforeach
        </select>
        <select name="claim_type" required class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
            @foreach(['Damaged','Lost','COD Short','Late Return'] as $type)
                <option value="{{ $type }}">{{ $type }}</option>
            @endforeach
        </select>
        <input type="number" step="0.01" name="claimed_amount" required placeholder="Claimed Amount (৳)" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm">
        <textarea name="notes" rows="2" placeholder="Incident details..." class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"></textarea>
        <button type="submit" class="btn-alvina w-full py-2.5 rounded-lg text-sm font-semibold">Submit Claim</button>
    </form>

    <div class="lg:col-span-2 alvina-card overflow-x-auto">
        <table class="w-full text-sm text-left">
            <thead class="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-600">
                <tr><th class="px-4 py-3">Claim #</th><th class="px-4 py-3">Courier</th><th class="px-4 py-3">Type</th><th class="px-4 py-3">Amount</th><th class="px-4 py-3">Status</th><th class="px-4 py-3 text-right">Update</th></tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($claims as $claim)
                    <tr>
                        <td class="px-4 py-3 font-mono text-xs font-semibold">{{ $claim->claim_no }}</td>
                        <td class="px-4 py-3 uppercase text-xs">{{ $claim->courier_code }}</td>
                        <td class="px-4 py-3">{{ $claim->claim_type }}</td>
                        <td class="px-4 py-3 font-semibold">৳{{ number_format((float) $claim->claimed_amount, 0) }}</td>
                        <td class="px-4 py-3">{{ $claim->status }}</td>
                        <td class="px-4 py-3 text-right">
                            <form method="POST" action="{{ route('admin.couriers.claims.update', $claim) }}" class="inline-flex gap-1">
                                @csrf
                                @method('PATCH')
                                <select name="status" class="border border-slate-300 rounded px-2 py-1 text-xs bg-white">
                                    @foreach(['Open','In Review','Approved','Rejected','Settled'] as $st)
                                        <option value="{{ $st }}" @selected($claim->status === $st)>{{ $st }}</option>
                                    @endforeach
                                </select>
                                <button type="submit" class="btn-alvina px-2 py-1 rounded text-xs font-semibold">Save</button>
                            </form>
                        </td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="px-4 py-8 text-center text-slate-400">No courier claims filed.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="p-4">{{ $claims->links() }}</div>
    </div>
</div>
@endsection
