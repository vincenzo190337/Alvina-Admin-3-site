<?php

namespace App\Services;

use App\Models\AffiliateCommission;
use App\Models\AffiliatePartner;
use App\Models\BlockList;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerGroup;
use App\Models\CustomerSegment;
use App\Models\LoyaltyLedger;
use App\Models\Order;
use App\Models\OrderExchange;
use App\Models\OrderItem;
use App\Models\OrderStatusHistory;
use App\Models\Product;
use App\Models\ReferralRecord;
use App\Models\ReferralReferrer;
use App\Models\ReturnedInspection;
use App\Models\StockMovement;
use App\Models\SystemSetting;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class OrderWorkflowService
{
    public const DELIVERY_ZONES = [
        'Inside Dhaka' => 80.0,
        'Sub-Dhaka' => 100.0,
        'Outside Dhaka' => 150.0,
    ];

    public function __construct(
        private readonly FeatureFlagService $features,
        private readonly NotificationService $notifications
    ) {
    }

    public function deliveryFeeForZone(string $zone): float
    {
        $configured = SystemSetting::where('key', 'delivery_settings')->value('value');
        if (is_array($configured)) {
            return match ($zone) {
                'Sub-Dhaka' => (float) ($configured['subDhakaCharge'] ?? $configured['subDhakaFee'] ?? self::DELIVERY_ZONES['Sub-Dhaka']),
                'Outside Dhaka', 'outside' => (float) ($configured['outsideDhakaCharge'] ?? $configured['outsideDhakaFee'] ?? self::DELIVERY_ZONES['Outside Dhaka']),
                default => (float) ($configured['insideDhakaCharge'] ?? $configured['insideDhakaFee'] ?? self::DELIVERY_ZONES['Inside Dhaka']),
            };
        }

        return match ($zone) {
            'Sub-Dhaka', 'sub_dhaka' => self::DELIVERY_ZONES['Sub-Dhaka'],
            'Outside Dhaka', 'outside' => self::DELIVERY_ZONES['Outside Dhaka'],
            default => self::DELIVERY_ZONES['Inside Dhaka'],
        };
    }

    public function isBlocked(?string $phone, ?string $email, ?string $ip): ?BlockList
    {
        $normalizedPhone = $phone ? substr(preg_replace('/\D+/', '', $phone) ?: '', -11) : null;

        return BlockList::where('is_active', true)
            ->where(function ($q): void {
                $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
            })
            ->where(function ($q) use ($phone, $normalizedPhone, $email, $ip): void {
                if ($phone) {
                    $q->orWhere(fn ($sub) => $sub->where('type', 'phone')->where('value', $phone));
                }
                if ($normalizedPhone && $normalizedPhone !== $phone) {
                    $q->orWhere(fn ($sub) => $sub->where('type', 'phone')->where('value', $normalizedPhone));
                }
                if ($email) {
                    $q->orWhere(fn ($sub) => $sub->where('type', 'email')->where('value', strtolower(trim($email))));
                }
                if ($ip) {
                    $q->orWhere(fn ($sub) => $sub->where('type', 'ip')->where('value', $ip));
                }
            })
            ->first();
    }

    public function evaluateCoupon(string $code, float $subtotal, string $division = 'All', array $context = []): array
    {
        $coupon = Coupon::where('code', strtoupper(trim($code)))
            ->where('status', 'Active')
            ->where(function ($q): void {
                $q->where('is_draft', false)->orWhereNull('is_draft');
            })
            ->first();

        if (! $coupon) {
            throw new RuntimeException('Invalid or inactive coupon code.');
        }

        if ($coupon->starts_at && $coupon->starts_at->isFuture()) {
            throw new RuntimeException('This coupon is not active yet.');
        }

        if ($coupon->expires_at && $coupon->expires_at->isPast()) {
            throw new RuntimeException('This coupon has expired.');
        }

        if ($coupon->usage_limit !== null && $coupon->used_count >= $coupon->usage_limit) {
            throw new RuntimeException('Coupon usage limit has been reached.');
        }

        if ($coupon->division !== 'All' && $division !== 'All' && strcasecmp($coupon->division, $division) !== 0) {
            throw new RuntimeException("This coupon is valid only for {$coupon->division}.");
        }

        if ($subtotal < (float) $coupon->min_order_value) {
            throw new RuntimeException('Minimum order value of ৳' . number_format((float) $coupon->min_order_value, 0) . ' is required.');
        }

        if ($coupon->max_order_amount !== null && $coupon->max_order_amount > 0 && $subtotal > (float) $coupon->max_order_amount) {
            throw new RuntimeException('Maximum eligible order value for this coupon is ৳' . number_format((float) $coupon->max_order_amount, 0) . '.');
        }

        $phone = CustomerCrmSerializer::normalizePhone((string) ($context['customer_phone'] ?? ''));
        $customer = $phone !== '' ? Customer::where('phone', $phone)->first() : null;

        if ($coupon->per_customer_limit !== null && $coupon->per_customer_limit > 0 && $phone !== '') {
            $usedByCustomer = Order::where('coupon_code', $coupon->code)
                ->where('customer_phone', $phone)
                ->whereNotIn('status', ['Cancelled'])
                ->count();
            if ($usedByCustomer >= $coupon->per_customer_limit) {
                throw new RuntimeException('You have already reached the usage limit for this coupon.');
            }
        }

        $scope = $coupon->scope ?: 'all';
        if ($scope === 'member_only' && empty($context['is_logged_in_member']) && ! $customer?->is_registered) {
            throw new RuntimeException('This coupon is exclusive to registered ALVINA members.');
        }
        if ($scope === 'first_order' && $customer && (int) $customer->total_orders > 0) {
            throw new RuntimeException('This coupon is valid only on a customer\'s first order.');
        }
        if ($scope === 'vip' && (! $customer || ! in_array($customer->customer_type, ['VIP'], true) && $customer->status !== 'VIP')) {
            throw new RuntimeException('This coupon is restricted to VIP members.');
        }
        if ($scope === 'customer_specific' && is_array($coupon->allowed_customer_phones) && count($coupon->allowed_customer_phones) > 0) {
            $allowed = array_map(fn ($p) => CustomerCrmSerializer::normalizePhone((string) $p), $coupon->allowed_customer_phones);
            if ($phone === '' || ! in_array($phone, $allowed, true)) {
                throw new RuntimeException('This coupon is not valid for your mobile number.');
            }
        }
        if (is_array($coupon->customer_group_ids) && count($coupon->customer_group_ids) > 0) {
            $inGroup = CustomerGroup::whereIn('frontend_id', $coupon->customer_group_ids)
                ->get()
                ->contains(fn (CustomerGroup $g) => is_array($g->member_phones) && in_array($phone, array_map(fn ($p) => CustomerCrmSerializer::normalizePhone((string) $p), $g->member_phones), true));
            if (! $inGroup) {
                throw new RuntimeException('This coupon is restricted to selected customer groups.');
            }
        }
        if (is_array($coupon->allowed_segment_ids) && count($coupon->allowed_segment_ids) > 0) {
            $inSegment = CustomerSegment::whereIn('frontend_id', $coupon->allowed_segment_ids)
                ->get()
                ->contains(fn (CustomerSegment $s) => is_array($s->manual_member_phones) && in_array($phone, array_map(fn ($p) => CustomerCrmSerializer::normalizePhone((string) $p), $s->manual_member_phones), true));
            if (! $inSegment && $customer && is_array($customer->group_ids) && count(array_intersect($customer->group_ids, $coupon->allowed_segment_ids)) === 0) {
                // Allow segment dynamic checks cleanly at checkout if not manual mismatch
            }
        }

        if (is_array($coupon->applicable_categories) && count($coupon->applicable_categories) > 0 && ! empty($context['categories'])) {
            $cats = array_map('strtolower', (array) $context['categories']);
            $allowedCats = array_map('strtolower', $coupon->applicable_categories);
            if (count(array_intersect($cats, $allowedCats)) === 0) {
                throw new RuntimeException('This coupon is valid only for selected categories.');
            }
        }

        if (is_array($coupon->applicable_product_ids) && count($coupon->applicable_product_ids) > 0 && ! empty($context['product_ids'])) {
            $pids = array_map('intval', (array) $context['product_ids']);
            $allowedPids = array_map('intval', $coupon->applicable_product_ids);
            if (count(array_intersect($pids, $allowedPids)) === 0) {
                throw new RuntimeException('This coupon does not apply to items in your cart.');
            }
        }

        $discount = 0.0;
        $freeDelivery = (bool) $coupon->free_delivery;

        if ($coupon->discount_type === 'free_delivery' || $coupon->discount_type === 'free-delivery') {
            $freeDelivery = true;
        } elseif ($coupon->discount_type === 'percentage' || $coupon->discount_type === 'percent') {
            $discount = round($subtotal * ((float) $coupon->discount_value / 100), 2);
            if ($coupon->max_discount_amount !== null && (float) $coupon->max_discount_amount > 0) {
                $discount = min($discount, (float) $coupon->max_discount_amount);
            }
        } else {
            $discount = min($subtotal, (float) $coupon->discount_value);
        }

        return [
            'coupon' => $coupon,
            'discount_amount' => $discount,
            'free_delivery' => $freeDelivery,
        ];
    }

    public function resolveOrderByKey(mixed $key, bool $withTrashed = false): ?Order
    {
        $query = $withTrashed ? Order::withTrashed() : Order::query();

        if (is_numeric($key)) {
            $found = (clone $query)->find((int) $key);
            if ($found) {
                return $found;
            }
        }

        $strKey = trim((string) $key);
        if ($strKey === '') {
            return null;
        }

        return (clone $query)
            ->where('order_number', $strKey)
            ->orWhere('invoice_no', $strKey)
            ->first();
    }

    public function createOrder(array $payload, bool $trustClientPricing = false): Order
    {
        return DB::transaction(function () use ($payload, $trustClientPricing): Order {
            $phone = trim((string) ($payload['customer_phone'] ?? ''));
            $customer = Customer::firstOrCreate(
                ['phone' => $phone],
                [
                    'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                    'name' => (string) ($payload['customer_name'] ?? 'Customer'),
                    'email' => $payload['customer_email'] ?? null,
                    'address' => (string) ($payload['shipping_address'] ?? ''),
                    'district' => $payload['district'] ?? null,
                    'area' => $payload['area'] ?? null,
                ]
            );

            if ($customer->is_blacklisted) {
                throw new RuntimeException('Order cannot be placed for a restricted customer account.');
            }

            $subtotal = 0.0;
            $resolvedItems = [];
            $primaryDivision = (string) ($payload['division'] ?? 'Dress');
            $skipStockDeduction = (bool) ($payload['skip_stock_deduction'] ?? false);

            foreach ($payload['items'] as $item) {
                $product = ! empty($item['product_id'])
                    ? Product::lockForUpdate()->find((int) $item['product_id'])
                    : null;
                $qty = max(1, (int) ($item['quantity'] ?? $item['qty'] ?? 1));

                if ($product) {
                    if (! $skipStockDeduction && $product->stock_qty < $qty) {
                        throw new RuntimeException("Insufficient stock for {$product->name}.");
                    }
                    $catalogPrice = (float) ($product->discount_price > 0 ? $product->discount_price : $product->selling_price);
                    $unitPrice = ($trustClientPricing && isset($item['unit_price']))
                        ? max(0.0, (float) $item['unit_price'])
                        : $catalogPrice;

                    if (! $skipStockDeduction) {
                        $product->decrement('stock_qty', $qty);
                        StockMovement::create([
                            'product_id' => $product->id,
                            'type' => 'Order Sale',
                            'quantity_delta' => -$qty,
                            'balance_after' => (int) $product->fresh()->stock_qty,
                            'actor_name' => (string) ($payload['created_by'] ?? $payload['customer_name'] ?? 'Order'),
                            'notes' => 'Reserved for order ' . ($payload['order_number'] ?? ''),
                        ]);
                    }
                    $primaryDivision = $product->division ?: $primaryDivision;
                } else {
                    $unitPrice = max(0.0, (float) ($item['unit_price'] ?? $item['price'] ?? 0));
                }

                $lineTotal = round($unitPrice * $qty, 2);
                $subtotal += $lineTotal;

                $resolvedItems[] = [
                    'product_id' => $product?->id,
                    'product_name' => $product?->name ?? (string) ($item['product_name'] ?? $item['name'] ?? 'ALVINA Item'),
                    'sku' => $product?->sku ?? ($item['sku'] ?? null),
                    'size' => $item['size'] ?? null,
                    'image_url' => $item['image_url'] ?? $item['image'] ?? null,
                    'stitching' => $item['stitching'] ?? null,
                    'quantity' => $qty,
                    'unit_price' => $unitPrice,
                    'cost_price' => (float) ($item['cost_price'] ?? $product?->cost_price ?? 0),
                    'line_total' => $lineTotal,
                ];
            }

            $zone = (string) ($payload['delivery_zone'] ?? 'Inside Dhaka');
            $deliveryFee = isset($payload['delivery_fee']) && $trustClientPricing
                ? max(0.0, (float) $payload['delivery_fee'])
                : $this->deliveryFeeForZone($zone);

            $discount = $trustClientPricing ? max(0.0, (float) ($payload['discount'] ?? 0)) : 0.0;
            $couponCode = null;

            $appliedCoupon = null;
            $appliedCouponDiscount = 0.0;
            if (! empty($payload['coupon_code'])) {
                $eval = $this->evaluateCoupon((string) $payload['coupon_code'], $subtotal, $primaryDivision, [
                    'customer_phone' => $phone,
                    'is_logged_in_member' => ! empty($payload['is_logged_in_member']),
                    'product_ids' => array_values(array_filter(array_column($resolvedItems, 'product_id'))),
                    'categories' => [$primaryDivision],
                ]);
                if (! $trustClientPricing) {
                    $discount += $eval['discount_amount'];
                }
                if ($eval['free_delivery']) {
                    $deliveryFee = 0.0;
                }
                $appliedCoupon = $eval['coupon'];
                $appliedCouponDiscount = (float) $eval['discount_amount'];
                $couponCode = $appliedCoupon->code;
                $appliedCoupon->increment('used_count');
            }

            if (! $trustClientPricing) {
                $deliveryCfg = SystemSetting::where('key', 'delivery_settings')->value('value');
                if (is_array($deliveryCfg)) {
                    $threshold = ! empty($payload['is_logged_in_member'])
                        ? (float) ($deliveryCfg['memberFreeDeliveryMin'] ?? 0)
                        : (float) ($deliveryCfg['freeDeliveryThreshold'] ?? 0);
                    if ($threshold > 0 && $subtotal >= $threshold) {
                        $deliveryFee = 0.0;
                    }
                }
            }

            $loyaltyPointsRedeemed = 0;
            if (! empty($payload['redeem_points']) && $this->features->isEnabled('loyalty')) {
                $loyaltyRule = SystemSetting::where('key', 'loyalty_rule_config')->value('value') ?: CustomerCrmSerializer::defaultLoyaltyRules();
                $minRedeem = max(1, (int) ($loyaltyRule['minPointsToRedeem'] ?? 100));
                $redeemValuePerPt = max(0.1, (float) ($loyaltyRule['redeemValuePerPoint'] ?? 0.5));
                $maxPct = max(1, (float) ($loyaltyRule['maxRedeemPercentOfOrder'] ?? 25));

                $requested = max(0, (int) $payload['redeem_points']);
                $usable = min($requested, (int) $customer->loyalty_points);
                $maxDiscountCap = round($subtotal * ($maxPct / 100), 2);
                $maxPointsAllowedByCap = (int) floor($maxDiscountCap / $redeemValuePerPt);
                $effectivePoints = min($usable, $maxPointsAllowedByCap);

                if ($effectivePoints >= $minRedeem) {
                    $loyaltyPointsRedeemed = $effectivePoints;
                    $discount += round($effectivePoints * $redeemValuePerPt, 2);
                }
            }

            $total = max(0.0, round($subtotal + $deliveryFee - $discount, 2));
            $advancePaid = max(0.0, (float) ($payload['advance_paid'] ?? 0));
            $orderNumber = ! empty($payload['order_number'])
                ? (string) $payload['order_number']
                : ('ALV-' . now()->format('ymd') . '-' . strtoupper(Str::random(5)));

            if (Order::withTrashed()->where('order_number', $orderNumber)->exists()) {
                $orderNumber = 'ALV-' . now()->format('ymd') . '-' . strtoupper(Str::random(5));
            }

            $order = Order::create([
                'order_number' => $orderNumber,
                'invoice_no' => $payload['invoice_no'] ?? ('INV-' . substr($orderNumber, 4)),
                'store_id' => $payload['store_id'] ?? null,
                'customer_id' => $customer->id,
                'customer_name' => (string) ($payload['customer_name'] ?? $customer->name),
                'customer_phone' => $phone,
                'shipping_address' => (string) ($payload['shipping_address'] ?? ''),
                'delivery_zone' => $zone,
                'district' => $payload['district'] ?? null,
                'area' => $payload['area'] ?? null,
                'delivery_method' => (string) ($payload['delivery_method'] ?? ($zone === 'Inside Dhaka' ? 'Home Delivery' : 'Courier')),
                'division' => $primaryDivision,
                'source' => (string) ($payload['source'] ?? 'Website'),
                'channel_type' => (string) ($payload['channel_type'] ?? 'Website'),
                'status' => (string) ($payload['status'] ?? 'Pending'),
                'is_exchange' => (bool) ($payload['is_exchange'] ?? false),
                'exchange_parent_order_id' => $payload['exchange_parent_order_id'] ?? null,
                'payment_method' => (string) ($payload['payment_method'] ?? 'Cash on Delivery'),
                'payment_status' => $advancePaid >= $total && $total > 0 ? 'Paid' : ($advancePaid > 0 ? 'Partial' : 'Pending'),
                'verified_payment' => (bool) ($payload['verified_payment'] ?? false),
                'trx_id' => $payload['trx_id'] ?? null,
                'subtotal' => $subtotal,
                'delivery_fee' => $deliveryFee,
                'discount' => $discount,
                'coupon_code' => $couponCode,
                'total_amount' => $total,
                'advance_paid' => $advancePaid,
                'due_amount' => max(0.0, round($total - $advancePaid, 2)),
                'courier_name' => $payload['courier_service'] ?? $payload['courier_name'] ?? null,
                'courier_service' => $payload['courier_service'] ?? $payload['courier_name'] ?? null,
                'tracking_code' => $payload['tracking_code'] ?? null,
                'courier_consignment_id' => $payload['courier_consignment_id'] ?? null,
                'courier_status' => $payload['courier_status'] ?? null,
                'notes' => $payload['notes'] ?? null,
                'meta' => $payload['meta'] ?? [],
                'landing_page_id' => $payload['landing_page_id'] ?? null,
                'ab_variant' => $payload['ab_variant'] ?? null,
                'utm_source' => $payload['utm_source'] ?? null,
                'utm_campaign' => $payload['utm_campaign'] ?? null,
                'created_by' => $payload['created_by'] ?? ($payload['source'] ?? 'System'),
            ]);

            foreach ($resolvedItems as $line) {
                OrderItem::create(array_merge($line, ['order_id' => $order->id]));
            }

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => null,
                'to_status' => $order->status,
                'changed_by' => (string) ($payload['created_by'] ?? $payload['source'] ?? 'System'),
                'note' => 'Order created',
            ]);

            if ($appliedCoupon) {
                $hist = is_array($appliedCoupon->usage_history) ? $appliedCoupon->usage_history : [];
                $hist[] = [
                    'orderId' => $order->id,
                    'customerPhone' => $phone,
                    'discountApplied' => $appliedCouponDiscount,
                    'usedAt' => now()->toIso8601String(),
                ];
                $appliedCoupon->update(['usage_history' => array_slice($hist, -200)]);
            }

            if ($loyaltyPointsRedeemed > 0) {
                $customer->decrement('loyalty_points', $loyaltyPointsRedeemed);
                $customer->update(['loyalty_last_used_at' => now()]);
                LoyaltyLedger::create([
                    'customer_id' => $customer->id,
                    'points_delta' => -$loyaltyPointsRedeemed,
                    'balance_after' => (int) $customer->fresh()->loyalty_points,
                    'type' => 'Redeem',
                    'reference_type' => 'order',
                    'reference_id' => $order->id,
                    'description' => "Redeemed for order {$order->order_number}",
                    'created_by' => 'Checkout',
                ]);
            }

            $customer->increment('total_orders');
            $customer->update(['last_order_date' => now()]);

            $this->notifications->sendInApp(
                'New Order Received',
                "Order {$order->order_number} ({$order->division}) — ৳" . number_format((float) $order->total_amount, 0),
                'orders',
                'admin',
                null,
                ['order_id' => $order->id, 'order_number' => $order->order_number]
            );

            return $order->load(['items', 'statusHistories', 'shipment']);
        });
    }

    public function initiateExchange(Order $originalOrder, array $payload): OrderExchange
    {
        return DB::transaction(function () use ($originalOrder, $payload): OrderExchange {
            $origItems = $payload['returned_items'] ?? $originalOrder->items->map(fn (OrderItem $it) => [
                'productId' => $it->product_id,
                'sku' => $it->sku,
                'name' => $it->product_name,
                'size' => $it->size,
                'qty' => (int) $it->quantity,
                'price' => (float) $it->unit_price,
            ])->values()->all();

            $repItems = $payload['replacement_items'] ?? [];
            $originalTotal = (float) ($payload['original_total'] ?? $originalOrder->subtotal ?? $originalOrder->total_amount);
            $replacementTotal = (float) ($payload['replacement_total'] ?? collect($repItems)->sum(fn ($i) => ((float) ($i['price'] ?? 0)) * max(1, (int) ($i['qty'] ?? 1))));

            if ($replacementTotal > 0 && $replacementTotal < $originalTotal) {
                throw new RuntimeException('Replacement product total must be equal to or greater than the original product value.');
            }

            $exchange = OrderExchange::create([
                'exchange_code' => $payload['exchange_code'] ?? ('EXC-' . strtoupper(Str::random(7))),
                'store_id' => $originalOrder->store_id,
                'original_order_id' => $originalOrder->id,
                'replacement_order_id' => $payload['replacement_order_id'] ?? null,
                'exchange_count_number' => (int) ($payload['exchange_count_number'] ?? 1),
                'previous_exchange_id' => $payload['previous_exchange_id'] ?? null,
                'exchange_type' => $payload['exchange_type'] ?? 'size',
                'customer_id' => $originalOrder->customer_id,
                'reason' => (string) ($payload['reason'] ?? 'Customer Exchange'),
                'returned_items' => $origItems,
                'replacement_items' => $repItems,
                'consignments' => $payload['consignments'] ?? null,
                'original_total' => $originalTotal,
                'replacement_total' => $replacementTotal,
                'price_difference' => $replacementTotal - $originalTotal,
                'delivery_fee' => (float) ($payload['delivery_fee'] ?? 0),
                'delivery_fee_payer' => (string) ($payload['delivery_fee_payer'] ?? 'customer'),
                'delivery_man_id' => $payload['delivery_man_id'] ?? null,
                'delivery_man_name' => $payload['delivery_man_name'] ?? null,
                'status' => (string) ($payload['status'] ?? 'Requested'),
                'two_way_status' => (string) ($payload['two_way_status'] ?? 'Requested'),
                'delivery_status_locked' => true,
                'received_accepted' => false,
                'accepted_by' => $payload['accepted_by'] ?? null,
                'accepted_at' => ! empty($payload['accepted_by']) ? now() : null,
                'inspection_result' => 'Pending Inspection',
                'notes' => $payload['notes'] ?? null,
            ]);

            $originalOrder->update(['exchange_status' => 'Requested']);

            foreach ($origItems as $item) {
                ReturnedInspection::create([
                    'inspection_code' => 'INSP-' . strtoupper(Str::random(7)),
                    'order_exchange_id' => $exchange->id,
                    'exchange_number' => $exchange->exchange_code,
                    'order_id' => $originalOrder->id,
                    'order_number' => $originalOrder->order_number,
                    'product_id' => ! empty($item['productId']) ? (int) $item['productId'] : null,
                    'product_name' => (string) ($item['name'] ?? 'Returned Product'),
                    'sku' => (string) ($item['sku'] ?? 'N/A'),
                    'size' => $item['size'] ?? null,
                    'qty' => max(1, (int) ($item['qty'] ?? 1)),
                    'condition' => 'Pending Inspection',
                    'stock_reentered' => false,
                    'warehouse_name' => 'Exchange Quarantine',
                ]);
            }

            return $exchange->fresh(['originalOrder', 'customer']);
        });
    }

    public function transitionStatus(Order $order, string $newStatus, string $changedBy = 'Admin', ?string $note = null): Order
    {
        return DB::transaction(function () use ($order, $newStatus, $changedBy, $note): Order {
            $previous = $order->status;
            $order->update(['status' => $newStatus]);

            OrderStatusHistory::create([
                'order_id' => $order->id,
                'from_status' => $previous,
                'to_status' => $newStatus,
                'changed_by' => $changedBy,
                'note' => $note,
            ]);

            $restoringStatuses = ['Cancelled', 'Returned'];
            $isEnteringRestore = in_array($newStatus, $restoringStatuses, true) && ! in_array($previous, $restoringStatuses, true);

            if ($isEnteringRestore) {
                $alreadyRestocked = StockMovement::where('reference_type', Order::class)
                    ->where('reference_id', $order->id)
                    ->where('type', 'Order Cancel Restock')
                    ->exists();

                if (! $alreadyRestocked) {
                    foreach ($order->items as $item) {
                        if ($item->product_id) {
                            $product = Product::lockForUpdate()->find($item->product_id);
                            if ($product) {
                                $product->increment('stock_qty', $item->quantity);
                                StockMovement::create([
                                    'product_id' => $product->id,
                                    'type' => 'Order Cancel Restock',
                                    'quantity_delta' => $item->quantity,
                                    'balance_after' => (int) $product->fresh()->stock_qty,
                                    'reference_type' => Order::class,
                                    'reference_id' => $order->id,
                                    'actor_name' => $changedBy,
                                    'notes' => "Restocked {$newStatus} order {$order->order_number}",
                                ]);
                            }
                        }
                    }
                }
                if ($order->customer) {
                    $order->customer->increment('cancelled_count');
                }
                ReferralRecord::where('order_id', $order->id)
                    ->whereIn('status', ['Pending', 'Qualified'])
                    ->update(['status' => 'Cancelled', 'rejection_reason' => "Order {$newStatus}"]);
                AffiliateCommission::where('order_id', $order->id)
                    ->whereIn('status', ['Pending', 'Approved'])
                    ->update(['status' => 'Cancelled', 'cancellation_reason' => "Order {$newStatus}"]);
            } elseif ($newStatus === 'Delivered' && $previous !== 'Delivered' && $order->customer) {
                $order->customer->increment('delivered_count');
                $order->customer->increment('total_spent', (float) $order->total_amount);

                if ($this->features->isEnabled('loyalty')) {
                    $loyaltyRule = SystemSetting::where('key', 'loyalty_rule_config')->value('value') ?: CustomerCrmSerializer::defaultLoyaltyRules();
                    if (! empty($loyaltyRule['enabled'] ?? true)) {
                        $earnPerAmount = max(1.0, (float) ($loyaltyRule['earnPerAmount'] ?? 100));
                        $ptsPerUnit = max(1, (int) ($loyaltyRule['pointsPerUnit'] ?? 1));
                        $earned = (int) (floor((float) $order->subtotal / $earnPerAmount) * $ptsPerUnit);
                        if ($earned > 0) {
                            $order->customer->increment('loyalty_points', $earned);
                            $order->customer->increment('lifetime_points_earned', $earned);
                            LoyaltyLedger::create([
                                'customer_id' => $order->customer->id,
                                'points_delta' => $earned,
                                'balance_after' => (int) $order->customer->fresh()->loyalty_points,
                                'type' => 'Earn',
                                'reference_type' => 'order',
                                'reference_id' => $order->id,
                                'description' => "Earned from delivered order {$order->order_number}",
                                'created_by' => 'System',
                            ]);
                        }
                    }
                }

                // Mark pending referrals as Qualified on Delivered
                ReferralRecord::where('order_id', $order->id)
                    ->where('status', 'Pending')
                    ->update(['status' => 'Qualified', 'delivered_at' => now()]);

                // Advance affiliate commissions on Delivered
                $affConfig = SystemSetting::where('key', 'affiliate_config')->value('value') ?: CustomerCrmSerializer::defaultAffiliateConfig();
                $autoApproveAff = empty($affConfig['requireApproval']);
                $pendingComms = AffiliateCommission::where('order_id', $order->id)->where('status', 'Pending')->get();
                foreach ($pendingComms as $comm) {
                    if ($autoApproveAff) {
                        $comm->update(['status' => 'Approved', 'approved_at' => now()]);
                        if ($comm->affiliate_partner_id) {
                            $partner = AffiliatePartner::lockForUpdate()->find($comm->affiliate_partner_id);
                            if ($partner) {
                                $partner->increment('referred_orders_count');
                                $partner->increment('total_sales_generated', (float) $comm->order_amount);
                                $partner->increment('earnings_balance', (float) $comm->commission_amount);
                            }
                        }
                    }
                }
            }

            return $order->fresh(['items', 'statusHistories', 'shipment']);
        });
    }
}
