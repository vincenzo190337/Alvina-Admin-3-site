<?php

namespace App\Services;

use App\Models\BankMfsAccount;
use App\Models\BeautyBooking;
use App\Models\BeautyInvoice;
use App\Models\BeautyInvoiceItem;
use App\Models\BeautyPayment;
use App\Models\CashierSession;
use App\Models\Coupon;
use App\Models\FinancialTransaction;
use App\Models\GiftCard;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class BeautyBillingService
{
    public function __construct(
        private readonly BeautyInventoryService $inventory
    ) {
    }

    public function createInvoice(array $payload, string $actor = 'Admin'): BeautyInvoice
    {
        return DB::transaction(function () use ($payload, $actor): BeautyInvoice {
            $idempotencyKey = ! empty($payload['idempotency_key']) ? trim((string) $payload['idempotency_key']) : null;
            if ($idempotencyKey !== null) {
                $existing = BeautyInvoice::with(['items', 'payments'])->where('idempotency_key', $idempotencyKey)->first();
                if ($existing) {
                    return $existing;
                }
            }

            $items = is_array($payload['items'] ?? null) ? $payload['items'] : [];
            if (count($items) === 0) {
                throw new RuntimeException('Invoice requires at least one billable item.');
            }

            $subtotal = 0.0;
            $preparedItems = [];
            foreach ($items as $item) {
                $qty = max(0.01, (float) ($item['quantity'] ?? 1));
                $unit = max(0.0, (float) ($item['unit_price'] ?? 0));
                $lineDisc = max(0.0, (float) ($item['discount_amount'] ?? 0));
                $lineTotal = max(0.0, round(($qty * $unit) - $lineDisc, 2));
                $subtotal += $lineTotal;

                $preparedItems[] = [
                    'item_type' => (string) ($item['item_type'] ?? 'Service'),
                    'reference_id' => ! empty($item['reference_id']) ? (int) $item['reference_id'] : null,
                    'title' => trim((string) ($item['title'] ?? 'Beauty Item')),
                    'parlour_artist_id' => ! empty($item['parlour_artist_id']) ? (int) $item['parlour_artist_id'] : null,
                    'quantity' => $qty,
                    'unit_price' => $unit,
                    'discount_amount' => $lineDisc,
                    'line_total' => $lineTotal,
                ];
            }

            $discountAmount = max(0.0, (float) ($payload['discount_amount'] ?? 0));
            $couponCode = ! empty($payload['coupon_code']) ? strtoupper(trim((string) $payload['coupon_code'])) : null;
            if ($couponCode && $discountAmount <= 0) {
                $coupon = Coupon::where('code', $couponCode)->where('status', 'Active')->first();
                if ($coupon && in_array($coupon->division, ['All', 'Beauty Parlour'], true)) {
                    $discountAmount = $coupon->discount_type === 'percentage'
                        ? round(($subtotal * (float) $coupon->discount_value) / 100, 2)
                        : min($subtotal, (float) $coupon->discount_value);
                    if ($coupon->max_discount_amount) {
                        $discountAmount = min($discountAmount, (float) $coupon->max_discount_amount);
                    }
                    $coupon->increment('used_count');
                }
            }

            $taxAmount = max(0.0, (float) ($payload['tax_amount'] ?? 0));
            $totalAmount = max(0.0, round($subtotal - $discountAmount + $taxAmount, 2));

            $nextSeq = (int) (BeautyInvoice::max('id') ?? 0) + 1;
            $invoiceNo = 'BP-INV-' . str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);
            while (BeautyInvoice::where('invoice_no', $invoiceNo)->exists()) {
                $nextSeq++;
                $invoiceNo = 'BP-INV-' . str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);
            }

            $bookingId = ! empty($payload['beauty_booking_id']) ? (int) $payload['beauty_booking_id'] : null;
            $cashierSession = CashierSession::where('status', 'Open')->latest('id')->first();

            $invoice = BeautyInvoice::create([
                'invoice_no' => $invoiceNo,
                'invoice_type' => (string) ($payload['invoice_type'] ?? 'Service'),
                'branch_id' => $payload['branch_id'] ?? null,
                'beauty_booking_id' => $bookingId,
                'customer_id' => $payload['customer_id'] ?? null,
                'customer_name' => trim((string) ($payload['customer_name'] ?? 'Walk-in Guest')),
                'customer_phone' => $payload['customer_phone'] ?? null,
                'cashier_session_id' => $payload['cashier_session_id'] ?? $cashierSession?->id,
                'subtotal' => round($subtotal, 2),
                'discount_amount' => round($discountAmount, 2),
                'tax_amount' => round($taxAmount, 2),
                'total_amount' => $totalAmount,
                'paid_amount' => 0,
                'due_amount' => $totalAmount,
                'refunded_amount' => 0,
                'coupon_code' => $couponCode,
                'gift_card_code' => $payload['gift_card_code'] ?? null,
                'payment_status' => $totalAmount <= 0 ? 'Paid' : 'Unpaid',
                'status' => 'Issued',
                'idempotency_key' => $idempotencyKey,
                'notes' => $payload['notes'] ?? null,
                'created_by' => $actor,
                'issued_at' => now(),
            ]);

            foreach ($preparedItems as $pi) {
                BeautyInvoiceItem::create(array_merge($pi, ['beauty_invoice_id' => $invoice->id]));
                if ($pi['item_type'] === 'Product' && ! empty($pi['reference_id'])) {
                    $this->inventory->adjustStock(
                        (int) $pi['reference_id'],
                        -(int) ceil($pi['quantity']),
                        'Beauty Retail Sale',
                        $actor,
                        "Sold via Beauty Invoice {$invoiceNo}",
                        'BeautyInvoice',
                        $invoice->id
                    );
                }
            }

            if ($bookingId) {
                BeautyBooking::where('id', $bookingId)->update(['invoice_id' => $invoice->id]);
            }

            $payAmount = max(0.0, (float) ($payload['payment_amount'] ?? 0));
            if ($payAmount > 0) {
                $this->collectPayment($invoice->id, [
                    'amount' => min($payAmount, $totalAmount),
                    'method' => (string) ($payload['payment_method'] ?? 'Cash'),
                    'transaction_ref' => $payload['transaction_ref'] ?? null,
                    'sender_account' => $payload['sender_account'] ?? null,
                    'gift_card_code' => $payload['gift_card_code'] ?? null,
                    'notes' => 'Initial invoice payment',
                ], $actor);
            }

            return $invoice->fresh(['items', 'payments', 'booking']);
        });
    }

    public function collectPayment(int $invoiceId, array $payload, string $actor = 'Admin'): BeautyPayment
    {
        return DB::transaction(function () use ($invoiceId, $payload, $actor): BeautyPayment {
            $idempotencyKey = ! empty($payload['idempotency_key']) ? trim((string) $payload['idempotency_key']) : null;
            if ($idempotencyKey !== null) {
                $existing = BeautyPayment::where('idempotency_key', $idempotencyKey)->first();
                if ($existing) {
                    return $existing;
                }
            }

            $invoice = BeautyInvoice::where('id', $invoiceId)->lockForUpdate()->firstOrFail();
            $amount = round(max(0.0, (float) ($payload['amount'] ?? 0)), 2);
            if ($amount <= 0) {
                throw new RuntimeException('Payment amount must be greater than zero.');
            }
            if ($amount > ((float) $invoice->due_amount + 0.01)) {
                throw new RuntimeException("Payment exceeds invoice due balance (৳{$invoice->due_amount}).");
            }

            $method = (string) ($payload['method'] ?? 'Cash');
            if ($method === 'Gift Card' && ! empty($payload['gift_card_code'])) {
                $gift = GiftCard::where('code', strtoupper(trim((string) $payload['gift_card_code'])))
                    ->lockForUpdate()
                    ->first();
                if (! $gift || $gift->status !== 'Active' || (float) $gift->balance < $amount) {
                    throw new RuntimeException('Gift card is invalid or has insufficient balance.');
                }
                $history = is_array($gift->redemption_history) ? $gift->redemption_history : [];
                $history[] = [
                    'invoice_no' => $invoice->invoice_no,
                    'amount' => $amount,
                    'redeemed_at' => now()->toIso8601String(),
                    'actor' => $actor,
                ];
                $newGiftBal = max(0, round((float) $gift->balance - $amount, 2));
                $gift->update([
                    'balance' => $newGiftBal,
                    'status' => $newGiftBal <= 0 ? 'Redeemed' : 'Active',
                    'redemption_history' => $history,
                ]);
            }

            $account = $this->resolvePaymentAccount($method);
            $finTx = FinancialTransaction::create([
                'reference_no' => 'FIN-BP-' . $invoice->invoice_no . '-' . strtoupper(Str::random(4)),
                'type' => 'Income',
                'division' => 'Beauty Parlour',
                'party_name' => $invoice->customer_name,
                'party_phone' => $invoice->customer_phone,
                'reference_type' => 'BeautyInvoice',
                'reference_id' => $invoice->id,
                'reference_number' => $invoice->invoice_no,
                'category' => 'Beauty Parlour Billing',
                'payment_method' => $method,
                'to_account_id' => $account?->id,
                'amount' => $amount,
                'fee' => 0,
                'net_amount' => $amount,
                'status' => 'Completed',
                'trx_id' => $payload['transaction_ref'] ?? null,
                'notes' => $payload['notes'] ?? "Payment for {$invoice->invoice_no}",
                'created_by' => $actor,
                'transacted_at' => now(),
            ]);

            if ($account) {
                $account->increment('current_balance', $amount);
            }

            $payment = BeautyPayment::create([
                'payment_no' => 'BP-PAY-' . strtoupper(Str::random(7)),
                'beauty_invoice_id' => $invoice->id,
                'beauty_booking_id' => $invoice->beauty_booking_id,
                'customer_id' => $invoice->customer_id,
                'cashier_session_id' => $invoice->cashier_session_id,
                'direction' => 'Payment',
                'method' => $method,
                'amount' => $amount,
                'transaction_ref' => $payload['transaction_ref'] ?? null,
                'sender_account' => $payload['sender_account'] ?? null,
                'bank_mfs_account_id' => $account?->id,
                'financial_transaction_id' => $finTx->id,
                'idempotency_key' => $idempotencyKey,
                'notes' => $payload['notes'] ?? null,
                'received_by' => $actor,
                'paid_at' => now(),
            ]);

            $newPaid = round((float) $invoice->paid_amount + $amount, 2);
            $newDue = max(0.0, round((float) $invoice->total_amount - $newPaid, 2));
            $invoice->update([
                'paid_amount' => $newPaid,
                'due_amount' => $newDue,
                'payment_status' => $newDue <= 0 ? 'Paid' : 'Partial',
            ]);

            // IMPORTANT: Synchronize booking payment totals ONLY — NEVER auto-complete booking status!
            if ($invoice->beauty_booking_id) {
                $booking = BeautyBooking::where('id', $invoice->beauty_booking_id)->lockForUpdate()->first();
                if ($booking) {
                    $bPaid = min((float) $booking->total_amount, round((float) $booking->advance_paid + $amount, 2));
                    $bRem = max(0.0, round((float) $booking->total_amount - $bPaid, 2));
                    $booking->update([
                        'advance_paid' => $bPaid,
                        'remaining_amount' => $bRem,
                        'payment_status' => $bRem <= 0 ? 'Paid' : 'Partially Paid',
                    ]);
                }
            }

            return $payment;
        });
    }

    public function processRefund(int $invoiceId, float $amount, string $method, string $reason, string $actor = 'Admin'): BeautyPayment
    {
        return DB::transaction(function () use ($invoiceId, $amount, $method, $reason, $actor): BeautyPayment {
            $invoice = BeautyInvoice::where('id', $invoiceId)->lockForUpdate()->firstOrFail();
            $maxRefundable = max(0.0, round((float) $invoice->paid_amount - (float) $invoice->refunded_amount, 2));
            if ($amount <= 0 || $amount > $maxRefundable) {
                throw new RuntimeException("Refund amount must be between ৳1 and refundable balance ৳{$maxRefundable}.");
            }

            $account = $this->resolvePaymentAccount($method);
            $finTx = FinancialTransaction::create([
                'reference_no' => 'FIN-BPRF-' . $invoice->invoice_no . '-' . strtoupper(Str::random(4)),
                'type' => 'Refund',
                'division' => 'Beauty Parlour',
                'party_name' => $invoice->customer_name,
                'party_phone' => $invoice->customer_phone,
                'reference_type' => 'BeautyInvoice',
                'reference_id' => $invoice->id,
                'reference_number' => $invoice->invoice_no,
                'category' => 'Beauty Parlour Refund',
                'payment_method' => $method,
                'from_account_id' => $account?->id,
                'amount' => $amount,
                'fee' => 0,
                'net_amount' => -$amount,
                'status' => 'Completed',
                'notes' => "Refund for {$invoice->invoice_no}: {$reason}",
                'created_by' => $actor,
                'transacted_at' => now(),
            ]);

            if ($account) {
                $account->decrement('current_balance', $amount);
            }

            $refundPayment = BeautyPayment::create([
                'payment_no' => 'BP-REF-' . strtoupper(Str::random(7)),
                'beauty_invoice_id' => $invoice->id,
                'beauty_booking_id' => $invoice->beauty_booking_id,
                'customer_id' => $invoice->customer_id,
                'cashier_session_id' => $invoice->cashier_session_id,
                'direction' => 'Refund',
                'method' => $method,
                'amount' => $amount,
                'bank_mfs_account_id' => $account?->id,
                'financial_transaction_id' => $finTx->id,
                'notes' => $reason,
                'received_by' => $actor,
                'paid_at' => now(),
            ]);

            $newRefunded = round((float) $invoice->refunded_amount + $amount, 2);
            $invoice->update([
                'refunded_amount' => $newRefunded,
                'payment_status' => $newRefunded >= (float) $invoice->paid_amount ? 'Refunded' : 'Partial',
                'status' => $newRefunded >= (float) $invoice->paid_amount ? 'Refunded' : $invoice->status,
            ]);

            return $refundPayment;
        });
    }

    private function resolvePaymentAccount(string $method): ?BankMfsAccount
    {
        $provider = match ($method) {
            'Bank Transfer' => 'Bank',
            'Card' => 'Card',
            default => $method,
        };

        return BankMfsAccount::where('is_active', true)
            ->where('provider', $provider)
            ->orderByDesc('is_default')
            ->first();
    }
}
