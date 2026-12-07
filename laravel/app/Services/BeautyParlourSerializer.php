<?php

namespace App\Services;

use App\Models\BankMfsAccount;
use App\Models\BeautyBooking;
use App\Models\Coupon;
use App\Models\CustomerReview;
use App\Models\MarketingCampaign;
use App\Models\ParlourAddon;
use App\Models\ParlourArtist;
use App\Models\ParlourBeforeAfterGallery;
use App\Models\ParlourBranch;
use App\Models\ParlourCategory;
use App\Models\ParlourPackage;
use App\Models\ParlourService;
use App\Models\SystemSetting;

class BeautyParlourSerializer
{
    public static function defaultOpeningHours(): array
    {
        return array_map(fn (int $day) => [
            'day' => $day,
            'open' => '10:00',
            'close' => '21:00',
            'off' => false,
        ], range(0, 6));
    }

    public static function defaultPaymentSettings(): array
    {
        return [
            'payAtParlourEnabled' => true,
            'cashEnabled' => true,
            'advancePaymentEnabled' => true,
            'fullPaymentEnabled' => true,
            'bkashEnabled' => true,
            'nagadEnabled' => true,
            'rocketEnabled' => true,
            'bankEnabled' => true,
            'onlineGatewayConnected' => false,
        ];
    }

    public static function defaultConfig(): array
    {
        return [
            'headerConfig' => [
                'enabled' => true,
                'visibleOnDesktop' => true,
                'visibleOnTablet' => true,
                'visibleOnMobile' => true,
                'labelEn' => 'Beauty Parlour',
                'labelBn' => 'বিউটি পার্লার',
                'subtitleEn' => 'Luxury In-Parlour Salon & Bridal Studio',
                'subtitleBn' => 'লাক্সারি ইন-পার্লার সেলুন ও ব্রাইডাল স্টুডিও',
                'badgeEn' => 'Book In-Parlour',
                'badgeBn' => 'বুকিং চালু',
                'coverImage' => '',
                'routePath' => '/beauty-parlour',
            ],
            'parlourNameEn' => 'ALVINA Beauty Parlour & Studio',
            'parlourNameBn' => 'আলভিনা বিউটি পার্লার ও স্টুডিও',
            'phone' => '01956591199',
            'email' => 'beauty@alvina.com.bd',
            'heroBadgeEn' => 'Strictly In-Parlour Luxury Studio',
            'heroBadgeBn' => 'শুধুমাত্র পার্লারে সরাসরি সেবা',
            'heroTitleEn' => 'Signature Bridal, Skin & Hair Luxury in Dhaka',
            'heroTitleBn' => 'ঢাকার অভিজাত ব্রাইডাল, ত্বক ও চুলের যত্ন',
            'heroSubtitleEn' => 'Reserve certified beauty specialists at our Mohammadpur flagship salon.',
            'heroSubtitleBn' => 'আমাদের মোহাম্মদপুর ফ্ল্যাগশিপ সেলুনে অভিজ্ঞ বিউটি স্পেশালিস্ট বুক করুন।',
            'heroImage' => '',
            'aboutTitleEn' => 'About ALVINA Beauty Studio',
            'aboutTitleBn' => 'আলভিনা বিউটি স্টুডিও সম্পর্কে',
            'aboutBodyEn' => 'Certified aesthetician treatments, bridal transformations, and personalized hair & skin rituals exclusively inside our hygienic parlour suites.',
            'aboutBodyBn' => 'সার্টিফায়েড স্পেশালিস্টদের তত্ত্বাবধানে পরিচ্ছন্ন পার্লার স্যুইটে ব্রাইডাল মেকওভার ও স্কিন কেয়ার।',
            'whyChooseUs' => [],
            'homepageSections' => [],
            'faqs' => [],
            'bookingPolicy' => [
                'instantBookingEnabled' => true,
                'requestBookingEnabled' => true,
                'requireBookingApproval' => false,
                'defaultAdvanceType' => 'fixed',
                'defaultAdvanceValue' => 500,
                'minAdvancePaymentAmount' => 300,
                'slotDurationMinutes' => 30,
                'bufferTimeMinutes' => 15,
                'maxBookingsPerSlot' => 3,
                'maxAdvanceBookingDays' => 60,
                'minBookingNoticeHours' => 2,
                'customerDailyBookingLimit' => 3,
                'rescheduleAllowed' => true,
                'rescheduleMinNoticeHours' => 12,
                'cancelAllowed' => true,
                'cancelMinNoticeHours' => 12,
                'cancellationFeePercent' => 0,
                'depositRefundableBeforeHours' => 12,
            ],
        ];
    }

    public static function branchToFrontend(ParlourBranch $b): array
    {
        return [
            'id' => $b->frontend_id ?: ('branch-' . $b->id),
            'nameEn' => $b->name_en,
            'nameBn' => $b->name_bn ?: $b->name_en,
            'code' => $b->code ?: ('BR-' . $b->id),
            'addressEn' => $b->address_en ?: '',
            'addressBn' => $b->address_bn ?: '',
            'areaEn' => $b->area_en ?: '',
            'areaBn' => $b->area_bn ?: '',
            'city' => $b->city ?: 'Dhaka',
            'phone' => $b->phone ?: '',
            'whatsapp' => $b->whatsapp ?: '',
            'mapUrl' => $b->map_url ?: '',
            'descriptionEn' => $b->description_en ?: '',
            'descriptionBn' => $b->description_bn ?: '',
            'images' => is_array($b->images) ? $b->images : [],
            'availableServiceIds' => is_array($b->available_service_ids) ? $b->available_service_ids : [],
            'assignedStaffIds' => is_array($b->assigned_staff_ids) ? $b->assigned_staff_ids : [],
            'maxConcurrentBookings' => (int) ($b->max_concurrent_bookings ?: 2),
            'openingHours' => is_array($b->opening_hours) && count($b->opening_hours) > 0 ? $b->opening_hours : self::defaultOpeningHours(),
            'holidays' => is_array($b->holidays) ? $b->holidays : [],
            'specialHours' => is_array($b->special_hours) ? $b->special_hours : [],
            'blockedSlots' => is_array($b->blocked_slots) ? $b->blocked_slots : [],
            'paymentSettings' => is_array($b->payment_settings) && count($b->payment_settings) > 0
                ? array_merge(self::defaultPaymentSettings(), $b->payment_settings)
                : self::defaultPaymentSettings(),
            'rescheduleMinNoticeHours' => (int) ($b->reschedule_min_notice_hours ?? 12),
            'cancelMinNoticeHours' => (int) ($b->cancel_min_notice_hours ?? 12),
            'cancellationFeePercent' => (float) ($b->cancellation_fee_percent ?? 0),
            'depositRefundableBeforeHours' => (int) ($b->deposit_refundable_before_hours ?? 12),
            'isActive' => (bool) $b->is_active,
        ];
    }

    public static function categoryToFrontend(ParlourCategory $c): array
    {
        return [
            'id' => $c->frontend_id ?: ('cat-' . $c->id),
            'slug' => $c->slug,
            'nameEn' => $c->name_en,
            'nameBn' => $c->name_bn ?: $c->name_en,
            'descriptionEn' => $c->description_en ?: '',
            'descriptionBn' => $c->description_bn ?: '',
            'image' => $c->image ?: '',
            'iconName' => $c->icon_name ?: 'Sparkles',
            'isFeatured' => (bool) $c->is_featured,
            'seoTitle' => $c->seo_title ?: '',
            'seoDescription' => $c->seo_description ?: '',
            'isActive' => (bool) $c->is_active,
            'sortOrder' => (int) $c->sort_order,
            'subcategories' => is_array($c->subcategories) ? $c->subcategories : [],
        ];
    }

    public static function serviceToFrontend(ParlourService $s): array
    {
        return [
            'id' => $s->frontend_id ?: ('bsrv-' . $s->id),
            'slug' => $s->slug,
            'categoryId' => $s->category_id ?: '',
            'categorySlug' => $s->category_slug ?: '',
            'subcategoryId' => $s->subcategory_id ?: '',
            'subcategoryNameEn' => $s->subcategory_name_en ?: '',
            'subcategoryNameBn' => $s->subcategory_name_bn ?: '',
            'nameEn' => $s->name_en,
            'nameBn' => $s->name_bn ?: $s->name_en,
            'shortDescEn' => $s->short_desc_en ?: '',
            'shortDescBn' => $s->short_desc_bn ?: '',
            'fullDescEn' => $s->full_desc_en ?: '',
            'fullDescBn' => $s->full_desc_bn ?: '',
            'images' => is_array($s->images) ? $s->images : [],
            'videoUrl' => $s->video_url ?: '',
            'benefitsEn' => is_array($s->benefits_en) ? $s->benefits_en : [],
            'benefitsBn' => is_array($s->benefits_bn) ? $s->benefits_bn : [],
            'procedureEn' => is_array($s->procedure_en) ? $s->procedure_en : [],
            'procedureBn' => is_array($s->procedure_bn) ? $s->procedure_bn : [],
            'prepInstructionsEn' => $s->prep_instructions_en ?: '',
            'prepInstructionsBn' => $s->prep_instructions_bn ?: '',
            'aftercareEn' => $s->aftercare_en ?: '',
            'aftercareBn' => $s->aftercare_bn ?: '',
            'suitableForEn' => $s->suitable_for_en ?: '',
            'suitableForBn' => $s->suitable_for_bn ?: '',
            'importantNotesEn' => $s->important_notes_en ?: '',
            'importantNotesBn' => $s->important_notes_bn ?: '',
            'durationMinutes' => (int) ($s->duration_minutes ?: 60),
            'bufferMinutes' => (int) ($s->buffer_minutes ?? 15),
            'pricingMode' => $s->pricing_mode ?: 'fixed',
            'price' => round((float) $s->price, 2),
            'originalPrice' => $s->original_price !== null ? round((float) $s->original_price, 2) : null,
            'priceTiers' => is_array($s->price_tiers) ? $s->price_tiers : [],
            'addonIds' => is_array($s->addon_ids) ? $s->addon_ids : [],
            'eligibleStaffIds' => is_array($s->eligible_staff_ids) ? $s->eligible_staff_ids : [],
            'branchIds' => is_array($s->branch_ids) ? $s->branch_ids : [],
            'bookingMode' => $s->booking_mode ?: 'instant',
            'advancePaymentRequired' => (bool) $s->advance_required,
            'advanceAmountType' => $s->advance_amount_type ?: 'fixed',
            'advanceAmountValue' => round((float) ($s->advance_amount ?? 0), 2),
            'isPopular' => (bool) $s->is_popular,
            'isFeatured' => (bool) $s->is_featured,
            'isNew' => (bool) $s->is_new,
            'isOffer' => (bool) $s->is_offer,
            'offerBadgeEn' => $s->offer_badge_en ?: '',
            'offerBadgeBn' => $s->offer_badge_bn ?: '',
            'isBridal' => (bool) $s->is_bridal,
            'status' => $s->status ?: ($s->is_active ? 'Active' : 'Disabled'),
            'sortOrder' => (int) ($s->sort_order ?? 0),
            'isActive' => (bool) $s->is_active,
            'rating' => round((float) ($s->rating ?: 5), 2),
            'reviewCount' => (int) ($s->review_count ?? 0),
            'bookingCount' => (int) ($s->booking_count ?? 0),
            'relatedServiceIds' => is_array($s->related_service_ids) ? $s->related_service_ids : [],
            'seoTitle' => $s->seo_title ?: '',
            'seoDescription' => $s->seo_description ?: '',
            'seoImage' => $s->seo_image ?: '',
            'createdAt' => $s->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function addonToFrontend(ParlourAddon $a): array
    {
        return [
            'id' => $a->frontend_id ?: ('addon-' . $a->id),
            'nameEn' => $a->name_en,
            'nameBn' => $a->name_bn ?: $a->name_en,
            'descriptionEn' => $a->description_en ?: '',
            'descriptionBn' => $a->description_bn ?: '',
            'price' => round((float) $a->price, 2),
            'durationMinutes' => (int) ($a->duration_minutes ?: 15),
            'compatibleCategoryIds' => is_array($a->compatible_category_ids) ? $a->compatible_category_ids : [],
            'compatibleServiceIds' => is_array($a->compatible_service_ids) ? $a->compatible_service_ids : [],
            'isActive' => (bool) $a->is_active,
        ];
    }

    public static function packageToFrontend(ParlourPackage $p): array
    {
        return [
            'id' => $p->frontend_id ?: ('pkg-' . $p->id),
            'slug' => $p->slug,
            'nameEn' => $p->name_en,
            'nameBn' => $p->name_bn ?: $p->name_en,
            'taglineEn' => $p->tagline_en ?: '',
            'taglineBn' => $p->tagline_bn ?: '',
            'descriptionEn' => $p->description_en ?: ($p->description ?: ''),
            'descriptionBn' => $p->description_bn ?: '',
            'image' => $p->image ?: '',
            'includedServiceIds' => is_array($p->service_ids) ? $p->service_ids : [],
            'compatibleAddonIds' => is_array($p->compatible_addon_ids) ? $p->compatible_addon_ids : [],
            'regularPrice' => round((float) $p->price, 2),
            'packagePrice' => round((float) ($p->discount_price ?? $p->price), 2),
            'totalDurationMinutes' => (int) ($p->total_duration_minutes ?: 60),
            'bufferMinutes' => (int) ($p->buffer_minutes ?? 15),
            'branchIds' => is_array($p->branch_ids) ? $p->branch_ids : [],
            'bookingMode' => $p->booking_mode ?: 'instant',
            'advancePaymentRequired' => (bool) $p->advance_payment_required,
            'advanceAmountValue' => round((float) ($p->advance_amount_value ?? 0), 2),
            'status' => $p->status ?: ($p->is_active ? 'Active' : 'Draft'),
            'startDate' => $p->start_date,
            'endDate' => $p->end_date,
            'isFeatured' => (bool) $p->is_featured,
            'isBridal' => (bool) $p->is_bridal,
            'isActive' => (bool) $p->is_active,
        ];
    }

    public static function specialistToFrontend(ParlourArtist $a): array
    {
        return [
            'id' => $a->frontend_id ?: ('sp-' . $a->id),
            'hrStaffId' => $a->staff_member_id,
            'nameEn' => $a->name_en,
            'nameBn' => $a->name_bn ?: $a->name_en,
            'designationEn' => $a->designation_en ?: ($a->specialty ?: 'Beauty Specialist'),
            'designationBn' => $a->designation_bn ?: ($a->name_bn ?: $a->name_en),
            'roleTitle' => $a->role_title ?: ($a->specialty ?: 'Artist'),
            'phone' => $a->phone ?: '',
            'email' => $a->email ?: '',
            'photo' => $a->avatar_url ?: '',
            'specializationsEn' => is_array($a->specializations_en) ? $a->specializations_en : ($a->specialty ? [$a->specialty] : []),
            'specializationsBn' => is_array($a->specializations_bn) ? $a->specializations_bn : [],
            'skillsEn' => is_array($a->skills_en) ? $a->skills_en : [],
            'skillsBn' => is_array($a->skills_bn) ? $a->skills_bn : [],
            'experienceYears' => (int) ($a->experience_years ?? 1),
            'bioEn' => $a->bio ?: '',
            'bioBn' => $a->bio_bn ?: '',
            'assignedServiceIds' => is_array($a->assigned_service_ids) ? $a->assigned_service_ids : [],
            'branchIds' => is_array($a->branch_ids) ? $a->branch_ids : [],
            'rating' => round((float) ($a->rating ?: 5), 2),
            'reviewCount' => (int) ($a->review_count ?? 0),
            'portfolioImages' => is_array($a->portfolio_images) ? $a->portfolio_images : [],
            'workingHours' => is_array($a->working_hours) && count($a->working_hours) > 0 ? $a->working_hours : self::defaultOpeningHours(),
            'unavailableDates' => is_array($a->unavailable_dates) ? $a->unavailable_dates : [],
            'holidays' => is_array($a->holidays) ? $a->holidays : [],
            'availabilityStatus' => $a->availability_status ?: 'Available',
            'commissionPercent' => round((float) ($a->commission_percent ?? 0), 2),
            'isBookingEnabled' => $a->is_booking_enabled ?? true,
            'isActive' => (bool) $a->is_active,
        ];
    }

    public static function galleryToFrontend(ParlourBeforeAfterGallery $g): array
    {
        return [
            'id' => $g->frontend_id ?: ('bgal-' . $g->id),
            'titleEn' => $g->title ?: '',
            'titleBn' => $g->title_bn ?: ($g->title ?: ''),
            'category' => $g->category ?: 'Services',
            'image' => $g->image ?: ($g->after_image_url ?: $g->before_image_url ?: ''),
            'beforeImage' => $g->before_image_url ?: null,
            'afterImage' => $g->after_image_url ?: null,
            'serviceId' => $g->service_ref_id ?: ($g->parlour_service_id ? (string) $g->parlour_service_id : null),
            'captionEn' => $g->caption_en ?: ($g->notes ?: ''),
            'captionBn' => $g->caption_bn ?: '',
            'isActive' => (bool) $g->is_published,
            'sortOrder' => (int) ($g->sort_order ?? 0),
        ];
    }

    public static function bookingToFrontend(BeautyBooking $b): array
    {
        $date = $b->booking_date?->toDateString() ?? now()->toDateString();

        return [
            'id' => $b->frontend_id ?: ('bb-' . $b->id),
            'bookingNumber' => $b->booking_code,
            'bookingType' => $b->booking_type ?: ($b->package_id_ref || $b->parlour_package_id ? 'package' : 'service'),
            'serviceLocation' => $b->service_location ?: 'in_parlour',
            'branchId' => $b->branch_id_ref ?: ($b->store_id ? (string) $b->store_id : 'branch-1'),
            'branchNameEn' => $b->branch_name ?: 'ALVINA Beauty Flagship',
            'branchNameBn' => $b->branch_name_bn ?: ($b->branch_name ?: 'আলভিনা বিউটি ফ্ল্যাগশিপ'),
            'serviceIds' => is_array($b->service_ids) ? $b->service_ids : ($b->parlour_service_id ? [(string) $b->parlour_service_id] : []),
            'serviceSnapshots' => is_array($b->service_snapshots) ? $b->service_snapshots : [[
                'serviceId' => (string) ($b->parlour_service_id ?? ''),
                'nameEn' => $b->service_name ?: 'Beauty Service',
                'nameBn' => $b->service_name ?: 'বিউটি সার্ভিস',
                'price' => round((float) ($b->subtotal ?: $b->service_fee), 2),
                'durationMinutes' => (int) ($b->total_duration_minutes ?: 60),
            ]],
            'packageId' => $b->package_id_ref ?: ($b->parlour_package_id ? (string) $b->parlour_package_id : null),
            'packageNameEn' => $b->package_name_en,
            'packageNameBn' => $b->package_name_bn,
            'addonIds' => is_array($b->addon_ids) ? $b->addon_ids : [],
            'addonSnapshots' => is_array($b->addon_snapshots) ? $b->addon_snapshots : [],
            'staffSelectionType' => $b->staff_selection_type ?: 'any_available',
            'assignedStaffId' => $b->assigned_staff_id_ref ?: ($b->parlour_artist_id ? (string) $b->parlour_artist_id : null),
            'assignedStaffNameEn' => $b->specialist_name,
            'assignedStaffNameBn' => $b->assigned_staff_name_bn ?: $b->specialist_name,
            'date' => $date,
            'startTime' => $b->time_slot ?: '10:00',
            'endTime' => $b->end_time ?: self::minutesToTime(self::timeToMinutes($b->time_slot ?: '10:00') + (int) ($b->total_duration_minutes ?: 60)),
            'totalDurationMinutes' => (int) ($b->total_duration_minutes ?: 60),
            'bufferMinutes' => (int) ($b->buffer_minutes ?? 15),
            'subtotal' => round((float) ($b->subtotal ?: $b->service_fee), 2),
            'addonTotal' => round((float) ($b->addon_total ?? 0), 2),
            'discountAmount' => round((float) ($b->discount_amount ?? 0), 2),
            'couponCode' => $b->coupon_code,
            'totalAmount' => round((float) ($b->total_amount ?: $b->service_fee), 2),
            'advanceRequiredAmount' => round((float) ($b->advance_required_amount ?? 0), 2),
            'paidAmount' => round((float) ($b->advance_paid ?? 0), 2),
            'remainingAmount' => round((float) ($b->remaining_amount ?? 0), 2),
            'paymentStatus' => $b->payment_status ?: 'Pending Payment',
            'paymentRecords' => is_array($b->payment_records) ? $b->payment_records : [],
            'bookingMode' => $b->booking_mode ?: 'instant',
            'status' => $b->status ?: 'Confirmed',
            'statusHistory' => is_array($b->status_history) ? $b->status_history : [],
            'customerId' => $b->customer_ref_id ?: ($b->customer_id ? (string) $b->customer_id : null),
            'customerName' => $b->customer_name,
            'customerPhone' => $b->customer_phone,
            'customerEmail' => $b->customer_email,
            'specialNotes' => $b->special_notes ?: $b->notes,
            'adminNote' => $b->admin_note,
            'staffNote' => $b->staff_note,
            'chairOrRoom' => $b->chair_or_room,
            'source' => $b->source ?: 'Website',
            'discountReason' => $b->discount_reason,
            'refundAmount' => $b->refund_amount !== null ? round((float) $b->refund_amount, 2) : null,
            'cancellationReason' => $b->cancellation_reason,
            'cancelledAt' => $b->cancelled_at?->toIso8601String(),
            'refundStatus' => $b->refund_status,
            'rescheduledCount' => (int) ($b->rescheduled_count ?? 0),
            'createdAt' => $b->created_at?->toIso8601String() ?? now()->toIso8601String(),
            'updatedAt' => $b->updated_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function reviewToFrontend(CustomerReview $r): array
    {
        $source = $r->review_source ?: ($r->division === 'Beauty Parlour' ? 'beauty_service' : 'ecommerce_product');

        return [
            'id' => $r->frontend_id ?: ('rev-' . $r->id),
            'productId' => (int) ($r->product_id ?? 0),
            'productName' => $r->product?->name ?: ($r->parlourService?->name_en ?: 'Product'),
            'customerName' => $r->customer_name,
            'customerPhone' => $r->customer_phone,
            'rating' => (int) $r->rating,
            'comment' => $r->comment,
            'status' => $r->status ?: 'Pending',
            'reply' => $r->reply,
            'verifiedPurchase' => (bool) $r->verified_purchase,
            'customerImages' => is_array($r->photos) ? $r->photos : [],
            'reportedCount' => (int) ($r->reported_count ?? 0),
            'customerId' => $r->customer_id ? (string) $r->customer_id : null,
            'title' => $r->title,
            'division' => $r->division ?: ($source === 'beauty_service' ? 'Beauty Parlour' : 'Dress'),
            'reviewSource' => $source,
            'beautyServiceId' => $r->beauty_service_ref_id ?: ($r->parlour_service_id ? (string) $r->parlour_service_id : null),
            'beautyServiceName' => $r->parlourService?->name_en,
            'beautyBookingId' => $r->beauty_booking_id,
            'beautyBookingNumber' => $r->beauty_booking_number,
            'createdAt' => $r->created_at?->toIso8601String() ?? now()->toIso8601String(),
        ];
    }

    public static function storefrontBootstrap(): array
    {
        $cfg = SystemSetting::where('key', 'beauty_parlour_config')->value('value');
        $promos = Coupon::whereIn('division', ['All', 'Beauty Parlour'])
            ->where('status', 'Active')
            ->get()
            ->map(fn (Coupon $c) => CustomerCrmSerializer::couponToFrontend($c))
            ->values();
        $campaigns = MarketingCampaign::where('status', 'Active')->latest()->take(20)->get();

        $paymentAccounts = BankMfsAccount::where('is_active', true)
            ->whereIn('provider', ['bKash', 'Nagad', 'Rocket', 'Bank', 'Upay'])
            ->get()
            ->map(fn (BankMfsAccount $a) => [
                'id' => (string) $a->id,
                'provider' => $a->provider,
                'accountType' => $a->account_type ?: 'Merchant',
                'accountNumber' => $a->account_number ?: '',
                'accountName' => $a->account_name,
            ])
            ->values();

        return [
            'ok' => true,
            'config' => is_array($cfg) && count($cfg) > 0 ? array_replace_recursive(self::defaultConfig(), $cfg) : self::defaultConfig(),
            'branches' => ParlourBranch::where('is_active', true)->orderBy('id')->get()->map(fn (ParlourBranch $b) => self::branchToFrontend($b))->values(),
            'categories' => ParlourCategory::where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourCategory $c) => self::categoryToFrontend($c))->values(),
            'services' => ParlourService::where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourService $s) => self::serviceToFrontend($s))->values(),
            'addons' => ParlourAddon::where('is_active', true)->orderBy('id')->get()->map(fn (ParlourAddon $a) => self::addonToFrontend($a))->values(),
            'packages' => ParlourPackage::where('is_active', true)->orderBy('id')->get()->map(fn (ParlourPackage $p) => self::packageToFrontend($p))->values(),
            'specialists' => ParlourArtist::where('is_active', true)->orderBy('id')->get()->map(fn (ParlourArtist $a) => self::specialistToFrontend($a))->values(),
            'gallery' => ParlourBeforeAfterGallery::where('is_published', true)->orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourBeforeAfterGallery $g) => self::galleryToFrontend($g))->values(),
            'reviews' => CustomerReview::with(['product', 'parlourService'])
                ->where(fn ($q) => $q->where('review_source', 'beauty_service')->orWhere('division', 'Beauty Parlour'))
                ->where('status', 'Approved')
                ->latest()
                ->take(200)
                ->get()
                ->map(fn (CustomerReview $r) => self::reviewToFrontend($r))
                ->values(),
            'promos' => $promos,
            'campaigns' => $campaigns,
            'paymentAccounts' => $paymentAccounts,
        ];
    }

    public static function fullBootstrapPayload(): array
    {
        $cfg = SystemSetting::where('key', 'beauty_parlour_config')->value('value');

        return [
            'beautyParlourConfig' => is_array($cfg) && count($cfg) > 0 ? array_replace_recursive(self::defaultConfig(), $cfg) : self::defaultConfig(),
            'beautyBranches' => ParlourBranch::orderBy('id')->get()->map(fn (ParlourBranch $b) => self::branchToFrontend($b))->values(),
            'beautyServiceCategories' => ParlourCategory::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourCategory $c) => self::categoryToFrontend($c))->values(),
            'beautyServices' => ParlourService::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourService $s) => self::serviceToFrontend($s))->values(),
            'beautyAddons' => ParlourAddon::orderBy('id')->get()->map(fn (ParlourAddon $a) => self::addonToFrontend($a))->values(),
            'beautyPackages' => ParlourPackage::orderBy('id')->get()->map(fn (ParlourPackage $p) => self::packageToFrontend($p))->values(),
            'beautySpecialists' => ParlourArtist::orderBy('id')->get()->map(fn (ParlourArtist $a) => self::specialistToFrontend($a))->values(),
            'beautyBookings' => BeautyBooking::latest()->take(500)->get()->map(fn (BeautyBooking $b) => self::bookingToFrontend($b))->values(),
            'beautyGallery' => ParlourBeforeAfterGallery::orderBy('sort_order')->orderBy('id')->get()->map(fn (ParlourBeforeAfterGallery $g) => self::galleryToFrontend($g))->values(),
            'customerReviews' => CustomerReview::with(['product', 'parlourService'])->latest()->take(500)->get()->map(fn (CustomerReview $r) => self::reviewToFrontend($r))->values(),
        ];
    }

    public static function timeToMinutes(string $hhmm): int
    {
        $parts = explode(':', trim($hhmm));
        if (count($parts) < 2) {
            return 0;
        }

        return ((int) $parts[0] * 60) + (int) $parts[1];
    }

    public static function minutesToTime(int $total): string
    {
        $clamped = max(0, min(1439, $total));
        $h = intdiv($clamped, 60);
        $m = $clamped % 60;

        return sprintf('%02d:%02d', $h, $m);
    }
}
