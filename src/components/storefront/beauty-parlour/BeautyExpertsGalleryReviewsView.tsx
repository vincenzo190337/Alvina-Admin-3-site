import React, { useMemo, useState } from 'react';
import {
  Award,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Star,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { BeautyGalleryCategory } from '../../../types';
import { submitBeautyServiceReview } from '../../../services/api/backendSyncService';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';

// =========================================================================
// 1. OUR EXPERTS VIEW
// =========================================================================
export const BeautyExpertsView: React.FC = () => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { specialists, services, branches, openBookingModal, navigateBeauty } = useBeautyParlour();
  const [branchFilter, setBranchFilter] = useState<string>('all');

  const visibleExperts = useMemo(() => {
    if (branchFilter === 'all') return specialists;
    return specialists.filter((sp) => sp.branchIds.includes(branchFilter));
  }, [branchFilter, specialists]);

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#B8A99A]/25 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
            {isBn ? 'অ্যালভিনা বিউটি এক্সপার্টস' : 'CERTIFIED IN-PARLOUR ARTISTS'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
            {isBn ? 'আমাদের অভিজ্ঞ বিউটি বিশেষজ্ঞগণ' : 'Meet Our Senior Stylists & Bridal Directors'}
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setBranchFilter('all')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
              branchFilter === 'all'
                ? 'bg-[#C86D7E] text-white'
                : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
            }`}
          >
            {isBn ? 'সকল শাখা' : 'All Branches'}
          </button>
          {branches.map((br) => (
            <button
              key={br.id}
              type="button"
              onClick={() => setBranchFilter(br.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                branchFilter === br.id
                  ? 'bg-[#C86D7E] text-white'
                  : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
              }`}
            >
              {isBn ? br.areaBn : br.areaEn}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleExperts.map((sp) => {
          const assignedSrvs = services.filter((s) => sp.assignedServiceIds.includes(s.id));
          return (
            <article
              key={sp.id}
              className="rounded-2xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col sm:flex-row"
            >
              <div className="sm:w-48 aspect-[4/3] sm:aspect-auto bg-[#F5F2EA] shrink-0">
                <img
                  src={sp.photo}
                  alt={isBn ? sp.nameBn : sp.nameEn}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-[#C86D7E] font-medium">
                    <span>{isBn ? sp.designationBn : sp.designationEn}</span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[#1A1A1A] dark:text-[#F5F2EA]">
                      <Star className="w-3.5 h-3.5 fill-[#C86D7E] text-[#C86D7E]" />
                      {sp.rating.toFixed(2)} ({sp.reviewCount})
                    </span>
                  </div>
                  <h2 className="font-serif text-xl font-semibold mt-1">
                    {isBn ? sp.nameBn : sp.nameEn}
                  </h2>
                  <p className="text-xs text-[#8C7E70] mt-0.5 tabular-nums inline-flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5 text-[#C86D7E]" />
                    <span>
                      {sp.experienceYears} {isBn ? 'বছরের অভিজ্ঞতা' : 'years studio experience'}
                    </span>
                  </p>
                  <p className="text-xs text-[#55504B] dark:text-[#CFC8BF] mt-2 leading-relaxed">
                    {isBn ? sp.bioBn : sp.bioEn}
                  </p>

                  <div className="mt-3">
                    <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8C7E70] mb-1">
                      {isBn ? 'বিশেষ দক্ষতা' : 'Specializations'}
                    </p>
                    <p className="text-xs text-[#4A4540] dark:text-[#CFC8BF]">
                      {(isBn ? sp.specializationsBn : sp.specializationsEn).join(' • ')}
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#B8A99A]/20 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {assignedSrvs.slice(0, 2).map((srv) => (
                      <button
                        key={srv.id}
                        type="button"
                        onClick={() =>
                          navigateBeauty('service-details', { serviceSlug: srv.slug })
                        }
                        className="text-[11px] underline text-[#666666] dark:text-[#BFB8AE] hover:text-[#C86D7E] cursor-pointer"
                      >
                        {isBn ? srv.subcategoryNameBn : srv.subcategoryNameEn}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      openBookingModal({
                        bookingType: 'service',
                        serviceIds: assignedSrvs[0] ? [assignedSrvs[0].id] : undefined,
                        staffId: sp.id,
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-95"
                  >
                    <CalendarPlus className="w-3.5 h-3.5" />
                    <span>{isBn ? 'বুক করুন' : 'Book with Expert'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

// =========================================================================
// 2. SALON GALLERY & BEFORE/AFTER LIGHTBOX VIEW
// =========================================================================
const GALLERY_CATEGORIES: ('All' | BeautyGalleryCategory)[] = [
  'All',
  'Salon Interior',
  'Bridal',
  'Makeup',
  'Treatments',
  'Hair',
  'Nails',
  'Before & After',
];

export const BeautyGalleryView: React.FC = () => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { gallery, navigateBeauty, services } = useBeautyParlour();
  const [catFilter, setCatFilter] = useState<'All' | BeautyGalleryCategory>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [showAfterToggle, setShowAfterToggle] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(() => {
    if (catFilter === 'All') return gallery;
    return gallery.filter((g) => g.category === catFilter);
  }, [catFilter, gallery]);

  const activeLightbox = lightboxIndex !== null ? visibleItems[lightboxIndex] : null;

  return (
    <section className="space-y-8">
      <div className="border-b border-[#B8A99A]/25 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
          {isBn ? 'পার্লার স্টুডিও ও রূপান্তর' : 'SANCTUARY & TRANSFORMATIONS'}
        </p>
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
          {isBn ? 'অ্যালভিনা বিউটি পার্লার গ্যালারি' : 'Studio Gallery & Before / After Showcase'}
        </h1>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCatFilter(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap cursor-pointer ${
              catFilter === cat
                ? 'bg-[#C86D7E] text-white'
                : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visibleItems.map((item, idx) => {
          const isBeforeAfter = Boolean(item.beforeImage && item.afterImage);
          const showingAfter = showAfterToggle[item.id] ?? true;
          const imgSrc = isBeforeAfter
            ? showingAfter
              ? item.afterImage!
              : item.beforeImage!
            : item.image;
          const linkedService = item.serviceId
            ? services.find((s) => s.id === item.serviceId)
            : null;

          return (
            <article
              key={item.id}
              className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-[#F5F2EA] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="w-full h-full block cursor-pointer"
                >
                  <img
                    src={imgSrc}
                    alt={isBn ? item.titleBn : item.titleEn}
                    className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                  />
                </button>
                {isBeforeAfter && (
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setShowAfterToggle((prev) => ({
                          ...prev,
                          [item.id]: !showingAfter,
                        }))
                      }
                      className="px-3 py-1.5 rounded-full bg-[#121211]/85 text-[#FAF8F4] text-[11px] font-semibold cursor-pointer hover:bg-[#C86D7E] transition-colors"
                    >
                      {showingAfter
                        ? isBn
                          ? 'আফটার (আগে দেখতে ক্লিক করুন)'
                          : 'After Result (Tap for Before)'
                        : isBn
                          ? 'বিফোর (ফলাফল দেখতে ক্লিক করুন)'
                          : 'Before Prep (Tap for After)'}
                    </button>
                  </div>
                )}
              </div>

              <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-wider font-semibold text-[#8C7E70]">
                    {item.category}
                  </p>
                  <h2 className="font-serif text-base font-semibold mt-0.5">
                    {isBn ? item.titleBn : item.titleEn}
                  </h2>
                  <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
                    {isBn ? item.captionBn : item.captionEn}
                  </p>
                </div>
                {linkedService && (
                  <button
                    type="button"
                    onClick={() =>
                      navigateBeauty('service-details', { serviceSlug: linkedService.slug })
                    }
                    className="text-xs font-semibold text-[#C86D7E] hover:underline text-left pt-2 cursor-pointer"
                  >
                    {isBn ? 'সংশ্লিষ্ট সেবা দেখুন →' : 'View Featured Service →'}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>

      {/* Lightbox Modal */}
      {activeLightbox && (
        <div
          className="fixed inset-0 z-[80] bg-black/85 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            aria-label="Close lightbox"
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {visibleItems.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((i) =>
                  i === null ? 0 : (i - 1 + visibleItems.length) % visibleItems.length,
                )
              }
              aria-label="Previous image"
              className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 mr-3 cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          <div className="max-w-3xl w-full bg-[#1D1B1A] rounded-2xl overflow-hidden border border-white/15">
            <img
              src={activeLightbox.image}
              alt={isBn ? activeLightbox.titleBn : activeLightbox.titleEn}
              className="w-full max-h-[70vh] object-contain bg-black"
            />
            <div className="p-4 text-[#FAF8F4]">
              <p className="text-xs uppercase tracking-wider text-[#D8A0A8]">
                {activeLightbox.category}
              </p>
              <h3 className="font-serif text-lg font-semibold">
                {isBn ? activeLightbox.titleBn : activeLightbox.titleEn}
              </h3>
              <p className="text-xs text-[#CFC8BF] mt-1">
                {isBn ? activeLightbox.captionBn : activeLightbox.captionEn}
              </p>
            </div>
          </div>

          {visibleItems.length > 1 && (
            <button
              type="button"
              onClick={() =>
                setLightboxIndex((i) => (i === null ? 0 : (i + 1) % visibleItems.length))
              }
              aria-label="Next image"
              className="p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20 ml-3 cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}
        </div>
      )}
    </section>
  );
};

// =========================================================================
// 3. VERIFIED BEAUTY REVIEWS VIEW
// =========================================================================
export const BeautyReviewsView: React.FC = () => {
  const { language, userProfile, isLoggedIn, toggleReviewHelpful, helpfulReviewIds, showToast } =
    useAlvinaWebsite();
  const isBn = language === 'bn';
  const { reviews, services, myBookings, refreshBootstrap } = useBeautyParlour();

  const [bookingRef, setBookingRef] = useState<string>('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(services[0]?.id || '');
  const [customerName, setCustomerName] = useState<string>(userProfile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(userProfile?.phone || '');
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formMsg, setFormMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const completedBookings = useMemo(
    () => myBookings.filter((b) => b.status === 'Completed'),
    [myBookings],
  );

  const avgRating = useMemo(() => {
    if (reviews.length === 0) return '4.9';
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating || 5), 0);
    return (sum / reviews.length).toFixed(2);
  }, [reviews]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg(null);
    if (!bookingRef.trim() || !selectedServiceId || !comment.trim() || !customerName.trim()) {
      setFormMsg({
        ok: false,
        text: isBn
          ? 'সম্পন্ন বুকিং নম্বর (যেমন ALV-BK-00001), সেবা, নাম এবং মন্তব্য প্রয়োজন।'
          : 'Completed Booking ID (e.g. ALV-BK-00001), service, name, and comment are required.',
      });
      return;
    }

    setSubmitting(true);
    const res = await submitBeautyServiceReview({
      beautyServiceId: selectedServiceId,
      beautyBookingNumber: bookingRef.trim(),
      customerId: isLoggedIn ? userProfile?.uid : undefined,
      customerPhone: customerPhone.trim() || userProfile?.phone,
      customerName: customerName.trim(),
      rating,
      title: title.trim() || undefined,
      comment: comment.trim(),
    });
    setSubmitting(false);

    if (!res.ok) {
      setFormMsg({ ok: false, text: res.error || 'Could not submit review.' });
      return;
    }

    setFormMsg({
      ok: true,
      text: isBn
        ? 'আপনার যাচাইকৃত রিভিউটি সফলভাবে প্রকাশিত হয়েছে!'
        : 'Thank you! Your verified parlour review has been published.',
    });
    setTitle('');
    setComment('');
    await refreshBootstrap();
    showToast(isBn ? 'বিউটি রিভিউ সংরক্ষিত হয়েছে' : 'Verified review published!');
  };

  return (
    <section className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#B8A99A]/25 pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
            {isBn ? 'যাচাইকৃত অতিথি অভিজ্ঞতা' : 'VERIFIED GUEST TESTIMONIALS'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
            {isBn ? 'বিউটি পার্লার রিভিউ ও রেটিং' : 'Beauty Parlour Client Reviews'}
          </h1>
        </div>
        <div className="text-right tabular-nums">
          <p className="text-2xl font-serif font-semibold inline-flex items-center gap-1.5">
            <Star className="w-5 h-5 fill-[#C86D7E] text-[#C86D7E]" />
            <span>{avgRating} / 5.0</span>
          </p>
          <p className="text-xs text-[#8C7E70]">
            {reviews.length} {isBn ? 'যাচাইকৃত রিভিউ' : 'Verified Reviews'}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-4">
          {reviews.map((rev) => {
            const helpful = helpfulReviewIds.includes(rev.id);
            return (
              <article
                key={rev.id}
                className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#1D1B1A] p-5 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[#C86D7E]">
                    {Array.from({ length: Math.round(rev.rating || 5) }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-[#C86D7E]" />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isBn ? 'যাচাইকৃত ভিজিট' : 'Completed Booking Verified'}
                  </span>
                </div>

                {rev.beautyServiceName && (
                  <p className="text-xs font-semibold text-[#C86D7E]">
                    {rev.beautyServiceName}
                    {rev.beautyStaffName ? ` • ${rev.beautyStaffName}` : ''}
                  </p>
                )}
                {rev.title && <h3 className="font-medium text-base">{rev.title}</h3>}
                <p className="text-sm text-[#4A4540] dark:text-[#CFC8BF] leading-relaxed">
                  {rev.comment}
                </p>

                <div className="pt-2 border-t border-[#B8A99A]/20 flex items-center justify-between text-xs text-[#8C7E70]">
                  <span>
                    {rev.customerName} • {String(rev.createdAt).slice(0, 10)}
                  </span>
                  <button
                    type="button"
                    onClick={() => toggleReviewHelpful(rev.id)}
                    className={`inline-flex items-center gap-1 cursor-pointer ${
                      helpful ? 'text-[#C86D7E] font-semibold' : ''
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{rev.helpfulCount || 0}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Verified Booking Review Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl border border-[#B8A99A]/35 bg-[#F5F2EA]/70 dark:bg-[#1D1B1A] p-5 sm:p-6 space-y-4"
        >
          <div>
            <h2 className="font-serif text-xl font-semibold">
              {isBn ? 'সম্পন্ন অ্যাপয়েন্টমেন্টের রিভিউ লিখুন' : 'Write a Verified Service Review'}
            </h2>
            <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
              {isBn
                ? 'শুধুমাত্র সম্পন্ন (Completed) অ্যাপয়েন্টমেন্টের বুকিং নম্বর দিয়ে রিভিউ জমা দেওয়া যায়।'
                : 'Reviews are restricted to guests with a Completed in-parlour booking number.'}
            </p>
          </div>

          {completedBookings.length > 0 && (
            <div className="text-xs bg-white dark:bg-[#151413] border border-[#B8A99A]/30 rounded-xl p-3 space-y-1.5">
              <p className="font-semibold text-[#C86D7E]">
                {isBn ? 'আপনার সম্পন্ন অ্যাপয়েন্টমেন্ট:' : 'Quick Fill Completed Booking:'}
              </p>
              {completedBookings.slice(0, 2).map((bk) => (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() => {
                    setBookingRef(bk.bookingNumber);
                    if (bk.serviceIds[0]) setSelectedServiceId(bk.serviceIds[0]);
                    if (bk.customerName) setCustomerName(bk.customerName);
                    if (bk.customerPhone) setCustomerPhone(bk.customerPhone);
                  }}
                  className="block w-full text-left underline cursor-pointer hover:text-[#C86D7E] tabular-nums"
                >
                  {bk.bookingNumber} — {bk.serviceSnapshots[0]?.nameEn} ({bk.date})
                </button>
              ))}
            </div>
          )}

          {formMsg && (
            <div
              className={`p-3 rounded-xl text-xs border ${
                formMsg.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  : 'border-red-400/40 bg-red-500/10 text-red-700 dark:text-red-300'
              }`}
            >
              {formMsg.text}
            </div>
          )}

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'বুকিং নম্বর *' : 'Completed Booking ID *'}
              </label>
              <input
                type="text"
                value={bookingRef}
                onChange={(e) => setBookingRef(e.target.value)}
                placeholder="ALV-BK-00001"
                className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs uppercase tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'সেবা নির্বাচন করুন *' : 'Service Received *'}
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs"
              >
                {services.map((s) => (
                  <option key={s.id} value={s.id}>
                    {isBn ? s.nameBn : s.nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">
                  {isBn ? 'আপনার নাম *' : 'Your Name *'}
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {isBn ? 'বুকিং মোবাইল নম্বর *' : 'Booking Mobile *'}
                </label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'রেটিং' : 'Rating'}
              </label>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating ? 'fill-[#C86D7E] text-[#C86D7E]' : 'text-[#B8A99A]'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'শিরোনাম (ঐচ্ছিক)' : 'Review Headline (Optional)'}
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium mb-1">
                {isBn ? 'আপনার অভিজ্ঞতা *' : 'Your Experience *'}
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer hover:opacity-95 disabled:opacity-50"
            >
              {submitting
                ? isBn
                  ? 'জমা হচ্ছে...'
                  : 'Submitting...'
                : isBn
                  ? 'যাচাইকৃত রিভিউ জমা দিন'
                  : 'Submit Verified Review'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

// =========================================================================
// 4. PARLOUR CONTACT, BRANCHES & HOURS VIEW
// =========================================================================
const DAY_NAMES_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DAY_NAMES_BN = ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'];

export const BeautyContactView: React.FC = () => {
  const { language } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const { branches, config, openBookingModal } = useBeautyParlour();

  return (
    <section className="space-y-10">
      <div className="border-b border-[#B8A99A]/25 pb-5">
        <p className="text-xs uppercase tracking-[0.2em] font-semibold text-[#C86D7E]">
          {isBn ? 'পার্লার শাখা ও যোগাযোগ' : 'IN-PARLOUR LOCATIONS & CONCIERGE'}
        </p>
        <h1 className="text-2xl sm:text-3xl font-serif font-semibold mt-1">
          {isBn ? 'আমাদের বনানী ও ধানমন্ডি স্যাঙ্কচুয়ারি' : 'Visit ALVINA Banani & Dhanmondi Suites'}
        </h1>
        <p className="text-sm text-[#666666] dark:text-[#BFB8AE] mt-2 inline-flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#C86D7E]" />
          <span>
            {isBn
              ? 'সকল সেবা শুধুমাত্র পার্লারের ভেতরে প্রদান করা হয়।'
              : 'All treatments and consultations take place strictly in-parlour.'}
          </span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {branches.map((br) => (
          <div
            key={br.id}
            className="rounded-2xl border border-[#B8A99A]/35 bg-white dark:bg-[#1D1B1A] p-6 space-y-5"
          >
            <div>
              <p className="text-xs uppercase tracking-wider text-[#C86D7E] font-semibold">
                {br.code} • {isBn ? br.areaBn : br.areaEn}
              </p>
              <h2 className="font-serif text-xl font-semibold mt-1">
                {isBn ? br.nameBn : br.nameEn}
              </h2>
              <p className="text-sm text-[#55504B] dark:text-[#CFC8BF] mt-2 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-[#C86D7E] shrink-0 mt-0.5" />
                <span>{isBn ? br.addressBn : br.addressEn}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 text-xs">
              <a
                href={`tel:${br.phone}`}
                className="px-4 py-2 rounded-full border border-[#B8A99A]/45 inline-flex items-center gap-1.5 hover:border-[#C86D7E] tabular-nums"
              >
                <Phone className="w-3.5 h-3.5 text-[#C86D7E]" />
                <span>{br.phone}</span>
              </a>
              <a
                href={`https://wa.me/${br.whatsapp.replace(/\D/g, '')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full border border-emerald-600/40 text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1.5 hover:bg-emerald-600 hover:text-white transition-colors"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{isBn ? 'হোয়াটসঅ্যাপ কনসিয়ার্জ' : 'WhatsApp Concierge'}</span>
              </a>
              <a
                href={br.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 rounded-full border border-[#B8A99A]/45 inline-flex items-center gap-1.5 hover:border-[#C86D7E]"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C86D7E]" />
                <span>{isBn ? 'গুগল ম্যাপ' : 'Google Maps'}</span>
              </a>
            </div>

            <div className="pt-3 border-t border-[#B8A99A]/25 space-y-2">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-[#8C7E70] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#C86D7E]" />
                <span>{isBn ? 'সাপ্তাহিক সময়সূচী' : 'Weekly Opening Hours'}</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs tabular-nums">
                {br.openingHours.map((oh) => (
                  <div key={oh.day} className="flex justify-between">
                    <span className="text-[#666666] dark:text-[#BFB8AE]">
                      {isBn ? DAY_NAMES_BN[oh.day] : DAY_NAMES_EN[oh.day]}
                    </span>
                    <span className={oh.off ? 'text-[#C86D7E] font-medium' : 'font-medium'}>
                      {oh.off ? (isBn ? 'সাপ্তাহিক বন্ধ' : 'Closed') : `${oh.open} – ${oh.close}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => openBookingModal({ branchId: br.id })}
              className="w-full py-2.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer hover:opacity-95"
            >
              {isBn ? `${br.areaBn} শাখায় বুক করুন` : `Book at ${br.areaEn}`}
            </button>
          </div>
        ))}
      </div>

      {/* Policies & FAQ Recap */}
      <div className="rounded-2xl border border-[#B8A99A]/30 bg-[#F5F2EA]/60 dark:bg-[#1D1B1A] p-6 space-y-4">
        <h2 className="font-serif text-xl font-semibold">
          {isBn ? 'বুকিং ও অ্যাপয়েন্টমেন্ট নীতিমালা' : 'Booking, Reschedule & Cancellation Policy'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs text-[#4A4540] dark:text-[#CFC8BF]">
          {config.faqs.filter((f) => f.isActive).map((faq) => (
            <div key={faq.id} className="p-4 rounded-xl bg-white dark:bg-[#151413] border border-[#B8A99A]/25">
              <p className="font-semibold text-sm text-[#1A1A1A] dark:text-[#F5F2EA]">
                {isBn ? faq.questionBn : faq.questionEn}
              </p>
              <p className="mt-1.5 leading-relaxed">
                {isBn ? faq.answerBn : faq.answerEn}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
