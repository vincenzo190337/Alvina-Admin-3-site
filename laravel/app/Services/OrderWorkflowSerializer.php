<?php

namespace App\Services;

use App\Models\AbandonedCart;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\OrderStatusHistory;
use App\Models\Preorder;
use App\Models\ReturnInventoryHistory;
use App\Models\ReturnRefund;
use App\Models\ReturnedInspection;

class OrderWorkflowSerializer
{
    public static function orderToFrontend(Order $o): array
    {
        $meta = is_array($o->meta) ? $o->meta : [];
        $shipment = $o->relationLoaded('shipment') ? $o->shipment : null;
        $items = $o->relationLoaded('items') ? $o->items : $o->items()->get();
        $histories = $o->relationLoaded('statusHistories') ? $o->statusHistories : $o->statusHistories()->orderBy('id')->get();

        $areaRaw = strtolower((string) ($meta['area'] ?? $o->area ?? ''));
        $area = match (true) {
            str_contains($areaRaw, 'sub') || $o->delivery_zone === 'Sub-Dhaka' => 'sub_dhaka',
            str_contains($areaRaw, 'out') || $o->delivery_zone === 'Outside Dhaka' => 'outside',
            $areaRaw === 'custom' => 'custom',
            default => 'dhaka',
        };

        $paymentMethod = match ($o->payment_method) {
            'COD' => 'Cash on Delivery',
            'Bank' => 'Bank Transfer',
            default => $o->payment_method ?: 'Cash on Delivery',
        };

        $courierName = $o->courier_service ?: $o->courier_name ?: ($shipment?->courier_name ?? null);
        $trackingCode = $o->tracking_code ?: ($shipment?->tracking_code ?? null);
        $consignmentId = $o->courier_consignment_id ?: ($shipment?->consignment_id ?? null);
        $courierStatus = $o->courier_status ?: ($shipment?->courier_status ?? null);

        return array_filter([
            'id' => (int) $o->id,
            'storeId' => $o->store_id ? (string) $o->store_id : ($meta['storeId'] ?? null),
            'orderNumber' => $o->order_number,
            'invoiceNo' => $o->invoice_no ?: $o->order_number,
            'channelType' => $o->channel_type ?: ($o->source === 'Showroom POS' ? 'Showroom' : ($o->source === 'Website' ? 'Website' : 'Manual')),
            'date' => $meta['date'] ?? $o->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'customer' => $o->customer_name,
            'customerId' => $o->customer_id ? (string) $o->customer_id : ($meta['customerId'] ?? null),
            'phone' => $o->customer_phone,
            'email' => $meta['email'] ?? $o->customer?->email ?? null,
            'address' => $o->shipping_address,
            'district' => $o->district,
            'deliveryZone' => $o->delivery_zone ?: 'Inside Dhaka',
            'shippingNote' => $meta['shippingNote'] ?? null,
            'couponCode' => $o->coupon_code,
            'referralCode' => $meta['referralCode'] ?? null,
            'landingPageId' => $o->landing_page_id ? (int) $o->landing_page_id : null,
            'landingPageSlug' => $meta['landingPageSlug'] ?? null,
            'abVariant' => $o->ab_variant,
            'utmSource' => $o->utm_source,
            'utmCampaign' => $o->utm_campaign,
            'loyaltyPointsRedeemed' => isset($meta['loyaltyPointsRedeemed']) ? (int) $meta['loyaltyPointsRedeemed'] : null,
            'loyaltyPointsEarned' => isset($meta['loyaltyPointsEarned']) ? (int) $meta['loyaltyPointsEarned'] : null,
            'deliveryMethod' => $o->delivery_method ?: ($area === 'dhaka' ? 'Home Delivery' : 'Courier'),
            'paymentMethod' => $paymentMethod,
            'paymentStatus' => $o->payment_status,
            'paymentDetails' => $meta['paymentDetails'] ?? ($o->trx_id ? [
                'provider' => $paymentMethod,
                'trxId' => $o->trx_id,
                'paidAmount' => (float) $o->advance_paid,
                'verificationStatus' => $o->verified_payment ? 'Verified' : ($meta['paymentVerificationStatus'] ?? null),
            ] : null),
            'paymentVerificationStatus' => $meta['paymentVerificationStatus'] ?? ($o->verified_payment ? 'Verified' : null),
            'source' => $o->source ?: 'Website',
            'area' => $area,
            'dressSize' => $meta['dressSize'] ?? ($items->first()?->size ?? null),
            'customArea' => $meta['customArea'] ?? $o->area,
            'items' => $items->map(fn ($it) => [
                'productId' => $it->product_id ? (int) $it->product_id : null,
                'name' => $it->product_name,
                'sku' => $it->sku,
                'size' => $it->size,
                'qty' => (int) $it->quantity,
                'price' => (float) $it->unit_price,
                'costPrice' => (float) ($it->cost_price ?? 0),
                'image' => $it->image_url,
                'stitching' => $it->stitching,
            ])->values()->all(),
            'subtotal' => (float) $o->subtotal,
            'charge' => (float) $o->delivery_fee,
            'discount' => (float) $o->discount,
            'advance' => (float) $o->advance_paid,
            'total' => (float) $o->total_amount,
            'due' => (float) ($o->due_amount ?? max(0.0, (float) $o->total_amount - (float) $o->advance_paid)),
            'status' => $o->status,
            'webStatus' => $meta['webStatus'] ?? null,
            'paymentApprovalStatus' => $meta['paymentApprovalStatus'] ?? null,
            'callStatus' => $meta['callStatus'] ?? null,
            'statusHistory' => $histories->map(fn (OrderStatusHistory $h) => [
                'id' => 'HIST-' . $h->id,
                'fromStatus' => $h->from_status ?? '',
                'toStatus' => $h->to_status,
                'changedBy' => $h->changed_by ?? 'System',
                'changedByRole' => $meta['statusRoles'][$h->id] ?? 'Admin',
                'timestamp' => $h->created_at?->toIso8601String() ?? now()->toIso8601String(),
                'note' => $h->note,
            ])->values()->all(),
            'tags' => $meta['tags'] ?? null,
            'customTags' => $meta['customTags'] ?? null,
            'statusTags' => $meta['statusTags'] ?? null,
            'note' => $o->notes,
            'isUploadedToCourier' => (bool) ($meta['isUploadedToCourier'] ?? ! empty($consignmentId)),
            'customerFraud' => (bool) ($meta['customerFraud'] ?? false),
            'courierFraud' => (bool) ($meta['courierFraud'] ?? false),
            'courierService' => $courierName,
            'courierTrackingCode' => $trackingCode,
            'courierStatus' => $courierStatus,
            'courierConsignmentId' => $consignmentId,
            'courierSentAt' => $o->courier_sent_at?->toIso8601String() ?? ($meta['courierSentAt'] ?? null),
            'profit' => isset($meta['profit']) ? (float) $meta['profit'] : null,
            'isPrinted' => (bool) ($meta['isPrinted'] ?? false),
            'enteredBy' => $o->created_by ?: ($meta['enteredBy'] ?? 'System'),
            'orderType' => $meta['orderType'] ?? ($o->status === 'Preorder' ? 'preorder' : ($o->source === 'Showroom POS' ? 'showroom' : 'manual')),
            'preorderBookingDate' => $meta['preorderBookingDate'] ?? null,
            'expectedDeliveryDate' => $meta['expectedDeliveryDate'] ?? null,
            'packagingCost' => isset($meta['packagingCost']) ? (float) $meta['packagingCost'] : null,
            'deliveryManId' => $meta['deliveryManId'] ?? null,
            'deliveryManName' => $meta['deliveryManName'] ?? null,
            'deletedAt' => $o->deleted_at?->toIso8601String(),
            'deletedBy' => $o->deleted_by,
            'isExchangeReplacement' => (bool) $o->is_exchange,
            'linkedExchangeId' => isset($meta['linkedExchangeId']) ? (int) $meta['linkedExchangeId'] : null,
            'originalOrderId' => $o->exchange_parent_order_id ? (string) $o->exchange_parent_order_id : ($meta['originalOrderId'] ?? null),
            'exchangeStaffAcceptedBy' => $meta['exchangeStaffAcceptedBy'] ?? null,
            'warehouseId' => $meta['warehouseId'] ?? null,
            'warehouseName' => $meta['warehouseName'] ?? null,
            'createdAt' => $o->created_at?->toIso8601String(),
            'updatedAt' => $o->updated_at?->toIso8601String(),
        ], static fn ($v) => $v !== null);
    }

    public static function exchangeToFrontend(OrderExchange $ex): array
    {
        $origItems = is_array($ex->returned_items) ? $ex->returned_items : [];
        $repItems = is_array($ex->replacement_items) ? $ex->replacement_items : [];
        $consignments = is_array($ex->consignments) ? $ex->consignments : [];

        return [
            'id' => (int) $ex->id,
            'storeId' => $ex->store_id ? (string) $ex->store_id : null,
            'exchangeNumber' => $ex->exchange_code,
            'orderId' => (string) $ex->original_order_id,
            'originalOrderId' => (string) ($ex->originalOrder?->id ?? $ex->original_order_id),
            'originalOrderNumber' => $ex->originalOrder?->order_number,
            'previousExchangeId' => $ex->previous_exchange_id ? (int) $ex->previous_exchange_id : null,
            'exchangeCountNumber' => (int) ($ex->exchange_count_number ?: 1),
            'replacementOrderId' => $ex->replacement_order_id ? (int) $ex->replacement_order_id : null,
            'customer' => $ex->originalOrder?->customer_name ?? ($ex->customer?->name ?? 'Customer'),
            'phone' => $ex->originalOrder?->customer_phone ?? ($ex->customer?->phone ?? ''),
            'oldDress' => collect($origItems)->map(fn ($i) => ($i['name'] ?? 'Item') . (isset($i['size']) ? " (Size {$i['size']} ×" . ($i['qty'] ?? 1) . ')' : ''))->implode(', '),
            'newDress' => collect($repItems)->map(fn ($i) => ($i['name'] ?? 'Item') . (isset($i['size']) ? " (Size {$i['size']} ×" . ($i['qty'] ?? 1) . ')' : ''))->implode(', '),
            'charge' => (float) ($ex->delivery_fee ?? 0),
            'status' => in_array($ex->status, ['Requested', 'Approved', 'Picked Up', 'Completed', 'Rejected'], true) ? $ex->status : 'Approved',
            'twoWayStatus' => $ex->two_way_status ?: ($ex->status ?: 'Requested'),
            'exchangeType' => $ex->exchange_type ?: 'size',
            'deliveryStatusLocked' => (bool) ($ex->delivery_status_locked ?? ! $ex->received_accepted),
            'receivedAccepted' => (bool) ($ex->received_accepted ?? false),
            'originalTotal' => (float) $ex->original_total,
            'replacementTotal' => (float) $ex->replacement_total,
            'priceDifference' => (float) $ex->price_difference,
            'deliveryFeePayer' => $ex->delivery_fee_payer ?: 'customer',
            'deliveryManId' => $ex->delivery_man_id,
            'deliveryManName' => $ex->delivery_man_name,
            'originalItems' => $origItems,
            'replacementItems' => $repItems,
            'originalConsignment' => $consignments['originalConsignment'] ?? null,
            'replacementConsignment' => $consignments['replacementConsignment'] ?? null,
            'returnConsignment' => $consignments['returnConsignment'] ?? null,
            'receivingCheck' => $ex->receiving_check,
            'acceptedBy' => $ex->accepted_by,
            'acceptedAt' => $ex->accepted_at?->toIso8601String(),
            'receivedBy' => $ex->received_by,
            'receivedAt' => $ex->original_received_at?->toIso8601String(),
            'completedBy' => $ex->completed_by,
            'completedAt' => $ex->completed_at?->toIso8601String(),
            'inspectionResult' => $ex->inspection_result ?: 'Pending Inspection',
            'note' => $ex->reason ?: ($ex->notes ?? ''),
            'createdAt' => $ex->created_at?->toIso8601String(),
            'updatedAt' => $ex->updated_at?->toIso8601String(),
        ];
    }

    public static function inspectionToFrontend(ReturnedInspection $ins): array
    {
        return [
            'id' => $ins->inspection_code ?: ('INSP-' . $ins->id),
            'dbId' => (int) $ins->id,
            'exchangeId' => (int) ($ins->order_exchange_id ?? 0),
            'exchangeNumber' => $ins->exchange_number ?: ('EXC-' . ($ins->order_exchange_id ?? 0)),
            'orderId' => (string) ($ins->order_number ?: $ins->order_id ?: ''),
            'productId' => $ins->product_id ? (int) $ins->product_id : null,
            'productName' => $ins->product_name,
            'sku' => $ins->sku ?: 'N/A',
            'size' => $ins->size,
            'color' => $ins->color,
            'qty' => (int) $ins->qty,
            'condition' => $ins->condition ?: 'Pending Inspection',
            'stockReentered' => (bool) $ins->stock_reentered,
            'warehouseName' => $ins->warehouse_name ?: 'Exchange Quarantine',
            'inspectedBy' => $ins->inspected_by,
            'inspectedAt' => $ins->inspected_at?->toIso8601String(),
            'approvedBy' => $ins->approved_by,
            'approvedAt' => $ins->approved_at?->toIso8601String(),
            'note' => $ins->note,
            'createdAt' => $ins->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function returnToFrontend(ReturnRefund $r): array
    {
        return [
            'id' => (int) $r->id,
            'returnRefId' => $r->return_ref_id,
            'orderId' => (string) ($r->order_id ?: $r->order_number ?: ''),
            'orderNumber' => $r->order_number ?: (string) ($r->order_id ?: ''),
            'customer' => $r->customer_name,
            'phone' => $r->customer_phone,
            'productName' => $r->product_name,
            'productCode' => $r->product_code,
            'quantity' => (int) ($r->quantity ?? 1),
            'division' => $r->division ?: 'Dress',
            'items' => is_array($r->items) ? $r->items : [],
            'refundAmount' => (float) $r->refund_amount,
            'refundMethod' => $r->refund_method ?: 'bKash',
            'reason' => $r->reason,
            'status' => $r->status ?: 'Pending',
            'workflowStatus' => $r->workflow_status ?: 'Requested',
            'parcelStatus' => $r->parcel_status,
            'productCondition' => $r->product_condition ?: 'Restock',
            'inventoryProcessed' => (bool) $r->inventory_processed,
            'source' => $r->source ?: 'Admin',
            'approvedBy' => $r->approved_by,
            'createdAt' => $r->created_at?->toIso8601String(),
            'receivedAt' => $r->received_at?->toIso8601String(),
            'acceptedAt' => $r->accepted_at?->toIso8601String(),
            'rejectedAt' => $r->rejected_at?->toIso8601String(),
            'rejectionReason' => $r->rejection_reason,
        ];
    }

    public static function returnHistoryToFrontend(ReturnInventoryHistory $h): array
    {
        return [
            'id' => $h->history_ref_id ?: ('RETHIST-' . $h->id),
            'returnId' => (int) ($h->return_refund_id ?? 0),
            'returnRefId' => $h->return_ref_id,
            'orderId' => (string) ($h->order_number ?: $h->order_id ?: ''),
            'productId' => $h->product_id ? (int) $h->product_id : null,
            'productName' => $h->product_name,
            'productCode' => $h->product_code ?: 'N/A',
            'category' => $h->category ?: 'Dress',
            'inventoryType' => $h->inventory_type ?: 'Dress Inventory',
            'returnQuantity' => (int) $h->return_quantity,
            'stockBefore' => (int) $h->stock_before,
            'stockAdded' => (int) $h->stock_added,
            'stockAfter' => (int) $h->stock_after,
            'damagedAdded' => (int) $h->damaged_added,
            'quarantineAdded' => (int) $h->quarantine_added,
            'productCondition' => $h->product_condition ?: 'Restock',
            'acceptedBy' => $h->accepted_by ?: 'Admin',
            'acceptedAt' => $h->accepted_at?->toIso8601String() ?? $h->created_at?->toIso8601String(),
        ];
    }

    public static function preorderToFrontend(Preorder $po): array
    {
        return [
            'id' => (int) $po->id,
            'storeId' => $po->store_id ? (string) $po->store_id : null,
            'customer' => $po->customer,
            'phone' => $po->phone,
            'category' => $po->category,
            'productName' => $po->product_name,
            'design' => $po->design,
            'size' => $po->size ?: '38',
            'bookingDate' => $po->booking_date,
            'expectedDate' => $po->expected_date,
            'advancePaid' => (float) $po->advance_paid,
            'totalPrice' => (float) $po->total_price,
            'dueAmount' => (float) ($po->due_amount ?? max(0, (float) $po->total_price - (float) $po->advance_paid)),
            'status' => $po->status ?: 'Awaiting Stock',
            'type' => $po->type ?: 'Showroom Preorder',
            'source' => $po->source ?: 'Showroom',
            'dressFabric' => $po->dress_fabric,
            'customerAddress' => $po->customer_address,
            'createdBy' => $po->created_by,
            'convertedOrderId' => $po->converted_order_id ? (int) $po->converted_order_id : null,
            'note' => $po->note,
        ];
    }

    public static function cartSessionToFrontend(AbandonedCart $c): array
    {
        $meta = is_array($c->meta) ? $c->meta : [];

        return [
            'id' => 'CART-' . $c->id,
            'sessionId' => $c->session_id,
            'customerId' => $c->customer_id ? (string) $c->customer_id : ($meta['customerId'] ?? null),
            'customerName' => $c->customer_name,
            'customerPhone' => $c->customer_phone,
            'customerEmail' => $meta['customerEmail'] ?? null,
            'customerAddress' => $meta['customerAddress'] ?? null,
            'district' => $meta['district'] ?? null,
            'area' => $meta['area'] ?? null,
            'deliveryZone' => $meta['deliveryZone'] ?? 'dhaka',
            'paymentMethod' => $meta['paymentMethod'] ?? null,
            'note' => $meta['note'] ?? null,
            'isCheckoutDraft' => (bool) ($meta['isCheckoutDraft'] ?? false),
            'items' => is_array($c->items) ? $c->items : [],
            'cartTotal' => (float) $c->cart_total,
            'activityType' => $meta['activityType'] ?? 'Updated Cart',
            'cartStatus' => $meta['cartStatus'] ?? ($c->reminder_status === 'Converted' ? 'Converted' : 'Active'),
            'reminderStatus' => $c->reminder_status ?: 'Pending',
            'relatedOrderId' => $c->converted_order_id ? (int) $c->converted_order_id : null,
            'storeId' => $meta['storeId'] ?? null,
            'lastActivityAt' => $meta['lastActivityAt'] ?? $c->updated_at?->toIso8601String(),
            'createdAt' => $c->created_at?->toIso8601String(),
        ];
    }
}
