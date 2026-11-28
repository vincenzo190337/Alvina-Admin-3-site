import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Clock,
  Heart,
  MapPin,
  Package,
  ShieldCheck,
  Sparkles,
  Star,
  ThumbsUp,
} from 'lucide-react';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';
import { BeautyServiceCard } from './BeautyServiceCard';

export const BeautyServiceDetailsView: React.FC = () => {
  const { language, toggleReviewHelpful, helpfulReviewIds, showToast } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const {
    services,
    categories,
    addons,
    packages,
    specialists,
    branches,
    reviews,
    selectedServiceSlug,
    navigateBeauty,
    openBookingModal,
    isFavoriteService,
    toggleFavoriteService,
  } = useBeautyParlour();

  const service = useMemo(
    () =>
      services.find((s) => s.slug === selectedServiceSlug || s.id === selectedServiceSlug) ||
      services[0],
    [selectedServiceSlug, services],
  );

  const [activeImgIdx, setActiveImgIdx] = useState<number>(0);
  const [selectedTierId, setSelectedTierId] = useState<string>(
    service?.priceTiers?.[0]?.id || '',
  );

  if (!service) {
    return (
      <div className="p-10 text-center rounded-2xl border border-[#B8A99A]/30">
        <p className="font-serif text-lg">
          {isBn ? 'সেবাটি পাওয়া যায়নি।' : 'Beauty service not found.'}
        </p>
        <button
          type="button"
          onClick={() => navigateBeauty('services')}
          className="mt-4 px-5 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer"
        >
          {isBn ? 'সকল সেবা দেখুন' : 'Browse All Services'}
        </button>
      </div>
    );
  }

  const categoryObj = categories.find((c) => c.id === service.categoryId);
  const activeTier =
    service.priceTiers?.find((t) => t.id === selectedTierId) || service.priceTiers?.[0];
  const displayPrice = activeTier ? activeTier.price : service.price;
  const displayOriginalPrice = activeTier ? activeTier.originalPrice : service.originalPrice;
  const displayDuration = activeTier ? activeTier.durationMinutes : service.durationMinutes;

  const compatibleAddons = addons.filter(
    (a) => a.isActive && service.addonIds.includes(a.id),
  );
  const eligibleSpecialists = specialists.filter(
    (sp) => sp.isActive && service.eligibleStaffIds.includes(sp.id),
  );
  const availableBranches = branches.filter(
    (b) => b.isActive && service.branchIds.includes(b.id),
  );
  const containingPackages = packages.filter(
    (pkg) => pkg.isActive && pkg.includedServiceIds.includes(service.id),
  );
  const serviceReviews = reviews.filter(
    (r) => r.beautyServiceId === service.id || r.productId === service.id,
  );
  const relatedServices = services.filter((s) => service.relatedServiceIds.includes(s.id));
  const favorited = isFavoriteService(service.id);

  const handleHelpful = async (reviewId: string) => {
    toggleReviewHelpful(reviewId);
    try {
      await fetch('/api/storefront/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'helpful', reviewId }),
      });
    } catch {
      // optimistic local counter already applied
    }
  };

  const handleReportReview = async (reviewId: string) => {
    try {
      await fetch('/api/storefront/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'report', reviewId }),
      });
      showToast(isBn ? 'রিভিউ রিপোর্ট করা হয়েছে' : 'Review flagged for moderation team');
    } catch {
      showToast(isBn ? 'রিপোর্ট পাঠানো যায়নি' : 'Could not report review right now');
    }
  };

  return (
    <article className="space-y-12">
      {/* Breadcrumb */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-[#666666] dark:text-[#BFB8AE]">
        <button
          type="button"
          onClick={() => navigateBeauty('home')}
          className="hover:text-[#C86D7E] cursor-pointer inline-flex items-center gap-1"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{isBn ? 'বিউটি পার্লার' : 'Beauty Parlour'}</span>
        </button>
        <span>/</span>
        {categoryObj && (
          <>
            <button
              type="button"
              onClick={() => navigateBeauty('services', { categorySlug: categoryObj.slug })}
              className="hover:text-[#C86D7E] cursor-pointer"
            >
              {isBn ? categoryObj.nameBn : categoryObj.nameEn}
            </button>
            <span>/</span>
          </>
        )}
        <span className="text-[#1A1A1A] dark:text-[#F5F2EA] font-medium">
          {isBn ? service.nameBn : service.nameEn}
        </span>
      </nav>

      {/* Main Split Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Media Gallery */}
        <div className="lg:col-span-6 space-y-3">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#B8A99A]/30 bg-[#F5F2EA] dark:bg-[#141312]">
            <img
              src={service.images[activeImgIdx] || service.images[0]}
              alt={isBn ? service.nameBn : service.nameEn}
              className="w-full h-full object-cover"
            />
          </div>
          {service.images.length > 1 && (
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              {service.images.map((img, i) => (
                <button
                  key={`${img}-${i}`}
                  type="button"
                  onClick={() => setActiveImgIdx(i)}
                  className={`w-20 h-16 rounded-xl overflow-hidden border cursor-pointer shrink-0 ${
                    activeImgIdx === i ? 'border-[#C86D7E] ring-2 ring-[#C86D7E]/30' : 'border-[#B8A99A]/35 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Purchase / Reservation Summary */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
              {isBn ? service.subcategoryNameBn : service.subcategoryNameEn} •{' '}
              {isBn ? 'ইন-পার্লার সেবা' : 'IN-PARLOUR SERVICE ONLY'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1 leading-tight">
              {isBn ? service.nameBn : service.nameEn}
            </h1>
            <p className="text-sm text-[#55504B] dark:text-[#CFC8BF] mt-3 leading-relaxed">
              {isBn ? service.fullDescBn : service.fullDescEn}
            </p>
          </div>

          {/* Pricing Mode & Variable Tier Selector */}
          <div className="p-4 sm:p-5 rounded-2xl border border-[#B8A99A]/30 bg-[#F5F2EA]/60 dark:bg-[#151413] space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <div className="tabular-nums">
                <span className="text-xs uppercase tracking-wider text-[#8C7E70] block mb-0.5">
                  {service.pricingMode === 'starting_from'
                    ? isBn
                      ? 'শুরুর মূল্য'
                      : 'Starting From'
                    : service.pricingMode === 'consultation'
                      ? isBn
                        ? 'স্কিন অ্যাসেসমেন্ট ভিত্তিক'
                        : 'Consultation Assessed'
                      : service.pricingMode === 'variable'
                        ? isBn
                          ? 'নির্বাচিত অপশন মূল্য'
                          : 'Selected Option Price'
                        : isBn
                          ? 'নির্ধারিত সেবা মূল্য'
                          : 'Fixed Service Price'}
                </span>
                <span className="text-2xl sm:text-3xl font-semibold text-[#1A1A1A] dark:text-[#F5F2EA]">
                  ৳{displayPrice.toLocaleString()}
                </span>
                {displayOriginalPrice && displayOriginalPrice > displayPrice && (
                  <span className="text-sm line-through text-[#8C7E70] ml-2">
                    ৳{displayOriginalPrice.toLocaleString()}
                  </span>
                )}
              </div>

              <div className="text-right text-xs text-[#55504B] dark:text-[#CFC8BF] tabular-nums space-y-0.5">
                <p className="inline-flex items-center gap-1 font-medium">
                  <Clock className="w-3.5 h-3.5 text-[#C86D7E]" />
                  {displayDuration} {isBn ? 'মিনিট' : 'minutes'}
                  {service.bufferMinutes > 0
                    ? ` (+${service.bufferMinutes}m prep)`
                    : ''}
                </p>
                <p className="flex items-center justify-end gap-1">
                  <Star className="w-3.5 h-3.5 fill-[#C86D7E] text-[#C86D7E]" />
                  <span>
                    {service.rating.toFixed(1)} ({service.reviewCount}{' '}
                    {isBn ? 'রিভিউ' : 'reviews'})
                  </span>
                </p>
              </div>
            </div>

            {service.priceTiers && service.priceTiers.length > 0 && (
              <div className="pt-2 border-t border-[#B8A99A]/25">
                <p className="text-xs font-medium mb-2 text-[#666666] dark:text-[#BFB8AE]">
                  {isBn ? 'লেভেল / দৈর্ঘ্য নির্বাচন করুন:' : 'Select Hair Length / Stylist Tier:'}
                </p>
                <div className="flex flex-wrap gap-2">
                  {service.priceTiers.map((tier) => {
                    const selected = activeTier?.id === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedTierId(tier.id)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer tabular-nums transition-colors ${
                          selected
                            ? 'border-[#C86D7E] bg-[#C86D7E] text-white'
                            : 'border-[#B8A99A]/40 bg-white dark:bg-[#1D1B1A] hover:border-[#C86D7E]'
                        }`}
                      >
                        {isBn ? tier.labelBn : tier.labelEn} — ৳{tier.price.toLocaleString()} (
                        {tier.durationMinutes}m)
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="pt-2 border-t border-[#B8A99A]/20 flex flex-wrap gap-4 text-xs text-[#55504B] dark:text-[#CFC8BF]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C86D7E]" />
                {service.bookingMode === 'instant'
                  ? isBn
                    ? 'তাৎক্ষণিক স্লট কনফার্মেশন'
                    : 'Instant Slot Confirmation'
                  : isBn
                    ? 'পার্লার অ্যাপ্রুভাল ভিত্তিক বুকিং'
                    : 'Studio Concierge Approval'}
              </span>
              {service.advancePaymentRequired && (
                <span className="tabular-nums text-[#C86D7E] font-medium">
                  •{' '}
                  {isBn
                    ? `অগ্রিম বুকিং ডিপোজিট: ৳${service.advanceAmountValue.toLocaleString()}`
                    : `Booking Deposit: ৳${service.advanceAmountValue.toLocaleString()}`}
                </span>
              )}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                openBookingModal({
                  bookingType: 'service',
                  serviceIds: [service.id],
                  selectedTiers: activeTier ? { [service.id]: activeTier.id } : undefined,
                })
              }
              className="flex-1 sm:flex-none px-7 py-3 rounded-full bg-[#C86D7E] text-white text-xs font-semibold tracking-wider uppercase inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer shadow-sm"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>{isBn ? 'ইন-পার্লার অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book In-Parlour Appointment'}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleFavoriteService(service.id)}
              className="px-5 py-3 rounded-full border border-[#B8A99A]/45 text-xs font-semibold inline-flex items-center gap-2 cursor-pointer hover:border-[#C86D7E]"
            >
              <Heart
                className={`w-4 h-4 ${
                  favorited ? 'fill-[#C86D7E] text-[#C86D7E]' : ''
                }`}
              />
              <span>{favorited ? (isBn ? 'সংরক্ষিত' : 'Saved') : isBn ? 'সেভ করুন' : 'Save Service'}</span>
            </button>
          </div>

          <p className="text-xs text-[#666666] dark:text-[#BFB8AE]">
            <strong>{isBn ? 'কাদের জন্য উপযোগী:' : 'Ideal For:'}</strong>{' '}
            {isBn ? service.suitableForBn : service.suitableForEn}
          </p>
        </div>
      </div>

      {/* Benefits, Step-by-Step Procedure & Prep / Aftercare */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-3">
          <h2 className="font-serif text-lg font-semibold">
            {isBn ? 'মূল উপকারিতা' : 'Treatment Benefits'}
          </h2>
          <ul className="space-y-2.5 text-sm text-[#4A4540] dark:text-[#CFC8BF]">
            {(isBn ? service.benefitsBn : service.benefitsEn).map((b, i) => (
              <li key={i} className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[#C86D7E] shrink-0 mt-0.5" />
                <span>{b}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-3">
          <h2 className="font-serif text-lg font-semibold">
            {isBn ? 'ধাপে ধাপে প্রক্রিয়া' : 'In-Parlour Procedure'}
          </h2>
          <ol className="space-y-2.5 text-sm text-[#4A4540] dark:text-[#CFC8BF]">
            {(isBn ? service.procedureBn : service.procedureEn).map((stepItem, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="w-5 h-5 rounded-full bg-[#C86D7E]/15 text-[#C86D7E] text-xs font-semibold flex items-center justify-center shrink-0 tabular-nums">
                  {i + 1}
                </span>
                <span>{stepItem}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-4">
          <div>
            <h2 className="font-serif text-lg font-semibold">
              {isBn ? 'পূর্বপ্রস্তুতি নির্দেশনা' : 'Preparation Guide'}
            </h2>
            <p className="text-sm text-[#4A4540] dark:text-[#CFC8BF] mt-1.5 leading-relaxed">
              {isBn ? service.prepInstructionsBn : service.prepInstructionsEn}
            </p>
          </div>
          <div className="pt-3 border-t border-[#B8A99A]/25">
            <h3 className="font-serif text-base font-semibold">
              {isBn ? 'সেবা পরবর্তী যত্ন' : 'Aftercare Advice'}
            </h3>
            <p className="text-sm text-[#4A4540] dark:text-[#CFC8BF] mt-1.5 leading-relaxed">
              {isBn ? service.aftercareBn : service.aftercareEn}
            </p>
          </div>
        </div>
      </div>

      {/* Add-ons + Eligible Specialists + Branches */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-4">
          <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C86D7E]" />
            <span>{isBn ? 'উপলব্ধ বিউটি বিশেষজ্ঞ' : 'Eligible Parlour Specialists'}</span>
          </h2>
          <div className="space-y-3">
            {eligibleSpecialists.map((sp) => (
              <div
                key={sp.id}
                className="flex items-center justify-between gap-3 p-3 rounded-xl border border-[#B8A99A]/25"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={sp.photo}
                    alt={sp.nameEn}
                    className="w-12 h-12 rounded-full object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">
                      {isBn ? sp.nameBn : sp.nameEn}
                    </p>
                    <p className="text-xs text-[#8C7E70] truncate">
                      {isBn ? sp.designationBn : sp.designationEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openBookingModal({
                      bookingType: 'service',
                      serviceIds: [service.id],
                      staffId: sp.id,
                      selectedTiers: activeTier ? { [service.id]: activeTier.id } : undefined,
                    })
                  }
                  className="px-3.5 py-1.5 rounded-full border border-[#C86D7E] text-[#C86D7E] hover:bg-[#C86D7E] hover:text-white text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors"
                >
                  {isBn ? 'এঁর সাথে বুক করুন' : 'Book Expert'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {compatibleAddons.length > 0 && (
            <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-3">
              <h2 className="font-serif text-lg font-semibold">
                {isBn ? 'যুক্ত করা যাবে এমন অ্যাড-অন' : 'Available Add-On Enhancements'}
              </h2>
              <div className="space-y-2">
                {compatibleAddons.map((addon) => (
                  <div
                    key={addon.id}
                    className="flex items-center justify-between gap-3 text-sm border-b border-[#B8A99A]/20 pb-2 last:border-b-0 last:pb-0"
                  >
                    <div>
                      <p className="font-medium">{isBn ? addon.nameBn : addon.nameEn}</p>
                      <p className="text-xs text-[#666666] dark:text-[#BFB8AE]">
                        {isBn ? addon.descriptionBn : addon.descriptionEn}
                      </p>
                    </div>
                    <span className="text-xs font-semibold tabular-nums whitespace-nowrap text-[#C86D7E]">
                      +৳{addon.price.toLocaleString()} • +{addon.durationMinutes}m
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-3">
            <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#C86D7E]" />
              <span>{isBn ? 'যে শাখায় পাওয়া যাবে' : 'Available In-Parlour Branches'}</span>
            </h2>
            <div className="space-y-2.5">
              {availableBranches.map((br) => (
                <div key={br.id} className="text-xs space-y-0.5">
                  <p className="font-semibold text-sm">{isBn ? br.nameBn : br.nameEn}</p>
                  <p className="text-[#666666] dark:text-[#BFB8AE]">
                    {isBn ? br.addressBn : br.addressEn}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Packages containing this service */}
      {containingPackages.length > 0 && (
        <div className="rounded-2xl border border-[#C86D7E]/35 bg-[#F5F2EA]/70 dark:bg-[#151413] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-[#C86D7E]" />
            <h2 className="font-serif text-xl font-semibold">
              {isBn
                ? 'এই সেবাটি অন্তর্ভুক্ত এমন সাশ্রয়ী প্যাকেজ'
                : 'Bundle & Save in Curated Packages'}
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {containingPackages.map((pkg) => (
              <div
                key={pkg.id}
                className="rounded-xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-serif font-semibold">{isBn ? pkg.nameBn : pkg.nameEn}</h3>
                  <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
                    {isBn ? pkg.taglineBn : pkg.taglineEn}
                  </p>
                  <p className="text-sm font-semibold text-[#C86D7E] mt-2 tabular-nums">
                    ৳{pkg.packagePrice.toLocaleString()}{' '}
                    <span className="line-through text-xs text-[#8C7E70] font-normal">
                      ৳{pkg.regularPrice.toLocaleString()}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openBookingModal({ bookingType: 'package', packageId: pkg.id })
                  }
                  className="px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
                >
                  {isBn ? 'প্যাকেজ বুক করুন' : 'Book Package'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Verified Service Reviews */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-semibold">
            {isBn ? 'যাচাইকৃত অতিথি রিভিউ' : 'Verified Guest Reviews'}
          </h2>
          <button
            type="button"
            onClick={() => navigateBeauty('reviews')}
            className="text-xs font-semibold text-[#C86D7E] hover:underline cursor-pointer"
          >
            {isBn ? 'সব বিউটি রিভিউ দেখুন' : 'View All Beauty Reviews'}
          </button>
        </div>

        {serviceReviews.length === 0 ? (
          <p className="text-sm text-[#666666] dark:text-[#BFB8AE]">
            {isBn
              ? 'সম্পন্ন অ্যাপয়েন্টমেন্টের পর অতিথিরা এখানে রিভিউ দিতে পারবেন।'
              : 'Verified reviews appear here once guests complete an in-parlour session.'}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {serviceReviews.map((rev) => {
              const isHelpful = helpfulReviewIds.includes(rev.id);
              return (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-[#C86D7E]">
                      {Array.from({ length: Math.round(rev.rating || 5) }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-[#C86D7E]" />
                      ))}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                      {isBn ? 'যাচাইকৃত অ্যাপয়েন্টমেন্ট' : 'Verified In-Parlour Visit'}
                    </span>
                  </div>
                  {rev.title && <h3 className="font-medium text-sm">{rev.title}</h3>}
                  <p className="text-xs text-[#4A4540] dark:text-[#CFC8BF] leading-relaxed">
                    {rev.comment}
                  </p>
                  <div className="pt-2 border-t border-[#B8A99A]/20 flex items-center justify-between text-xs text-[#8C7E70]">
                    <span>
                      {rev.customerName}
                      {rev.beautyStaffName ? ` • ${rev.beautyStaffName}` : ''}
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleHelpful(rev.id)}
                        className={`inline-flex items-center gap-1 cursor-pointer ${
                          isHelpful ? 'text-[#C86D7E] font-semibold' : 'hover:text-[#1A1A1A]'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span className="tabular-nums">{rev.helpfulCount || 0}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReportReview(rev.id)}
                        className="hover:underline cursor-pointer"
                      >
                        {isBn ? 'রিপোর্ট' : 'Report'}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Related Services */}
      {relatedServices.length > 0 && (
        <div className="space-y-5">
          <h2 className="font-serif text-2xl font-semibold">
            {isBn ? 'সম্পর্কিত বিউটি সেবা' : 'Complementary Parlour Services'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedServices.map((rel) => (
              <BeautyServiceCard key={rel.id} service={rel} />
            ))}
          </div>
        </div>
      )}
    </article>
  );
};
