@extends('layouts.admin')

@section('title', 'Billing — Beauty Parlour')
@section('page_title', 'Beauty Parlour Billing & POS')
@section('breadcrumbs')<span>Beauty Parlour</span> / <span>Billing</span>@endsection

@section('content')
<div class="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-2.5 text-xs text-indigo-900 flex items-center justify-between gap-3">
    <span><strong>Division Isolation Enforced:</strong> Beauty Parlour Invoices &amp; Payments post strictly to <code>division = Beauty Parlour</code> and never mix into Showroom Sales POS.</span>
    <span class="font-semibold tabular-nums">Cashier Shift: {{ $openCashier ? 'OPEN #' . $openCashier->id : 'Closed' }}</span>
</div>

<div class="flex flex-wrap gap-1.5 text-xs border-b border-slate-200 pb-3">
    @foreach([
        'dashboard' => 'Billing Dashboard',
        'pos' => 'Create Invoice (POS)',
        'invoices' => 'Invoices List',
        'payments' => 'Payments & Refunds',
        'due' => 'Due Tracker',
        'sessions' => 'Cashier Sessions',
    ] as $k => $lbl)
        <a href="{{ route('admin.parlour.billing', ['tab' => $k]) }}"
           class="px-3 py-1.5 rounded-lg font-semibold {{ ($tab ?? 'dashboard') === $k ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50' }}">
            {{ $lbl }}
        </a>
    @endforeach
</div>

@if(($tab ?? 'dashboard') === 'pos')
    <div class="alvina-card p-5 space-y-4">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Issue Beauty Parlour POS Invoice</h3>
            @if($prefillBooking)
                <span class="text-xs px-2.5 py-1 rounded bg-slate-100 font-semibold">Linked Booking: {{ $prefillBooking->booking_code }} ({{ $prefillBooking->customer_name }})</span>
            @endif
        </div>
        <form method="POST" action="{{ route('admin.parlour.billing.invoices.store') }}" class="space-y-4 text-xs" id="bp-pos-form">
            @csrf
            <input type="hidden" name="idempotency_key" value="{{ (string) \Illuminate\Support\Str::uuid() }}">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                    <label class="block font-semibold mb-1">Invoice Type *</label>
                    <select name="invoice_type" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        @foreach(['Appointment','Walk-in','Service','Combined','Product','Package','Membership','Gift Card'] as $it)
                            <option value="{{ $it }}" @selected($prefillBooking && $it === 'Appointment')>{{ $it }}</option>
                        @endforeach
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-1">Link Appointment (Optional)</label>
                    <select name="beauty_booking_id" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        <option value="">Walk-in / Standalone</option>
                        @foreach($bookings as $bk)
                            <option value="{{ $bk->id }}" @selected($prefillBooking && $prefillBooking->id === $bk->id)>{{ $bk->booking_code }} · {{ $bk->customer_name }} (৳{{ number_format((float)$bk->total_amount, 0) }})</option>
                        @endforeach
                    </select>
                </div>
                <div>
                    <label class="block font-semibold mb-1">Customer Name *</label>
                    <input type="text" name="customer_name" required value="{{ old('customer_name', $prefillBooking?->customer_name ?? '') }}" placeholder="Full Name" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
                <div>
                    <label class="block font-semibold mb-1">Customer Phone</label>
                    <input type="text" name="customer_phone" value="{{ old('customer_phone', $prefillBooking?->customer_phone ?? '') }}" placeholder="01XXXXXXXXX" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                </div>
            </div>

            <div class="border border-slate-200 rounded-xl p-3 space-y-2">
                <div class="flex items-center justify-between">
                    <span class="font-bold">Line Items (Service / Add-on / Beauty Retail Product / Package)</span>
                    <button type="button" onclick="addBpInvoiceRow()" class="px-2.5 py-1 rounded bg-slate-900 text-white font-semibold">+ Add Line Item</button>
                </div>
                <div id="bp-pos-items" class="space-y-2">
                    <div class="grid grid-cols-12 gap-2 items-center bp-pos-row">
                        <div class="col-span-2">
                            <select name="items[0][item_type]" class="w-full rounded border border-slate-200 px-2 py-1.5">
                                <option value="Service">Service</option>
                                <option value="Add-on">Add-on</option>
                                <option value="Product">Product</option>
                                <option value="Package">Package</option>
                                <option value="Membership">Membership</option>
                            </select>
                        </div>
                        <div class="col-span-4">
                            <input type="text" name="items[0][title]" required value="{{ $prefillBooking?->service_name ?? '' }}" placeholder="Item / Service Title" class="w-full rounded border border-slate-200 px-2 py-1.5">
                        </div>
                        <div class="col-span-2">
                            <select name="items[0][parlour_artist_id]" class="w-full rounded border border-slate-200 px-2 py-1.5">
                                <option value="">Artist (opt.)</option>
                                @foreach($artists as $ar)
                                    <option value="{{ $ar->id }}" @selected($prefillBooking && $prefillBooking->parlour_artist_id === $ar->id)>{{ $ar->name_en }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-span-1">
                            <input type="number" step="0.01" min="0.01" name="items[0][quantity]" value="1" class="w-full rounded border border-slate-200 px-2 py-1.5">
                        </div>
                        <div class="col-span-2">
                            <input type="number" step="0.01" min="0" name="items[0][unit_price]" required value="{{ $prefillBooking ? (float)$prefillBooking->service_fee : 0 }}" placeholder="Unit Price" class="w-full rounded border border-slate-200 px-2 py-1.5">
                        </div>
                        <div class="col-span-1">
                            <input type="number" step="0.01" min="0" name="items[0][discount_amount]" value="0" placeholder="Disc" class="w-full rounded border border-slate-200 px-2 py-1.5">
                        </div>
                    </div>
                </div>
                <div class="text-[11px] text-slate-500 pt-1">
                    Quick reference prices:
                    @foreach($services->take(6) as $srv)
                        <span class="inline-block mr-2">{{ $srv->name_en }} (৳{{ number_format((float)$srv->price, 0) }})</span>
                    @endforeach
                </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div><label class="block font-semibold mb-1">Invoice Discount (৳)</label><input type="number" step="0.01" min="0" name="discount_amount" value="0" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Tax / VAT (৳)</label><input type="number" step="0.01" min="0" name="tax_amount" value="0" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Promo Code</label><input type="text" name="coupon_code" placeholder="e.g. BRIDAL10" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div><label class="block font-semibold mb-1">Initial Payment (৳)</label><input type="number" step="0.01" min="0" name="payment_amount" value="{{ $prefillBooking ? (float)$prefillBooking->remaining_amount : 0 }}" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
                <div>
                    <label class="block font-semibold mb-1">Method</label>
                    <select name="payment_method" class="w-full rounded-lg border border-slate-200 px-3 py-2">
                        @foreach(['Cash','bKash','Nagad','Rocket','Bank Transfer','Card','Gift Card'] as $pm)
                            <option value="{{ $pm }}">{{ $pm }}</option>
                        @endforeach
                    </select>
                </div>
                <div><label class="block font-semibold mb-1">Trx Ref / Gift Card</label><input type="text" name="transaction_ref" placeholder="Ref / MFS TrxID" class="w-full rounded-lg border border-slate-200 px-3 py-2"></div>
            </div>
            <div class="flex items-center justify-between pt-2">
                <p class="text-[11px] text-slate-500">Note: Collecting full payment updates booking payment status only — staff must still mark service Completed explicitly.</p>
                <button type="submit" class="px-5 py-2 rounded-lg bg-slate-900 text-white font-semibold">Issue Beauty Invoice</button>
            </div>
        </form>
    </div>
    <script>
        var bpRowIdx = 1;
        function addBpInvoiceRow() {
            var container = document.getElementById('bp-pos-items');
            var first = container.querySelector('.bp-pos-row');
            var clone = first.cloneNode(true);
            clone.querySelectorAll('input, select').forEach(function (el) {
                el.name = el.name.replace(/items\[\d+\]/, 'items[' + bpRowIdx + ']');
                if (el.tagName === 'INPUT') {
                    el.value = el.name.indexOf('[quantity]') !== -1 ? '1' : (el.name.indexOf('[discount_amount]') !== -1 ? '0' : '');
                }
            });
            bpRowIdx++;
            container.appendChild(clone);
        }
    </script>

@elseif(($tab ?? 'dashboard') === 'payments')
    <div class="alvina-card p-4 overflow-x-auto">
        <h3 class="text-sm font-bold mb-3">Beauty Parlour Payment &amp; Refund Ledger</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Payment No</th><th>Invoice</th><th>Direction</th><th>Method</th><th>Ref / MFS</th><th>Amount</th><th>Received By</th><th>Date</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($payments as $pay)
                    <tr>
                        <td class="py-2 font-mono font-bold">{{ $pay->payment_no }}</td>
                        <td class="py-2 font-mono">{{ $pay->invoice?->invoice_no ?? '-' }}</td>
                        <td class="py-2 font-semibold {{ $pay->direction === 'Refund' ? 'text-red-700' : 'text-emerald-700' }}">{{ $pay->direction }}</td>
                        <td class="py-2">{{ $pay->method }}</td>
                        <td class="py-2 font-mono">{{ $pay->transaction_ref ?: '-' }}</td>
                        <td class="py-2 tabular-nums font-bold">৳{{ number_format((float)$pay->amount, 2) }}</td>
                        <td class="py-2">{{ $pay->received_by }}</td>
                        <td class="py-2 tabular-nums">{{ $pay->paid_at?->format('d M Y H:i') }}</td>
                    </tr>
                @empty
                    <tr><td colspan="8" class="py-6 text-center text-slate-400">No payments recorded yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@elseif(($tab ?? 'dashboard') === 'sessions')
    <div class="alvina-card p-4 overflow-x-auto space-y-3">
        <div class="flex items-center justify-between">
            <h3 class="text-sm font-bold">Shared Cashier Sessions (Linked to Beauty Invoices)</h3>
            <a href="{{ route('admin.finance.index') }}" class="text-xs font-semibold text-slate-700 hover:underline">Open ALVINA Finance &amp; Cashier &rarr;</a>
        </div>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Session #</th><th>Opened By</th><th>Opening Cash</th><th>Closing Cash</th><th>Status</th><th>Opened At</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($cashierSessions as $cs)
                    <tr>
                        <td class="py-2 font-mono font-bold">#{{ $cs->id }}</td>
                        <td class="py-2">{{ $cs->opened_by ?? '-' }}</td>
                        <td class="py-2 tabular-nums">৳{{ number_format((float)($cs->opening_cash ?? 0), 2) }}</td>
                        <td class="py-2 tabular-nums">৳{{ number_format((float)($cs->closing_cash ?? 0), 2) }}</td>
                        <td class="py-2 font-semibold">{{ $cs->status }}</td>
                        <td class="py-2 tabular-nums">{{ $cs->opened_at ?? $cs->created_at }}</td>
                    </tr>
                @empty
                    <tr><td colspan="6" class="py-6 text-center text-slate-400">No cashier sessions opened yet.</td></tr>
                @endforelse
            </tbody>
        </table>
    </div>

@else
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div class="alvina-card p-4">
            <div class="text-[11px] uppercase tracking-wider text-slate-500">Today's Beauty Revenue</div>
            <div class="text-2xl font-bold tabular-nums mt-1">৳{{ number_format($todayRevenue, 0) }}</div>
        </div>
        <div class="alvina-card p-4">
            <div class="text-[11px] uppercase tracking-wider text-slate-500">Total Outstanding Due</div>
            <div class="text-2xl font-bold tabular-nums mt-1 text-amber-700">৳{{ number_format($totalDue, 0) }}</div>
        </div>
        <div class="alvina-card p-4 flex items-center justify-between">
            <div>
                <div class="text-[11px] uppercase tracking-wider text-slate-500">Beauty POS Checkout</div>
                <div class="text-xs text-slate-600 mt-1">Services, Add-ons, Products &amp; Packages</div>
            </div>
            <a href="{{ route('admin.parlour.billing', ['tab' => 'pos']) }}" class="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">+ New Invoice</a>
        </div>
    </div>

    <div class="alvina-card p-4 overflow-x-auto">
        <h3 class="text-sm font-bold mb-3">{{ ($tab ?? 'dashboard') === 'due' ? 'Due Invoices Requiring Collection' : 'Beauty Parlour Invoices' }}</h3>
        <table class="w-full text-left text-xs">
            <thead><tr class="border-b border-slate-200 text-slate-500"><th>Invoice No</th><th>Customer</th><th>Type</th><th>Total</th><th>Paid</th><th>Due</th><th>Status</th><th>Collect / Refund</th></tr></thead>
            <tbody class="divide-y divide-slate-100">
                @forelse($invoices as $inv)
                    @if(($tab ?? 'dashboard') !== 'due' || (float)$inv->due_amount > 0)
                        <tr>
                            <td class="py-2 font-mono font-bold">{{ $inv->invoice_no }}</td>
                            <td class="py-2 font-semibold">{{ $inv->customer_name }}<div class="text-[11px] text-slate-500">{{ $inv->customer_phone }}</div></td>
                            <td class="py-2">{{ $inv->invoice_type }}</td>
                            <td class="py-2 tabular-nums font-bold">৳{{ number_format((float)$inv->total_amount, 2) }}</td>
                            <td class="py-2 tabular-nums text-emerald-700">৳{{ number_format((float)$inv->paid_amount, 2) }}</td>
                            <td class="py-2 tabular-nums text-amber-700 font-semibold">৳{{ number_format((float)$inv->due_amount, 2) }}</td>
                            <td class="py-2 font-semibold">{{ $inv->payment_status }}</td>
                            <td class="py-2">
                                <div class="flex flex-wrap gap-1.5">
                                    @if((float)$inv->due_amount > 0)
                                        <form method="POST" action="{{ route('admin.parlour.billing.invoices.pay', $inv) }}" class="flex items-center gap-1">
                                            @csrf
                                            <input type="number" step="0.01" min="0.01" max="{{ (float)$inv->due_amount }}" name="amount" value="{{ (float)$inv->due_amount }}" class="w-20 rounded border border-slate-200 px-1.5 py-1">
                                            <select name="method" class="rounded border border-slate-200 px-1.5 py-1">
                                                @foreach(['Cash','bKash','Nagad','Rocket','Bank Transfer','Card','Gift Card'] as $m)
                                                    <option value="{{ $m }}">{{ $m }}</option>
                                                @endforeach
                                            </select>
                                            <button type="submit" class="px-2 py-1 rounded bg-emerald-700 text-white font-semibold">Pay</button>
                                        </form>
                                    @endif
                                    @if((float)$inv->paid_amount > (float)$inv->refunded_amount)
                                        <form method="POST" action="{{ route('admin.parlour.billing.invoices.refund', $inv) }}" class="flex items-center gap-1">
                                            @csrf
                                            <input type="number" step="0.01" min="0.01" max="{{ (float)$inv->paid_amount - (float)$inv->refunded_amount }}" name="amount" placeholder="Refund ৳" class="w-20 rounded border border-slate-200 px-1.5 py-1" required>
                                            <select name="method" class="rounded border border-slate-200 px-1.5 py-1"><option value="Cash">Cash</option><option value="bKash">bKash</option><option value="Bank Transfer">Bank</option></select>
                                            <input type="text" name="reason" required placeholder="Reason" class="w-24 rounded border border-slate-200 px-1.5 py-1">
                                            <button type="submit" class="px-2 py-1 rounded border border-red-200 text-red-700 font-semibold">Refund</button>
                                        </form>
                                    @endif
                                </div>
                            </td>
                        </tr>
                    @endif
                @empty
                    <tr><td colspan="8" class="py-6 text-center text-slate-400">No beauty invoices issued yet.</td></tr>
                @endforelse
            </tbody>
        </table>
        <div class="mt-3">{{ $invoices->links() }}</div>
    </div>
@endif
@endsection
