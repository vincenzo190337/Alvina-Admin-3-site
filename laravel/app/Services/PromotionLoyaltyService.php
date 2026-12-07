<?php

namespace App\Services;

use App\Models\AffiliateCommission;
use App\Models\AffiliatePartner;
use App\Models\AffiliatePayout;
use App\Models\BankMfsAccount;
use App\Models\BlockList;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerGroup;
use App\Models\CustomerImport;
use App\Models\CustomerNote;
use App\Models\CustomerRiskLog;
use App\Models\CustomerSegment;
use App\Models\DiscountReference;
use App\Models\FinancialTransaction;
use App\Models\FlashSale;
use App\Models\GiftCard;
use App\Models\LoyaltyLedger;
use App\Models\Order;
use App\Models\ReferralRecord;
use App\Models\ReferralReferrer;
use App\Models\SystemSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class PromotionLoyaltyService
{
    public function __construct(
        private readonly OtpService $otp
    ) {
    }

    public function syncCustomers(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $this->upsertCustomer($item, $actor);
            }

            return Customer::orderByDesc('id')->take(1000)->get()
                ->map(fn (Customer $c) => CustomerCrmSerializer::crmCustomerToFrontend($c))
                ->values()
                ->all();
        });
    }

    public function upsertCustomer(array $data, string $actor = 'Admin'): Customer
    {
        $rawPhone = (string) ($data['phone'] ?? '');
        $phone = CustomerCrmSerializer::normalizePhone($rawPhone);
        if ($phone === '') {
            throw new RuntimeException('Customer phone number is required.');
        }

        $customer = null;
        if (! empty($data['id']) && is_numeric($data['id'])) {
            $customer = Customer::find((int) $data['id']);
        }
        if (! $customer) {
            $customer = Customer::where('phone', $phone)->first();
        }

        $isBlacklisted = (bool) ($data['isBlacklisted'] ?? $data['is_blacklisted'] ?? $customer?->is_blacklisted ?? false);
        $attrs = [
            'customer_code' => $data['customerCode'] ?? $customer?->customer_code ?: ('CUS-' . strtoupper(Str::random(6))),
            'name' => trim((string) ($data['name'] ?? $customer?->name ?: 'Customer')),
            'phone' => $phone,
            'alt_phone' => $data['altPhone'] ?? $customer?->alt_phone,
            'email' => $data['email'] ?? $customer?->email,
            'avatar_url' => $data['profilePicture'] ?? $data['avatarUrl'] ?? $customer?->avatar_url,
            'address' => (string) ($data['address'] ?? $customer?->address ?? ''),
            'district' => $data['district'] ?? $customer?->district,
            'city' => $data['city'] ?? $customer?->city,
            'area' => $data['area'] ?? $customer?->area,
            'postal_code' => $data['postalCode'] ?? $customer?->postal_code,
            'customer_type' => $data['customerType'] ?? $customer?->customer_type ?: 'Regular',
            'preferred_category' => $data['preferredCategory'] ?? $customer?->preferred_category,
            'risk_level' => $data['riskLevel'] ?? $customer?->risk_level ?: 'Low',
            'fraud_risk_score' => $data['fraudRiskScore'] ?? $customer?->fraud_risk_score ?: 'Safe',
            'risk_score' => (int) ($data['riskScore'] ?? $customer?->risk_score ?? 0),
            'risk_reviewed_by' => $data['riskReviewedBy'] ?? $customer?->risk_reviewed_by,
            'risk_reviewed_at' => ! empty($data['riskReviewedAt']) ? Carbon::parse((string) $data['riskReviewedAt']) : $customer?->risk_reviewed_at,
            'risk_review_note' => $data['riskReviewNote'] ?? $customer?->risk_review_note,
            'tags' => is_array($data['tags'] ?? null) ? array_values($data['tags']) : ($customer?->tags ?? []),
            'group_ids' => is_array($data['groupIds'] ?? null) ? array_values($data['groupIds']) : ($customer?->group_ids ?? []),
            'status' => $isBlacklisted ? 'Blocked' : ($data['status'] ?? $customer?->status ?: 'Active'),
            'status_overridden' => (bool) ($data['statusOverridden'] ?? $customer?->status_overridden ?? false),
            'source' => $data['source'] ?? $customer?->source ?: 'Manual',
            'is_blacklisted' => $isBlacklisted,
            'archived_at' => array_key_exists('archivedAt', $data)
                ? (! empty($data['archivedAt']) ? Carbon::parse((string) $data['archivedAt']) : null)
                : $customer?->archived_at,
            'archived_by' => $data['archivedBy'] ?? $customer?->archived_by,
            'registered_at' => ! empty($data['registeredAt']) ? Carbon::parse((string) $data['registeredAt']) : ($customer?->registered_at ?? now()),
            'last_order_date' => ! empty($data['lastOrderDate']) ? Carbon::parse((string) $data['lastOrderDate']) : $customer?->last_order_date,
            'birthday' => $data['birthday'] ?? $customer?->birthday,
            'notes' => $data['notes'] ?? $customer?->notes,
            'referral_code' => $customer?->referral_code ?: strtoupper(Str::random(8)),
            'external_orders_count' => (int) ($data['externalOrdersCount'] ?? $customer?->external_orders_count ?? 0),
            'external_total_spent' => (float) ($data['externalTotalSpent'] ?? $customer?->external_total_spent ?? 0),
            'external_last_order_date' => $data['externalLastOrderDate'] ?? $customer?->external_last_order_date,
            'external_notes' => $data['externalNotes'] ?? $customer?->external_notes,
            'import_batch_id' => $data['importBatchId'] ?? $customer?->import_batch_id,
        ];

        if ($customer) {
            $customer->update($attrs);
        } else {
            $customer = Customer::create($attrs);
        }

        if (array_key_exists('isBlacklisted', $data) || array_key_exists('is_blacklisted', $data)) {
            BlockList::updateOrCreate(
                ['type' => 'phone', 'value' => $phone],
                [
                    'is_active' => $isBlacklisted,
                    'reason' => $data['riskReviewNote'] ?? ($isBlacklisted ? 'Blocked by CRM' : 'Unblocked by CRM'),
                    'blocked_by' => $actor,
                ]
            );
        }

        return $customer->fresh();
    }

    public function importCustomersBatch(array $rows, array $meta, string $actor = 'Admin'): array
    {
        $conflictMode = (string) ($meta['conflictMode'] ?? 'update_existing');
        $importType = (string) ($meta['importType'] ?? 'New & Update');
        $fileName = (string) ($meta['fileName'] ?? 'customers-import.csv');
        $fileType = in_array($meta['fileType'] ?? 'csv', ['csv', 'xlsx'], true) ? (string) $meta['fileType'] : 'csv';
        $batchId = (string) ($meta['id'] ?? ('imp-' . strtolower(Str::random(10))));

        return DB::transaction(function () use ($rows, $meta, $conflictMode, $importType, $fileName, $fileType, $batchId, $actor): array {
            $created = 0;
            $updated = 0;
            $skipped = 0;
            $failed = 0;
            $errors = [];
            $codes = [];

            foreach ($rows as $idx => $row) {
                if (! is_array($row)) {
                    $failed++;
                    continue;
                }
                $name = trim((string) ($row['name'] ?? ''));
                $phone = CustomerCrmSerializer::normalizePhone((string) ($row['phone'] ?? ''));
                if ($name === '' || ! preg_match('/^01[3-9]\d{8}$/', $phone)) {
                    $failed++;
                    $errors[] = ['rowIndex' => $idx + 1, 'phone' => $phone, 'reason' => 'Invalid name or 11-digit BD mobile number'];
                    continue;
                }

                $existing = Customer::where('phone', $phone)->first();
                if ($existing && in_array($conflictMode, ['create_only', 'skip_duplicates'], true)) {
                    $skipped++;
                    continue;
                }
                if (! $existing && $importType === 'Update Existing') {
                    $skipped++;
                    continue;
                }

                $isExternal = $importType === 'External History';
                $extOrders = (int) ($row['externalOrdersCount'] ?? $row['totalOrders'] ?? 0);
                $extSpent = (float) ($row['externalTotalSpent'] ?? $row['totalSpent'] ?? 0);

                if ($existing) {
                    $existing->update([
                        'name' => $name,
                        'email' => $row['email'] ?? $existing->email,
                        'address' => $row['address'] ?? $existing->address,
                        'district' => $row['district'] ?? $existing->district,
                        'area' => $row['area'] ?? $existing->area,
                        'city' => $row['city'] ?? $existing->city,
                        'notes' => $row['notes'] ?? $existing->notes,
                        'import_batch_id' => $batchId,
                        'external_orders_count' => $isExternal ? max($existing->external_orders_count, $extOrders) : $existing->external_orders_count,
                        'external_total_spent' => $isExternal ? max((float) $existing->external_total_spent, $extSpent) : $existing->external_total_spent,
                        'external_last_order_date' => $row['externalLastOrderDate'] ?? $existing->external_last_order_date,
                        'external_notes' => $row['externalNotes'] ?? $existing->external_notes,
                    ]);
                    $codes[] = $existing->customer_code;
                    $updated++;
                } else {
                    $code = 'CUS-' . strtoupper(Str::random(6));
                    $c = Customer::create([
                        'customer_code' => $code,
                        'name' => $name,
                        'phone' => $phone,
                        'email' => $row['email'] ?? null,
                        'address' => (string) ($row['address'] ?? ''),
                        'district' => $row['district'] ?? null,
                        'area' => $row['area'] ?? null,
                        'city' => $row['city'] ?? null,
                        'status' => 'Active',
                        'source' => 'Imported',
                        'notes' => $row['notes'] ?? null,
                        'referral_code' => strtoupper(Str::random(8)),
                        'registered_at' => now(),
                        'import_batch_id' => $batchId,
                        'external_orders_count' => $isExternal ? $extOrders : 0,
                        'external_total_spent' => $isExternal ? $extSpent : 0,
                        'external_last_order_date' => $row['externalLastOrderDate'] ?? null,
                        'external_notes' => $row['externalNotes'] ?? null,
                    ]);
                    $codes[] = $c->customer_code;
                    $created++;
                }
            }

            $status = $failed > 0 && ($created + $updated) === 0 ? 'Failed' : ($failed > 0 ? 'Completed with Errors' : 'Completed');

            $batch = CustomerImport::updateOrCreate(
                ['frontend_id' => $batchId],
                [
                    'import_code' => $meta['importCode'] ?? ('IMP-' . now()->format('ymd') . '-' . strtoupper(Str::random(4))),
                    'import_type' => $importType,
                    'file_name' => $fileName,
                    'file_type' => $fileType,
                    'imported_by' => $meta['importedBy'] ?? $actor,
                    'imported_at' => now(),
                    'conflict_mode' => $conflictMode,
                    'total_rows' => count($rows),
                    'created_count' => $created,
                    'updated_count' => $updated,
                    'skipped_count' => $skipped,
                    'failed_count' => $failed,
                    'status' => $status,
                    'errors' => $errors,
                    'imported_customer_codes' => $codes,
                    'column_mapping' => is_array($meta['columnMapping'] ?? null) ? $meta['columnMapping'] : [],
                    'summary_note' => $meta['summaryNote'] ?? null,
                ]
            );

            return [
                'batch' => CustomerCrmSerializer::importBatchToFrontend($batch),
                'imported' => $created + $updated,
            ];
        });
    }

    public function syncNotes(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $note = $this->upsertNote($item, $actor);
                $keptIds[] = $note->id;
            }
            if (count($items) >= 0) {
                CustomerNote::whereNotIn('id', $keptIds)->delete();
            }

            return CustomerNote::with('customer')->latest()->get()
                ->map(fn (CustomerNote $n) => CustomerCrmSerializer::noteToFrontend($n))
                ->values()
                ->all();
        });
    }

    public function upsertNote(array $item, string $actor = 'Admin'): CustomerNote
    {
        $frontendId = (string) ($item['id'] ?? ('note-' . strtolower(Str::random(8))));
        $phone = CustomerCrmSerializer::normalizePhone((string) ($item['phone'] ?? ''));
        $customerId = ! empty($item['customerId']) && is_numeric($item['customerId']) ? (int) $item['customerId'] : null;

        if (! $customerId && $phone !== '') {
            $cust = Customer::firstOrCreate(
                ['phone' => $phone],
                [
                    'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                    'name' => trim((string) ($item['customerName'] ?? 'Customer')),
                    'referral_code' => strtoupper(Str::random(8)),
                    'source' => 'Website',
                ]
            );
            $customerId = $cust->id;
        }
        if (! $customerId) {
            throw new RuntimeException('Customer phone or valid customerId is required to save note.');
        }

        return CustomerNote::updateOrCreate(
            ['frontend_id' => $frontendId],
            [
                'store_id' => $item['storeId'] ?? null,
                'customer_id' => $customerId,
                'customer_code' => $item['customerCode'] ?? null,
                'customer_name' => $item['customerName'] ?? 'Customer',
                'phone' => $phone ?: ($item['phone'] ?? ''),
                'customer_details' => $item['customerDetails'] ?? null,
                'title' => $item['title'] ?? null,
                'note_type' => $item['noteType'] ?? 'Internal',
                'priority' => $item['priority'] ?? 'Normal',
                'source' => $item['source'] ?? 'Admin',
                'status' => $item['status'] ?? 'Open',
                'note_date' => $item['date'] ?? now()->toDateString(),
                'follow_up_date' => $item['followUpDate'] ?? null,
                'follow_up_staff' => $item['followUpStaff'] ?? null,
                'assigned_to' => $item['assignedTo'] ?? null,
                'resolved_at' => ! empty($item['resolvedAt']) ? Carbon::parse((string) $item['resolvedAt']) : null,
                'resolved_by' => $item['resolvedBy'] ?? null,
                'invoice_id' => $item['invoiceId'] ?? $item['orderNumber'] ?? null,
                'tags' => is_array($item['tags'] ?? null) ? array_values($item['tags']) : [],
                'author_name' => $item['createdBy'] ?? $actor,
                'note' => (string) ($item['note'] ?? ''),
                'is_pinned' => (bool) ($item['isPinned'] ?? false),
                'internal_comments' => is_array($item['internalComments'] ?? null) ? $item['internalComments'] : [],
                'created_by' => $item['createdBy'] ?? $actor,
            ]
        );
    }

    public function syncGroups(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('grp-' . strtolower(Str::random(8))));
                $g = CustomerGroup::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'store_id' => $item['storeId'] ?? null,
                        'name' => trim((string) ($item['name'] ?? 'Group')),
                        'description' => $item['description'] ?? null,
                        'discount_percent' => round((float) ($item['discountPercent'] ?? 0), 2),
                        'color' => $item['color'] ?? null,
                        'icon' => $item['icon'] ?? null,
                        'status' => $item['status'] ?? 'Active',
                        'created_by' => $item['createdBy'] ?? $actor,
                        'member_phones' => is_array($item['memberPhones'] ?? null) ? array_values($item['memberPhones']) : [],
                    ]
                );
                $keptIds[] = $g->id;
            }
            CustomerGroup::whereNotIn('id', $keptIds)->delete();

            return CustomerGroup::orderBy('id')->get()
                ->map(fn (CustomerGroup $g) => CustomerCrmSerializer::groupToFrontend($g))
                ->values()
                ->all();
        });
    }

    public function syncSegments(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('seg-' . strtolower(Str::random(8))));
                $name = trim((string) ($item['name'] ?? 'Segment'));
                $slug = Str::slug($name . '-' . substr($fid, -6));
                $seg = CustomerSegment::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'store_id' => $item['storeId'] ?? null,
                        'name' => $name,
                        'slug' => $slug,
                        'description' => $item['description'] ?? null,
                        'segment_type' => $item['segmentType'] ?? 'Dynamic',
                        'color' => $item['color'] ?? null,
                        'icon' => $item['icon'] ?? null,
                        'status' => $item['status'] ?? 'Active',
                        'manual_member_phones' => is_array($item['manualMemberPhones'] ?? null) ? $item['manualMemberPhones'] : [],
                        'logic' => $item['logic'] ?? 'AND',
                        'match_mode' => $item['matchMode'] ?? 'ALL',
                        'rules' => is_array($item['conditions'] ?? null) ? $item['conditions'] : [],
                        'conditions' => is_array($item['conditions'] ?? null) ? $item['conditions'] : [],
                        'condition_groups' => is_array($item['conditionGroups'] ?? null) ? $item['conditionGroups'] : [],
                        'include_imported_external' => (bool) ($item['includeImportedExternal'] ?? false),
                        'is_preset' => (bool) ($item['isPreset'] ?? false),
                        'is_active' => ($item['status'] ?? 'Active') !== 'Inactive',
                        'created_by' => $item['createdBy'] ?? $actor,
                    ]
                );
                $keptIds[] = $seg->id;
            }
            CustomerSegment::whereNotIn('id', $keptIds)->delete();

            return CustomerSegment::orderBy('id')->get()
                ->map(fn (CustomerSegment $s) => CustomerCrmSerializer::segmentToFrontend($s))
                ->values()
                ->all();
        });
    }

    public function syncRiskLogs(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('risk-' . strtolower(Str::random(8))));
                $phone = CustomerCrmSerializer::normalizePhone((string) ($item['customerPhone'] ?? ''));
                $customer = $phone !== '' ? Customer::where('phone', $phone)->first() : null;
                CustomerRiskLog::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'customer_id' => $customer?->id,
                        'customer_phone' => $phone ?: (string) ($item['customerPhone'] ?? ''),
                        'customer_name' => (string) ($item['customerName'] ?? $customer?->name ?? 'Customer'),
                        'previous_level' => $item['previousLevel'] ?? $item['previousRisk'] ?? null,
                        'new_level' => $item['newLevel'] ?? $item['newRisk'] ?? null,
                        'action' => (string) ($item['action'] ?? 'Reviewed'),
                        'reason' => (string) ($item['reason'] ?? ''),
                        'reviewed_by' => $item['reviewedBy'] ?? $item['performedBy'] ?? $actor,
                        'reviewed_at' => ! empty($item['reviewedAt'] ?? $item['timestamp'])
                            ? Carbon::parse((string) ($item['reviewedAt'] ?? $item['timestamp']))
                            : now(),
                    ]
                );
            }

            return CustomerRiskLog::latest('reviewed_at')->take(300)->get()
                ->map(fn (CustomerRiskLog $l) => CustomerCrmSerializer::riskLogToFrontend($l))
                ->values()
                ->all();
        });
    }

    public function syncDiscountReferences(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('dref-' . strtolower(Str::random(8))));
                $ref = DiscountReference::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'store_id' => $item['storeId'] ?? null,
                        'title' => (string) ($item['title'] ?? 'Reference Discount'),
                        'reference_code' => strtoupper(trim((string) ($item['referenceCode'] ?? 'REF'))),
                        'reference_name' => (string) ($item['referenceName'] ?? ''),
                        'discount_type' => ($item['discountType'] ?? 'percentage') === 'fixed' ? 'fixed' : 'percentage',
                        'discount_value' => round((float) ($item['discountValue'] ?? 0), 2),
                        'valid_from' => $item['validFrom'] ?? null,
                        'valid_to' => $item['validTo'] ?? null,
                        'note' => $item['note'] ?? null,
                        'status' => ($item['status'] ?? 'Active') === 'Inactive' ? 'Inactive' : 'Active',
                    ]
                );
                $keptIds[] = $ref->id;
            }
            DiscountReference::whereNotIn('id', $keptIds)->delete();

            return DiscountReference::latest()->get()
                ->map(fn (DiscountReference $d) => CustomerCrmSerializer::discountReferenceToFrontend($d))
                ->values()
                ->all();
        });
    }

    public function syncCoupons(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $c = $this->upsertCoupon($item);
                $keptIds[] = $c->id;
            }
            Coupon::whereNotIn('id', $keptIds)->delete();

            return Coupon::orderByDesc('id')->get()
                ->map(fn (Coupon $c) => CustomerCrmSerializer::couponToFrontend($c))
                ->values()
                ->all();
        });
    }

    public function upsertCoupon(array $item): Coupon
    {
        $code = strtoupper(trim((string) ($item['code'] ?? '')));
        if ($code === '') {
            throw new RuntimeException('Coupon code is required.');
        }

        $existing = ! empty($item['id']) && is_numeric($item['id'])
            ? Coupon::find((int) $item['id'])
            : Coupon::where('code', $code)->first();

        $attrs = [
            'code' => $code,
            'title' => (string) ($item['title'] ?? $code),
            'description' => $item['description'] ?? null,
            'division' => (string) ($item['division'] ?? 'All'),
            'discount_type' => (string) ($item['discountType'] ?? $item['discount_type'] ?? 'percentage'),
            'discount_value' => round((float) ($item['discountValue'] ?? $item['discount_value'] ?? 0), 2),
            'min_order_value' => round((float) ($item['minOrderValue'] ?? $item['min_order_value'] ?? 0), 2),
            'max_order_amount' => isset($item['maxOrderAmount']) && $item['maxOrderAmount'] !== '' && $item['maxOrderAmount'] !== null
                ? round((float) $item['maxOrderAmount'], 2)
                : null,
            'max_discount_amount' => isset($item['maxDiscountAmount']) && $item['maxDiscountAmount'] !== '' && $item['maxDiscountAmount'] !== null
                ? round((float) $item['maxDiscountAmount'], 2)
                : null,
            'free_delivery' => (bool) ($item['freeDelivery'] ?? $item['free_delivery'] ?? (($item['discountType'] ?? '') === 'free_delivery')),
            'scope' => (string) ($item['scope'] ?? 'all'),
            'applicable_product_ids' => is_array($item['applicableProductIds'] ?? null) ? array_values(array_map('intval', $item['applicableProductIds'])) : [],
            'applicable_categories' => is_array($item['applicableCategories'] ?? null) ? array_values($item['applicableCategories']) : [],
            'allowed_customer_phones' => is_array($item['allowedCustomerPhones'] ?? null) ? array_values($item['allowedCustomerPhones']) : [],
            'allowed_membership_tiers' => is_array($item['allowedMembershipTiers'] ?? null) ? array_values($item['allowedMembershipTiers']) : [],
            'customer_group_ids' => is_array($item['customerGroupIds'] ?? null) ? array_values($item['customerGroupIds']) : [],
            'allowed_segment_ids' => is_array($item['allowedSegmentIds'] ?? null) ? array_values($item['allowedSegmentIds']) : [],
            'usage_limit' => isset($item['maxUsageLimit']) ? (int) $item['maxUsageLimit'] : ($item['usage_limit'] ?? 1000),
            'per_customer_limit' => isset($item['perCustomerLimit']) && $item['perCustomerLimit'] !== null ? (int) $item['perCustomerLimit'] : null,
            'used_count' => (int) ($item['usedCount'] ?? $item['used_count'] ?? $existing?->used_count ?? 0),
            'starts_at' => ! empty($item['startDate']) ? Carbon::parse((string) $item['startDate'])->startOfDay() : $existing?->starts_at,
            'expires_at' => ! empty($item['expiryDate']) ? Carbon::parse((string) $item['expiryDate'])->endOfDay() : ($existing?->expires_at ?? now()->addMonths(3)),
            'scheduled_at' => ! empty($item['scheduledAt']) ? Carbon::parse((string) $item['scheduledAt']) : null,
            'is_draft' => (bool) ($item['isDraft'] ?? false),
            'status' => (string) ($item['status'] ?? 'Active'),
            'usage_history' => is_array($item['usageHistory'] ?? null) ? $item['usageHistory'] : ($existing?->usage_history ?? []),
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return Coupon::create($attrs);
    }

    public function syncFlashSales(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fs = $this->upsertFlashSale($item);
                $keptIds[] = $fs->id;
            }
            FlashSale::whereNotIn('id', $keptIds)->delete();

            return FlashSale::orderByDesc('id')->get()
                ->map(fn (FlashSale $f) => CustomerCrmSerializer::flashSaleToFrontend($f))
                ->values()
                ->all();
        });
    }

    public function upsertFlashSale(array $item): FlashSale
    {
        $existing = ! empty($item['id']) && is_numeric($item['id']) ? FlashSale::find((int) $item['id']) : null;
        $attrs = [
            'frontend_id' => ! empty($item['frontendId']) ? (string) $item['frontendId'] : ($existing?->frontend_id ?: ('fs-' . strtolower(Str::random(8)))),
            'title' => trim((string) ($item['title'] ?? 'Flash Sale')),
            'discount_percent' => round((float) ($item['discountPercent'] ?? 0), 2),
            'start_time' => (string) ($item['startTime'] ?? now()->toIso8601String()),
            'end_time' => (string) ($item['endTime'] ?? now()->addDay()->toIso8601String()),
            'applicable_category' => (string) ($item['applicableCategory'] ?? 'All'),
            'status' => (string) ($item['status'] ?? 'Upcoming'),
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return FlashSale::create($attrs);
    }

    public function syncGiftCards(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $gc = $this->upsertGiftCard($item);
                $keptIds[] = $gc->id;
            }
            GiftCard::whereNotIn('id', $keptIds)->delete();

            return GiftCard::orderByDesc('id')->get()
                ->map(fn (GiftCard $g) => CustomerCrmSerializer::giftCardToFrontend($g))
                ->values()
                ->all();
        });
    }

    public function upsertGiftCard(array $item): GiftCard
    {
        $code = strtoupper(trim((string) ($item['code'] ?? ('ALV-GC-' . strtoupper(Str::random(6))))));
        $phone = CustomerCrmSerializer::normalizePhone((string) ($item['customerPhone'] ?? ''));
        $customer = $phone !== '' ? Customer::where('phone', $phone)->first() : null;

        $existing = ! empty($item['id']) && is_numeric($item['id'])
            ? GiftCard::find((int) $item['id'])
            : GiftCard::where('code', $code)->first();

        $balance = round(max(0.0, (float) ($item['balance'] ?? $item['originalAmount'] ?? 0)), 2);
        $orig = round(max($balance, (float) ($item['originalAmount'] ?? $balance)), 2);

        $attrs = [
            'frontend_id' => $existing?->frontend_id ?: ('gc-' . strtolower(Str::random(8))),
            'code' => $code,
            'customer_id' => $customer?->id,
            'customer_name' => trim((string) ($item['customerName'] ?? $customer?->name ?: 'Customer')),
            'customer_phone' => $phone ?: (string) ($item['customerPhone'] ?? ''),
            'balance' => $balance,
            'original_amount' => $orig,
            'issued_date' => (string) ($item['issuedDate'] ?? now()->toDateString()),
            'expiry_date' => (string) ($item['expiryDate'] ?? now()->addYear()->toDateString()),
            'status' => $balance <= 0 ? 'Redeemed' : (string) ($item['status'] ?? 'Active'),
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return GiftCard::create($attrs);
    }

    public function redeemGiftCard(string $code, float $amount, ?string $orderRef = null, string $actor = 'Admin'): GiftCard
    {
        return DB::transaction(function () use ($code, $amount, $orderRef, $actor): GiftCard {
            $card = GiftCard::lockForUpdate()->where('code', strtoupper(trim($code)))->first();
            if (! $card) {
                throw new RuntimeException('Gift card not found.');
            }
            if ($card->status !== 'Active') {
                throw new RuntimeException("Gift card is {$card->status} and cannot be redeemed.");
            }
            if ($card->expiry_date && Carbon::parse($card->expiry_date)->endOfDay()->isPast()) {
                $card->update(['status' => 'Expired']);
                throw new RuntimeException('This gift card has expired.');
            }
            if ($amount <= 0 || $amount > (float) $card->balance) {
                throw new RuntimeException('Insufficient gift card balance.');
            }

            $newBalance = round((float) $card->balance - $amount, 2);
            $history = is_array($card->redemption_history) ? $card->redemption_history : [];
            $history[] = [
                'amount' => $amount,
                'orderRef' => $orderRef,
                'actor' => $actor,
                'at' => now()->toIso8601String(),
            ];

            $card->update([
                'balance' => $newBalance,
                'status' => $newBalance <= 0 ? 'Redeemed' : 'Active',
                'redemption_history' => $history,
            ]);

            return $card->fresh();
        });
    }

    public function adjustLoyalty(array $data, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($data, $actor): array {
            $phone = CustomerCrmSerializer::normalizePhone((string) ($data['customerPhone'] ?? $data['phone'] ?? ''));
            if ($phone === '') {
                throw new RuntimeException('Customer phone is required for loyalty update.');
            }

            $customer = Customer::lockForUpdate()->where('phone', $phone)->first();
            if (! $customer) {
                $customer = Customer::create([
                    'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                    'name' => trim((string) ($data['customerName'] ?? 'Customer')),
                    'phone' => $phone,
                    'referral_code' => strtoupper(Str::random(8)),
                    'source' => 'Admin Order',
                ]);
            }

            $tiers = SystemSetting::where('key', 'membership_tiers')->value('value') ?: CustomerCrmSerializer::defaultMembershipTiers();
            $currentPoints = (int) $customer->loyalty_points;
            $targetPoints = array_key_exists('points', $data) ? max(0, (int) $data['points']) : ($currentPoints + (int) ($data['delta'] ?? 0));
            $delta = $targetPoints - $currentPoints;

            $lifetimeEarned = (int) $customer->lifetime_points_earned;
            if ($delta > 0) {
                $lifetimeEarned += $delta;
            }
            if (isset($data['lifetimeEarned']) && (int) $data['lifetimeEarned'] > $lifetimeEarned) {
                $lifetimeEarned = (int) $data['lifetimeEarned'];
            }

            $tierId = $customer->membership_tier_id;
            if (! empty($data['tier'])) {
                foreach ($tiers as $t) {
                    if (strcasecmp((string) ($t['name'] ?? ''), (string) $data['tier']) === 0) {
                        $tierId = (string) $t['id'];
                        break;
                    }
                }
            }

            $customer->update([
                'loyalty_points' => max(0, $targetPoints),
                'lifetime_points_earned' => $lifetimeEarned,
                'membership_tier_id' => $tierId,
                'loyalty_last_used_at' => $delta < 0 ? now() : ($data['lastUsedDate'] ?? $customer->loyalty_last_used_at),
            ]);

            if ($delta !== 0) {
                LoyaltyLedger::create([
                    'customer_id' => $customer->id,
                    'points_delta' => $delta,
                    'balance_after' => max(0, $targetPoints),
                    'type' => $delta >= 0 ? 'Adjustment' : 'Redeem',
                    'reference_type' => 'manual',
                    'description' => (string) ($data['reason'] ?? 'Admin loyalty balance update'),
                    'created_by' => $actor,
                ]);
            }

            return CustomerCrmSerializer::loyaltyAccountToFrontend($customer->fresh(), $tiers);
        });
    }

    public function syncLoyaltyAccounts(array $items, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($items, $actor): array {
            $tiers = SystemSetting::where('key', 'membership_tiers')->value('value') ?: CustomerCrmSerializer::defaultMembershipTiers();
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $this->adjustLoyalty($item, $actor);
            }

            return Customer::orderByDesc('id')->get()
                ->filter(fn (Customer $c) => (int) $c->loyalty_points > 0 || (int) $c->lifetime_points_earned > 0 || $c->loyalty_last_used_at !== null)
                ->map(fn (Customer $c) => CustomerCrmSerializer::loyaltyAccountToFrontend($c, $tiers))
                ->values()
                ->all();
        });
    }

    public function syncAffiliates(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $partner = $this->upsertAffiliate($item);
                $keptIds[] = $partner->id;
            }
            AffiliatePartner::whereNotIn('id', $keptIds)->delete();

            return AffiliatePartner::orderByDesc('id')->get()
                ->map(fn (AffiliatePartner $a) => CustomerCrmSerializer::affiliateToFrontend($a))
                ->values()
                ->all();
        });
    }

    public function upsertAffiliate(array $item): AffiliatePartner
    {
        $phone = CustomerCrmSerializer::normalizePhone((string) ($item['phone'] ?? ''));
        if ($phone === '') {
            throw new RuntimeException('Affiliate phone number is required.');
        }

        $customer = Customer::firstOrCreate(
            ['phone' => $phone],
            [
                'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                'name' => trim((string) ($item['name'] ?? 'Affiliate Partner')),
                'referral_code' => strtoupper(trim((string) ($item['affiliateCode'] ?? Str::random(8)))),
                'source' => 'Website',
            ]
        );
        $customer->update(['is_affiliate' => true]);

        $code = strtoupper(trim((string) ($item['affiliateCode'] ?? $customer->referral_code ?: ('AFF' . strtoupper(Str::random(5))))));
        $existing = ! empty($item['id']) && is_numeric($item['id'])
            ? AffiliatePartner::find((int) $item['id'])
            : AffiliatePartner::where('phone', $phone)->first();

        $attrs = [
            'frontend_id' => $existing?->frontend_id ?: ('aff-' . strtolower(Str::random(8))),
            'customer_id' => $customer->id,
            'name' => trim((string) ($item['name'] ?? $customer->name)),
            'phone' => $phone,
            'affiliate_code' => $code,
            'commission_rate' => round((float) ($item['commissionRate'] ?? 8), 2),
            'referred_orders_count' => (int) ($item['referredOrdersCount'] ?? $existing?->referred_orders_count ?? 0),
            'total_sales_generated' => round((float) ($item['totalSalesGenerated'] ?? $existing?->total_sales_generated ?? 0), 2),
            'earnings_balance' => round((float) ($item['earningsBalance'] ?? $existing?->earnings_balance ?? 0), 2),
            'paid_earnings' => round((float) ($item['paidEarnings'] ?? $existing?->paid_earnings ?? 0), 2),
            'status' => ($item['status'] ?? 'Active') === 'Paused' ? 'Paused' : 'Active',
        ];

        if ($existing) {
            $existing->update($attrs);

            return $existing->fresh();
        }

        return AffiliatePartner::create($attrs);
    }

    public function processAffiliatePayout(array $data, string $actor = 'Admin'): array
    {
        return DB::transaction(function () use ($data, $actor): array {
            $action = (string) ($data['action'] ?? 'payout');

            // Legacy single referral_id compatibility
            if (! empty($data['referral_id'])) {
                ReferralRecord::where('id', (int) $data['referral_id'])->update(['status' => 'Paid', 'paid_at' => now()]);
                return [
                    'ok' => true,
                    'affiliateCommissions' => AffiliateCommission::with('partner')->latest()->take(500)->get()
                        ->map(fn (AffiliateCommission $c) => CustomerCrmSerializer::affiliateCommissionToFrontend($c))->values()->all(),
                    'affiliatePayouts' => AffiliatePayout::latest('paid_at')->take(250)->get()
                        ->map(fn (AffiliatePayout $p) => CustomerCrmSerializer::affiliatePayoutToFrontend($p))->values()->all(),
                ];
            }

            $commissionIds = is_array($data['commissionIds'] ?? null) ? array_values($data['commissionIds']) : [];

            if ($action === 'approve') {
                $commissions = AffiliateCommission::lockForUpdate()
                    ->whereIn('frontend_id', $commissionIds)
                    ->where('status', 'Pending')
                    ->get();

                foreach ($commissions as $comm) {
                    $comm->update([
                        'status' => 'Approved',
                        'approved_at' => now(),
                    ]);
                    if ($comm->affiliate_partner_id) {
                        $partner = AffiliatePartner::lockForUpdate()->find($comm->affiliate_partner_id);
                        if ($partner) {
                            $partner->increment('referred_orders_count');
                            $partner->increment('total_sales_generated', (float) $comm->order_amount);
                            $partner->increment('earnings_balance', (float) $comm->commission_amount);
                        }
                    }
                }

                return [
                    'ok' => true,
                    'affiliates' => AffiliatePartner::orderByDesc('id')->get()
                        ->map(fn (AffiliatePartner $a) => CustomerCrmSerializer::affiliateToFrontend($a))->values()->all(),
                    'affiliateCommissions' => AffiliateCommission::with('partner')->latest()->take(500)->get()
                        ->map(fn (AffiliateCommission $c) => CustomerCrmSerializer::affiliateCommissionToFrontend($c))->values()->all(),
                    'affiliatePayouts' => AffiliatePayout::latest('paid_at')->take(250)->get()
                        ->map(fn (AffiliatePayout $p) => CustomerCrmSerializer::affiliatePayoutToFrontend($p))->values()->all(),
                ];
            }

            $phone = CustomerCrmSerializer::normalizePhone((string) ($data['affiliatePhone'] ?? ''));
            $method = (string) ($data['method'] ?? 'bKash');
            $refId = trim((string) ($data['referenceId'] ?? ('PAYOUT-' . strtoupper(Str::random(7)))));

            $query = AffiliateCommission::lockForUpdate()->where('status', 'Approved');
            if (count($commissionIds) > 0) {
                $query->whereIn('frontend_id', $commissionIds);
            } elseif ($phone !== '') {
                $query->where('affiliate_phone', $phone);
            }

            $eligible = $query->get();
            if ($eligible->isEmpty()) {
                throw new RuntimeException('No approved unpaid commissions found for this payout.');
            }

            $totalPayable = round((float) $eligible->sum('commission_amount'), 2);
            $partner = $phone !== '' ? AffiliatePartner::lockForUpdate()->where('phone', $phone)->first() : null;
            if (! $partner && $eligible->first()?->affiliate_partner_id) {
                $partner = AffiliatePartner::lockForUpdate()->find($eligible->first()->affiliate_partner_id);
            }

            $paidIds = [];
            foreach ($eligible as $comm) {
                $comm->update(['status' => 'Paid', 'paid_at' => now()]);
                $paidIds[] = $comm->frontend_id;
            }

            if ($partner) {
                $partner->update([
                    'earnings_balance' => max(0.0, round((float) $partner->earnings_balance - $totalPayable, 2)),
                    'paid_earnings' => round((float) $partner->paid_earnings + $totalPayable, 2),
                ]);
            }

            $payout = AffiliatePayout::create([
                'frontend_id' => 'apay-' . strtolower(Str::random(10)),
                'affiliate_partner_id' => $partner?->id,
                'affiliate_phone' => $phone ?: ($partner?->phone ?? $eligible->first()->affiliate_phone),
                'affiliate_name' => (string) ($data['affiliateName'] ?? $partner?->name ?? $eligible->first()->affiliate_name),
                'amount' => $totalPayable,
                'method' => $method,
                'reference_id' => $refId,
                'commission_ids' => $paidIds,
                'paid_at' => now(),
                'paid_by' => $actor,
            ]);

            if ($method === 'Store Credit' && $partner?->customer_id) {
                $cust = Customer::lockForUpdate()->find($partner->customer_id);
                if ($cust) {
                    $pts = (int) round($totalPayable * 2);
                    $cust->increment('loyalty_points', $pts);
                    $cust->increment('lifetime_points_earned', $pts);
                    LoyaltyLedger::create([
                        'customer_id' => $cust->id,
                        'points_delta' => $pts,
                        'balance_after' => (int) $cust->fresh()->loyalty_points,
                        'type' => 'Earn',
                        'reference_type' => 'affiliate_payout',
                        'reference_id' => $payout->id,
                        'description' => "Affiliate payout {$refId} converted to Store Credit",
                        'created_by' => $actor,
                    ]);
                }
            } elseif ($totalPayable > 0) {
                $providerKey = match ($method) {
                    'bKash' => 'bKash',
                    'Nagad' => 'Nagad',
                    'Bank Transfer' => 'Bank',
                    default => 'Cash',
                };
                $account = BankMfsAccount::lockForUpdate()
                    ->where('provider', $providerKey)
                    ->where('is_active', true)
                    ->orderByDesc('is_default')
                    ->first()
                    ?? BankMfsAccount::lockForUpdate()->where('is_active', true)->orderByDesc('is_default')->first();

                if ($account) {
                    $account->update([
                        'current_balance' => round((float) $account->current_balance - $totalPayable, 2),
                    ]);
                }

                FinancialTransaction::create([
                    'frontend_id' => 'fin-tx-' . strtolower(Str::random(10)),
                    'reference_no' => $refId,
                    'type' => 'Expense',
                    'division' => 'All',
                    'party_name' => $payout->affiliate_name,
                    'category' => 'Affiliate Payout',
                    'payment_method' => $method,
                    'from_account_id' => $account?->id,
                    'amount' => $totalPayable,
                    'fee' => 0,
                    'net_amount' => $totalPayable,
                    'status' => 'Completed',
                    'notes' => "Affiliate payout {$refId} to {$payout->affiliate_name}",
                    'created_by' => $actor,
                    'transacted_at' => now(),
                ]);
            }

            return [
                'ok' => true,
                'payout' => CustomerCrmSerializer::affiliatePayoutToFrontend($payout),
                'affiliates' => AffiliatePartner::orderByDesc('id')->get()
                    ->map(fn (AffiliatePartner $a) => CustomerCrmSerializer::affiliateToFrontend($a))->values()->all(),
                'affiliateCommissions' => AffiliateCommission::with('partner')->latest()->take(500)->get()
                    ->map(fn (AffiliateCommission $c) => CustomerCrmSerializer::affiliateCommissionToFrontend($c))->values()->all(),
                'affiliatePayouts' => AffiliatePayout::latest('paid_at')->take(250)->get()
                    ->map(fn (AffiliatePayout $p) => CustomerCrmSerializer::affiliatePayoutToFrontend($p))->values()->all(),
            ];
        });
    }

    public function syncReferrers(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $r = $this->upsertReferrer($item);
                $keptIds[] = $r->id;
            }
            ReferralReferrer::whereNotIn('id', $keptIds)->delete();

            return ReferralReferrer::orderByDesc('id')->get()
                ->map(fn (ReferralReferrer $r) => CustomerCrmSerializer::referrerToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function upsertReferrer(array $item): ReferralReferrer
    {
        $phone = CustomerCrmSerializer::normalizePhone((string) ($item['referrerPhone'] ?? ''));
        $code = strtoupper(trim((string) ($item['referralCode'] ?? ('REF' . strtoupper(Str::random(5))))));
        if ($phone === '') {
            throw new RuntimeException('Referrer phone number is required.');
        }

        $customer = Customer::firstOrCreate(
            ['phone' => $phone],
            [
                'customer_code' => 'CUS-' . strtoupper(Str::random(6)),
                'name' => trim((string) ($item['referrerName'] ?? 'Referrer')),
                'referral_code' => $code,
                'source' => 'Website',
            ]
        );
        if (! $customer->referral_code) {
            $customer->update(['referral_code' => $code]);
        }

        $fid = (string) ($item['id'] ?? ('ref-' . strtolower(Str::random(8))));

        return ReferralReferrer::updateOrCreate(
            ['referrer_phone' => $phone],
            [
                'frontend_id' => $fid,
                'customer_id' => $customer->id,
                'referrer_name' => trim((string) ($item['referrerName'] ?? $customer->name)),
                'referral_code' => $code,
                'referral_link' => (string) ($item['referralLink'] ?? ("https://alvina.com.bd/?ref={$code}")),
                'total_clicks' => (int) ($item['totalClicks'] ?? 0),
                'successful_referrals' => (int) ($item['successfulReferrals'] ?? 0),
                'pending_referrals' => (int) ($item['pendingReferrals'] ?? 0),
                'rejected_referrals' => (int) ($item['rejectedReferrals'] ?? 0),
                'total_discount_earned' => round((float) ($item['totalDiscountEarned'] ?? 0), 2),
                'total_discount_used' => round((float) ($item['totalDiscountUsed'] ?? 0), 2),
                'available_discount' => round((float) ($item['availableDiscount'] ?? 0), 2),
                'status' => ($item['status'] ?? 'Active') === 'Inactive' ? 'Inactive' : 'Active',
                'usage_limit' => isset($item['usageLimit']) ? (int) $item['usageLimit'] : null,
                'expiry_date' => $item['expiryDate'] ?? null,
                'reward_percent' => round((float) ($item['rewardPercent'] ?? 5), 2),
            ]
        );
    }

    public function syncReferralRewards(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('ref-rwd-' . strtolower(Str::random(8))));
                $rPhone = CustomerCrmSerializer::normalizePhone((string) ($item['referrerPhone'] ?? ''));
                $dPhone = CustomerCrmSerializer::normalizePhone((string) ($item['referredCustomerPhone'] ?? ''));

                $referrer = $rPhone !== '' ? Customer::where('phone', $rPhone)->first() : null;
                $referred = $dPhone !== '' ? Customer::where('phone', $dPhone)->first() : null;
                if (! $referrer || ! $referred) {
                    continue;
                }

                ReferralRecord::updateOrCreate(
                    ['frontend_id' => $fid],
                    [
                        'referrer_customer_id' => $referrer->id,
                        'referred_customer_id' => $referred->id,
                        'order_id' => ! empty($item['orderId']) ? (int) $item['orderId'] : null,
                        'referrer_name' => (string) ($item['referrerName'] ?? $referrer->name),
                        'referrer_phone' => $rPhone,
                        'referred_customer_name' => (string) ($item['referredCustomerName'] ?? $referred->name),
                        'referred_customer_phone' => $dPhone,
                        'referral_code' => (string) ($item['referralCode'] ?? $referrer->referral_code ?? ''),
                        'order_amount' => round((float) ($item['orderAmount'] ?? 0), 2),
                        'commission_amount' => round((float) ($item['discountAmount'] ?? 0), 2),
                        'status' => (string) ($item['status'] ?? 'Pending'),
                        'rejection_reason' => $item['rejectionReason'] ?? null,
                        'delivered_at' => ! empty($item['deliveredAt']) ? Carbon::parse((string) $item['deliveredAt']) : null,
                        'rewarded_at' => ! empty($item['rewardedAt']) ? Carbon::parse((string) $item['rewardedAt']) : null,
                    ]
                );
            }

            return ReferralRecord::with(['referrer', 'referred'])->latest()->take(500)->get()
                ->map(fn (ReferralRecord $r) => CustomerCrmSerializer::referralRewardToFrontend($r))
                ->values()
                ->all();
        });
    }

    public function updateReferralRewardStatus(string $rewardId, string $action, ?string $reason = null): ReferralRecord
    {
        return DB::transaction(function () use ($rewardId, $action, $reason): ReferralRecord {
            $record = ReferralRecord::lockForUpdate()
                ->where('frontend_id', $rewardId)
                ->when(is_numeric($rewardId), fn ($q) => $q->orWhere('id', (int) $rewardId))
                ->first();

            if (! $record) {
                throw new RuntimeException('Referral reward record not found.');
            }

            $cfg = SystemSetting::where('key', 'referral_campaign_config')->value('value') ?: CustomerCrmSerializer::defaultReferralConfig();

            if ($action === 'reject') {
                $record->update([
                    'status' => 'Rejected',
                    'rejection_reason' => $reason ?: 'Rejected by admin',
                ]);
                if ($referrer = ReferralReferrer::lockForUpdate()->where('referral_code', $record->referral_code)->first()) {
                    $referrer->increment('rejected_referrals');
                    if ($referrer->pending_referrals > 0) {
                        $referrer->decrement('pending_referrals');
                    }
                }

                return $record->fresh(['referrer', 'referred']);
            }

            if ($record->order_id && ! empty($cfg['rewardAfterDelivery'])) {
                $order = Order::find($record->order_id);
                if ($order && $order->status !== 'Delivered') {
                    throw new RuntimeException('Referral reward cannot be approved until the linked order is Delivered.');
                }
            }

            $newStatus = $action === 'reward' ? 'Rewarded' : 'Approved';
            $record->update([
                'status' => $newStatus,
                'credited_at' => now(),
                'rewarded_at' => $newStatus === 'Rewarded' ? now() : $record->rewarded_at,
            ]);

            if ($referrer = ReferralReferrer::lockForUpdate()->where('referral_code', $record->referral_code)->first()) {
                $referrer->update([
                    'successful_referrals' => $referrer->successful_referrals + 1,
                    'pending_referrals' => max(0, $referrer->pending_referrals - 1),
                    'total_discount_earned' => round((float) $referrer->total_discount_earned + (float) $record->commission_amount, 2),
                    'available_discount' => round((float) $referrer->available_discount + (float) $record->commission_amount, 2),
                ]);
            }

            return $record->fresh(['referrer', 'referred']);
        });
    }

    public function applyPatchCollection(array $payload, string $actor = 'Admin'): void
    {
        if (is_array($payload['customers'] ?? null)) {
            $this->syncCustomers($payload['customers'], $actor);
        }
        if (is_array($payload['customerNotes'] ?? null)) {
            $this->syncNotes($payload['customerNotes'], $actor);
        }
        if (is_array($payload['customerGroups'] ?? null)) {
            $this->syncGroups($payload['customerGroups'], $actor);
        }
        if (is_array($payload['customerSegments'] ?? null)) {
            $this->syncSegments($payload['customerSegments'], $actor);
        }
        if (is_array($payload['customerRiskLogs'] ?? null)) {
            $this->syncRiskLogs($payload['customerRiskLogs'], $actor);
        }
        if (is_array($payload['customerRiskConfig'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'customer_risk_config'],
                ['section' => 'crm', 'value' => $payload['customerRiskConfig'], 'updated_by' => $actor]
            );
        }
        if (is_array($payload['customerStatusRules'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'customer_status_rules'],
                ['section' => 'crm', 'value' => $payload['customerStatusRules'], 'updated_by' => $actor]
            );
        }
        if (is_array($payload['discountReferences'] ?? null)) {
            $this->syncDiscountReferences($payload['discountReferences']);
        }
        if (is_array($payload['coupons'] ?? null)) {
            $this->syncCoupons($payload['coupons']);
        }
        if (is_array($payload['flashSales'] ?? null)) {
            $this->syncFlashSales($payload['flashSales']);
        }
        if (is_array($payload['giftCards'] ?? null)) {
            $this->syncGiftCards($payload['giftCards']);
        }
        if (is_array($payload['loyalty'] ?? null)) {
            $this->syncLoyaltyAccounts($payload['loyalty'], $actor);
        }
        if (is_array($payload['loyaltyRules'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'loyalty_rule_config'],
                ['section' => 'loyalty', 'value' => $payload['loyaltyRules'], 'updated_by' => $actor]
            );
        }
        if (is_array($payload['membershipTiers'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'membership_tiers'],
                ['section' => 'loyalty', 'value' => array_values($payload['membershipTiers']), 'updated_by' => $actor]
            );
        }
        if (is_array($payload['affiliates'] ?? null)) {
            $this->syncAffiliates($payload['affiliates']);
        }
        if (is_array($payload['affiliateConfig'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'affiliate_config'],
                ['section' => 'affiliate', 'value' => $payload['affiliateConfig'], 'updated_by' => $actor]
            );
        }
        if (is_array($payload['referrers'] ?? null)) {
            $this->syncReferrers($payload['referrers']);
        }
        if (is_array($payload['referralRewards'] ?? null)) {
            $this->syncReferralRewards($payload['referralRewards']);
        }
        if (is_array($payload['referralConfig'] ?? null)) {
            SystemSetting::updateOrCreate(
                ['key' => 'referral_campaign_config'],
                ['section' => 'referral', 'value' => $payload['referralConfig'], 'updated_by' => $actor]
            );
        }
    }
}
