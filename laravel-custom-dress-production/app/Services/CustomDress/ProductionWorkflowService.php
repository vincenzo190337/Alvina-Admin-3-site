<?php

namespace App\Services\CustomDress;

use App\Models\CustomDress\CustomDressCostRecord;
use App\Models\CustomDress\CustomDressDesign;
use App\Models\CustomDress\CustomDressOrder;
use App\Models\CustomDress\CustomDressOrderItem;
use App\Models\CustomDress\CustomDressProductionAssignment;
use App\Models\CustomDress\CustomDressProductionReceiving;
use App\Models\CustomDress\CustomDressQualityCheck;
use App\Models\CustomDress\CustomDressSetting;
use App\Models\CustomDress\CustomDressTailorAssignment;
use App\Models\CustomDress\CustomDressTailorReceiving;
use App\Models\CustomDress\Karigor;
use App\Models\CustomDress\Tailor;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ProductionWorkflowService
{
    public function upsertOrder(array $payload, ?int $userId = null): CustomDressOrder
    {
        return DB::transaction(function () use ($payload, $userId) {
            $settings = CustomDressSetting::first();
            $phone = GoogleSheetImportService::normalizeBdPhone($payload['customer_phone']);
            $itemsInput = $payload['items'] ?? [];
            if (empty($itemsInput)) {
                throw ValidationException::withMessages(['items' => 'At least one dress design item is required.']);
            }

            $totalQty = 0;
            $subtotal = 0.0;
            foreach ($itemsInput as $line) {
                $qty = max(1, (int) $line['quantity']);
                $price = max(0.0, (float) $line['unit_price']);
                $totalQty += $qty;
                $subtotal += $qty * $price;
            }

            $discount = max(0.0, (float) ($payload['discount_amount'] ?? 0));
            $advance = max(0.0, (float) ($payload['advance_paid'] ?? 0));
            $delivery = max(0.0, (float) ($payload['delivery_charge'] ?? 80));
            $grandTotal = max(0.0, round($subtotal - $discount + $delivery, 2));
            $dueAmount = max(0.0, round($grandTotal - $advance, 2));

            $orderId = $payload['id'] ?? null;
            if ($orderId) {
                $order = CustomDressOrder::lockForUpdate()->findOrFail($orderId);
                $order->update([
                    'order_date' => $payload['order_date'],
                    'order_source' => $payload['order_source'],
                    'customer_name' => $payload['customer_name'],
                    'customer_phone' => $phone,
                    'secondary_phone' => $payload['secondary_phone'] ?? null,
                    'confirmed_full_address' => $payload['confirmed_full_address'] ?? $order->confirmed_full_address,
                    'delivery_zone' => $payload['delivery_zone'] ?? $order->delivery_zone,
                    'priority' => $payload['priority'] ?? 'Normal',
                    'expected_delivery_date' => $payload['expected_delivery_date'] ?? null,
                    'total_quantity' => $totalQty,
                    'subtotal' => $subtotal,
                    'discount_amount' => $discount,
                    'advance_paid' => $advance,
                    'delivery_charge' => $delivery,
                    'grand_total' => $grandTotal,
                    'due_amount' => $dueAmount,
                    'notes' => $payload['notes'] ?? null,
                    'updated_by' => $userId,
                ]);
                $order->items()->delete();
            } else {
                $code = ($settings?->order_prefix ?? 'CDP-') . now()->format('Ymd') . '-' . str_pad((string) (CustomDressOrder::withTrashed()->count() + 1), 4, '0', STR_PAD_LEFT);
                $order = CustomDressOrder::create([
                    'order_code' => $code,
                    'order_date' => $payload['order_date'] ?? now()->toDateString(),
                    'order_source' => $payload['order_source'],
                    'customer_name' => $payload['customer_name'],
                    'customer_phone' => $phone,
                    'secondary_phone' => $payload['secondary_phone'] ?? null,
                    'confirmed_full_address' => $payload['confirmed_full_address'] ?? null,
                    'address_confirmed_at' => !empty($payload['confirmed_full_address']) ? now() : null,
                    'delivery_zone' => $payload['delivery_zone'] ?? 'dhaka',
                    'priority' => $payload['priority'] ?? 'Normal',
                    'expected_delivery_date' => $payload['expected_delivery_date'] ?? null,
                    'total_quantity' => $totalQty,
                    'subtotal' => $subtotal,
                    'discount_amount' => $discount,
                    'advance_paid' => $advance,
                    'delivery_charge' => $delivery,
                    'grand_total' => $grandTotal,
                    'due_amount' => $dueAmount,
                    'status' => 'Confirmed',
                    'is_duplicate_phone' => CustomDressOrder::where('customer_phone', $phone)->exists(),
                    'notes' => $payload['notes'] ?? null,
                    'created_by' => $userId,
                ]);
            }

            foreach ($itemsInput as $line) {
                $design = !empty($line['design_id']) ? CustomDressDesign::find($line['design_id']) : null;
                $qty = max(1, (int) $line['quantity']);
                $price = max(0.0, (float) $line['unit_price']);

                $item = CustomDressOrderItem::create([
                    'order_id' => $order->id,
                    'design_id' => $design?->id,
                    'design_code' => $line['design_code'],
                    'design_name' => $line['design_name'],
                    'image_url' => $line['image_url'] ?? $design?->image_url,
                    'quantity' => $qty,
                    'dress_size' => $line['dress_size'] ?? null,
                    'pant_size' => $line['pant_size'] ?? null,
                    'pant_length' => $line['pant_length'] ?? null,
                    'custom_measurements' => $line['custom_measurements'] ?? null,
                    'unit_price' => $price,
                    'line_total' => round($qty * $price, 2),
                    'material_cost_per_piece' => (float) ($line['material_cost_per_piece'] ?? $design?->default_material_cost ?? 1200),
                    'karigor_rate_snapshot' => (float) ($line['karigor_rate_snapshot'] ?? $design?->default_karigor_rate ?? 450),
                    'tailor_rate_snapshot' => (float) ($line['tailor_rate_snapshot'] ?? $design?->default_tailor_rate ?? 350),
                    'item_status' => 'Confirmed',
                    'notes' => $line['notes'] ?? null,
                ]);

                $this->recalculateItemCost($item);
            }

            return $order->fresh(['items']);
        });
    }

    public function assignToKarigor(array $payload, ?int $userId = null): CustomDressProductionAssignment
    {
        return DB::transaction(function () use ($payload, $userId) {
            $item = CustomDressOrderItem::with('order')->lockForUpdate()->findOrFail($payload['order_item_id']);
            $karigor = Karigor::findOrFail($payload['karigor_id']);

            $qty = (int) $payload['assigned_quantity'];
            $remaining = max(0, $item->quantity - ($item->karigor_assigned_qty - $item->karigor_rejected_qty));

            if ($qty <= 0 || $qty > $remaining) {
                throw ValidationException::withMessages([
                    'assigned_quantity' => "Invalid Karigor assignment quantity. Remaining unassigned: {$remaining}.",
                ]);
            }

            $rate = isset($payload['agreed_rate_per_piece'])
                ? (float) $payload['agreed_rate_per_piece']
                : (float) ($item->karigor_rate_snapshot ?: $karigor->default_rate_per_piece);

            $sentNow = !empty($payload['mark_sent_now']);
            $code = 'KASN-' . now()->format('Ymd') . '-' . str_pad((string) (CustomDressProductionAssignment::count() + 1), 4, '0', STR_PAD_LEFT);

            $assignment = CustomDressProductionAssignment::create([
                'assignment_code' => $code,
                'order_id' => $item->order_id,
                'order_item_id' => $item->id,
                'karigor_id' => $karigor->id,
                'design_code' => $item->design_code,
                'design_name' => $item->design_name,
                'assigned_quantity' => $qty,
                'sent_quantity' => $sentNow ? $qty : 0,
                'accepted_quantity' => 0,
                'rejected_quantity' => 0,
                'pending_quantity' => $qty,
                'agreed_rate_per_piece' => $rate,
                'payable_earned' => 0,
                'assigned_date' => now()->toDateString(),
                'sent_date' => $sentNow ? now() : null,
                'expected_completion_date' => $payload['expected_completion_date'] ?? null,
                'status' => $sentNow ? 'In Production' : 'Assigned',
                'notes' => $payload['notes'] ?? null,
                'created_by' => $userId,
            ]);

            $item->karigor_assigned_qty += $qty;
            if ($sentNow) {
                $item->karigor_sent_qty += $qty;
            }
            $item->item_status = 'In Karigor Production';
            $item->save();

            $item->order->update(['status' => 'In Karigor Production']);

            return $assignment;
        });
    }

    public function receiveFromKarigor(int $assignmentId, array $payload, ?int $userId = null): CustomDressProductionAssignment
    {
        return DB::transaction(function () use ($assignmentId, $payload, $userId) {
            $assignment = CustomDressProductionAssignment::with('orderItem.order')->lockForUpdate()->findOrFail($assignmentId);

            $accepted = max(0, (int) ($payload['accepted_quantity'] ?? 0));
            $rejected = max(0, (int) ($payload['rejected_quantity'] ?? 0));
            $received = $accepted + $rejected;

            if ($received <= 0 || $received > $assignment->pending_quantity) {
                throw ValidationException::withMessages([
                    'received_quantity' => "Received quantity ({$received}) must be between 1 and pending ({$assignment->pending_quantity}).",
                ]);
            }

            CustomDressProductionReceiving::create([
                'assignment_id' => $assignment->id,
                'order_id' => $assignment->order_id,
                'order_item_id' => $assignment->order_item_id,
                'karigor_id' => $assignment->karigor_id,
                'received_date' => now(),
                'received_quantity' => $received,
                'accepted_quantity' => $accepted,
                'rejected_quantity' => $rejected,
                'condition_status' => $rejected > 0 ? ($accepted > 0 ? 'Partial Issue' : 'Rejected') : 'Passed',
                'rejection_reason' => $payload['rejection_reason'] ?? null,
                'received_by' => $userId,
                'notes' => $payload['notes'] ?? null,
            ]);

            $assignment->accepted_quantity += $accepted;
            $assignment->rejected_quantity += $rejected;
            $assignment->pending_quantity = max(0, $assignment->pending_quantity - $received);
            $assignment->payable_earned = round($assignment->accepted_quantity * (float) $assignment->agreed_rate_per_piece, 2);
            $assignment->status = $assignment->pending_quantity === 0 ? 'Completed' : 'Partially Received';
            $assignment->save();

            $item = $assignment->orderItem;
            $item->karigor_accepted_qty += $accepted;
            $item->karigor_rejected_qty += $rejected;
            $item->item_status = $item->karigor_accepted_qty >= $item->quantity
                ? 'Ready for Tailoring'
                : 'Partially Received from Karigor';
            $item->save();

            $this->recalculateItemCost($item);

            return $assignment->fresh();
        });
    }

    public function assignToTailor(array $payload, ?int $userId = null): CustomDressTailorAssignment
    {
        return DB::transaction(function () use ($payload, $userId) {
            $item = CustomDressOrderItem::with('order')->lockForUpdate()->findOrFail($payload['order_item_id']);
            $tailor = Tailor::findOrFail($payload['tailor_id']);

            $qty = (int) $payload['assigned_quantity'];
            $availableFromKarigor = max(0, $item->karigor_accepted_qty - ($item->tailor_assigned_qty - $item->tailor_rejected_qty));

            if ($qty <= 0 || $qty > $availableFromKarigor) {
                throw ValidationException::withMessages([
                    'assigned_quantity' => "Tailor assignment cannot exceed Karigor accepted pieces available ({$availableFromKarigor}).",
                ]);
            }

            $rate = isset($payload['agreed_rate_per_piece'])
                ? (float) $payload['agreed_rate_per_piece']
                : (float) ($item->tailor_rate_snapshot ?: $tailor->default_rate_per_piece);

            $sentNow = !empty($payload['mark_sent_now']);
            $code = 'TASN-' . now()->format('Ymd') . '-' . str_pad((string) (CustomDressTailorAssignment::count() + 1), 4, '0', STR_PAD_LEFT);

            $assignment = CustomDressTailorAssignment::create([
                'assignment_code' => $code,
                'order_id' => $item->order_id,
                'order_item_id' => $item->id,
                'tailor_id' => $tailor->id,
                'design_code' => $item->design_code,
                'design_name' => $item->design_name,
                'assigned_quantity' => $qty,
                'sent_quantity' => $sentNow ? $qty : 0,
                'accepted_quantity' => 0,
                'rejected_quantity' => 0,
                'pending_quantity' => $qty,
                'agreed_rate_per_piece' => $rate,
                'payable_earned' => 0,
                'assigned_date' => now()->toDateString(),
                'sent_date' => $sentNow ? now() : null,
                'expected_completion_date' => $payload['expected_completion_date'] ?? null,
                'status' => $sentNow ? 'In Tailoring' : 'Assigned',
                'notes' => $payload['notes'] ?? null,
                'created_by' => $userId,
            ]);

            $item->tailor_assigned_qty += $qty;
            if ($sentNow) {
                $item->tailor_sent_qty += $qty;
            }
            $item->item_status = 'In Tailoring';
            $item->save();
            $item->order->update(['status' => 'In Tailoring']);

            return $assignment;
        });
    }

    public function receiveFromTailor(int $assignmentId, array $payload, ?int $userId = null): CustomDressTailorAssignment
    {
        return DB::transaction(function () use ($assignmentId, $payload, $userId) {
            $assignment = CustomDressTailorAssignment::with('orderItem.order')->lockForUpdate()->findOrFail($assignmentId);

            $accepted = max(0, (int) ($payload['accepted_quantity'] ?? 0));
            $rejected = max(0, (int) ($payload['rejected_quantity'] ?? 0));
            $received = $accepted + $rejected;

            if ($received <= 0 || $received > $assignment->pending_quantity) {
                throw ValidationException::withMessages([
                    'received_quantity' => "Tailor received quantity ({$received}) must be between 1 and pending ({$assignment->pending_quantity}).",
                ]);
            }

            CustomDressTailorReceiving::create([
                'assignment_id' => $assignment->id,
                'order_id' => $assignment->order_id,
                'order_item_id' => $assignment->order_item_id,
                'tailor_id' => $assignment->tailor_id,
                'received_date' => now(),
                'received_quantity' => $received,
                'accepted_quantity' => $accepted,
                'rejected_quantity' => $rejected,
                'condition_status' => $rejected > 0 ? ($accepted > 0 ? 'Partial Issue' : 'Rejected') : 'Passed',
                'rejection_reason' => $payload['rejection_reason'] ?? null,
                'received_by' => $userId,
                'notes' => $payload['notes'] ?? null,
            ]);

            $assignment->accepted_quantity += $accepted;
            $assignment->rejected_quantity += $rejected;
            $assignment->pending_quantity = max(0, $assignment->pending_quantity - $received);
            $assignment->payable_earned = round($assignment->accepted_quantity * (float) $assignment->agreed_rate_per_piece, 2);
            $assignment->status = $assignment->pending_quantity === 0 ? 'Completed' : 'Partially Received';
            $assignment->save();

            $item = $assignment->orderItem;
            $item->tailor_accepted_qty += $accepted;
            $item->tailor_rejected_qty += $rejected;
            $item->item_status = $item->tailor_accepted_qty >= $item->quantity
                ? 'Ready for QC'
                : 'Partially Tailored';
            $item->save();

            $this->recalculateItemCost($item);

            return $assignment->fresh();
        });
    }

    public function performQualityCheck(array $payload, ?int $userId = null): CustomDressQualityCheck
    {
        return DB::transaction(function () use ($payload, $userId) {
            $item = CustomDressOrderItem::with('order')->lockForUpdate()->findOrFail($payload['order_item_id']);
            $passed = max(0, (int) ($payload['passed_quantity'] ?? 0));
            $failed = max(0, (int) ($payload['failed_quantity'] ?? 0));
            $checked = $passed + $failed;

            $awaitingQc = max(0, $item->tailor_accepted_qty - $item->qc_approved_qty);
            if ($checked <= 0 || $checked > $awaitingQc) {
                throw ValidationException::withMessages([
                    'checked_quantity' => "QC checked quantity ({$checked}) cannot exceed tailor-accepted pieces awaiting QC ({$awaitingQc}).",
                ]);
            }

            $status = $failed === 0
                ? 'Passed'
                : ($passed > 0 ? 'Partial Pass' : (($payload['rework_destination'] ?? '') === 'Rework' ? 'Rework Required' : 'Failed'));

            $qc = CustomDressQualityCheck::create([
                'qc_code' => 'QC-' . now()->format('Ymd') . '-' . str_pad((string) (CustomDressQualityCheck::count() + 1), 4, '0', STR_PAD_LEFT),
                'order_id' => $item->order_id,
                'order_item_id' => $item->id,
                'qc_date' => now(),
                'checked_quantity' => $checked,
                'passed_quantity' => $passed,
                'failed_quantity' => $failed,
                'status' => $status,
                'checklist' => $payload['checklist'] ?? [],
                'issue_photos' => $payload['issue_photos'] ?? [],
                'rework_destination' => $payload['rework_destination'] ?? null,
                'checked_by' => $userId,
                'notes' => $payload['notes'] ?? null,
            ]);

            $item->qc_approved_qty += $passed;
            $item->qc_rejected_qty += $failed;
            $item->item_status = $item->qc_approved_qty >= $item->quantity
                ? 'QC Passed'
                : ($failed > 0 && $passed === 0 ? 'Rework Required' : 'Partial QC Passed');
            $item->save();

            $item->order->update([
                'status' => $item->qc_approved_qty > 0 ? 'QC Passed' : 'Rework Required',
                'updated_by' => $userId,
            ]);

            return $qc;
        });
    }

    public function recalculateItemCost(CustomDressOrderItem $item, ?float $accessoriesCost = null, ?float $otherCost = null, ?string $notes = null): CustomDressCostRecord
    {
        $karigorCost = (float) CustomDressProductionAssignment::where('order_item_id', $item->id)
            ->where('status', '!=', 'Cancelled')
            ->sum('payable_earned');

        $tailorCost = (float) CustomDressTailorAssignment::where('order_item_id', $item->id)
            ->where('status', '!=', 'Cancelled')
            ->sum('payable_earned');

        $materialCost = round((float) $item->material_cost_per_piece * $item->quantity, 2);
        $existing = CustomDressCostRecord::where('order_item_id', $item->id)->first();
        $acc = $accessoriesCost ?? (float) ($existing?->accessories_cost ?? 0);
        $other = $otherCost ?? (float) ($existing?->other_production_cost ?? 0);

        $totalDirect = round($materialCost + $karigorCost + $tailorCost + $acc + $other, 2);
        $revenue = (float) $item->line_total;
        $margin = round($revenue - $totalDirect, 2);
        $marginPct = $revenue > 0 ? round(($margin / $revenue) * 100, 2) : 0.0;

        return CustomDressCostRecord::updateOrCreate(
            ['order_item_id' => $item->id],
            [
                'order_id' => $item->order_id,
                'selling_revenue' => $revenue,
                'material_cost' => $materialCost,
                'karigor_cost' => $karigorCost,
                'tailor_cost' => $tailorCost,
                'accessories_cost' => $acc,
                'other_production_cost' => $other,
                'total_direct_cost' => $totalDirect,
                'gross_margin' => $margin,
                'gross_margin_percent' => $marginPct,
                'notes' => $notes ?? $existing?->notes,
            ]
        );
    }
}
