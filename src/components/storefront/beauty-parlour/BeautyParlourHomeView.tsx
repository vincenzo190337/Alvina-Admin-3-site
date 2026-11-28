import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';
import { BeautyServiceCard } from './BeautyServiceCard';

export const BeautyParlourHomeView: React.FC = () => {
  const { language, showToast } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const {
    config,
    categories,
    services,
    packages,
    specialists,
    reviews,
    gallery,
    branches,
    promos,
    navigateBeauty,
    openBookingModal,
  } = useBeautyParlour();

  const [openFaqId, setOpenFaqId] = useState<string>(config.faqs[0]?.id || '');

  const orderedSections = useMemo(
    () =>
      [...(config.homepageSections || [])]
        .filter((s) => s.isEnabled)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [config.homepageSections],
  );

  const popularServices = useMemo(
    () => services.filter((s) => s.isPopular).slice(0, 6),
    [services],
  );
  const featuredServices = useMemo(
    () => services.filter((s) => s.isFeatured).slice(0, 3),
    [services],
  );
  const offerServices = useMemo(
    () => services.filter((s) => s.isOffer).slice(0, 3),
    [services],
  );
  const bridalServices = useMemo(
    () => services.filter((s) => s.isBridal || s.categorySlug === 'bridal').slice(0, 3),
    [services],
  );
  const beforeAfterItems = useMemo(
    () => gallery.filter((g) => g.beforeImage && g.afterImage),
    [gallery],
  );
  const salonGalleryItems = useMemo(
    () => gallery.filter((g) => !(g.beforeImage && g.afterImage)).slice(0, 6),
    [gallery],
  );

  const renderSection = (key: string) => {
    switch (key) {
      case 'hero':
        return (
          <section
            key="hero"
            className="rounded-3xl border border-[#B8A99A]/35 bg-[#F5F2EA] dark:bg-[#1D1B1A] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch"
          >
            <div className="lg:col-span-6 p-7 sm:p-10 lg:p-12 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-[11px] uppercase tracking-[0.22em] font-semibold text-[#C86D7E] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{isBn ? config.heroBadgeBn : config.heroBadgeEn}</span>
                </p>
                <h1 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-semibold leading-[1.12] text-[#1A1A1A] dark:text-[#FAF8F4]">
                  {isBn ? config.heroTitleBn : config.heroTitleEn}
                </h1>
                <p className="text-sm sm:text-base text-[#4A4540] dark:text-[#CFC8BF] leading-relaxed max-w-xl">
                  {isBn ? config.heroSubtitleBn : config.heroSubtitleEn}
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => openBookingModal()}
                    className="px-7 py-3.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold tracking-wider uppercase inline-flex items-center gap-2 hover:opacity-95 transition-opacity cursor-pointer shadow-sm"
                  >
                    <CalendarPlus className="w-4 h-4" />
                    <span>{isBn ? 'অ্যাপয়েন্টমেন্ট বুক করুন' : 'Book Appointment'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateBeauty('services')}
                    className="px-6 py-3.5 rounded-full border border-[#B8A99A]/55 text-xs font-semibold tracking-wider uppercase inline-flex items-center gap-2 hover:border-[#C86D7E] hover:text-[#C86D7E] transition-colors cursor-pointer"
                  >
                    <span>{isBn ? 'সেবা মেনু দেখুন' : 'Explore Services'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
                  {isBn
                    ? `${categories.length}টি ক্যাটাগরি • ${services.length}+ ট্রিটমেন্ট • ${branches.length}টি প্রাইভেট পার্লার শাখা`
                    : `${categories.length} Categories • ${services.length}+ Treatments • ${branches.length} Dhaka Sanctuary Branches`}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6 min-h-[280px] sm:min-h-[360px] bg-[#E8E2D6] dark:bg-[#141312]">
              <img
                src={config.heroImage}
                alt="ALVINA Beauty Parlour Sanctuary"
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        );

      case 'categories':
        return (
          <section key="categories" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? '৮টি বিশেষায়িত বিভাগ' : '8 SANCTUARY DIVISIONS'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'সেবার ক্যাটাগরি সমূহ' : 'Browse by Beauty Specialty'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('categories')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? '৭৭টি সাব-ক্যাটাগরি দেখুন' : 'View All Categories Directory'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => navigateBeauty('services', { categorySlug: cat.slug })}
                  className="group text-left rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden hover:border-[#C86D7E] transition-all cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-[#F5F2EA] overflow-hidden">
                    <img
                      src={cat.image}
                      alt={isBn ? cat.nameBn : cat.nameEn}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  </div>
                  <div className="p-3.5">
                    <h3 className="font-serif text-base font-semibold group-hover:text-[#C86D7E] transition-colors">
                      {isBn ? cat.nameBn : cat.nameEn}
                    </h3>
                    <p className="text-xs text-[#8C7E70] mt-0.5 tabular-nums">
                      {cat.subcategories.length} {isBn ? 'টি সেবা ধরন' : 'subcategories'}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );

      case 'popular_services':
        return (
          <section key="popular_services" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'অতিথিদের পছন্দের শীর্ষে' : 'CLIENT FAVORITES'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'জনপ্রিয় পার্লার সেবা' : 'Most Requested Parlour Rituals'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('services')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সকল সেবা দেখুন' : 'View Full Menu'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularServices.map((srv) => (
                <BeautyServiceCard key={srv.id} service={srv} />
              ))}
            </div>
          </section>
        );

      case 'featured_treatments':
        return featuredServices.length > 0 ? (
          <section key="featured_treatments" className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                {isBn ? 'বিশেষায়িত ক্লিনিক্যাল ও হেয়ার' : 'CLINICAL & SIGNATURE CARE'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                {isBn ? 'বিশেষ ট্রিটমেন্ট সমূহ' : 'Featured Sanctuary Treatments'}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredServices.map((srv) => (
                <BeautyServiceCard key={srv.id} service={srv} />
              ))}
            </div>
          </section>
        ) : null;

      case 'packages':
        return (
          <section
            key="packages"
            className="rounded-3xl border border-[#B8A99A]/30 bg-[#F5F2EA]/75 dark:bg-[#181615] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'প্যাকেজে সাশ্রয়ী বুকিং' : 'BUNDLED PARLOUR EXPERIENCES'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'সিগনেচার বিউটি ও ব্রাইডাল প্যাকেজ' : 'Curated Beauty & Bridal Packages'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('packages')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সকল প্যাকেজ দেখুন' : 'Explore All Packages'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {packages.slice(0, 4).map((pkg) => (
                <div
                  key={pkg.id}
                  className="rounded-2xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex justify-between gap-2 text-xs text-[#8C7E70] tabular-nums">
                      <span className="uppercase tracking-wider text-[#C86D7E] font-semibold">
                        {pkg.isBridal
                          ? isBn
                            ? 'ব্রাইডাল প্যাকেজ'
                            : 'Bridal Suite'
                          : isBn
                            ? 'স্পেশাল প্যাকেজ'
                            : 'Care Trio'}
                      </span>
                      <span>
                        {pkg.totalDurationMinutes} {isBn ? 'মিনিট' : 'min'}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-semibold mt-1">
                      {isBn ? pkg.nameBn : pkg.nameEn}
                    </h3>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
                      {isBn ? pkg.taglineBn : pkg.taglineEn}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#B8A99A]/20 flex items-center justify-between gap-3">
                    <div className="tabular-nums">
                      <span className="text-xl font-semibold">
                        ৳{pkg.packagePrice.toLocaleString()}
                      </span>
                      <span className="text-xs line-through text-[#8C7E70] ml-2">
                        ৳{pkg.regularPrice.toLocaleString()}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        openBookingModal({ bookingType: 'package', packageId: pkg.id })
                      }
                      className="px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer hover:opacity-95"
                    >
                      {isBn ? 'প্যাকেজ বুক করুন' : 'Book Package'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'special_offers':
        return (offerServices.length > 0 || promos.length > 0) ? (
          <section key="special_offers" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'মৌসুমি ছাড় ও প্রোমো কোড' : 'SEASONAL PRIVILEGES'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'বিশেষ বিউটি অফার' : 'Seasonal Parlour Offers'}
                </h2>
              </div>
              {promos.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {promos.slice(0, 2).map((p: any) => (
                    <button
                      key={p.id || p.code}
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(p.code);
                        showToast(
                          isBn ? `${p.code} কপি হয়েছে` : `Copied promo code ${p.code}`,
                        );
                      }}
                      className="px-3.5 py-1.5 rounded-full border border-[#C86D7E]/50 text-xs font-semibold text-[#C86D7E] cursor-pointer hover:bg-[#C86D7E] hover:text-white transition-colors"
                    >
                      {p.code} • {p.type === 'percentage' ? `${p.value}% OFF` : `৳${p.value} OFF`}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offerServices.map((srv) => (
                <BeautyServiceCard key={srv.id} service={srv} />
              ))}
            </div>
          </section>
        ) : null;

      case 'bridal_services':
        return (
          <section key="bridal_services" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'অ্যালভিনা ব্রাইডাল কুতুর' : 'PRIVATE BRIDAL SUITES'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'নিকাহ, হলুদ ও প্রি-ব্রাইডাল সাজ' : 'Signature Bridal Couture & Rituals'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('services', { categorySlug: 'bridal' })}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সকল ব্রাইডাল সেবা' : 'Explore Bridal Category'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {bridalServices.map((srv) => (
                <BeautyServiceCard key={srv.id} service={srv} />
              ))}
            </div>
          </section>
        );

      case 'experts':
        return (
          <section key="experts" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'সিনিয়র স্টাইলিস্ট ও আর্টিস্ট' : 'OUR BEAUTY SPECIALISTS'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'দক্ষ বিউটি বিশেষজ্ঞদের সাথে পরিচিত হোন' : 'Hands Behind Every Sanctuary Visit'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('experts')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সকল বিশেষজ্ঞ দেখুন' : 'All Specialists'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {specialists.slice(0, 4).map((sp) => (
                <div
                  key={sp.id}
                  className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[4/3] bg-[#F5F2EA]">
                      <img
                        src={sp.photo}
                        alt={isBn ? sp.nameBn : sp.nameEn}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-4">
                      <p className="text-[11px] font-semibold text-[#C86D7E]">
                        {isBn ? sp.designationBn : sp.designationEn}
                      </p>
                      <h3 className="font-serif text-lg font-semibold mt-0.5">
                        {isBn ? sp.nameBn : sp.nameEn}
                      </h3>
                      <p className="text-xs text-[#8C7E70] mt-1 tabular-nums">
                        ★ {sp.rating.toFixed(1)} • {sp.experienceYears}{' '}
                        {isBn ? 'বছরের অভিজ্ঞতা' : 'yrs exp.'}
                      </p>
                    </div>
                  </div>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      onClick={() => openBookingModal({ staffId: sp.id })}
                      className="w-full py-2 rounded-full border border-[#C86D7E] text-[#C86D7E] hover:bg-[#C86D7E] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {isBn ? 'এঁর সাথে বুক করুন' : 'Book with Expert'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'reviews':
        return (
          <section key="reviews" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'যাচাইকৃত মতামত' : 'VERIFIED CLIENT REVIEWS'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'অতিথিদের অভিজ্ঞতা' : 'Voices From Our Parlour Suites'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('reviews')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সব রিভিউ ও নতুন রিভিউ লিখুন' : 'All Reviews & Write Review'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 text-[#C86D7E]">
                      {Array.from({ length: Math.round(rev.rating || 5) }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-[#C86D7E]" />
                      ))}
                    </div>
                    {rev.title && <h3 className="font-medium text-sm">{rev.title}</h3>}
                    <p className="text-xs text-[#4A4540] dark:text-[#CFC8BF] leading-relaxed">
                      “{rev.comment}”
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[#B8A99A]/20 text-xs text-[#8C7E70]">
                    <span className="font-medium text-[#1A1A1A] dark:text-[#F5F2EA]">
                      {rev.customerName}
                    </span>
                    {rev.beautyServiceName ? ` • ${rev.beautyServiceName}` : ''}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'before_after':
        return beforeAfterItems.length > 0 ? (
          <section key="before_after" className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                {isBn ? 'বাস্তব ফলাফল' : 'REAL TRANSFORMATIONS'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                {isBn ? 'বিফোর ও আফটার তুলনা' : 'Before & After Parlour Results'}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {beforeAfterItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden"
                >
                  <div className="grid grid-cols-2 gap-1 bg-[#F5F2EA]">
                    <div className="relative aspect-[4/3]">
                      <img
                        src={item.beforeImage}
                        alt="Before"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-white text-[10px] font-semibold">
                        {isBn ? 'পূর্বে' : 'Before'}
                      </span>
                    </div>
                    <div className="relative aspect-[4/3]">
                      <img
                        src={item.afterImage}
                        alt="After"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-[#C86D7E] text-white text-[10px] font-semibold">
                        {isBn ? 'পরে' : 'After'}
                      </span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="font-serif font-semibold text-base">
                      {isBn ? item.titleBn : item.titleEn}
                    </h3>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
                      {isBn ? item.captionBn : item.captionEn}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null;

      case 'gallery':
        return (
          <section key="gallery" className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'স্টুডিওর অভ্যন্তর ও কাজ' : 'PARLOUR PORTFOLIO'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'স্যালন গ্যালারি' : 'Inside Our Banani & Dhanmondi Suites'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('gallery')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সম্পূর্ণ গ্যালারি' : 'Open Full Lightbox Gallery'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              {salonGalleryItems.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => navigateBeauty('gallery')}
                  className="group relative aspect-[4/3] rounded-2xl overflow-hidden border border-[#B8A99A]/30 cursor-pointer"
                >
                  <img
                    src={g.image}
                    alt={isBn ? g.titleBn : g.titleEn}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/75 to-transparent text-left text-white">
                    <p className="text-[10px] uppercase tracking-wider text-[#D8A0A8]">
                      {g.category}
                    </p>
                    <p className="text-xs font-medium truncate">
                      {isBn ? g.titleBn : g.titleEn}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );

      case 'about':
        return (
          <section
            key="about"
            className="rounded-3xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
          >
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                {isBn ? 'অ্যালভিনা বিউটি দর্শন' : 'OUR PARLOUR PHILOSOPHY'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold">
                {isBn ? config.aboutTitleBn : config.aboutTitleEn}
              </h2>
              <p className="text-sm text-[#4A4540] dark:text-[#CFC8BF] leading-relaxed">
                {isBn ? config.aboutBodyBn : config.aboutBodyEn}
              </p>
              <div className="flex flex-wrap gap-4 pt-2 text-xs font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-[#C86D7E]" />
                  {isBn ? 'অটোক্লেভ জীবাণুমুক্ত যন্ত্রপাতি' : 'Hospital-Grade Sterilization'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Check className="w-4 h-4 text-[#C86D7E]" />
                  {isBn ? 'শুধুমাত্র নারীদের জন্য প্রাইভেট সুইট' : 'Ladies-Only Private Suites'}
                </span>
              </div>
            </div>
            <div className="lg:col-span-5 aspect-[16/10] rounded-2xl overflow-hidden bg-[#F5F2EA]">
              <img
                src="/src/assets/images/beauty_salon_interior_1795786079287.jpg"
                alt="ALVINA Beauty Parlour Interior"
                className="w-full h-full object-cover"
              />
            </div>
          </section>
        );

      case 'why_choose_us':
        return (
          <section key="why_choose_us" className="space-y-6">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                {isBn ? 'আমাদের মানদণ্ড' : 'WHY ALVINA BEAUTY PARLOUR'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                {isBn ? 'কেন অতিথিরা অ্যালভিনায় আস্থা রাখেন' : 'Crafted for Calm, Hygiene & Precision'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {config.whyChooseUs.map((item) => {
                const IconComp =
                  item.icon === 'shield'
                    ? ShieldCheck
                    : item.icon === 'clock'
                      ? Clock
                      : item.icon === 'award'
                        ? Award
                        : Sparkles;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-2.5"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#C86D7E]/12 text-[#C86D7E] flex items-center justify-center">
                      <IconComp className="w-5 h-5" />
                    </div>
                    <h3 className="font-serif text-base font-semibold">
                      {isBn ? item.titleBn : item.titleEn}
                    </h3>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] leading-relaxed">
                      {isBn ? item.descBn : item.descEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      case 'faq':
        return (
          <section key="faq" className="space-y-5">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                {isBn ? 'সচরাচর জিজ্ঞাসা' : 'FREQUENTLY ASKED QUESTIONS'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                {isBn ? 'পার্লার অ্যাপয়েন্টমেন্ট গাইড' : 'Everything to Know Before You Arrive'}
              </h2>
            </div>

            <div className="space-y-3">
              {config.faqs
                .filter((f) => f.isActive)
                .map((faq) => {
                  const open = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(open ? '' : faq.id)}
                        className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                      >
                        <span className="font-medium text-sm">
                          {isBn ? faq.questionBn : faq.questionEn}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#C86D7E] transition-transform shrink-0 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {open && (
                        <div className="px-5 pb-4 text-xs sm:text-sm text-[#55504B] dark:text-[#CFC8BF] leading-relaxed border-t border-[#B8A99A]/20 pt-3">
                          {isBn ? faq.answerBn : faq.answerEn}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </section>
        );

      case 'location_hours':
      case 'contact':
        if (key === 'contact') return null; // Combined cleanly with branch locations & direct contact card below
        return (
          <section
            key="location_hours"
            className="rounded-3xl border border-[#B8A99A]/35 bg-[#F5F2EA]/75 dark:bg-[#181615] p-6 sm:p-8 space-y-6"
          >
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
                  {isBn ? 'শাখা, সময়সূচী ও যোগাযোগ' : 'LOCATIONS, HOURS & CONCIERGE'}
                </p>
                <h2 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
                  {isBn ? 'বনানী ও ধানমন্ডি পার্লার' : 'In-Parlour Locations & Direct Contact'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigateBeauty('contact')}
                className="text-xs font-semibold text-[#C86D7E] inline-flex items-center gap-1 hover:underline cursor-pointer"
              >
                <span>{isBn ? 'সম্পূর্ণ সময়সূচী দেখুন' : 'View Full Weekly Schedule'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {branches.map((br) => (
                <div
                  key={br.id}
                  className="rounded-2xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] p-5 space-y-4"
                >
                  <div>
                    <h3 className="font-serif text-lg font-semibold">
                      {isBn ? br.nameBn : br.nameEn}
                    </h3>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1 flex items-start gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C86D7E] shrink-0 mt-0.5" />
                      <span>{isBn ? br.addressBn : br.addressEn}</span>
                    </p>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1 tabular-nums">
                      {isBn ? 'খোলা: সকাল ১০:০০ – রাত ৯:৩০' : 'Open Daily: 10:00 AM – 9:30 PM'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#B8A99A]/20">
                    <button
                      type="button"
                      onClick={() => openBookingModal({ branchId: br.id })}
                      className="px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer"
                    >
                      {isBn ? 'বুক করুন' : 'Book Branch'}
                    </button>
                    <a
                      href={`tel:${br.phone}`}
                      className="px-3.5 py-2 rounded-full border border-[#B8A99A]/45 text-xs inline-flex items-center gap-1 tabular-nums hover:border-[#C86D7E]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#C86D7E]" />
                      <span>{br.phone}</span>
                    </a>
                    <a
                      href={`https://wa.me/${br.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-full border border-emerald-600/40 text-emerald-700 dark:text-emerald-400 text-xs inline-flex items-center gap-1 hover:bg-emerald-600 hover:text-white transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-14 pb-8">
      {orderedSections.map((sec) => renderSection(sec.key))}
    </div>
  );
};
