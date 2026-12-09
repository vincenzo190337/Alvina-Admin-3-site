<?php

namespace App\Services\CustomDress;

use App\Models\CustomDress\CustomDressCustomerAddress;
use App\Models\CustomDress\CustomDressInvoice;
use App\Models\CustomDress\CustomDressOrder;
use App\Models\CustomDress\CustomDressSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AutomaticBillingService
{
    public function generateFinalInvoice(array $payload, ?int $userId = null): CustomDressInvoice
    {
        return DB::transaction(function () use ($payload, $userId) {
            if (!empty($payload['idempotency_key'])) {
                $existing = CustomDressInvoice::where('idempotency_key', $payload['idempotency_key'])->first();
                if ($existing) {
                    return $existing;
                }
            }

            $order = CustomDressOrder::with('items')->lockForUpdate()->findOrFail($payload['order_id']);
            if ($order->status === 'Cancelled') {
                throw ValidationException::withMessages(['order_id' => 'Cancelled orders cannot be billed.']);
            }

            $settings = CustomDressSetting::first();
            $requireQc = $settings ? $settings->require_qc_before_billing : true;
            $requireManualAddr = $settings ? $settings->require_manual_address_before_billing : true;

            // Manual Address Confirmation Gate
            $confirmedFullAddress = trim((string) ($payload['confirmed_full_address'] ?? $order->confirmed_full_address ?? ''));
            if ($requireManualAddr && mb_strlen($confirmedFullAddress) < 6) {
                throw ValidationException::withMessages([
                    'confirmed_full_address' => 'Manual customer full address confirmation is required before generating Final Invoice.',
                ]);
            }

            $selectedLines = collect($payload['items'] ?? []);
            if ($selectedLines->isEmpty()) {
                throw ValidationException::withMessages(['items' => 'Select at least one QC-approved item to bill.']);
            }

            $invoiceItemsPayload = [];
            $subtotal = 0.0;

            foreach ($selectedLines as $line) {
                $item = $order->items->firstWhere('id', (int) $line['order_item_id']);
                if (!$item) {
                    throw ValidationException::withMessages(['items' => 'Invalid order item selected for billing.']);
                }

                $qtyToBill = (int) $line['quantity'];
                $availableQc = max(0, (int) $item->qc_approved_qty - (int) $item->invoiced_qty);

                if ($qtyToBill <= 0) {
                    continue;
                }
                if ($requireQc && $qtyToBill > $availableQc) {
                    throw ValidationException::withMessages([
                        'items' => "Item {$item->design_code} only has {$availableQc} QC-approved unbilled pieces remaining.",
                    ]);
                }
                if (!$requireQc && ($item->invoiced_qty + $qtyToBill) > $item->quantity) {
                    throw ValidationException::withMessages([
                        'items' => "Duplicate billing blocked for {$item->design_code}: invoiced quantity cannot exceed ordered quantity.",
                    ]);
                }

                $lineTotal = round((float) $item->unit_price * $qtyToBill, 2);
                $subtotal += $lineTotal;

                $item->invoiced_qty += $qtyToBill;
                $item->item_status = $item->invoiced_qty >= $item->quantity ? 'Invoiced' : $item->item_status;
                $item->save();

                $invoiceItemsPayload[] = [
                    'order_item_id' => $item->id,
                    'design_code' => $item->design_code,
                    'design_name' => $item->design_name,
                    'dress_size' => $item->dress_size,
                    'pant_size' => $item->pant_size,
                    'quantity' => $qtyToBill,
                    'unit_price' => (float) $item->unit_price,
                    'line_total' => $lineTotal,
                ];
            }

            if (empty($invoiceItemsPayload)) {
                throw ValidationException::withMessages(['items' => 'No billable QC-approved quantities selected.']);
            }

            $discount = max(0.0, (float) ($payload['discount_amount'] ?? $order->discount_amount ?? 0));
            $deliveryCharge = max(0.0, (float) ($payload['delivery_charge'] ?? $order->delivery_charge ?? 80));
            $taxAmount = max(0.0, (float) ($payload['tax_amount'] ?? 0));
            $advancePaid = max(0.0, (float) ($payload['advance_paid'] ?? $order->advance_paid ?? 0));
            $grandTotal = max(0.0, round($subtotal - $discount + $deliveryCharge + $taxAmount, 2));
            $dueAmount = max(0.0, round($grandTotal - $advancePaid, 2));

            $paymentStatus = $dueAmount <= 0 ? 'Paid' : ($advancePaid > 0 ? 'Partial' : 'Unpaid');
            $prefix = $settings?->invoice_prefix ?? 'INV-CDP-';
            $invoiceNo = $prefix . now()->format('Ymd') . '-' . str_pad((string) (CustomDressInvoice::count() + 1), 4, '0', STR_PAD_LEFT);

            // Sync into existing ALVINA core Orders table when available
            $alvinaOrderId = $order->linked_order_id;
            if (class_exists(\App\Models\Order::class) && !$alvinaOrderId) {
                $coreOrder = \App\Models\Order::create([
                    'order_number' => $order->order_code,
                    'invoice_no' => $invoiceNo,
                    'customer_name' => $order->customer_name,
                    'phone' => $order->customer_phone,
                    'address' => $confirmedFullAddress,
                    'area' => $payload['delivery_zone'] ?? $order->delivery_zone ?? 'dhaka',
                    'source' => $order->order_source,
                    'subtotal' => $subtotal,
                    'discount' => $discount,
                    'charge' => $deliveryCharge,
                    'total' => $grandTotal,
                    'advance' => $advancePaid,
                    'due' => $dueAmount,
                    'status' => 'Confirmed',
                ]);
                $alvinaOrderId = $coreOrder->id;
            }

            // Persist confirmed manual address on customer profile & order
            $savedAddr = CustomDressCustomerAddress::firstOrCreate(
                [
                    'phone' => $order->customer_phone,
                    'full_address' => $confirmedFullAddress,
                ],
                [
                    'crm_customer_id' => $order->crm_customer_id,
                    'customer_name' => $order->customer_name,
                    'label' => 'Verified Delivery',
                    'area_zone' => $payload['delivery_zone'] ?? $order->delivery_zone ?? 'dhaka',
                    'is_default' => true,
                    'confirmed_at' => now(),
                    'confirmed_by' => $userId,
                ]
            );

            $invoice = CustomDressInvoice::create([
                'invoice_no' => $invoiceNo,
                'order_id' => $order->id,
                'order_code' => $order->order_code,
                'alvina_order_id' => $alvinaOrderId,
                'customer_name' => $order->customer_name,
                'customer_phone' => $order->customer_phone,
                'confirmed_full_address' => $confirmedFullAddress,
                'delivery_zone' => $payload['delivery_zone'] ?? $order->delivery_zone ?? 'dhaka',
                'items_payload' => $invoiceItemsPayload,
                'subtotal' => $subtotal,
                'discount_amount' => $discount,
                'advance_paid' => $advancePaid,
                'delivery_charge' => $deliveryCharge,
                'delivery_override_reason' => $payload['delivery_override_reason'] ?? null,
                'tax_amount' => $taxAmount,
                'grand_total' => $grandTotal,
                'due_amount' => $dueAmount,
                'payment_status' => $paymentStatus,
                'idempotency_key' => $payload['idempotency_key'] ?? null,
                'generated_by' => $userId,
                'notes' => $payload['notes'] ?? null,
            ]);

            $allInvoiced = $order->items->every(fn ($i) => $i->invoiced_qty >= $i->quantity);
            $order->update([
                'confirmed_address_id' => $savedAddr->id,
                'confirmed_full_address' => $confirmedFullAddress,
                'address_confirmed_at' => $order->address_confirmed_at ?? now(),
                'address_confirmed_by' => $order->address_confirmed_by ?? $userId,
                'delivery_zone' => $payload['delivery_zone'] ?? $order->delivery_zone,
                'delivery_charge' => $deliveryCharge,
                'discount_amount' => $discount,
                'advance_paid' => $advancePaid,
                'grand_total' => $grandTotal,
                'due_amount' => $dueAmount,
                'linked_order_id' => $alvinaOrderId,
                'latest_invoice_id' => $invoice->id,
                'status' => $allInvoiced ? 'Ready to Ship' : 'Partially Invoiced',
                'updated_by' => $userId,
            ]);

            return $invoice;
        });
    }
}
