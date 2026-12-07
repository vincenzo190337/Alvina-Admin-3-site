<?php

namespace App\Services;

use App\Models\AffiliateCommission;
use App\Models\AffiliatePartner;
use App\Models\AffiliatePayout;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerGroup;
use App\Models\CustomerImport;
use App\Models\CustomerNote;
use App\Models\CustomerRiskLog;
use App\Models\CustomerSegment;
use App\Models\DiscountReference;
use App\Models\FlashSale;
use App\Models\GiftCard;
use App\Models\NewsletterSubscriber;
use App\Models\ReferralRecord;
use App\Models\ReferralReferrer;
use App\Models\SystemSetting;

class CustomerCrmSerializer
{
    public static function normalizePhone(?string $phone): string
    {
        $digits = preg_replace('/\D+/', '', (string) $phone) ?? '';
        if (str_starts_with($digits, '880') && strlen($digits) === 13) {
            return '0' . substr($digits, 3);
        }
        if (str_starts_with($digits, '1') && strlen($digits) === 10) {
            return '0' . $digits;
        }
        if (strlen($digits) > 11 && str_starts_with(substr($digits, -11), '01')) {
            return substr($digits, -11);
        }

        return $digits;
    }

    public static function resolveTierName(?string $tierId, int $points, float $totalSpent, array $tiers): string
    {
        if ($tierId) {
            foreach ($tiers as $tier) {
                if (($tier['id'] ?? null) === $tierId || strcasecmp((string) ($tier['name'] ?? ''), $tierId) === 0) {
                    $name = (string) ($tier['name'] ?? 'Silver');
                    if (in_array($name, ['Silver', 'Gold', 'Platinum', 'VIP'], true)) {
                        return $name;
                    }
                }
            }
        }

        if ($totalSpent >= 100000 || $points >= 2500) {
            return 'VIP';
        }
        if ($totalSpent >= 50000 || $points >= 1200) {
            return 'Platinum';
        }
        if ($totalSpent >= 20000 || $points >= 500) {
            return 'Gold';
        }

        return 'Silver';
    }

    public static function crmCustomerToFrontend(Customer $c): array
    {
        $status = $c->is_blacklisted
            ? 'Blocked'
            : ($c->status ?: ($c->archived_at ? 'Inactive' : ($c->total_orders > 1 ? 'Returning' : 'New')));

        return [
            'id' => $c->id,
            'customerCode' => $c->customer_code,
            'name' => $c->name,
            'phone' => $c->phone,
            'altPhone' => $c->alt_phone,
            'email' => $c->email,
            'profilePicture' => $c->avatar_url,
            'address' => $c->address ?: '',
            'district' => $c->district,
            'city' => $c->city,
            'area' => $c->area,
            'postalCode' => $c->postal_code,
            'customerType' => $c->customer_type ?: 'Regular',
            'preferredCategory' => $c->preferred_category,
            'totalOrders' => (int) $c->total_orders,
            'deliveredCount' => (int) $c->delivered_count,
            'cancelledCount' => (int) $c->cancelled_count,
            'returnedCount' => (int) ($c->returned_count ?? 0),
            'totalSpent' => round((float) $c->total_spent, 2),
            'fraudRiskScore' => $c->fraud_risk_score ?: ($c->risk_level === 'Critical' || $c->risk_level === 'High' ? 'High Risk / Fraud' : ($c->risk_level === 'Medium' ? 'Moderate' : 'Safe')),
            'riskLevel' => $c->risk_level ?: 'Low',
            'riskScore' => (int) ($c->risk_score ?? 0),
            'riskReviewedBy' => $c->risk_reviewed_by,
            'riskReviewedAt' => $c->risk_reviewed_at?->toIso8601String(),
            'riskReviewNote' => $c->risk_review_note,
            'tags' => is_array($c->tags) ? $c->tags : [],
            'groupIds' => is_array($c->group_ids) ? $c->group_ids : [],
            'status' => $status,
            'statusOverridden' => (bool) $c->status_overridden,
            'source' => $c->source ?: 'Website',
            'isBlacklisted' => (bool) $c->is_blacklisted,
            'archivedAt' => $c->archived_at?->toIso8601String(),
            'archivedBy' => $c->archived_by,
            'registeredAt' => ($c->registered_at ?? $c->created_at)?->toIso8601String(),
            'lastOrderDate' => $c->last_order_date?->toIso8601String(),
            'birthday' => $c->birthday,
            'notes' => $c->notes,
            'externalOrdersCount' => (int) ($c->external_orders_count ?? 0),
            'externalTotalSpent' => round((float) ($c->external_total_spent ?? 0), 2),
            'externalLastOrderDate' => $c->external_last_order_date,
            'externalNotes' => $c->external_notes,
            'importBatchId' => $c->import_batch_id,
            'createdAt' => $c->created_at?->toIso8601String(),
            'updatedAt' => $c->updated_at?->toIso8601String(),
        ];
    }

    public static function registeredWebCustomerToFrontend(Customer $c): array
    {
        $prefs = is_array($c->notification_preferences) ? $c->notification_preferences : [
            'website' => true,
            'whatsapp' => true,
            'sms' => true,
            'email' => true,
            'marketingConsent' => true,
        ];

        return [
            'id' => (string) $c->id,
            'name' => $c->name,
            'phone' => $c->phone,
            'email' => $c->email ?: '',
            'address' => $c->address ?: '',
            'district' => $c->district ?: '',
            'area' => $c->area ?: '',
            'avatarUrl' => $c->avatar_url,
            'birthday' => $c->birthday,
            'weddingAnniversary' => $c->wedding_anniversary,
            'savedAddresses' => is_array($c->saved_addresses) ? $c->saved_addresses : [],
            'wishlistProductIds' => is_array($c->wishlist_product_ids) ? array_values(array_map('intval', $c->wishlist_product_ids)) : [],
            'recentlyViewedProductIds' => is_array($c->recently_viewed_product_ids) ? array_values(array_map('intval', $c->recently_viewed_product_ids)) : [],
            'rewardPoints' => (int) $c->loyalty_points,
            'membershipTierId' => $c->membership_tier_id ?: 'tier-silver',
            'membershipExpiresAt' => $c->membership_expires_at?->toIso8601String(),
            'otpVerified' => $c->phone_verified_at !== null,
            'notificationPreferences' => $prefs,
            'storeId' => $c->store_id_ref,
            'createdAt' => ($c->registered_at ?? $c->created_at)?->toIso8601String() ?? now()->toIso8601String(),
            'lastLoginAt' => $c->last_login_at?->toIso8601String(),
            'lastActivityAt' => $c->last_activity_at?->toIso8601String(),
            'isVerified' => $c->phone_verified_at !== null,
            'isAffiliate' => (bool) $c->is_affiliate,
            'referralCode' => $c->referral_code,
        ];
    }

    public static function noteToFrontend(CustomerNote $n): array
    {
        return [
            'id' => $n->frontend_id ?: ('note-' . $n->id),
            'storeId' => $n->store_id,
            'customerId' => $n->customer_id,
            'customerCode' => $n->customer_code,
            'customerName' => $n->customer_name ?: ($n->customer?->name ?? 'Customer'),
            'phone' => $n->phone ?: ($n->customer?->phone ?? ''),
            'customerDetails' => $n->customer_details,
            'title' => $n->title,
            'noteType' => $n->note_type ?: 'Internal',
            'priority' => $n->priority ?: 'Normal',
            'source' => $n->source ?: 'Admin',
            'status' => $n->status ?: 'Open',
            'date' => $n->note_date ?: ($n->created_at?->toDateString() ?? now()->toDateString()),
            'followUpDate' => $n->follow_up_date,
            'followUpStaff' => $n->follow_up_staff,
            'assignedTo' => $n->assigned_to,
            'resolvedAt' => $n->resolved_at?->toIso8601String(),
            'resolvedBy' => $n->resolved_by,
            'invoiceId' => $n->invoice_id,
            'tags' => is_array($n->tags) ? $n->tags : [],
            'note' => $n->note,
            'isPinned' => (bool) $n->is_pinned,
            'internalComments' => is_array($n->internal_comments) ? $n->internal_comments : [],
            'createdBy' => $n->created_by ?: ($n->author_name ?: 'Admin'),
            'createdAt' => $n->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function groupToFrontend(CustomerGroup $g): array
    {
        return [
            'id' => $g->frontend_id,
            'storeId' => $g->store_id,
            'name' => $g->name,
            'description' => $g->description,
            'discountPercent' => (float) $g->discount_percent,
            'color' => $g->color,
            'icon' => $g->icon,
            'status' => $g->status ?: 'Active',
            'createdBy' => $g->created_by,
            'memberPhones' => is_array($g->member_phones) ? $g->member_phones : [],
            'createdAt' => $g->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function segmentToFrontend(CustomerSegment $s): array
    {
        return [
            'id' => $s->frontend_id ?: ('seg-' . $s->id),
            'storeId' => $s->store_id,
            'name' => $s->name,
            'description' => $s->description,
            'segmentType' => $s->segment_type ?: 'Dynamic',
            'color' => $s->color,
            'icon' => $s->icon,
            'status' => $s->status ?: ($s->is_active ? 'Active' : 'Inactive'),
            'manualMemberPhones' => is_array($s->manual_member_phones) ? $s->manual_member_phones : [],
            'logic' => $s->logic ?: 'AND',
            'matchMode' => $s->match_mode ?: 'ALL',
            'conditions' => is_array($s->conditions) ? $s->conditions : (is_array($s->rules) ? $s->rules : []),
            'conditionGroups' => is_array($s->condition_groups) ? $s->condition_groups : [],
            'includeImportedExternal' => (bool) $s->include_imported_external,
            'isPreset' => (bool) $s->is_preset,
            'createdAt' => $s->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $s->updated_at?->toIso8601String(),
            'createdBy' => $s->created_by,
        ];
    }

    public static function importBatchToFrontend(CustomerImport $b): array
    {
        return [
            'id' => $b->frontend_id,
            'importCode' => $b->import_code,
            'importType' => $b->import_type,
            'fileName' => $b->file_name,
            'fileType' => $b->file_type,
            'importedBy' => $b->imported_by ?: 'Admin',
            'importedAt' => ($b->imported_at ?? $b->created_at)?->toIso8601String() ?? now()->toIso8601String(),
            'conflictMode' => $b->conflict_mode,
            'totalRows' => (int) $b->total_rows,
            'createdCount' => (int) $b->created_count,
            'updatedCount' => (int) $b->updated_count,
            'skippedCount' => (int) $b->skipped_count,
            'failedCount' => (int) $b->failed_count,
            'status' => $b->status,
            'errors' => is_array($b->errors) ? $b->errors : [],
            'importedCustomerCodes' => is_array($b->imported_customer_codes) ? $b->imported_customer_codes : [],
            'columnMapping' => is_array($b->column_mapping) ? $b->column_mapping : [],
            'summaryNote' => $b->summary_note,
        ];
    }

    public static function riskLogToFrontend(CustomerRiskLog $l): array
    {
        return [
            'id' => $l->frontend_id,
            'customerPhone' => $l->customer_phone,
            'customerName' => $l->customer_name,
            'previousLevel' => $l->previous_level,
            'newLevel' => $l->new_level,
            'previousRisk' => $l->previous_level,
            'newRisk' => $l->new_level,
            'action' => $l->action,
            'reason' => $l->reason ?: '',
            'reviewedBy' => $l->reviewed_by ?: 'Admin',
            'reviewedAt' => ($l->reviewed_at ?? $l->created_at)?->toIso8601String() ?? now()->toIso8601String(),
            'performedBy' => $l->reviewed_by ?: 'Admin',
            'timestamp' => ($l->reviewed_at ?? $l->created_at)?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function discountReferenceToFrontend(DiscountReference $d): array
    {
        return [
            'id' => $d->frontend_id,
            'storeId' => $d->store_id,
            'title' => $d->title,
            'referenceCode' => $d->reference_code,
            'referenceName' => $d->reference_name,
            'discountType' => $d->discount_type,
            'discountValue' => (float) $d->discount_value,
            'validFrom' => $d->valid_from ?: '',
            'validTo' => $d->valid_to ?: '',
            'note' => $d->note,
            'status' => $d->status,
            'createdAt' => $d->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function couponToFrontend(Coupon $c): array
    {
        return [
            'id' => $c->id,
            'code' => $c->code,
            'title' => $c->title,
            'description' => $c->description,
            'division' => $c->division ?: 'All',
            'discountType' => $c->discount_type ?: 'percentage',
            'discountValue' => round((float) $c->discount_value, 2),
            'maxDiscountAmount' => $c->max_discount_amount !== null ? round((float) $c->max_discount_amount, 2) : null,
            'freeDelivery' => (bool) ($c->free_delivery || $c->discount_type === 'free_delivery'),
            'scope' => $c->scope ?: 'all',
            'applicableProductIds' => is_array($c->applicable_product_ids) ? array_values(array_map('intval', $c->applicable_product_ids)) : [],
            'applicableCategories' => is_array($c->applicable_categories) ? $c->applicable_categories : [],
            'allowedCustomerPhones' => is_array($c->allowed_customer_phones) ? $c->allowed_customer_phones : [],
            'allowedMembershipTiers' => is_array($c->allowed_membership_tiers) ? $c->allowed_membership_tiers : [],
            'customerGroupIds' => is_array($c->customer_group_ids) ? $c->customer_group_ids : [],
            'allowedSegmentIds' => is_array($c->allowed_segment_ids) ? $c->allowed_segment_ids : [],
            'minOrderValue' => round((float) $c->min_order_value, 2),
            'maxOrderAmount' => $c->max_order_amount !== null ? round((float) $c->max_order_amount, 2) : null,
            'maxUsageLimit' => (int) ($c->usage_limit ?? 1000),
            'perCustomerLimit' => $c->per_customer_limit !== null ? (int) $c->per_customer_limit : null,
            'usedCount' => (int) $c->used_count,
            'startDate' => $c->starts_at?->toDateString(),
            'expiryDate' => $c->expires_at?->toDateString() ?? now()->addMonths(3)->toDateString(),
            'scheduledAt' => $c->scheduled_at?->toIso8601String(),
            'isDraft' => (bool) $c->is_draft,
            'status' => $c->status ?: 'Active',
            'usageHistory' => is_array($c->usage_history) ? $c->usage_history : [],
        ];
    }

    public static function flashSaleToFrontend(FlashSale $f): array
    {
        return [
            'id' => $f->id,
            'title' => $f->title,
            'discountPercent' => round((float) $f->discount_percent, 2),
            'startTime' => $f->start_time,
            'endTime' => $f->end_time,
            'applicableCategory' => $f->applicable_category ?: 'All',
            'status' => $f->status ?: 'Upcoming',
        ];
    }

    public static function giftCardToFrontend(GiftCard $g): array
    {
        return [
            'id' => $g->id,
            'code' => $g->code,
            'customerName' => $g->customer_name,
            'customerPhone' => $g->customer_phone,
            'balance' => round((float) $g->balance, 2),
            'originalAmount' => round((float) $g->original_amount, 2),
            'issuedDate' => $g->issued_date,
            'expiryDate' => $g->expiry_date,
            'status' => $g->status ?: 'Active',
        ];
    }

    public static function loyaltyAccountToFrontend(Customer $c, array $tiers): array
    {
        return [
            'id' => $c->id,
            'customerName' => $c->name,
            'customerPhone' => $c->phone,
            'points' => (int) $c->loyalty_points,
            'tier' => self::resolveTierName($c->membership_tier_id, (int) $c->loyalty_points, (float) $c->total_spent, $tiers),
            'lifetimeEarned' => (int) max((int) $c->lifetime_points_earned, (int) $c->loyalty_points),
            'lastUsedDate' => $c->loyalty_last_used_at?->toDateString(),
        ];
    }

    public static function affiliateToFrontend(AffiliatePartner $a): array
    {
        return [
            'id' => $a->id,
            'name' => $a->name,
            'phone' => $a->phone,
            'affiliateCode' => $a->affiliate_code,
            'commissionRate' => round((float) $a->commission_rate, 2),
            'referredOrdersCount' => (int) $a->referred_orders_count,
            'totalSalesGenerated' => round((float) $a->total_sales_generated, 2),
            'earningsBalance' => round((float) $a->earnings_balance, 2),
            'paidEarnings' => round((float) $a->paid_earnings, 2),
            'status' => $a->status ?: 'Active',
        ];
    }

    public static function affiliateCommissionToFrontend(AffiliateCommission $c): array
    {
        return [
            'id' => $c->frontend_id,
            'affiliateCode' => $c->affiliate_code,
            'affiliateCustomerId' => $c->affiliate_customer_id ?: (string) ($c->partner?->customer_id ?? ''),
            'affiliateName' => $c->affiliate_name,
            'affiliatePhone' => $c->affiliate_phone,
            'orderId' => (int) ($c->order_id ?? 0),
            'orderNumber' => $c->order_number,
            'orderAmount' => round((float) $c->order_amount, 2),
            'commissionAmount' => round((float) $c->commission_amount, 2),
            'status' => $c->status ?: 'Pending',
            'createdAt' => $c->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'approvedAt' => $c->approved_at?->toIso8601String(),
            'paidAt' => $c->paid_at?->toIso8601String(),
            'cancellationReason' => $c->cancellation_reason,
        ];
    }

    public static function affiliatePayoutToFrontend(AffiliatePayout $p): array
    {
        return [
            'id' => $p->frontend_id,
            'affiliatePhone' => $p->affiliate_phone,
            'affiliateName' => $p->affiliate_name,
            'amount' => round((float) $p->amount, 2),
            'method' => $p->method ?: 'bKash',
            'referenceId' => $p->reference_id,
            'paidAt' => ($p->paid_at ?? $p->created_at)?->toIso8601String() ?? now()->toIso8601String(),
            'paidBy' => $p->paid_by ?: 'Admin',
        ];
    }

    public static function referrerToFrontend(ReferralReferrer $r): array
    {
        return [
            'id' => $r->frontend_id,
            'referrerName' => $r->referrer_name,
            'referrerPhone' => $r->referrer_phone,
            'referralCode' => $r->referral_code,
            'referralLink' => $r->referral_link,
            'totalClicks' => (int) $r->total_clicks,
            'successfulReferrals' => (int) $r->successful_referrals,
            'pendingReferrals' => (int) $r->pending_referrals,
            'rejectedReferrals' => (int) $r->rejected_referrals,
            'totalDiscountEarned' => round((float) $r->total_discount_earned, 2),
            'totalDiscountUsed' => round((float) $r->total_discount_used, 2),
            'availableDiscount' => round((float) $r->available_discount, 2),
            'status' => $r->status ?: 'Active',
            'usageLimit' => $r->usage_limit,
            'expiryDate' => $r->expiry_date,
            'rewardPercent' => round((float) $r->reward_percent, 2),
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function referralRewardToFrontend(ReferralRecord $r): array
    {
        return [
            'id' => $r->frontend_id ?: ('ref-rwd-' . $r->id),
            'referralCode' => $r->referral_code,
            'referrerName' => $r->referrer_name ?: ($r->referrer?->name ?? 'Referrer'),
            'referrerPhone' => $r->referrer_phone ?: ($r->referrer?->phone ?? ''),
            'referredCustomerName' => $r->referred_customer_name ?: ($r->referred?->name ?? 'Customer'),
            'referredCustomerPhone' => $r->referred_customer_phone ?: ($r->referred?->phone ?? ''),
            'orderId' => (int) ($r->order_id ?? 0),
            'orderAmount' => round((float) $r->order_amount, 2),
            'discountAmount' => round((float) $r->commission_amount, 2),
            'status' => $r->status ?: 'Pending',
            'rejectionReason' => $r->rejection_reason,
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'deliveredAt' => $r->delivered_at?->toIso8601String(),
            'rewardedAt' => ($r->rewarded_at ?? $r->credited_at)?->toIso8601String(),
        ];
    }

    public static function newsletterToFrontend(NewsletterSubscriber $n): array
    {
        return [
            'id' => $n->frontend_id ?: ('sub-' . $n->id),
            'storeId' => $n->store_id,
            'email' => $n->email,
            'name' => $n->name,
            'source' => $n->source === 'landing' ? 'landing' : 'website',
            'slug' => $n->slug,
            'subscribedAt' => ($n->subscribed_at ?? $n->created_at)?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function defaultMembershipTiers(): array
    {
        return [
            [
                'id' => 'tier-silver',
                'name' => 'Silver',
                'badgeColor' => '#94A3B8',
                'minSpend' => 0,
                'minOrders' => 0,
                'skincareDiscountPercent' => 0,
                'dressDiscountPercent' => 0,
                'freeDeliveryEnabled' => false,
                'freeDeliveryThreshold' => 3500,
                'earlyAccessHours' => 0,
                'birthdayDiscountPercent' => 5,
                'anniversaryDiscountPercent' => 5,
                'pointsMultiplier' => 1,
                'expiryDays' => 365,
                'benefits' => ['1 point per ৳100 spent', 'Birthday 5% voucher'],
                'memberOnlyOffersEnabled' => true,
                'status' => 'Active',
            ],
            [
                'id' => 'tier-gold',
                'name' => 'Gold',
                'badgeColor' => '#D4AF37',
                'minSpend' => 20000,
                'minOrders' => 3,
                'skincareDiscountPercent' => 5,
                'dressDiscountPercent' => 5,
                'freeDeliveryEnabled' => true,
                'freeDeliveryThreshold' => 2500,
                'earlyAccessHours' => 12,
                'birthdayDiscountPercent' => 10,
                'anniversaryDiscountPercent' => 10,
                'pointsMultiplier' => 1.5,
                'expiryDays' => 365,
                'benefits' => ['1.5x Loyalty Points', '5% Tier Discount', '12h Early Collection Access'],
                'memberOnlyOffersEnabled' => true,
                'status' => 'Active',
            ],
            [
                'id' => 'tier-platinum',
                'name' => 'Platinum',
                'badgeColor' => '#6366F1',
                'minSpend' => 50000,
                'minOrders' => 8,
                'skincareDiscountPercent' => 8,
                'dressDiscountPercent' => 8,
                'freeDeliveryEnabled' => true,
                'freeDeliveryThreshold' => 1500,
                'earlyAccessHours' => 24,
                'birthdayDiscountPercent' => 15,
                'anniversaryDiscountPercent' => 15,
                'pointsMultiplier' => 2,
                'expiryDays' => 365,
                'benefits' => ['2x Loyalty Points', '8% Tier Discount', 'Priority Dispatch'],
                'memberOnlyOffersEnabled' => true,
                'status' => 'Active',
            ],
            [
                'id' => 'tier-vip',
                'name' => 'VIP',
                'badgeColor' => '#BE185D',
                'minSpend' => 100000,
                'minOrders' => 15,
                'skincareDiscountPercent' => 12,
                'dressDiscountPercent' => 12,
                'freeDeliveryEnabled' => true,
                'freeDeliveryThreshold' => 0,
                'earlyAccessHours' => 48,
                'birthdayDiscountPercent' => 20,
                'anniversaryDiscountPercent' => 20,
                'pointsMultiplier' => 3,
                'expiryDays' => 365,
                'benefits' => ['3x Loyalty Points', 'Always Free Delivery', 'VIP Concierge'],
                'memberOnlyOffersEnabled' => true,
                'status' => 'Active',
            ],
        ];
    }

    public static function defaultLoyaltyRules(): array
    {
        return [
            'enabled' => true,
            'earnPerAmount' => 100,
            'pointsPerUnit' => 1,
            'redeemValuePerPoint' => 0.5,
            'minPointsToRedeem' => 100,
            'maxRedeemPercentOfOrder' => 25,
            'pointsExpiryDays' => 365,
        ];
    }

    public static function defaultAffiliateConfig(): array
    {
        return [
            'enabled' => true,
            'commissionType' => 'percentage',
            'commissionValue' => 8,
            'minOrderAmount' => 1000,
            'requireApproval' => true,
            'eligibleDivision' => 'All',
            'eligibleCategories' => [],
            'eligibleProductIds' => [],
        ];
    }

    public static function defaultReferralConfig(): array
    {
        return [
            'isEnabled' => true,
            'discountPercentage' => 5,
            'minimumOrderAmount' => 1000,
            'maximumDiscountAmount' => 1000,
            'eligibleCategories' => ['All'],
            'rewardAfterDelivery' => true,
            'allowCouponCombination' => false,
            'referrerRewardEnabled' => true,
            'referredCustomerRewardEnabled' => true,
            'usageLimitPerCustomer' => 10,
        ];
    }

    public static function defaultRiskConfig(): array
    {
        return [
            'minOrdersForAutoFlag' => 2,
            'highRiskReturnRatePercent' => 40,
            'mediumRiskReturnRatePercent' => 20,
            'criticalRiskReturnRatePercent' => 60,
            'flagMultipleFailedDeliveriesCount' => 2,
            'flagDuplicatePhoneDiffNamesCount' => 2,
            'flagHighCodCancellationThreshold' => 5000,
            'autoAdvanceFeeOnHighRisk' => true,
            'mediumRiskCancellations' => 2,
            'highRiskCancellations' => 4,
            'criticalRiskCancellations' => 6,
            'highRiskFailedDeliveryRate' => 35,
            'mediumRiskFailedDeliveryRate' => 18,
            'repeatReturnThreshold' => 3,
            'flagSharedPhoneConflicts' => true,
            'requireReasonForBlock' => true,
            'customRules' => [],
        ];
    }

    public static function defaultStatusRules(): array
    {
        return [
            'newWithinDays' => 30,
            'returningMinOrders' => 2,
            'returningMinDeliveredOrders' => 2,
            'autoAssignReturning' => true,
            'vipMinSpent' => 25000,
            'vipMinTotalSpend' => 25000,
            'vipMinOrders' => 5,
            'vipMinDeliveredOrders' => 5,
            'autoUpgradeVip' => true,
            'autoAssignVip' => true,
            'inactiveAfterDays' => 90,
        ];
    }

    public static function fullBootstrapPayload(): array
    {
        $settings = SystemSetting::whereIn('key', [
            'membership_tiers',
            'loyalty_rule_config',
            'affiliate_config',
            'referral_campaign_config',
            'customer_risk_config',
            'customer_status_rules',
        ])->pluck('value', 'key');

        $tiers = is_array($settings['membership_tiers'] ?? null) && count($settings['membership_tiers']) > 0
            ? array_values($settings['membership_tiers'])
            : self::defaultMembershipTiers();

        $customers = Customer::orderByDesc('id')->take(1000)->get();

        return [
            'customers' => $customers->map(fn (Customer $c) => self::crmCustomerToFrontend($c))->values(),
            'registeredCustomers' => $customers
                ->filter(fn (Customer $c) => $c->is_registered || ! empty($c->password_hash))
                ->map(fn (Customer $c) => self::registeredWebCustomerToFrontend($c))
                ->values(),
            'customerNotes' => CustomerNote::with('customer')->latest()->take(500)->get()
                ->map(fn (CustomerNote $n) => self::noteToFrontend($n))->values(),
            'customerGroups' => CustomerGroup::orderBy('id')->get()
                ->map(fn (CustomerGroup $g) => self::groupToFrontend($g))->values(),
            'customerSegments' => CustomerSegment::orderBy('id')->get()
                ->map(fn (CustomerSegment $s) => self::segmentToFrontend($s))->values(),
            'customerImports' => CustomerImport::latest()->take(100)->get()
                ->map(fn (CustomerImport $b) => self::importBatchToFrontend($b))->values(),
            'customerRiskLogs' => CustomerRiskLog::latest('reviewed_at')->take(300)->get()
                ->map(fn (CustomerRiskLog $l) => self::riskLogToFrontend($l))->values(),
            'customerRiskConfig' => is_array($settings['customer_risk_config'] ?? null)
                ? $settings['customer_risk_config']
                : self::defaultRiskConfig(),
            'customerStatusRules' => is_array($settings['customer_status_rules'] ?? null)
                ? $settings['customer_status_rules']
                : self::defaultStatusRules(),
            'discountReferences' => DiscountReference::latest()->get()
                ->map(fn (DiscountReference $d) => self::discountReferenceToFrontend($d))->values(),
            'coupons' => Coupon::orderByDesc('id')->get()
                ->map(fn (Coupon $c) => self::couponToFrontend($c))->values(),
            'flashSales' => FlashSale::orderByDesc('id')->get()
                ->map(fn (FlashSale $f) => self::flashSaleToFrontend($f))->values(),
            'giftCards' => GiftCard::orderByDesc('id')->get()
                ->map(fn (GiftCard $g) => self::giftCardToFrontend($g))->values(),
            'loyalty' => $customers
                ->filter(fn (Customer $c) => (int) $c->loyalty_points > 0 || (int) $c->lifetime_points_earned > 0 || $c->loyalty_last_used_at !== null)
                ->map(fn (Customer $c) => self::loyaltyAccountToFrontend($c, $tiers))
                ->values(),
            'loyaltyRules' => is_array($settings['loyalty_rule_config'] ?? null)
                ? $settings['loyalty_rule_config']
                : self::defaultLoyaltyRules(),
            'membershipTiers' => $tiers,
            'affiliates' => AffiliatePartner::orderByDesc('id')->get()
                ->map(fn (AffiliatePartner $a) => self::affiliateToFrontend($a))->values(),
            'affiliateConfig' => is_array($settings['affiliate_config'] ?? null)
                ? $settings['affiliate_config']
                : self::defaultAffiliateConfig(),
            'affiliateCommissions' => AffiliateCommission::with('partner')->latest()->take(500)->get()
                ->map(fn (AffiliateCommission $c) => self::affiliateCommissionToFrontend($c))->values(),
            'affiliatePayouts' => AffiliatePayout::latest('paid_at')->take(250)->get()
                ->map(fn (AffiliatePayout $p) => self::affiliatePayoutToFrontend($p))->values(),
            'referrers' => ReferralReferrer::orderByDesc('id')->get()
                ->map(fn (ReferralReferrer $r) => self::referrerToFrontend($r))->values(),
            'referralRewards' => ReferralRecord::with(['referrer', 'referred'])->latest()->take(500)->get()
                ->map(fn (ReferralRecord $r) => self::referralRewardToFrontend($r))->values(),
            'referralConfig' => is_array($settings['referral_campaign_config'] ?? null)
                ? $settings['referral_campaign_config']
                : self::defaultReferralConfig(),
            'newsletterSubscribers' => NewsletterSubscriber::latest()->take(500)->get()
                ->map(fn (NewsletterSubscriber $n) => self::newsletterToFrontend($n))->values(),
        ];
    }
}
