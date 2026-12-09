<?php

namespace App\Services;

use App\Models\BankMfsAccount;
use App\Models\BeautyBooking;
use App\Models\BeautyComplaint;
use App\Models\BeautyConsultation;
use App\Models\BeautyCustomerPackage;
use App\Models\BeautyFollowup;
use App\Models\BeautyInvoice;
use App\Models\BeautyMembership;
use App\Models\BeautyPackageUsage;
use App\Models\BeautyWaitingList;
use App\Models\BeautyWalkinQueue;
use App\Models\Coupon;
use App\Models\Customer;
use App\Models\CustomerReview;
use App\Models\FinancialTransaction;
use App\Models\ParlourAddon;
use App\Models\ParlourArtist;
use App\Models\ParlourBeforeAfterGallery;
use App\Models\ParlourBranch;
use App\Models\ParlourCategory;
use App\Models\ParlourPackage;
use App\Models\ParlourRoomChair;
use App\Models\ParlourService;
use App\Models\ParlourServiceCombo;
use App\Models\Product;
use App\Models\StaffMember;
use App\Models\SystemSetting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use RuntimeException;

class BeautyParlourService
{
    public function __construct(
        private readonly OtpService $otp,
        private readonly AuditLogService $audit,
        private readonly BeautyInventoryService $inventory
    ) {
    }

    public function applyPatchCollection(array $collections, string $actor = 'Admin'): void
    {
        if (isset($collections['beautyParlourConfig']) && is_array($collections['beautyParlourConfig'])) {
            $this->saveConfig($collections['beautyParlourConfig'], $actor);
        }
        if (isset($collections['beautyBranches']) && is_array($collections['beautyBranches'])) {
            $this->syncBranches($collections['beautyBranches']);
        }
        if (isset($collections['beautyServiceCategories']) && is_array($collections['beautyServiceCategories'])) {
            $this->syncCategories($collections['beautyServiceCategories']);
        }
        if (isset($collections['beautyServices']) && is_array($collections['beautyServices'])) {
            $this->syncServices($collections['beautyServices']);
        }
        if (isset($collections['beautyAddons']) && is_array($collections['beautyAddons'])) {
            $this->syncAddons($collections['beautyAddons']);
        }
        if (isset($collections['beautyPackages']) && is_array($collections['beautyPackages'])) {
            $this->syncPackages($collections['beautyPackages']);
        }
        if (isset($collections['beautySpecialists']) && is_array($collections['beautySpecialists'])) {
            $this->syncSpecialists($collections['beautySpecialists']);
        }
        if (isset($collections['beautyGallery']) && is_array($collections['beautyGallery'])) {
            $this->syncGallery($collections['beautyGallery']);
        }
    }

    public function saveConfig(array $config, string $actor = 'Admin'): array
    {
        SystemSetting::updateOrCreate(
            ['key' => 'beauty_parlour_config'],
            ['section' => 'beauty', 'value' => $config, 'updated_by' => $actor]
        );

        return $config;
    }

    public function syncBranches(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('branch-' . Str::random(8)));
                $model = ParlourBranch::where('frontend_id', $fid)->first() ?? new ParlourBranch();
                $model->fill([
                    'frontend_id' => $fid,
                    'name_en' => (string) ($item['nameEn'] ?? 'ALVINA Beauty Branch'),
                    'name_bn' => $item['nameBn'] ?? null,
                    'code' => $item['code'] ?? null,
                    'address_en' => $item['addressEn'] ?? null,
                    'address_bn' => $item['addressBn'] ?? null,
                    'area_en' => $item['areaEn'] ?? null,
                    'area_bn' => $item['areaBn'] ?? null,
                    'city' => $item['city'] ?? 'Dhaka',
                    'phone' => $item['phone'] ?? null,
                    'whatsapp' => $item['whatsapp'] ?? null,
                    'map_url' => $item['mapUrl'] ?? null,
                    'description_en' => $item['descriptionEn'] ?? null,
                    'description_bn' => $item['descriptionBn'] ?? null,
                    'images' => $item['images'] ?? [],
                    'available_service_ids' => $item['availableServiceIds'] ?? [],
                    'assigned_staff_ids' => $item['assignedStaffIds'] ?? [],
                    'max_concurrent_bookings' => max(1, (int) ($item['maxConcurrentBookings'] ?? 2)),
                    'opening_hours' => $item['openingHours'] ?? BeautyParlourSerializer::defaultOpeningHours(),
                    'holidays' => $item['holidays'] ?? [],
                    'special_hours' => $item['specialHours'] ?? [],
                    'blocked_slots' => $item['blockedSlots'] ?? [],
                    'payment_settings' => $item['paymentSettings'] ?? BeautyParlourSerializer::defaultPaymentSettings(),
                    'reschedule_min_notice_hours' => (int) ($item['rescheduleMinNoticeHours'] ?? 12),
                    'cancel_min_notice_hours' => (int) ($item['cancelMinNoticeHours'] ?? 12),
                    'cancellation_fee_percent' => (float) ($item['cancellationFeePercent'] ?? 0),
                    'deposit_refundable_before_hours' => (int) ($item['depositRefundableBeforeHours'] ?? 12),
                    'is_active' => (bool) ($item['isActive'] ?? true),
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourBranch::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourBranch::orderBy('id')->get()->map(fn (ParlourBranch $b) => BeautyParlourSerializer::branchToFrontend($b))->values()->all();
        });
    }

    public function syncCategories(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $idx => $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('cat-' . Str::random(8)));
                $model = ParlourCategory::where('frontend_id', $fid)->first() ?? new ParlourCategory();
                $nameEn = (string) ($item['nameEn'] ?? 'Category');
                $model->fill([
                    'frontend_id' => $fid,
                    'slug' => (string) ($item['slug'] ?? Str::slug($nameEn) . '-' . $idx),
                    'name_en' => $nameEn,
                    'name_bn' => $item['nameBn'] ?? null,
                    'description_en' => $item['descriptionEn'] ?? null,
                    'description_bn' => $item['descriptionBn'] ?? null,
                    'image' => $item['image'] ?? null,
                    'icon_name' => $item['iconName'] ?? null,
                    'is_featured' => (bool) ($item['isFeatured'] ?? false),
                    'seo_title' => $item['seoTitle'] ?? null,
                    'seo_description' => $item['seoDescription'] ?? null,
                    'is_active' => (bool) ($item['isActive'] ?? true),
                    'sort_order' => (int) ($item['sortOrder'] ?? $idx),
                    'subcategories' => $item['subcategories'] ?? [],
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourCategory::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourCategory::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourCategory $c) => BeautyParlourSerializer::categoryToFrontend($c))->values()->all();
        });
    }

    public function syncServices(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $idx => $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('bsrv-' . Str::random(8)));
                $slug = (string) ($item['slug'] ?? Str::slug((string) ($item['nameEn'] ?? 'service-' . $idx)));
                $model = ParlourService::where('frontend_id', $fid)->first()
                    ?? ParlourService::where('slug', $slug)->first()
                    ?? new ParlourService();

                if (! $model->exists && ParlourService::where('slug', $slug)->exists()) {
                    $slug .= '-' . substr(md5($fid), 0, 4);
                }

                $model->fill([
                    'frontend_id' => $fid,
                    'slug' => $slug,
                    'category_name' => (string) ($item['categorySlug'] ?? $item['categoryId'] ?? 'Beauty'),
                    'category_id' => $item['categoryId'] ?? null,
                    'category_slug' => $item['categorySlug'] ?? null,
                    'subcategory_id' => $item['subcategoryId'] ?? null,
                    'subcategory_name_en' => $item['subcategoryNameEn'] ?? null,
                    'subcategory_name_bn' => $item['subcategoryNameBn'] ?? null,
                    'name_en' => (string) ($item['nameEn'] ?? 'Beauty Service'),
                    'name_bn' => $item['nameBn'] ?? null,
                    'short_desc_en' => $item['shortDescEn'] ?? null,
                    'short_desc_bn' => $item['shortDescBn'] ?? null,
                    'full_desc_en' => $item['fullDescEn'] ?? null,
                    'full_desc_bn' => $item['fullDescBn'] ?? null,
                    'images' => $item['images'] ?? [],
                    'video_url' => $item['videoUrl'] ?? null,
                    'benefits_en' => $item['benefitsEn'] ?? [],
                    'benefits_bn' => $item['benefitsBn'] ?? [],
                    'procedure_en' => $item['procedureEn'] ?? [],
                    'procedure_bn' => $item['procedureBn'] ?? [],
                    'prep_instructions_en' => $item['prepInstructionsEn'] ?? null,
                    'prep_instructions_bn' => $item['prepInstructionsBn'] ?? null,
                    'aftercare_en' => $item['aftercareEn'] ?? null,
                    'aftercare_bn' => $item['aftercareBn'] ?? null,
                    'suitable_for_en' => $item['suitableForEn'] ?? null,
                    'suitable_for_bn' => $item['suitableForBn'] ?? null,
                    'important_notes_en' => $item['importantNotesEn'] ?? null,
                    'important_notes_bn' => $item['importantNotesBn'] ?? null,
                    'duration_minutes' => max(15, (int) ($item['durationMinutes'] ?? 60)),
                    'buffer_minutes' => max(0, (int) ($item['bufferMinutes'] ?? 15)),
                    'pricing_mode' => $item['pricingMode'] ?? 'fixed',
                    'price' => max(0, (float) ($item['price'] ?? 0)),
                    'original_price' => isset($item['originalPrice']) && $item['originalPrice'] !== '' ? (float) $item['originalPrice'] : null,
                    'price_tiers' => $item['priceTiers'] ?? [],
                    'addon_ids' => $item['addonIds'] ?? [],
                    'eligible_staff_ids' => $item['eligibleStaffIds'] ?? [],
                    'branch_ids' => $item['branchIds'] ?? [],
                    'booking_mode' => $item['bookingMode'] ?? 'instant',
                    'advance_required' => (bool) ($item['advancePaymentRequired'] ?? false),
                    'advance_amount_type' => $item['advanceAmountType'] ?? 'fixed',
                    'advance_amount' => max(0, (float) ($item['advanceAmountValue'] ?? 0)),
                    'is_popular' => (bool) ($item['isPopular'] ?? false),
                    'is_featured' => (bool) ($item['isFeatured'] ?? false),
                    'is_new' => (bool) ($item['isNew'] ?? false),
                    'is_offer' => (bool) ($item['isOffer'] ?? false),
                    'offer_badge_en' => $item['offerBadgeEn'] ?? null,
                    'offer_badge_bn' => $item['offerBadgeBn'] ?? null,
                    'is_bridal' => (bool) ($item['isBridal'] ?? false),
                    'status' => $item['status'] ?? 'Active',
                    'sort_order' => (int) ($item['sortOrder'] ?? $idx),
                    'is_active' => (bool) ($item['isActive'] ?? true),
                    'rating' => (float) ($item['rating'] ?? 5.0),
                    'review_count' => (int) ($item['reviewCount'] ?? 0),
                    'booking_count' => (int) ($item['bookingCount'] ?? 0),
                    'related_service_ids' => $item['relatedServiceIds'] ?? [],
                    'seo_title' => $item['seoTitle'] ?? null,
                    'seo_description' => $item['seoDescription'] ?? null,
                    'seo_image' => $item['seoImage'] ?? null,
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourService::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourService::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourService $s) => BeautyParlourSerializer::serviceToFrontend($s))->values()->all();
        });
    }

    public function syncAddons(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('addon-' . Str::random(8)));
                $model = ParlourAddon::where('frontend_id', $fid)->first() ?? new ParlourAddon();
                $model->fill([
                    'frontend_id' => $fid,
                    'name_en' => (string) ($item['nameEn'] ?? 'Add-on'),
                    'name_bn' => $item['nameBn'] ?? null,
                    'description_en' => $item['descriptionEn'] ?? null,
                    'description_bn' => $item['descriptionBn'] ?? null,
                    'price' => max(0, (float) ($item['price'] ?? 0)),
                    'duration_minutes' => max(0, (int) ($item['durationMinutes'] ?? 15)),
                    'compatible_category_ids' => $item['compatibleCategoryIds'] ?? [],
                    'compatible_service_ids' => $item['compatibleServiceIds'] ?? [],
                    'is_active' => (bool) ($item['isActive'] ?? true),
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourAddon::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourAddon::orderBy('id')->get()->map(fn (ParlourAddon $a) => BeautyParlourSerializer::addonToFrontend($a))->values()->all();
        });
    }

    public function syncPackages(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $idx => $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('pkg-' . Str::random(8)));
                $slug = (string) ($item['slug'] ?? Str::slug((string) ($item['nameEn'] ?? 'package-' . $idx)));
                $model = ParlourPackage::where('frontend_id', $fid)->first()
                    ?? ParlourPackage::where('slug', $slug)->first()
                    ?? new ParlourPackage();

                $model->fill([
                    'frontend_id' => $fid,
                    'slug' => $slug,
                    'name_en' => (string) ($item['nameEn'] ?? 'Beauty Package'),
                    'name_bn' => $item['nameBn'] ?? null,
                    'tagline_en' => $item['taglineEn'] ?? null,
                    'tagline_bn' => $item['taglineBn'] ?? null,
                    'description_en' => $item['descriptionEn'] ?? null,
                    'description_bn' => $item['descriptionBn'] ?? null,
                    'description' => $item['descriptionEn'] ?? null,
                    'image' => $item['image'] ?? null,
                    'service_ids' => $item['includedServiceIds'] ?? [],
                    'compatible_addon_ids' => $item['compatibleAddonIds'] ?? [],
                    'price' => max(0, (float) ($item['regularPrice'] ?? $item['packagePrice'] ?? 0)),
                    'discount_price' => max(0, (float) ($item['packagePrice'] ?? $item['regularPrice'] ?? 0)),
                    'total_duration_minutes' => max(15, (int) ($item['totalDurationMinutes'] ?? 60)),
                    'buffer_minutes' => max(0, (int) ($item['bufferMinutes'] ?? 15)),
                    'branch_ids' => $item['branchIds'] ?? [],
                    'booking_mode' => $item['bookingMode'] ?? 'instant',
                    'advance_payment_required' => (bool) ($item['advancePaymentRequired'] ?? false),
                    'advance_amount_value' => max(0, (float) ($item['advanceAmountValue'] ?? 0)),
                    'status' => $item['status'] ?? 'Active',
                    'start_date' => $item['startDate'] ?? null,
                    'end_date' => $item['endDate'] ?? null,
                    'is_featured' => (bool) ($item['isFeatured'] ?? false),
                    'is_bridal' => (bool) ($item['isBridal'] ?? false),
                    'is_active' => (bool) ($item['isActive'] ?? true),
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourPackage::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourPackage::orderBy('id')->get()->map(fn (ParlourPackage $p) => BeautyParlourSerializer::packageToFrontend($p))->values()->all();
        });
    }

    public function syncSpecialists(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('sp-' . Str::random(8)));
                $model = ParlourArtist::where('frontend_id', $fid)->first() ?? new ParlourArtist();
                $staffId = ! empty($item['hrStaffId']) && StaffMember::where('id', (int) $item['hrStaffId'])->exists()
                    ? (int) $item['hrStaffId']
                    : null;

                $model->fill([
                    'frontend_id' => $fid,
                    'staff_member_id' => $staffId,
                    'name_en' => (string) ($item['nameEn'] ?? 'Beauty Specialist'),
                    'name_bn' => $item['nameBn'] ?? null,
                    'designation_en' => $item['designationEn'] ?? null,
                    'designation_bn' => $item['designationBn'] ?? null,
                    'role_title' => $item['roleTitle'] ?? null,
                    'phone' => $item['phone'] ?? null,
                    'email' => $item['email'] ?? null,
                    'specialty' => is_array($item['specializationsEn'] ?? null) ? ($item['specializationsEn'][0] ?? null) : null,
                    'specializations_en' => $item['specializationsEn'] ?? [],
                    'specializations_bn' => $item['specializationsBn'] ?? [],
                    'skills_en' => $item['skillsEn'] ?? [],
                    'skills_bn' => $item['skillsBn'] ?? [],
                    'experience_years' => (int) ($item['experienceYears'] ?? 1),
                    'bio' => $item['bioEn'] ?? null,
                    'bio_bn' => $item['bioBn'] ?? null,
                    'assigned_service_ids' => $item['assignedServiceIds'] ?? [],
                    'branch_ids' => $item['branchIds'] ?? [],
                    'rating' => (float) ($item['rating'] ?? 5.0),
                    'review_count' => (int) ($item['reviewCount'] ?? 0),
                    'portfolio_images' => $item['portfolioImages'] ?? [],
                    'avatar_url' => $item['photo'] ?? null,
                    'working_hours' => $item['workingHours'] ?? BeautyParlourSerializer::defaultOpeningHours(),
                    'unavailable_dates' => $item['unavailableDates'] ?? [],
                    'holidays' => $item['holidays'] ?? [],
                    'availability_status' => $item['availabilityStatus'] ?? 'Available',
                    'commission_percent' => (float) ($item['commissionPercent'] ?? 0),
                    'is_booking_enabled' => $item['isBookingEnabled'] ?? true,
                    'is_active' => (bool) ($item['isActive'] ?? true),
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourArtist::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourArtist::orderBy('id')->get()->map(fn (ParlourArtist $a) => BeautyParlourSerializer::specialistToFrontend($a))->values()->all();
        });
    }

    public function syncGallery(array $items): array
    {
        return DB::transaction(function () use ($items): array {
            $keptIds = [];
            foreach ($items as $idx => $item) {
                if (! is_array($item)) {
                    continue;
                }
                $fid = (string) ($item['id'] ?? ('bgal-' . Str::random(8)));
                $model = ParlourBeforeAfterGallery::where('frontend_id', $fid)->first() ?? new ParlourBeforeAfterGallery();
                $image = (string) ($item['image'] ?? $item['afterImage'] ?? $item['beforeImage'] ?? '');
                $model->fill([
                    'frontend_id' => $fid,
                    'title' => (string) ($item['titleEn'] ?? 'Gallery Item'),
                    'title_bn' => $item['titleBn'] ?? null,
                    'category' => (string) ($item['category'] ?? 'Services'),
                    'image' => $image,
                    'service_ref_id' => $item['serviceId'] ?? null,
                    'before_image_url' => (string) ($item['beforeImage'] ?? $image),
                    'after_image_url' => (string) ($item['afterImage'] ?? $image),
                    'notes' => $item['captionEn'] ?? null,
                    'caption_en' => $item['captionEn'] ?? null,
                    'caption_bn' => $item['captionBn'] ?? null,
                    'is_published' => (bool) ($item['isActive'] ?? true),
                    'sort_order' => (int) ($item['sortOrder'] ?? $idx),
                ]);
                $model->save();
                $keptIds[] = $model->id;
            }
            if (count($items) > 0) {
                ParlourBeforeAfterGallery::whereNotIn('id', $keptIds)->delete();
            }

            return ParlourBeforeAfterGallery::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourBeforeAfterGallery $g) => BeautyParlourSerializer::galleryToFrontend($g))->values()->all();
        });
    }

    public function computeSlots(array $params): array
    {
        $branchId = (string) ($params['branchId'] ?? '');
        $date = (string) ($params['date'] ?? now()->toDateString());
        $duration = max(15, (int) ($params['durationMinutes'] ?? 60));
        $buffer = max(0, (int) ($params['bufferMinutes'] ?? 15));
        $preferredStaffId = ! empty($params['staffId']) && $params['staffId'] !== 'any' ? (string) $params['staffId'] : null;
        $serviceIds = is_array($params['serviceIds'] ?? null) ? array_map('strval', $params['serviceIds']) : [];
        $excludeBookingId = ! empty($params['excludeBookingId']) ? (string) $params['excludeBookingId'] : null;

        $branch = ParlourBranch::where('frontend_id', $branchId)
            ->when(is_numeric($branchId), fn ($q) => $q->orWhere('id', (int) $branchId))
            ->first()
            ?? ParlourBranch::where('is_active', true)->orderBy('id')->first();

        if (! $branch || ! $branch->is_active) {
            return [
                'ok' => true,
                'dateStatus' => 'closed',
                'reason' => 'Selected branch is unavailable.',
                'slots' => [],
            ];
        }

        $todayStr = now()->toDateString();
        if ($date < $todayStr) {
            return [
                'ok' => true,
                'dateStatus' => 'past',
                'reason' => 'Past dates cannot be booked.',
                'slots' => [],
            ];
        }

        $holidays = is_array($branch->holidays) ? $branch->holidays : [];
        if (in_array($date, $holidays, true)) {
            return [
                'ok' => true,
                'dateStatus' => 'holiday',
                'reason' => 'Branch is closed for a scheduled holiday.',
                'slots' => [],
            ];
        }

        $dayOfWeek = Carbon::parse($date)->dayOfWeek;
        $openTime = '10:00';
        $closeTime = '21:00';
        $isClosed = false;

        $specialHours = is_array($branch->special_hours) ? $branch->special_hours : [];
        $matchedSpecial = collect($specialHours)->firstWhere('date', $date);
        if (is_array($matchedSpecial)) {
            $isClosed = (bool) ($matchedSpecial['closed'] ?? false);
            $openTime = (string) ($matchedSpecial['open'] ?? $openTime);
            $closeTime = (string) ($matchedSpecial['close'] ?? $closeTime);
        } else {
            $openingHours = is_array($branch->opening_hours) ? $branch->opening_hours : BeautyParlourSerializer::defaultOpeningHours();
            $shift = collect($openingHours)->firstWhere('day', $dayOfWeek);
            if (is_array($shift)) {
                $isClosed = (bool) ($shift['off'] ?? false);
                $openTime = (string) ($shift['open'] ?? $openTime);
                $closeTime = (string) ($shift['close'] ?? $closeTime);
            }
        }

        if ($isClosed) {
            return [
                'ok' => true,
                'dateStatus' => 'closed',
                'reason' => 'Branch is closed on this day.',
                'openTime' => $openTime,
                'closeTime' => $closeTime,
                'slots' => [],
            ];
        }

        $branchFid = $branch->frontend_id ?: ('branch-' . $branch->id);
        $artists = ParlourArtist::where('is_active', true)->get()->filter(function (ParlourArtist $a) use ($branchFid, $date, $dayOfWeek, $preferredStaffId, $serviceIds): bool {
            if ($a->is_booking_enabled === false || ($a->availability_status ?? 'Available') === 'On Leave') {
                return false;
            }
            $artistId = $a->frontend_id ?: ('sp-' . $a->id);
            if ($preferredStaffId !== null && $artistId !== $preferredStaffId && (string) $a->id !== $preferredStaffId) {
                return false;
            }
            $bIds = is_array($a->branch_ids) ? array_map('strval', $a->branch_ids) : [];
            if (count($bIds) > 0 && ! in_array($branchFid, $bIds, true)) {
                return false;
            }
            $unavail = array_merge(
                is_array($a->unavailable_dates) ? $a->unavailable_dates : [],
                is_array($a->holidays) ? $a->holidays : []
            );
            if (in_array($date, $unavail, true)) {
                return false;
            }
            $wh = is_array($a->working_hours) ? $a->working_hours : [];
            $dayShift = collect($wh)->firstWhere('day', $dayOfWeek);
            if (is_array($dayShift) && ! empty($dayShift['off'])) {
                return false;
            }
            if (count($serviceIds) > 0 && is_array($a->assigned_service_ids) && count($a->assigned_service_ids) > 0) {
                $assigned = array_map('strval', $a->assigned_service_ids);
                if (count(array_intersect($serviceIds, $assigned)) === 0) {
                    return false;
                }
            }

            return true;
        })->values();

        if ($artists->isEmpty()) {
            return [
                'ok' => true,
                'dateStatus' => 'no_staff',
                'reason' => 'No beauty specialists are available on this date.',
                'openTime' => $openTime,
                'closeTime' => $closeTime,
                'slots' => [],
            ];
        }

        $activeStatuses = ['Requested', 'Confirmed', 'Checked In', 'In Progress', 'Rescheduled', 'Pending'];
        $dayBookings = BeautyBooking::whereDate('booking_date', $date)
            ->whereIn('status', $activeStatuses)
            ->get()
            ->filter(function (BeautyBooking $b) use ($branchFid, $branch, $excludeBookingId): bool {
                $bRef = $b->frontend_id ?: ('bb-' . $b->id);
                if ($excludeBookingId && ($bRef === $excludeBookingId || (string) $b->id === $excludeBookingId || $b->booking_code === $excludeBookingId)) {
                    return false;
                }
                if ($b->branch_id_ref && $b->branch_id_ref !== $branchFid && (int) $b->store_id !== $branch->id) {
                    return false;
                }

                return true;
            });

        $blockedSlots = collect(is_array($branch->blocked_slots) ? $branch->blocked_slots : [])
            ->filter(fn ($blk) => is_array($blk) && ($blk['date'] ?? '') === $date)
            ->values();

        $openMin = BeautyParlourSerializer::timeToMinutes($openTime);
        $closeMin = BeautyParlourSerializer::timeToMinutes($closeTime);
        $step = 30;
        $maxConcurrent = max(1, (int) ($branch->max_concurrent_bookings ?: 2));
        $nowMin = $date === $todayStr ? (now()->hour * 60 + now()->minute + 30) : -1;

        $slots = [];
        for ($start = $openMin; $start + $duration <= $closeMin; $start += $step) {
            $end = $start + $duration;
            $endWithBuffer = $end + $buffer;
            $startStr = BeautyParlourSerializer::minutesToTime($start);
            $endStr = BeautyParlourSerializer::minutesToTime($end);
            $period = $start < 720 ? 'morning' : ($start < 1020 ? 'afternoon' : 'evening');

            if ($nowMin > 0 && $start < $nowMin) {
                $slots[] = [
                    'time' => $startStr,
                    'endTime' => $endStr,
                    'available' => false,
                    'reason' => 'Past time',
                    'availableStaffIds' => [],
                    'period' => $period,
                ];
                continue;
            }

            $overlappingBookings = $dayBookings->filter(function (BeautyBooking $b) use ($start, $endWithBuffer): bool {
                $bs = BeautyParlourSerializer::timeToMinutes((string) ($b->time_slot ?: '10:00'));
                $bdur = max(15, (int) ($b->total_duration_minutes ?: 60));
                $bbuf = max(0, (int) ($b->buffer_minutes ?? 15));
                $be = $bs + $bdur + $bbuf;

                return $start < $be && $endWithBuffer > $bs;
            });

            if ($overlappingBookings->count() >= $maxConcurrent) {
                $slots[] = [
                    'time' => $startStr,
                    'endTime' => $endStr,
                    'available' => false,
                    'reason' => 'Branch capacity full',
                    'availableStaffIds' => [],
                    'period' => $period,
                ];
                continue;
            }

            $branchBlocked = $blockedSlots->contains(function (array $blk) use ($start, $end): bool {
                if (! empty($blk['staffId'])) {
                    return false;
                }
                $bs = BeautyParlourSerializer::timeToMinutes((string) ($blk['startTime'] ?? '00:00'));
                $be = BeautyParlourSerializer::timeToMinutes((string) ($blk['endTime'] ?? '23:59'));

                return $start < $be && $end > $bs;
            });

            if ($branchBlocked) {
                $slots[] = [
                    'time' => $startStr,
                    'endTime' => $endStr,
                    'available' => false,
                    'reason' => 'Blocked by parlour desk',
                    'availableStaffIds' => [],
                    'period' => $period,
                ];
                continue;
            }

            $availableStaffIds = [];
            foreach ($artists as $artist) {
                $aid = $artist->frontend_id ?: ('sp-' . $artist->id);
                $staffBlocked = $blockedSlots->contains(function (array $blk) use ($aid, $artist, $start, $end): bool {
                    if (empty($blk['staffId'])) {
                        return false;
                    }
                    if ((string) $blk['staffId'] !== $aid && (string) $blk['staffId'] !== (string) $artist->id) {
                        return false;
                    }
                    $bs = BeautyParlourSerializer::timeToMinutes((string) ($blk['startTime'] ?? '00:00'));
                    $be = BeautyParlourSerializer::timeToMinutes((string) ($blk['endTime'] ?? '23:59'));

                    return $start < $be && $end > $bs;
                });
                if ($staffBlocked) {
                    continue;
                }

                $busy = $overlappingBookings->contains(function (BeautyBooking $b) use ($aid, $artist): bool {
                    return $b->assigned_staff_id_ref === $aid || (int) $b->parlour_artist_id === $artist->id;
                });
                if (! $busy) {
                    $availableStaffIds[] = $aid;
                }
            }

            $slots[] = [
                'time' => $startStr,
                'endTime' => $endStr,
                'available' => count($availableStaffIds) > 0,
                'reason' => count($availableStaffIds) > 0 ? null : 'All specialists booked',
                'availableStaffIds' => $availableStaffIds,
                'period' => $period,
            ];
        }

        return [
            'ok' => true,
            'dateStatus' => 'open',
            'openTime' => $openTime,
            'closeTime' => $closeTime,
            'slots' => $slots,
        ];
    }

    public function createBooking(array $payload, bool $isAdmin = false, string $actor = 'Customer'): BeautyBooking
    {
        $serviceLocation = strtolower((string) ($payload['serviceLocation'] ?? $payload['service_location'] ?? 'in_parlour'));
        if ($serviceLocation !== 'in_parlour') {
            throw new RuntimeException('Only In-Parlour appointments are supported. Home service is not permitted.');
        }

        return DB::transaction(function () use ($payload, $isAdmin, $actor): BeautyBooking {
            $dateForLock = trim((string) ($payload['date'] ?? $payload['booking_date'] ?? ''));
            if ($dateForLock !== '') {
                // Row-level pessimistic lock prevents race-condition double booking on same artist/time
                BeautyBooking::where('booking_date', $dateForLock)->lockForUpdate()->get(['id']);
            }
            $branchId = trim((string) ($payload['branchId'] ?? $payload['branch_id_ref'] ?? ''));
            $branch = ParlourBranch::where('frontend_id', $branchId)
                ->when(is_numeric($branchId), fn ($q) => $q->orWhere('id', (int) $branchId))
                ->first()
                ?? ParlourBranch::where('is_active', true)->orderBy('id')->first();

            if (! $branch || ! $branch->is_active) {
                throw new RuntimeException('Selected parlour branch not found or inactive.');
            }
            $branchFid = $branch->frontend_id ?: ('branch-' . $branch->id);

            $date = trim((string) ($payload['date'] ?? $payload['booking_date'] ?? ''));
            $startTime = trim((string) ($payload['startTime'] ?? $payload['time_slot'] ?? ''));
            $customerName = trim((string) ($payload['customerName'] ?? $payload['customer_name'] ?? ''));
            $customerPhone = trim((string) ($payload['customerPhone'] ?? $payload['customer_phone'] ?? ''));
            if ($date === '' || $startTime === '' || $customerName === '' || strlen(preg_replace('/\D/', '', $customerPhone)) < 10) {
                throw new RuntimeException('Branch, date, time slot, customer name, and valid mobile number are required.');
            }

            $bookingType = ($payload['bookingType'] ?? 'service') === 'package' ? 'package' : 'service';
            $serviceSnapshots = [];
            $resolvedServiceIds = [];
            $baseSubtotal = 0.0;
            $totalDuration = 0;
            $maxBuffer = 0;
            $advanceRequired = 0.0;
            $primaryServiceModel = null;
            $pkgModel = null;
            $selectedTiers = is_array($payload['selectedTiers'] ?? null) ? $payload['selectedTiers'] : [];

            if ($bookingType === 'package') {
                $pkgKey = (string) ($payload['packageId'] ?? '');
                $pkgModel = ParlourPackage::where('frontend_id', $pkgKey)
                    ->when(is_numeric($pkgKey), fn ($q) => $q->orWhere('id', (int) $pkgKey))
                    ->first();
                if (! $pkgModel || ! $pkgModel->is_active) {
                    throw new RuntimeException('Selected beauty package not found.');
                }
                $resolvedServiceIds = is_array($pkgModel->service_ids) ? array_map('strval', $pkgModel->service_ids) : [];
                $baseSubtotal = (float) ($pkgModel->discount_price ?? $pkgModel->price);
                $totalDuration = max(15, (int) ($pkgModel->total_duration_minutes ?: 60));
                $maxBuffer = max(0, (int) ($pkgModel->buffer_minutes ?? 15));
                $advanceRequired = $pkgModel->advance_payment_required ? (float) ($pkgModel->advance_amount_value ?? 0) : 0.0;

                foreach ($resolvedServiceIds as $sid) {
                    $srv = ParlourService::where('frontend_id', $sid)->when(is_numeric($sid), fn ($q) => $q->orWhere('id', (int) $sid))->first();
                    if ($srv) {
                        $primaryServiceModel ??= $srv;
                        $serviceSnapshots[] = [
                            'serviceId' => $srv->frontend_id ?: ('bsrv-' . $srv->id),
                            'nameEn' => $srv->name_en,
                            'nameBn' => $srv->name_bn ?: $srv->name_en,
                            'price' => round((float) $srv->price, 2),
                            'durationMinutes' => (int) ($srv->duration_minutes ?: 30),
                        ];
                    }
                }
            } else {
                $reqIds = array_map('strval', is_array($payload['serviceIds'] ?? null) ? $payload['serviceIds'] : []);
                if (count($reqIds) === 0 && ! empty($payload['service_name'])) {
                    // Fallback support for legacy API payloads
                    $srv = ParlourService::where('name_en', (string) $payload['service_name'])->first();
                    if ($srv) {
                        $reqIds = [$srv->frontend_id ?: ('bsrv-' . $srv->id)];
                    }
                }
                $services = ParlourService::where(function ($q) use ($reqIds): void {
                    $q->whereIn('frontend_id', $reqIds);
                    $numeric = array_filter($reqIds, 'is_numeric');
                    if (count($numeric) > 0) {
                        $q->orWhereIn('id', array_map('intval', $numeric));
                    }
                })->get();

                if ($services->isEmpty()) {
                    throw new RuntimeException('Please select at least one valid beauty service.');
                }

                foreach ($services as $srv) {
                    $primaryServiceModel ??= $srv;
                    $sid = $srv->frontend_id ?: ('bsrv-' . $srv->id);
                    $resolvedServiceIds[] = $sid;

                    $unitPrice = (float) $srv->price;
                    $dur = (int) ($srv->duration_minutes ?: 30);
                    $tierEn = null;
                    $tierBn = null;
                    if (! empty($selectedTiers[$sid]) && is_array($srv->price_tiers)) {
                        $tier = collect($srv->price_tiers)->firstWhere('id', (string) $selectedTiers[$sid]);
                        if (is_array($tier)) {
                            $unitPrice = (float) ($tier['price'] ?? $unitPrice);
                            $dur = (int) ($tier['durationMinutes'] ?? $dur);
                            $tierEn = $tier['labelEn'] ?? null;
                            $tierBn = $tier['labelBn'] ?? null;
                        }
                    }

                    $baseSubtotal += $unitPrice;
                    $totalDuration += $dur;
                    $maxBuffer = max($maxBuffer, (int) ($srv->buffer_minutes ?? 0));
                    if ($srv->advance_required) {
                        $advanceRequired += ($srv->advance_amount_type === 'percent')
                            ? round(($unitPrice * (float) $srv->advance_amount) / 100)
                            : (float) $srv->advance_amount;
                    }
                    $serviceSnapshots[] = [
                        'serviceId' => $sid,
                        'nameEn' => $srv->name_en,
                        'nameBn' => $srv->name_bn ?: $srv->name_en,
                        'price' => round($unitPrice, 2),
                        'durationMinutes' => $dur,
                        'tierLabelEn' => $tierEn,
                        'tierLabelBn' => $tierBn,
                    ];
                }
            }

            $addonIds = array_map('strval', is_array($payload['addonIds'] ?? null) ? $payload['addonIds'] : []);
            $addons = count($addonIds) > 0
                ? ParlourAddon::where(function ($q) use ($addonIds): void {
                    $q->whereIn('frontend_id', $addonIds);
                    $numeric = array_filter($addonIds, 'is_numeric');
                    if (count($numeric) > 0) {
                        $q->orWhereIn('id', array_map('intval', $numeric));
                    }
                })->get()
                : collect();

            $addonSnapshots = $addons->map(fn (ParlourAddon $a) => [
                'addonId' => $a->frontend_id ?: ('addon-' . $a->id),
                'nameEn' => $a->name_en,
                'nameBn' => $a->name_bn ?: $a->name_en,
                'price' => round((float) $a->price, 2),
                'durationMinutes' => (int) ($a->duration_minutes ?: 15),
            ])->values()->all();
            $addonTotal = (float) $addons->sum('price');
            $totalDuration = max(15, $totalDuration + (int) $addons->sum('duration_minutes'));

            $preferredStaffId = ! empty($payload['preferredStaffId']) && $payload['preferredStaffId'] !== 'any'
                ? (string) $payload['preferredStaffId']
                : null;
            $staffSelectionType = $preferredStaffId ? 'preferred' : 'any_available';

            $slotCheck = $this->computeSlots([
                'branchId' => $branchFid,
                'date' => $date,
                'durationMinutes' => $totalDuration,
                'bufferMinutes' => $maxBuffer,
                'staffId' => $preferredStaffId,
                'serviceIds' => $resolvedServiceIds,
            ]);

            if (($slotCheck['dateStatus'] ?? 'closed') !== 'open') {
                throw new RuntimeException((string) ($slotCheck['reason'] ?? 'Selected branch date is closed or has no available staff.'));
            }
            $matchedSlot = collect($slotCheck['slots'] ?? [])->firstWhere('time', $startTime);
            if (! is_array($matchedSlot) || empty($matchedSlot['available']) || empty($matchedSlot['availableStaffIds'])) {
                throw new RuntimeException((string) ($matchedSlot['reason'] ?? 'Selected time slot is no longer available.'));
            }

            $availIds = $matchedSlot['availableStaffIds'];
            $chosenStaffId = $preferredStaffId && in_array($preferredStaffId, $availIds, true)
                ? $preferredStaffId
                : (string) $availIds[0];

            $artist = ParlourArtist::where('frontend_id', $chosenStaffId)
                ->when(is_numeric($chosenStaffId), fn ($q) => $q->orWhere('id', (int) $chosenStaffId))
                ->first();

            $discountAmount = max(0.0, (float) ($payload['discountAmount'] ?? 0));
            $couponCode = ! empty($payload['couponCode']) ? strtoupper(trim((string) $payload['couponCode'])) : null;
            if ($couponCode && $discountAmount <= 0) {
                $coupon = Coupon::where('code', $couponCode)->where('status', 'Active')->first();
                if ($coupon && in_array($coupon->division, ['All', 'Beauty Parlour'], true)) {
                    $gross = $baseSubtotal + $addonTotal;
                    if ($coupon->discount_type === 'percentage') {
                        $discountAmount = round(($gross * (float) $coupon->discount_value) / 100, 2);
                        if ($coupon->max_discount_amount) {
                            $discountAmount = min($discountAmount, (float) $coupon->max_discount_amount);
                        }
                    } elseif ($coupon->discount_type === 'fixed') {
                        $discountAmount = min($gross, (float) $coupon->discount_value);
                    }
                    $coupon->increment('used_count');
                }
            }

            $totalAmount = max(0.0, round($baseSubtotal + $addonTotal - $discountAmount, 2));
            $paidAmount = min($totalAmount, max(0.0, (float) ($payload['paidAmount'] ?? $payload['advance_paid'] ?? 0)));
            $remainingAmount = max(0.0, round($totalAmount - $paidAmount, 2));
            $paymentStatus = ($paidAmount >= $totalAmount && $totalAmount > 0)
                ? 'Paid'
                : ($paidAmount > 0 ? 'Partially Paid' : 'Pending Payment');

            $allowedMethods = ['Pay at Parlour', 'Cash', 'bKash', 'Nagad', 'Rocket', 'Bank'];
            $safeMethod = in_array((string) ($payload['paymentMethod'] ?? ''), $allowedMethods, true)
                ? (string) $payload['paymentMethod']
                : 'Pay at Parlour';
            $paymentOption = in_array((string) ($payload['paymentOption'] ?? ''), ['pay_at_parlour', 'advance', 'full'], true)
                ? (string) $payload['paymentOption']
                : ($paidAmount >= $totalAmount && $totalAmount > 0 ? 'full' : ($paidAmount > 0 ? 'advance' : 'pay_at_parlour'));

            $paymentRecords = [];
            if ($paidAmount > 0) {
                $paymentRecords[] = [
                    'id' => 'bpay-' . Str::random(8),
                    'method' => $safeMethod,
                    'paymentOption' => $paymentOption,
                    'amount' => $paidAmount,
                    'referenceTrxId' => $payload['referenceTrxId'] ?? null,
                    'senderNumber' => $payload['senderNumber'] ?? null,
                    'paidAt' => now()->toIso8601String(),
                    'verified' => $isAdmin || $safeMethod === 'Cash',
                ];
            }

            $nextSeq = (int) (BeautyBooking::max('id') ?? 0) + 1;
            $bookingNumber = 'ALV-BK-' . str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);
            while (BeautyBooking::where('booking_code', $bookingNumber)->exists()) {
                $nextSeq++;
                $bookingNumber = 'ALV-BK-' . str_pad((string) $nextSeq, 5, '0', STR_PAD_LEFT);
            }

            $normPhone = $this->otp->normalizePhone($customerPhone);
            $customer = ! empty($payload['customerId']) && is_numeric($payload['customerId'])
                ? Customer::find((int) $payload['customerId'])
                : Customer::where('phone', $normPhone)->first();

            $bookingMode = ($pkgModel?->booking_mode ?? $primaryServiceModel?->booking_mode ?? 'instant') === 'request' ? 'request' : 'instant';
            $initialStatus = $isAdmin
                ? (($payload['initialStatus'] ?? '') === 'Requested' ? 'Requested' : 'Confirmed')
                : ($bookingMode === 'request' ? 'Requested' : 'Confirmed');

            $endTime = BeautyParlourSerializer::minutesToTime(BeautyParlourSerializer::timeToMinutes($startTime) + $totalDuration);
            $source = in_array((string) ($payload['source'] ?? ''), ['Website', 'Admin', 'Phone', 'Walk-in'], true)
                ? (string) $payload['source']
                : ($isAdmin ? 'Admin' : 'Website');

            $booking = BeautyBooking::create([
                'frontend_id' => 'bb-' . strtolower(Str::random(10)),
                'booking_code' => $bookingNumber,
                'booking_type' => $bookingType,
                'service_location' => 'in_parlour',
                'branch_id_ref' => $branchFid,
                'branch_name' => $branch->name_en,
                'branch_name_bn' => $branch->name_bn ?: $branch->name_en,
                'customer_id' => $customer?->id,
                'customer_ref_id' => ! empty($payload['customerId']) ? (string) $payload['customerId'] : ($customer ? (string) $customer->id : null),
                'customer_name' => $customerName,
                'customer_phone' => $normPhone ?: $customerPhone,
                'customer_email' => $payload['customerEmail'] ?? null,
                'service_name' => count($serviceSnapshots) > 0
                    ? collect($serviceSnapshots)->pluck('nameEn')->implode(', ')
                    : ($pkgModel?->name_en ?? 'Beauty Service'),
                'service_ids' => $resolvedServiceIds,
                'service_snapshots' => $serviceSnapshots,
                'parlour_service_id' => $primaryServiceModel?->id,
                'parlour_package_id' => $pkgModel?->id,
                'package_id_ref' => $pkgModel ? ($pkgModel->frontend_id ?: ('pkg-' . $pkgModel->id)) : null,
                'package_name_en' => $pkgModel?->name_en,
                'package_name_bn' => $pkgModel?->name_bn,
                'addon_ids' => array_map(fn ($a) => $a['addonId'], $addonSnapshots),
                'addon_snapshots' => $addonSnapshots,
                'parlour_artist_id' => $artist?->id,
                'staff_selection_type' => $staffSelectionType,
                'assigned_staff_id_ref' => $artist ? ($artist->frontend_id ?: ('sp-' . $artist->id)) : $chosenStaffId,
                'specialist_name' => $artist?->name_en,
                'assigned_staff_name_bn' => $artist?->name_bn ?: $artist?->name_en,
                'booking_date' => $date,
                'time_slot' => $startTime,
                'end_time' => $endTime,
                'total_duration_minutes' => $totalDuration,
                'buffer_minutes' => $maxBuffer,
                'service_fee' => $baseSubtotal,
                'subtotal' => $baseSubtotal,
                'addon_total' => $addonTotal,
                'advance_required_amount' => $advanceRequired,
                'advance_paid' => $paidAmount,
                'remaining_amount' => $remainingAmount,
                'discount_amount' => $discountAmount,
                'coupon_code' => $couponCode,
                'total_amount' => $totalAmount,
                'payment_status' => $paymentStatus,
                'payment_records' => $paymentRecords,
                'status' => $initialStatus,
                'source' => $source,
                'booking_mode' => $bookingMode,
                'status_history' => [[
                    'id' => 'bhist-' . Str::random(8),
                    'previousStatus' => null,
                    'newStatus' => $initialStatus,
                    'actor' => $actor,
                    'actorRole' => $isAdmin ? 'staff' : 'customer',
                    'timestamp' => now()->toIso8601String(),
                    'reason' => "Created via {$source}",
                ]],
                'special_notes' => $payload['specialNotes'] ?? null,
                'admin_note' => $payload['adminNote'] ?? null,
                'chair_or_room' => $payload['chairOrRoom'] ?? null,
                'rescheduled_count' => 0,
            ]);

            if ($paidAmount > 0 && ($isAdmin || $safeMethod === 'Cash')) {
                $this->postFinancialEntry($booking, $paidAmount, $safeMethod, 'Income', $actor);
            }

            if ($primaryServiceModel) {
                $primaryServiceModel->increment('booking_count');
            }

            return $booking;
        });
    }

    public function resolveBooking(string $bookingKey): BeautyBooking
    {
        $booking = BeautyBooking::where('frontend_id', $bookingKey)
            ->orWhere('booking_code', $bookingKey)
            ->when(is_numeric($bookingKey), fn ($q) => $q->orWhere('id', (int) $bookingKey))
            ->first();

        if (! $booking) {
            throw new RuntimeException('Beauty booking not found.');
        }

        return $booking;
    }

    public function handleCustomerReschedule(string $bookingKey, array $payload): BeautyBooking
    {
        return DB::transaction(function () use ($bookingKey, $payload): BeautyBooking {
            $booking = $this->resolveBooking($bookingKey);
            $this->assertCustomerOwnership($booking, $payload);

            if (! in_array($booking->status, ['Requested', 'Confirmed', 'Rescheduled'], true)) {
                throw new RuntimeException("Bookings in {$booking->status} status cannot be rescheduled.");
            }

            $newDate = trim((string) ($payload['date'] ?? $payload['booking_date'] ?? ''));
            $newStart = trim((string) ($payload['startTime'] ?? $payload['time_slot'] ?? ''));
            if ($newDate === '' || $newStart === '') {
                throw new RuntimeException('New date and start time are required.');
            }

            $preferredStaffId = ! empty($payload['preferredStaffId']) && $payload['preferredStaffId'] !== 'any'
                ? (string) $payload['preferredStaffId']
                : $booking->assigned_staff_id_ref;

            $slotCheck = $this->computeSlots([
                'branchId' => $booking->branch_id_ref ?: 'branch-1',
                'date' => $newDate,
                'durationMinutes' => (int) ($booking->total_duration_minutes ?: 60),
                'bufferMinutes' => (int) ($booking->buffer_minutes ?? 15),
                'staffId' => $preferredStaffId,
                'serviceIds' => is_array($booking->service_ids) ? $booking->service_ids : [],
                'excludeBookingId' => $booking->frontend_id ?: (string) $booking->id,
            ]);

            $matched = collect($slotCheck['slots'] ?? [])->firstWhere('time', $newStart);
            if (($slotCheck['dateStatus'] ?? '') !== 'open' || ! is_array($matched) || empty($matched['available'])) {
                throw new RuntimeException((string) ($matched['reason'] ?? $slotCheck['reason'] ?? 'Selected time slot is unavailable.'));
            }

            $avail = $matched['availableStaffIds'] ?? [];
            $staffRef = $preferredStaffId && in_array($preferredStaffId, $avail, true) ? $preferredStaffId : ($avail[0] ?? null);
            $artist = $staffRef ? ParlourArtist::where('frontend_id', $staffRef)->when(is_numeric($staffRef), fn ($q) => $q->orWhere('id', (int) $staffRef))->first() : null;

            $history = is_array($booking->status_history) ? $booking->status_history : [];
            $history[] = [
                'id' => 'bhist-' . Str::random(8),
                'previousStatus' => $booking->status,
                'newStatus' => 'Confirmed',
                'actor' => $booking->customer_name,
                'actorRole' => 'customer',
                'timestamp' => now()->toIso8601String(),
                'reason' => $payload['reason'] ?? "Rescheduled to {$newDate} {$newStart}",
            ];

            $duration = max(15, (int) ($booking->total_duration_minutes ?: 60));
            $booking->update([
                'booking_date' => $newDate,
                'time_slot' => $newStart,
                'end_time' => BeautyParlourSerializer::minutesToTime(BeautyParlourSerializer::timeToMinutes($newStart) + $duration),
                'parlour_artist_id' => $artist?->id ?? $booking->parlour_artist_id,
                'assigned_staff_id_ref' => $artist ? ($artist->frontend_id ?: ('sp-' . $artist->id)) : $staffRef,
                'specialist_name' => $artist?->name_en ?? $booking->specialist_name,
                'assigned_staff_name_bn' => $artist?->name_bn ?? $booking->assigned_staff_name_bn,
                'status' => 'Confirmed',
                'rescheduled_count' => ((int) $booking->rescheduled_count) + 1,
                'status_history' => $history,
            ]);

            return $booking->fresh();
        });
    }

    public function handleCustomerCancel(string $bookingKey, array $payload): BeautyBooking
    {
        return DB::transaction(function () use ($bookingKey, $payload): BeautyBooking {
            $booking = $this->resolveBooking($bookingKey);
            $this->assertCustomerOwnership($booking, $payload);

            if (in_array($booking->status, ['Completed', 'Cancelled', 'Rejected'], true)) {
                throw new RuntimeException("Booking is already {$booking->status}.");
            }

            $history = is_array($booking->status_history) ? $booking->status_history : [];
            $history[] = [
                'id' => 'bhist-' . Str::random(8),
                'previousStatus' => $booking->status,
                'newStatus' => 'Cancelled',
                'actor' => $booking->customer_name,
                'actorRole' => 'customer',
                'timestamp' => now()->toIso8601String(),
                'reason' => $payload['reason'] ?? 'Cancelled by customer',
            ];

            $booking->update([
                'status' => 'Cancelled',
                'cancellation_reason' => (string) ($payload['reason'] ?? 'Cancelled by customer'),
                'cancelled_at' => now(),
                'status_history' => $history,
            ]);

            return $booking->fresh();
        });
    }

    public function handleAdminAction(string $bookingKey, array $payload, string $actor = 'Admin'): BeautyBooking
    {
        return DB::transaction(function () use ($bookingKey, $payload, $actor): BeautyBooking {
            $booking = $this->resolveBooking($bookingKey);
            $action = trim((string) ($payload['action'] ?? ''));
            $history = is_array($booking->status_history) ? $booking->status_history : [];

            $statusMap = [
                'confirm' => 'Confirmed',
                'reject' => 'Rejected',
                'cancel' => 'Cancelled',
                'checkin' => 'Checked In',
                'start_service' => 'In Service',
                'complete' => 'Completed',
                'no_show' => 'No-Show',
            ];

            if (isset($statusMap[$action])) {
                $target = $statusMap[$action];
                if (in_array($booking->status, ['Completed', 'Cancelled'], true) && $target !== $booking->status) {
                    throw new RuntimeException("Cannot transition a booking that is already {$booking->status}.");
                }
                if ($target === 'In Service' && ! in_array($booking->status, ['Confirmed', 'Checked In', 'Rescheduled'], true)) {
                    throw new RuntimeException('Appointment must be Confirmed or Checked In before starting service.');
                }
                if ($target === 'Completed' && ! in_array($booking->status, ['Checked In', 'In Service', 'In Progress', 'Confirmed'], true)) {
                    throw new RuntimeException('Appointment must be Confirmed, Checked In, or In Service before completing.');
                }

                $updates = ['status' => $target];
                if ($target === 'Checked In' && ! $booking->checked_in_at) {
                    $updates['checked_in_at'] = now();
                }
                if ($target === 'In Service' && ! $booking->started_at) {
                    $updates['started_at'] = now();
                }
                if ($target === 'Completed') {
                    $updates['completed_at'] = now();
                    if (! $booking->started_at) {
                        $updates['started_at'] = now();
                    }
                    $this->inventory->deductConsumablesForBooking($booking, $actor);
                    if ($booking->customer_package_id) {
                        $this->redeemCustomerPackageSession((int) $booking->customer_package_id, $booking->id, $actor, "Auto-redeemed on completion of {$booking->booking_code}");
                    }
                }
                if (in_array($action, ['cancel', 'reject'], true)) {
                    $updates['cancellation_reason'] = trim((string) ($payload['reason'] ?? "{$action} by {$actor}"));
                    $updates['cancelled_at'] = now();
                    $updates['cancelled_by'] = $actor;
                }
                $history[] = [
                    'id' => 'bhist-' . Str::random(8),
                    'previousStatus' => $booking->status,
                    'newStatus' => $target,
                    'actor' => $actor,
                    'actorRole' => 'staff',
                    'timestamp' => now()->toIso8601String(),
                    'reason' => $payload['reason'] ?? null,
                ];
                $updates['status_history'] = $history;
                $booking->update($updates);

                return $booking->fresh();
            }

            if ($action === 'reschedule') {
                $newDate = trim((string) ($payload['date'] ?? $booking->booking_date?->toDateString() ?? now()->toDateString()));
                $newStart = trim((string) ($payload['startTime'] ?? $booking->time_slot ?? '10:00'));
                $branchKey = (string) ($payload['branchId'] ?? $booking->branch_id_ref ?? '');
                $staffKey = ! empty($payload['staffId']) && $payload['staffId'] !== 'any'
                    ? (string) $payload['staffId']
                    : $booking->assigned_staff_id_ref;

                $branch = ParlourBranch::where('frontend_id', $branchKey)
                    ->when(is_numeric($branchKey), fn ($q) => $q->orWhere('id', (int) $branchKey))
                    ->first() ?? ParlourBranch::where('is_active', true)->first();

                $slotCheck = $this->computeSlots([
                    'branchId' => $branch ? ($branch->frontend_id ?: ('branch-' . $branch->id)) : $branchKey,
                    'date' => $newDate,
                    'durationMinutes' => (int) ($booking->total_duration_minutes ?: 60),
                    'bufferMinutes' => (int) ($booking->buffer_minutes ?? 15),
                    'staffId' => $staffKey,
                    'excludeBookingId' => $booking->frontend_id ?: (string) $booking->id,
                ]);
                $matched = collect($slotCheck['slots'] ?? [])->firstWhere('time', $newStart);
                if (($slotCheck['dateStatus'] ?? '') !== 'open' || ! is_array($matched) || empty($matched['available'])) {
                    throw new RuntimeException((string) ($matched['reason'] ?? $slotCheck['reason'] ?? 'Selected reschedule slot is unavailable.'));
                }

                $avail = $matched['availableStaffIds'] ?? [];
                $chosenStaff = $staffKey && in_array($staffKey, $avail, true) ? $staffKey : ($avail[0] ?? null);
                $artist = $chosenStaff ? ParlourArtist::where('frontend_id', $chosenStaff)->when(is_numeric($chosenStaff), fn ($q) => $q->orWhere('id', (int) $chosenStaff))->first() : null;

                $duration = max(15, (int) ($booking->total_duration_minutes ?: 60));
                $history[] = [
                    'id' => 'bhist-' . Str::random(8),
                    'previousStatus' => $booking->status,
                    'newStatus' => 'Confirmed',
                    'actor' => $actor,
                    'actorRole' => 'staff',
                    'timestamp' => now()->toIso8601String(),
                    'reason' => $payload['reason'] ?? "Rescheduled to {$newDate} {$newStart}",
                ];

                $booking->update([
                    'branch_id_ref' => $branch ? ($branch->frontend_id ?: ('branch-' . $branch->id)) : $booking->branch_id_ref,
                    'branch_name' => $branch?->name_en ?? $booking->branch_name,
                    'branch_name_bn' => $branch?->name_bn ?? $booking->branch_name_bn,
                    'booking_date' => $newDate,
                    'time_slot' => $newStart,
                    'end_time' => BeautyParlourSerializer::minutesToTime(BeautyParlourSerializer::timeToMinutes($newStart) + $duration),
                    'parlour_artist_id' => $artist?->id ?? $booking->parlour_artist_id,
                    'assigned_staff_id_ref' => $artist ? ($artist->frontend_id ?: ('sp-' . $artist->id)) : $chosenStaff,
                    'specialist_name' => $artist?->name_en ?? $booking->specialist_name,
                    'assigned_staff_name_bn' => $artist?->name_bn ?? $booking->assigned_staff_name_bn,
                    'status' => 'Confirmed',
                    'rescheduled_count' => ((int) $booking->rescheduled_count) + 1,
                    'status_history' => $history,
                ]);

                return $booking->fresh();
            }

            if ($action === 'assign_staff' || $action === 'assign_branch') {
                $branchKey = (string) ($payload['branchId'] ?? $booking->branch_id_ref ?? '');
                $staffKey = (string) ($payload['staffId'] ?? $booking->assigned_staff_id_ref ?? '');
                $branch = ParlourBranch::where('frontend_id', $branchKey)
                    ->when(is_numeric($branchKey), fn ($q) => $q->orWhere('id', (int) $branchKey))
                    ->first();
                $artist = ParlourArtist::where('frontend_id', $staffKey)
                    ->when(is_numeric($staffKey), fn ($q) => $q->orWhere('id', (int) $staffKey))
                    ->first();

                $history[] = [
                    'id' => 'bhist-' . Str::random(8),
                    'previousStatus' => $booking->status,
                    'newStatus' => $booking->status,
                    'actor' => $actor,
                    'actorRole' => 'staff',
                    'timestamp' => now()->toIso8601String(),
                    'reason' => 'Assigned ' . ($artist?->name_en ?? $staffKey),
                ];

                $booking->update([
                    'branch_id_ref' => $branch ? ($branch->frontend_id ?: ('branch-' . $branch->id)) : $booking->branch_id_ref,
                    'branch_name' => $branch?->name_en ?? $booking->branch_name,
                    'branch_name_bn' => $branch?->name_bn ?? $booking->branch_name_bn,
                    'parlour_artist_id' => $artist?->id ?? $booking->parlour_artist_id,
                    'assigned_staff_id_ref' => $artist ? ($artist->frontend_id ?: ('sp-' . $artist->id)) : $staffKey,
                    'specialist_name' => $artist?->name_en ?? $booking->specialist_name,
                    'assigned_staff_name_bn' => $artist?->name_bn ?? $booking->assigned_staff_name_bn,
                    'status_history' => $history,
                ]);

                return $booking->fresh();
            }

            if ($action === 'add_payment') {
                $amount = max(0.0, (float) ($payload['amount'] ?? 0));
                if ($amount <= 0) {
                    throw new RuntimeException('Payment amount must be greater than zero.');
                }
                $newPaid = min((float) $booking->total_amount, round((float) $booking->advance_paid + $amount, 2));
                $newRem = max(0.0, round((float) $booking->total_amount - $newPaid, 2));
                $method = (string) ($payload['method'] ?? 'Cash');
                $records = is_array($booking->payment_records) ? $booking->payment_records : [];
                $records[] = [
                    'id' => 'bpay-' . Str::random(8),
                    'method' => $method,
                    'paymentOption' => $newRem <= 0 ? 'full' : 'advance',
                    'amount' => $amount,
                    'referenceTrxId' => $payload['referenceTrxId'] ?? null,
                    'senderNumber' => $payload['senderNumber'] ?? null,
                    'paidAt' => now()->toIso8601String(),
                    'verified' => true,
                ];

                $booking->update([
                    'advance_paid' => $newPaid,
                    'remaining_amount' => $newRem,
                    'payment_status' => ($newRem <= 0 && (float) $booking->total_amount > 0) ? 'Paid' : 'Partially Paid',
                    'payment_records' => $records,
                ]);

                $this->postFinancialEntry($booking, $amount, $method, 'Income', $actor);

                return $booking->fresh();
            }

            if ($action === 'refund') {
                $refundAmt = max(0.0, (float) ($payload['amount'] ?? $booking->advance_paid ?? 0));
                $history[] = [
                    'id' => 'bhist-' . Str::random(8),
                    'previousStatus' => $booking->status,
                    'newStatus' => $booking->status,
                    'actor' => $actor,
                    'actorRole' => 'staff',
                    'timestamp' => now()->toIso8601String(),
                    'reason' => "Refunded ৳{$refundAmt}",
                ];

                $booking->update([
                    'refund_amount' => $refundAmt,
                    'payment_status' => 'Refunded',
                    'refund_status' => $refundAmt >= (float) $booking->advance_paid ? 'Eligible Full Refund' : 'Partial After Fee',
                    'status_history' => $history,
                ]);

                if ($refundAmt > 0) {
                    $this->postFinancialEntry($booking, $refundAmt, (string) ($payload['method'] ?? 'Cash'), 'Refund', $actor);
                }

                return $booking->fresh();
            }

            if ($action === 'update_notes') {
                $updates = [];
                if (array_key_exists('adminNote', $payload)) {
                    $updates['admin_note'] = $payload['adminNote'];
                }
                if (array_key_exists('staffNote', $payload)) {
                    $updates['staff_note'] = $payload['staffNote'];
                }
                if (array_key_exists('chairOrRoom', $payload)) {
                    $updates['chair_or_room'] = $payload['chairOrRoom'];
                }
                if (count($updates) > 0) {
                    $booking->update($updates);
                }

                return $booking->fresh();
            }

            // Legacy direct status update compatibility
            if (! empty($payload['status'])) {
                $booking->update(['status' => (string) $payload['status']]);
            }

            return $booking->fresh();
        });
    }

    public function toggleBranchBlockedSlot(array $payload): ParlourBranch
    {
        $branchKey = trim((string) ($payload['branchId'] ?? ''));
        $branch = ParlourBranch::where('frontend_id', $branchKey)
            ->when(is_numeric($branchKey), fn ($q) => $q->orWhere('id', (int) $branchKey))
            ->first();

        if (! $branch) {
            throw new RuntimeException('Branch not found.');
        }

        $blocked = is_array($branch->blocked_slots) ? $branch->blocked_slots : [];
        if (($payload['op'] ?? 'block') === 'unblock') {
            $blockId = (string) ($payload['blockId'] ?? '');
            $blocked = array_values(array_filter($blocked, fn ($s) => is_array($s) && ($s['id'] ?? '') !== $blockId));
        } else {
            array_unshift($blocked, [
                'id' => 'blk-' . Str::random(8),
                'date' => (string) ($payload['date'] ?? now()->toDateString()),
                'startTime' => (string) ($payload['startTime'] ?? '10:00'),
                'endTime' => (string) ($payload['endTime'] ?? '11:00'),
                'staffId' => ! empty($payload['staffId']) ? (string) $payload['staffId'] : null,
                'reason' => (string) ($payload['reason'] ?? 'Admin blocked slot'),
            ]);
        }

        $branch->update(['blocked_slots' => $blocked]);

        return $branch->fresh();
    }

    public function handleReviewAction(string $reviewKey, array $payload): ?CustomerReview
    {
        $review = CustomerReview::where('frontend_id', $reviewKey)
            ->when(is_numeric($reviewKey), fn ($q) => $q->orWhere('id', (int) $reviewKey))
            ->first();

        if (! $review) {
            throw new RuntimeException('Review not found.');
        }

        $action = (string) ($payload['action'] ?? '');
        if ($action === 'delete') {
            $review->delete();

            return null;
        }
        if ($action === 'approve') {
            $review->update(['status' => 'Approved']);
        } elseif ($action === 'reject') {
            $review->update(['status' => 'Rejected']);
        } elseif ($action === 'hide') {
            $review->update(['status' => 'Hidden']);
        } elseif ($action === 'reply') {
            $review->update(['reply' => trim((string) ($payload['reply'] ?? ''))]);
        } elseif ($action === 'report') {
            $review->increment('reported_count');
        } elseif (! empty($payload['status'])) {
            $review->update(['status' => (string) $payload['status']]);
        }

        return $review->fresh(['product', 'parlourService']);
    }

    private function assertCustomerOwnership(BeautyBooking $booking, array $payload): void
    {
        $phone = trim((string) ($payload['customerPhone'] ?? ''));
        $custId = trim((string) ($payload['customerId'] ?? ''));

        if ($phone !== '') {
            $normReq = $this->otp->normalizePhone($phone);
            $normBooking = $this->otp->normalizePhone((string) $booking->customer_phone);
            if ($normReq !== '' && $normBooking !== '' && $normReq !== $normBooking) {
                throw new RuntimeException('Phone number does not match this appointment.');
            }
        } elseif ($custId !== '' && $booking->customer_ref_id && $custId !== (string) $booking->customer_ref_id) {
            throw new RuntimeException('Unauthorized appointment modification attempt.');
        }
    }

    private function postFinancialEntry(BeautyBooking $booking, float $amount, string $method, string $type, string $actor): void
    {
        if ($amount <= 0) {
            return;
        }

        $txType = $type === 'Refund' ? 'Refund' : 'Income';
        $refNo = 'FIN-BP-' . $booking->booking_code . '-' . strtoupper(Str::random(5));

        $account = BankMfsAccount::where('is_active', true)
            ->where('provider', $method === 'Pay at Parlour' ? 'Cash' : $method)
            ->orderByDesc('is_default')
            ->first();

        FinancialTransaction::create([
            'reference_no' => $refNo,
            'type' => $txType,
            'division' => 'Beauty Parlour',
            'category' => $txType === 'Refund' ? 'Parlour Refund' : 'Beauty Parlour Booking',
            'payment_method' => $method === 'Pay at Parlour' ? 'Cash' : $method,
            'from_account_id' => $txType === 'Refund' ? $account?->id : null,
            'to_account_id' => $txType === 'Income' ? $account?->id : null,
            'amount' => $amount,
            'fee' => 0,
            'net_amount' => $txType === 'Refund' ? -$amount : $amount,
            'status' => 'Completed',
            'notes' => "{$txType} for booking {$booking->booking_code} ({$booking->customer_name})",
            'created_by' => $actor,
            'transacted_at' => now(),
        ]);

        if ($account) {
            if ($txType === 'Income') {
                $account->increment('current_balance', $amount);
            } else {
                $account->decrement('current_balance', $amount);
            }
        }
    }

    public function dashboardSummary(): array
    {
        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();

        $lowStockCount = Product::where(function ($q): void {
            $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true);
        })->whereColumn('stock_qty', '<=', 'low_stock_threshold')->count();

        $expiringCount = Product::where(function ($q): void {
            $q->where('division', 'Beauty Parlour')->orWhere('parlour_consumable', true);
        })->whereNotNull('expiry_date')->where('expiry_date', '<=', now()->addDays(30)->toDateString())->count();

        $todayRevenue = (float) FinancialTransaction::where('division', 'Beauty Parlour')
            ->where('type', 'Income')
            ->whereDate('transacted_at', $today)
            ->sum('amount');

        $monthlyRevenue = (float) FinancialTransaction::where('division', 'Beauty Parlour')
            ->where('type', 'Income')
            ->whereDate('transacted_at', '>=', $monthStart)
            ->sum('amount');

        $pendingPayments = (float) BeautyInvoice::where('payment_status', '!=', 'Paid')
            ->where('status', 'Issued')
            ->sum('due_amount');

        return [
            'todays_appointments' => BeautyBooking::whereDate('booking_date', $today)->count(),
            'upcoming_appointments' => BeautyBooking::whereDate('booking_date', '>', $today)->whereIn('status', ['Pending', 'Requested', 'Confirmed', 'Rescheduled'])->count(),
            'completed_appointments' => BeautyBooking::where('status', 'Completed')->count(),
            'cancelled_appointments' => BeautyBooking::where('status', 'Cancelled')->count(),
            'no_show_appointments' => BeautyBooking::whereIn('status', ['No-Show', 'No Show'])->count(),
            'todays_revenue' => round($todayRevenue, 2),
            'monthly_revenue' => round($monthlyRevenue, 2),
            'pending_payments' => round($pendingPayments, 2),
            'active_artists' => ParlourArtist::where('is_active', true)->count(),
            'active_services' => ParlourService::where('is_active', true)->count(),
            'low_stock_items' => $lowStockCount,
            'expiring_products' => $expiringCount,
        ];
    }

    public function addWalkin(array $data): BeautyWalkinQueue
    {
        $seq = (int) (BeautyWalkinQueue::whereDate('created_at', today())->count()) + 1;
        $queueNo = 'WK-' . now()->format('md') . '-' . str_pad((string) $seq, 3, '0', STR_PAD_LEFT);
        $service = ! empty($data['parlour_service_id']) ? ParlourService::find((int) $data['parlour_service_id']) : null;
        $artist = ! empty($data['parlour_artist_id']) ? ParlourArtist::find((int) $data['parlour_artist_id']) : null;

        return BeautyWalkinQueue::create([
            'queue_number' => $queueNo,
            'branch_id' => $data['branch_id'] ?? null,
            'customer_id' => $data['customer_id'] ?? null,
            'customer_name' => trim((string) $data['customer_name']),
            'customer_phone' => trim((string) $data['customer_phone']),
            'parlour_service_id' => $service?->id,
            'service_name' => $service?->name_en ?? ($data['service_name'] ?? 'Walk-in Service'),
            'parlour_artist_id' => $artist?->id,
            'artist_name' => $artist?->name_en ?? ($data['artist_name'] ?? null),
            'room_chair_id' => $data['room_chair_id'] ?? null,
            'status' => 'Waiting',
            'waiting_started_at' => now(),
            'notes' => $data['notes'] ?? null,
        ]);
    }

    public function advanceWalkin(int $queueId, string $nextStatus): BeautyWalkinQueue
    {
        $walkin = BeautyWalkinQueue::findOrFail($queueId);
        $updates = ['status' => $nextStatus];
        if ($nextStatus === 'In Service') {
            $updates['started_at'] = now();
        } elseif ($nextStatus === 'Completed') {
            $updates['completed_at'] = now();
        }
        $walkin->update($updates);

        return $walkin->fresh();
    }

    public function addWaitingList(array $data): BeautyWaitingList
    {
        $service = ! empty($data['parlour_service_id']) ? ParlourService::find((int) $data['parlour_service_id']) : null;
        $artist = ! empty($data['preferred_artist_id']) ? ParlourArtist::find((int) $data['preferred_artist_id']) : null;

        return BeautyWaitingList::create([
            'customer_id' => $data['customer_id'] ?? null,
            'customer_name' => trim((string) $data['customer_name']),
            'contact_number' => trim((string) $data['contact_number']),
            'parlour_service_id' => $service?->id,
            'requested_service' => $service?->name_en ?? trim((string) ($data['requested_service'] ?? 'Beauty Service')),
            'preferred_artist_id' => $artist?->id,
            'preferred_artist_name' => $artist?->name_en,
            'preferred_date' => $data['preferred_date'] ?? now()->toDateString(),
            'preferred_time' => $data['preferred_time'] ?? null,
            'waiting_status' => 'Waiting',
            'notes' => $data['notes'] ?? null,
        ]);
    }

    public function sellCustomerPackage(array $data, string $actor = 'Admin'): BeautyCustomerPackage
    {
        $package = ParlourPackage::findOrFail((int) $data['parlour_package_id']);
        $sessions = max(1, (int) ($package->total_sessions ?: 1));
        $validityDays = max(1, (int) ($package->validity_days ?: 90));
        $customer = ! empty($data['customer_id']) ? Customer::find((int) $data['customer_id']) : null;

        $record = BeautyCustomerPackage::create([
            'record_code' => 'CPKG-' . strtoupper(Str::random(7)),
            'customer_id' => $customer?->id,
            'customer_name' => $customer?->name ?? trim((string) ($data['customer_name'] ?? 'Guest')),
            'customer_phone' => $customer?->phone ?? trim((string) ($data['customer_phone'] ?? '')),
            'parlour_package_id' => $package->id,
            'package_name' => $package->name_en,
            'total_sessions' => $sessions,
            'used_sessions' => 0,
            'remaining_sessions' => $sessions,
            'purchase_price' => (float) ($package->discount_price ?? $package->price),
            'purchased_at' => now()->toDateString(),
            'expires_at' => now()->addDays($validityDays)->toDateString(),
            'deduct_policy' => $data['deduct_policy'] ?? 'on_complete',
            'status' => 'Active',
        ]);

        $package->increment('sold_count');

        return $record;
    }

    public function redeemCustomerPackageSession(int $customerPackageId, ?int $bookingId = null, string $actor = 'Admin', ?string $notes = null): BeautyCustomerPackage
    {
        return DB::transaction(function () use ($customerPackageId, $bookingId, $actor, $notes): BeautyCustomerPackage {
            $pkg = BeautyCustomerPackage::where('id', $customerPackageId)->lockForUpdate()->firstOrFail();

            if ($pkg->status !== 'Active') {
                throw new RuntimeException("Customer package {$pkg->record_code} is {$pkg->status}.");
            }
            if ($pkg->expires_at && $pkg->expires_at->lt(today())) {
                $pkg->update(['status' => 'Expired']);
                throw new RuntimeException("Customer package {$pkg->record_code} expired on {$pkg->expires_at->toDateString()}.");
            }
            if ((int) $pkg->remaining_sessions < 1) {
                throw new RuntimeException("Customer package {$pkg->record_code} has zero remaining sessions.");
            }

            $nextUsed = ((int) $pkg->used_sessions) + 1;
            $nextRem = max(0, ((int) $pkg->remaining_sessions) - 1);
            $pkg->update([
                'used_sessions' => $nextUsed,
                'remaining_sessions' => $nextRem,
                'status' => $nextRem === 0 ? 'Completed' : 'Active',
            ]);

            BeautyPackageUsage::create([
                'customer_package_id' => $pkg->id,
                'beauty_booking_id' => $bookingId,
                'sessions_deducted' => 1,
                'actor_name' => $actor,
                'notes' => $notes ?? 'Session redeemed',
                'used_at' => now(),
            ]);

            return $pkg->fresh('usages');
        });
    }

    public function createMembership(array $data): BeautyMembership
    {
        $customer = ! empty($data['customer_id']) ? Customer::find((int) $data['customer_id']) : null;

        return BeautyMembership::create([
            'membership_code' => 'MEM-' . strtoupper(Str::random(7)),
            'customer_id' => $customer?->id,
            'customer_name' => $customer?->name ?? trim((string) $data['customer_name']),
            'customer_phone' => $customer?->phone ?? trim((string) $data['customer_phone']),
            'tier_name' => trim((string) ($data['tier_name'] ?? 'Gold')),
            'fee' => max(0, (float) ($data['fee'] ?? 0)),
            'discount_percent' => min(100, max(0, (float) ($data['discount_percent'] ?? 10))),
            'benefits' => is_array($data['benefits'] ?? null) ? $data['benefits'] : ['Priority booking', 'Complimentary blow-dry finish'],
            'start_date' => $data['start_date'] ?? now()->toDateString(),
            'end_date' => $data['end_date'] ?? now()->addYear()->toDateString(),
            'status' => 'Active',
        ]);
    }

    public function storeCombo(array $data): ParlourServiceCombo
    {
        $serviceIds = array_values(array_filter(array_map('intval', is_array($data['included_service_ids'] ?? null) ? $data['included_service_ids'] : [])));
        $services = count($serviceIds) > 0 ? ParlourService::whereIn('id', $serviceIds)->get() : collect();
        $indTotal = (float) $services->sum('price');
        $dur = max(15, (int) $services->sum('duration_minutes'));
        $comboPrice = max(0, (float) ($data['combo_price'] ?? $indTotal));

        return ParlourServiceCombo::create([
            'frontend_id' => 'cmb-' . strtolower(Str::random(8)),
            'combo_name' => trim((string) $data['combo_name']),
            'combo_name_bn' => $data['combo_name_bn'] ?? null,
            'included_service_ids' => $serviceIds,
            'total_duration_minutes' => (int) ($data['total_duration_minutes'] ?? $dur),
            'individual_total_price' => round($indTotal, 2),
            'combo_price' => round($comboPrice, 2),
            'discount_amount' => max(0, round($indTotal - $comboPrice, 2)),
            'valid_from' => $data['valid_from'] ?? now()->toDateString(),
            'valid_until' => $data['valid_until'] ?? null,
            'status' => 'Active',
            'is_active' => true,
        ]);
    }

    public function storeConsultation(array $data, string $actor): BeautyConsultation
    {
        return BeautyConsultation::create(array_merge($data, [
            'consultation_date' => $data['consultation_date'] ?? now()->toDateString(),
            'consent_signed' => (bool) ($data['consent_signed'] ?? false),
            'created_by' => $actor,
        ]));
    }

    public function storeComplaint(array $data): BeautyComplaint
    {
        return BeautyComplaint::create(array_merge($data, [
            'ticket_no' => 'CMP-' . strtoupper(Str::random(6)),
            'status' => 'Open',
        ]));
    }

    public function storeFollowup(array $data): BeautyFollowup
    {
        return BeautyFollowup::create(array_merge($data, [
            'status' => 'Pending',
        ]));
    }

    public function storeRoomChair(array $data): ParlourRoomChair
    {
        return ParlourRoomChair::create([
            'branch_id' => $data['branch_id'] ?? null,
            'code' => strtoupper(trim((string) ($data['code'] ?? 'ST-' . Str::random(4)))),
            'name' => trim((string) $data['name']),
            'kind' => $data['kind'] ?? 'Chair',
            'floor_zone' => $data['floor_zone'] ?? 'Main Studio',
            'status' => $data['status'] ?? 'Available',
            'assigned_artist_id' => $data['assigned_artist_id'] ?? null,
            'notes' => $data['notes'] ?? null,
            'is_active' => true,
        ]);
    }
}
