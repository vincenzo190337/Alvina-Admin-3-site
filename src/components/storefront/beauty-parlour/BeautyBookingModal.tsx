import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  MapPin,
  ShieldCheck,
  Sparkles,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import type { BeautyBooking, BeautyCalendarDayAvailability } from '../../../types';
import {
  BeautySlotItem,
  createBeautyBooking,
  fetchBeautyAvailableSlots,
  fetchBeautyCalendarAvailability,
} from '../../../services/api/backendSyncService';
import { useAlvinaWebsite } from '../AlvinaWebsiteContext';
import { useBeautyParlour } from './BeautyParlourContext';

interface BeautyBookingModalProps {
  mode?: 'modal' | 'page';
  onOpenAccountBookings?: () => void;
  onClose?: () => void;
}

function getTodayIso(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function getTomorrowIso(): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getCurrentMonthKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const y = Number(yStr) || new Date().getFullYear();
  const m = Number(mStr) || 1;
  const dt = new Date(y, m - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthTitle(monthKey: string, language: 'en' | 'bn'): string {
  const [yStr, mStr] = monthKey.split('-');
  const dt = new Date(Number(yStr), (Number(mStr) || 1) - 1, 1);
  return dt.toLocaleDateString(language === 'bn' ? 'bn-BD' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });
}

export const BeautyBookingModal: React.FC<BeautyBookingModalProps> = ({
  mode = 'modal',
  onOpenAccountBookings,
  onClose,
}) => {
  const { language, userProfile, isLoggedIn, addresses, showToast } = useAlvinaWebsite();
  const isBn = language === 'bn';
  const {
    branches,
    categories,
    services,
    addons,
    packages,
    specialists,
    paymentAccounts,
    bookingPrefill,
    registerLocalBooking,
    closeBookingModal,
    navigateBeauty,
  } = useBeautyParlour();

  const handleClose = () => {
    if (onClose) onClose();
    else closeBookingModal();
  };

  // Invisible flagship parlour resolution (Branch Selection step removed)
  const activeBranch = useMemo(() => {
    if (bookingPrefill?.branchId) {
      const matched = branches.find((b) => b.id === bookingPrefill.branchId && b.isActive);
      if (matched) return matched;
    }
    return branches.find((b) => b.isActive) || branches[0];
  }, [branches, bookingPrefill?.branchId]);

  // 7-step flow:
  // 1: Services/Package  2: Specialist  3: Month Calendar Date  4: Time Slot  5: Guest Info (with required Address)  6: Review & Payment  7: Confirmed
  const [step, setStep] = useState<number>(1);
  const [bookingType, setBookingType] = useState<'service' | 'package'>(
    bookingPrefill?.bookingType === 'package' || bookingPrefill?.packageId ? 'package' : 'service',
  );
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>(
    bookingPrefill?.serviceIds && bookingPrefill.serviceIds.length > 0
      ? bookingPrefill.serviceIds
      : services[0]
        ? [services[0].id]
        : [],
  );
  const [selectedPackageId, setSelectedPackageId] = useState<string>(
    bookingPrefill?.packageId || packages[0]?.id || '',
  );
  const [selectedTiers, setSelectedTiers] = useState<Record<string, string>>(
    bookingPrefill?.selectedTiers || {},
  );
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState<string>('all');

  const [staffSelectionType, setStaffSelectionType] = useState<'preferred' | 'any_available'>(
    bookingPrefill?.staffId ? 'preferred' : 'any_available',
  );
  const [preferredStaffId, setPreferredStaffId] = useState<string>(
    bookingPrefill?.staffId || '',
  );

  // Month Calendar state
  const currentMonthKey = useMemo(() => getCurrentMonthKey(), []);
  const [visibleMonth, setVisibleMonth] = useState<string>(() => getTomorrowIso().slice(0, 7));
  const [calendarLoading, setCalendarLoading] = useState<boolean>(false);
  const [calendarDays, setCalendarDays] = useState<BeautyCalendarDayAvailability[]>([]);
  const [calendarError, setCalendarError] = useState<string>('');
  const [date, setDate] = useState<string>(() => getTomorrowIso());

  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [slotStatus, setSlotStatus] = useState<'open' | 'holiday' | 'closed' | 'past' | 'no_staff'>('open');
  const [slotReason, setSlotReason] = useState<string>('');
  const [slots, setSlots] = useState<BeautySlotItem[]>([]);
  const [startTime, setStartTime] = useState<string>('');

  // Guest / Customer info (pre-filled when signed in)
  const defaultSavedAddress = useMemo(
    () => (addresses.find((a) => a.isDefault) || addresses[0])?.address || '',
    [addresses],
  );
  const [customerName, setCustomerName] = useState<string>(userProfile?.displayName || '');
  const [customerPhone, setCustomerPhone] = useState<string>(userProfile?.phone || '');
  const [customerAddress, setCustomerAddress] = useState<string>(defaultSavedAddress);
  const [customerEmail, setCustomerEmail] = useState<string>(userProfile?.email || '');
  const [specialNotes, setSpecialNotes] = useState<string>('');

  // Promo & Payment state
  const [couponInput, setCouponInput] = useState<string>('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(null);
  const [couponMessage, setCouponMessage] = useState<string>('');
  const [paymentOption, setPaymentOption] = useState<'pay_at_parlour' | 'advance' | 'full'>('pay_at_parlour');
  const [paymentMethod, setPaymentMethod] = useState<
    'Pay at Parlour' | 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank'
  >('Pay at Parlour');
  const [referenceTrxId, setReferenceTrxId] = useState<string>('');
  const [senderNumber, setSenderNumber] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [confirmedBooking, setConfirmedBooking] = useState<BeautyBooking | null>(null);

  useEffect(() => {
    if (!bookingPrefill) return;
    if (bookingPrefill.packageId) {
      setBookingType('package');
      setSelectedPackageId(bookingPrefill.packageId);
    } else if (bookingPrefill.serviceIds && bookingPrefill.serviceIds.length > 0) {
      setBookingType('service');
      setSelectedServiceIds(bookingPrefill.serviceIds);
    }
    if (bookingPrefill.selectedTiers) setSelectedTiers(bookingPrefill.selectedTiers);
    if (bookingPrefill.staffId) {
      setStaffSelectionType('preferred');
      setPreferredStaffId(bookingPrefill.staffId);
    }
  }, [bookingPrefill]);

  useEffect(() => {
    if (userProfile) {
      if (!customerName && userProfile.displayName) setCustomerName(userProfile.displayName);
      if (!customerPhone && userProfile.phone) setCustomerPhone(userProfile.phone);
      if (!customerEmail && userProfile.email) setCustomerEmail(userProfile.email);
    }
    if (!customerAddress && defaultSavedAddress) {
      setCustomerAddress(defaultSavedAddress);
    }
  }, [userProfile, customerName, customerPhone, customerEmail, customerAddress, defaultSavedAddress]);

  const selectedServices = useMemo(
    () => services.filter((s) => selectedServiceIds.includes(s.id)),
    [services, selectedServiceIds],
  );

  const selectedPackage = useMemo(
    () => packages.find((p) => p.id === selectedPackageId) || null,
    [packages, selectedPackageId],
  );

  const compatibleAddons = useMemo(() => {
    const allowed = new Set<string>();
    if (bookingType === 'package' && selectedPackage) {
      (selectedPackage.compatibleAddonIds || []).forEach((id) => allowed.add(id));
    } else {
      selectedServices.forEach((s) => (s.addonIds || []).forEach((id) => allowed.add(id)));
    }
    return addons.filter((a) => a.isActive && allowed.has(a.id));
  }, [addons, bookingType, selectedPackage, selectedServices]);

  const selectedAddons = useMemo(
    () => compatibleAddons.filter((a) => selectedAddonIds.includes(a.id)),
    [compatibleAddons, selectedAddonIds],
  );

  const pricingSummary = useMemo(() => {
    let baseSubtotal = 0;
    let totalDuration = 0;
    let bufferMinutes = 0;
    let advanceRequired = 0;
    let bookingMode: 'instant' | 'request' = 'instant';

    if (bookingType === 'package' && selectedPackage) {
      baseSubtotal = Number(selectedPackage.packagePrice || 0);
      totalDuration = Number(selectedPackage.totalDurationMinutes || 60);
      bufferMinutes = Number(selectedPackage.bufferMinutes || 15);
      bookingMode = selectedPackage.bookingMode === 'request' ? 'request' : 'instant';
      if (selectedPackage.advancePaymentRequired) {
        advanceRequired = Number(selectedPackage.advanceAmountValue || 0);
      }
    } else {
      selectedServices.forEach((srv) => {
        const tier =
          srv.priceTiers && selectedTiers[srv.id]
            ? srv.priceTiers.find((t) => t.id === selectedTiers[srv.id])
            : srv.priceTiers?.[0];
        const unitPrice = tier ? Number(tier.price) : Number(srv.price || 0);
        const unitDur = tier ? Number(tier.durationMinutes) : Number(srv.durationMinutes || 30);
        baseSubtotal += unitPrice;
        totalDuration += unitDur;
        bufferMinutes = Math.max(bufferMinutes, Number(srv.bufferMinutes || 0));
        if (srv.bookingMode === 'request') bookingMode = 'request';
        if (srv.advancePaymentRequired) {
          advanceRequired +=
            srv.advanceAmountType === 'percent'
              ? Math.round((unitPrice * Number(srv.advanceAmountValue || 0)) / 100)
              : Number(srv.advanceAmountValue || 0);
        }
      });
    }

    const addonTotal = selectedAddons.reduce((sum, a) => sum + Number(a.price || 0), 0);
    totalDuration += selectedAddons.reduce((sum, a) => sum + Number(a.durationMinutes || 0), 0);

    const gross = baseSubtotal + addonTotal;
    const discount = Math.min(gross, appliedCoupon?.discount || 0);
    const total = Math.max(0, gross - discount);
    const clampedAdvance = Math.min(total, advanceRequired);

    return {
      baseSubtotal,
      addonTotal,
      discount,
      total,
      totalDuration,
      bufferMinutes,
      advanceRequired: clampedAdvance,
      bookingMode,
    };
  }, [bookingType, selectedPackage, selectedServices, selectedTiers, selectedAddons, appliedCoupon]);

  useEffect(() => {
    if (pricingSummary.advanceRequired > 0 && paymentOption === 'pay_at_parlour') {
      setPaymentOption('advance');
      if (paymentMethod === 'Pay at Parlour' || paymentMethod === 'Cash') {
        setPaymentMethod('bKash');
      }
    }
  }, [pricingSummary.advanceRequired, paymentOption, paymentMethod]);

  const eligibleSpecialists = useMemo(() => {
    const branchIdTarget = activeBranch?.id;
    const targetIds = new Set<string>();
    if (bookingType === 'package' && selectedPackage) {
      selectedPackage.includedServiceIds.forEach((sid) => {
        const s = services.find((item) => item.id === sid);
        s?.eligibleStaffIds.forEach((st) => targetIds.add(st));
      });
    } else {
      selectedServices.forEach((s) => s.eligibleStaffIds.forEach((st) => targetIds.add(st)));
    }
    return specialists.filter((sp) => {
      if (!sp.isActive) return false;
      if (branchIdTarget && sp.branchIds.length > 0 && !sp.branchIds.includes(branchIdTarget)) return false;
      if (targetIds.size > 0 && !targetIds.has(sp.id)) return false;
      return true;
    });
  }, [activeBranch?.id, bookingType, selectedPackage, selectedServices, services, specialists]);

  // Fetch Month Calendar Availability on step 3
  useEffect(() => {
    if (step !== 3 || !visibleMonth) return;
    let active = true;
    setCalendarLoading(true);
    setCalendarError('');
    const serviceIdsArg =
      bookingType === 'package' && selectedPackage
        ? selectedPackage.includedServiceIds
        : selectedServiceIds;

    void fetchBeautyCalendarAvailability({
      month: visibleMonth,
      branchId: activeBranch?.id,
      durationMinutes: pricingSummary.totalDuration || 60,
      bufferMinutes: pricingSummary.bufferMinutes || 0,
      staffId: staffSelectionType === 'preferred' && preferredStaffId ? preferredStaffId : undefined,
      serviceIds: serviceIdsArg,
    }).then((res) => {
      if (!active) return;
      setCalendarLoading(false);
      if (!res.ok) {
        setCalendarError(res.error || (isBn ? 'ক্যালেন্ডার লোড করা যায়নি' : 'Could not load calendar availability.'));
        setCalendarDays([]);
        return;
      }
      setCalendarDays(res.days);
      const currentSelectedObj = res.days.find((d) => d.date === date);
      const isSelectedSelectable =
        currentSelectedObj &&
        (currentSelectedObj.status === 'Available' || currentSelectedObj.status === 'Partially Booked');
      if (!isSelectedSelectable) {
        const firstAvail = res.days.find(
          (d) => d.status === 'Available' || d.status === 'Partially Booked',
        );
        if (firstAvail) setDate(firstAvail.date);
      }
    });
    return () => {
      active = false;
    };
  }, [
    step,
    visibleMonth,
    activeBranch?.id,
    bookingType,
    selectedPackage,
    selectedServiceIds,
    pricingSummary.totalDuration,
    pricingSummary.bufferMinutes,
    staffSelectionType,
    preferredStaffId,
    isBn,
    date,
  ]);

  // Live fetch available time slots on step 4 or 5
  useEffect(() => {
    if (!date || step < 4 || step > 5) return;
    let active = true;
    setSlotsLoading(true);
    setSlotReason('');
    const serviceIdsArg =
      bookingType === 'package' && selectedPackage
        ? selectedPackage.includedServiceIds
        : selectedServiceIds;

    void fetchBeautyAvailableSlots({
      branchId: activeBranch?.id || '',
      date,
      durationMinutes: pricingSummary.totalDuration || 60,
      bufferMinutes: pricingSummary.bufferMinutes || 0,
      staffId: staffSelectionType === 'preferred' && preferredStaffId ? preferredStaffId : undefined,
      serviceIds: serviceIdsArg,
    }).then((res) => {
      if (!active) return;
      setSlotsLoading(false);
      if (res.ok) {
        setSlotStatus(res.dateStatus || 'open');
        setSlotReason(res.reason || '');
        setSlots(res.slots || []);
        if (!res.slots.some((s) => s.time === startTime && s.available)) {
          const firstOpen = res.slots.find((s) => s.available);
          setStartTime(firstOpen ? firstOpen.time : '');
        }
      } else {
        setSlotStatus('closed');
        setSlotReason(res.error || 'Could not load slots.');
        setSlots([]);
      }
    });
    return () => {
      active = false;
    };
  }, [
    activeBranch?.id,
    bookingType,
    date,
    preferredStaffId,
    pricingSummary.bufferMinutes,
    pricingSummary.totalDuration,
    selectedPackage,
    selectedServiceIds,
    staffSelectionType,
    step,
    startTime,
  ]);

  const toggleServiceSelection = (id: string) => {
    setSelectedServiceIds((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((x) => x !== id) : prev) : [...prev, id],
    );
  };

  const toggleAddonSelection = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponMessage('');
    try {
      const res = await fetch('/api/storefront/coupon/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          subtotal: pricingSummary.baseSubtotal + pricingSummary.addonTotal,
          customerId: userProfile?.uid,
          customerPhone,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) {
        setAppliedCoupon(null);
        setCouponMessage(json.error || (isBn ? 'কুপন কোড কার্যকর নয়' : 'Coupon is not eligible.'));
        return;
      }
      setAppliedCoupon({ code, discount: Number(json.discountAmount || 0) });
      setCouponMessage(
        isBn
          ? `৳${Number(json.discountAmount || 0).toLocaleString()} ছাড় প্রয়োগ হয়েছে`
          : `Saved ৳${Number(json.discountAmount || 0).toLocaleString()} with ${code}`,
      );
    } catch {
      setCouponMessage(isBn ? 'কুপন যাচাই করা যায়নি' : 'Unable to verify coupon right now.');
    }
  };

  const handleConfirmBooking = async () => {
    setSubmitError('');
    const digits = customerPhone.replace(/\D/g, '');
    if (!customerName.trim() || digits.length < 10) {
      setSubmitError(
        isBn
          ? 'অনুগ্রহ করে আপনার নাম ও সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন।'
          : 'Please enter your full name and a valid 10–11 digit mobile number.',
      );
      setStep(5);
      return;
    }
    if (customerAddress.trim().length < 5) {
      setSubmitError(
        isBn
          ? 'অনুগ্রহ করে আপনার ঠিকানা লিখুন (কমপক্ষে ৫ অক্ষর)।'
          : 'Please enter your address (at least 5 characters) to continue.',
      );
      setStep(5);
      return;
    }
    if (!startTime) {
      setSubmitError(
        isBn ? 'অনুগ্রহ করে একটি উপলব্ধ সময় স্লট নির্বাচন করুন।' : 'Please choose an available time slot.',
      );
      setStep(4);
      return;
    }
    if (
      (paymentOption === 'advance' || paymentOption === 'full') &&
      !['Pay at Parlour', 'Cash'].includes(paymentMethod) &&
      referenceTrxId.trim().length < 4
    ) {
      setSubmitError(
        isBn
          ? 'অগ্রিম/সম্পূর্ণ পেমেন্টের জন্য ট্রানজেকশন আইডি (TrxID) লিখুন।'
          : 'Please enter your Transaction ID (TrxID) to confirm payment.',
      );
      return;
    }

    setSubmitting(true);
    const res = await createBeautyBooking({
      bookingType,
      serviceLocation: 'in_parlour',
      branchId: activeBranch?.id,
      serviceIds: bookingType === 'service' ? selectedServiceIds : undefined,
      packageId: bookingType === 'package' ? selectedPackage?.id : undefined,
      selectedTiers,
      addonIds: selectedAddonIds,
      staffSelectionType,
      preferredStaffId: staffSelectionType === 'preferred' ? preferredStaffId : undefined,
      date,
      startTime,
      customerId: isLoggedIn ? userProfile?.uid : undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerAddress: customerAddress.trim(),
      customerEmail: customerEmail.trim() || undefined,
      specialNotes: specialNotes.trim() || undefined,
      couponCode: appliedCoupon?.code,
      paymentOption,
      paymentMethod,
      paidAmount:
        paymentOption === 'full'
          ? pricingSummary.total
          : paymentOption === 'advance'
            ? pricingSummary.advanceRequired || Math.round(pricingSummary.total * 0.25)
            : 0,
      referenceTrxId: referenceTrxId.trim() || undefined,
      senderNumber: senderNumber.trim() || undefined,
    });
    setSubmitting(false);

    if (!res.ok || !res.booking) {
      setSubmitError(res.error || 'Could not confirm booking. Please check your slot.');
      return;
    }

    registerLocalBooking(res.booking);
    setConfirmedBooking(res.booking);
    setStep(7);
    showToast(
      isBn
        ? `অ্যাপয়েন্টমেন্ট ${res.booking.bookingNumber} সম্পন্ন হয়েছে!`
        : `Appointment ${res.booking.bookingNumber} ${res.booking.status}!`,
    );
  };

  const selectedCalendarDay = useMemo(
    () => calendarDays.find((d) => d.date === date),
    [calendarDays, date],
  );

  const calendarWeekdayOffset = useMemo(() => {
    const [yStr, mStr] = visibleMonth.split('-');
    const first = new Date(Number(yStr), (Number(mStr) || 1) - 1, 1);
    return first.getDay(); // 0 (Sun) .. 6 (Sat)
  }, [visibleMonth]);

  const canGoNext = (): boolean => {
    if (step === 1) {
      return bookingType === 'package' ? Boolean(selectedPackage) : selectedServices.length > 0;
    }
    if (step === 2) {
      return staffSelectionType === 'any_available' || Boolean(preferredStaffId);
    }
    if (step === 3) {
      if (!date) return false;
      if (selectedCalendarDay) {
        return selectedCalendarDay.status === 'Available' || selectedCalendarDay.status === 'Partially Booked';
      }
      return date >= getTodayIso();
    }
    if (step === 4) return Boolean(startTime) && slotStatus === 'open';
    if (step === 5) {
      return (
        customerName.trim().length >= 2 &&
        customerPhone.replace(/\D/g, '').length >= 10 &&
        customerAddress.trim().length >= 5
      );
    }
    return true;
  };

  const stepLabels = isBn
    ? ['সেবা', 'বিশেষজ্ঞ', 'তারিখ', 'সময়', 'তথ্য ও ঠিকানা', 'পেমেন্ট', 'নিশ্চিত']
    : ['Services', 'Specialist', 'Calendar', 'Time Slot', 'Details & Address', 'Payment', 'Confirmed'];

  const filteredCatalogServices = useMemo(() => {
    if (catalogCategoryFilter === 'all') return services;
    return services.filter((s) => s.categoryId === catalogCategoryFilter);
  }, [catalogCategoryFilter, services]);

  const morningSlots = slots.filter((s) => s.period === 'morning');
  const afternoonSlots = slots.filter((s) => s.period === 'afternoon');
  const eveningSlots = slots.filter((s) => s.period === 'evening');

  const amountPayableNow =
    paymentOption === 'full'
      ? pricingSummary.total
      : paymentOption === 'advance'
        ? pricingSummary.advanceRequired > 0
          ? pricingSummary.advanceRequired
          : Math.round(pricingSummary.total * 0.25)
        : 0;

  const content = (
    <div className="w-full max-w-4xl mx-auto rounded-2xl border border-[#B8A99A]/30 bg-[#FAF8F4] dark:bg-[#1D1B1A] text-[#1A1A1A] dark:text-[#F5F2EA] shadow-2xl overflow-hidden flex flex-col">
      {/* Top Bar + Strict In-Parlour Notice */}
      <div className="px-5 sm:px-7 py-4 border-b border-[#B8A99A]/25 bg-[#F5F2EA]/70 dark:bg-[#151413] flex items-center justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] font-semibold text-[#C86D7E] dark:text-[#D8A0A8]">
            {isBn ? 'ইন-পার্লার অ্যাপয়েন্টমেন্ট বুকিং' : 'IN-PARLOUR APPOINTMENT ONLY'}
          </p>
          <h2 className="text-lg sm:text-xl font-serif font-semibold mt-0.5">
            {confirmedBooking
              ? isBn
                ? 'বুকিং সম্পন্ন হয়েছে'
                : 'Appointment Reserved'
              : isBn
                ? 'অ্যালভিনা বিউটি পার্লার বুকিং'
                : 'Book Your Parlour Ritual'}
          </h2>
        </div>
        {mode === 'modal' && (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close booking modal"
            className="p-2 rounded-full border border-[#B8A99A]/30 hover:bg-[#B8A99A]/15 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Stepper Indicator */}
      <div className="px-5 sm:px-7 py-3 border-b border-[#B8A99A]/20 bg-[#FAF8F4] dark:bg-[#1A1817] overflow-x-auto">
        <div className="flex items-center gap-2 min-w-max">
          {stepLabels.map((lbl, idx) => {
            const num = idx + 1;
            const active = step === num;
            const done = step > num;
            const clickable = num < step && step < 7;
            return (
              <button
                key={lbl}
                type="button"
                disabled={!clickable}
                onClick={() => clickable && setStep(num)}
                className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full transition-colors ${
                  active
                    ? 'bg-[#C86D7E] text-white'
                    : done
                      ? 'bg-[#B8A99A]/25 text-[#1A1A1A] dark:text-[#F5F2EA] cursor-pointer hover:bg-[#B8A99A]/35'
                      : 'text-[#666666] dark:text-[#9C948B]'
                }`}
              >
                <span className="tabular-nums font-semibold">{done ? '✓' : num}</span>
                <span className="whitespace-nowrap">{lbl}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* In-Parlour Guarantee Banner */}
      {step < 7 && (
        <div className="px-5 sm:px-7 py-2 bg-[#F5F2EA]/50 dark:bg-[#24211F] border-b border-[#B8A99A]/20 flex items-center gap-2 text-xs text-[#55504B] dark:text-[#CFC8BF]">
          <ShieldCheck className="w-4 h-4 text-[#C86D7E] shrink-0" />
          <span>
            {isBn
              ? 'সকল বিউটি সেবা শুধুমাত্র অ্যালভিনার স্যানিটাইজড প্রাইভেট পার্লার সুইটে প্রদান করা হয় (কোনো হোম সার্ভিস নেই)।'
              : 'All treatments are performed strictly inside ALVINA’s sanitized private parlour suite (No home service).'}
          </span>
        </div>
      )}

      {/* Body Area */}
      <div className="p-5 sm:p-7 space-y-6 max-h-[68vh] overflow-y-auto">
        {submitError && (
          <div className="p-3.5 rounded-xl border border-red-400/50 bg-red-500/10 text-red-700 dark:text-red-300 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{submitError}</span>
          </div>
        )}

        {/* STEP 1: SERVICE / PACKAGE + TIERS + ADDONS */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 border-b border-[#B8A99A]/25 pb-3">
              <button
                type="button"
                onClick={() => setBookingType('service')}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                  bookingType === 'service'
                    ? 'bg-[#C86D7E] text-white'
                    : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
                }`}
              >
                {isBn ? 'পৃথক সেবা নির্বাচন' : 'Individual Services'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setBookingType('package');
                  if (!selectedPackageId && packages[0]) setSelectedPackageId(packages[0].id);
                }}
                className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wide transition-colors cursor-pointer ${
                  bookingType === 'package'
                    ? 'bg-[#C86D7E] text-white'
                    : 'border border-[#B8A99A]/40 hover:border-[#C86D7E]'
                }`}
              >
                {isBn ? 'কিউরেটেড প্যাকেজ' : 'Curated Packages'}
              </button>
            </div>

            {bookingType === 'service' ? (
              <div className="space-y-4">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => setCatalogCategoryFilter('all')}
                    className={`px-3 py-1 rounded-full text-xs whitespace-nowrap cursor-pointer ${
                      catalogCategoryFilter === 'all'
                        ? 'bg-[#1A1A1A] text-white dark:bg-[#F5F2EA] dark:text-[#121211]'
                        : 'border border-[#B8A99A]/35'
                    }`}
                  >
                    {isBn ? 'সকল ক্যাটাগরি' : 'All Categories'}
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCatalogCategoryFilter(cat.id)}
                      className={`px-3 py-1 rounded-full text-xs whitespace-nowrap cursor-pointer ${
                        catalogCategoryFilter === cat.id
                          ? 'bg-[#1A1A1A] text-white dark:bg-[#F5F2EA] dark:text-[#121211]'
                          : 'border border-[#B8A99A]/35'
                      }`}
                    >
                      {isBn ? cat.nameBn : cat.nameEn}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredCatalogServices.map((srv) => {
                    const checked = selectedServiceIds.includes(srv.id);
                    const activeTierId = selectedTiers[srv.id] || srv.priceTiers?.[0]?.id;
                    const activeTier = srv.priceTiers?.find((t) => t.id === activeTierId);
                    const displayPrice = activeTier ? activeTier.price : srv.price;
                    const displayDur = activeTier ? activeTier.durationMinutes : srv.durationMinutes;

                    return (
                      <div
                        key={srv.id}
                        className={`rounded-xl border p-3.5 transition-all ${
                          checked
                            ? 'border-[#C86D7E] bg-[#C86D7E]/8 shadow-sm'
                            : 'border-[#B8A99A]/30 hover:border-[#B8A99A]'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            onClick={() => toggleServiceSelection(srv.id)}
                            className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center shrink-0 cursor-pointer border ${
                              checked
                                ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                                : 'border-[#B8A99A]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => toggleServiceSelection(srv.id)}
                              className="text-left w-full cursor-pointer"
                            >
                              <p className="text-xs uppercase tracking-wider text-[#8C7E70]">
                                {isBn ? srv.subcategoryNameBn : srv.subcategoryNameEn}
                              </p>
                              <p className="font-medium text-sm leading-snug mt-0.5">
                                {isBn ? srv.nameBn : srv.nameEn}
                              </p>
                              <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1 tabular-nums">
                                ৳{displayPrice.toLocaleString()} • {displayDur}{' '}
                                {isBn ? 'মি.' : 'min'}
                              </p>
                            </button>

                            {checked && srv.priceTiers && srv.priceTiers.length > 0 && (
                              <div className="mt-2.5 flex flex-wrap gap-1.5">
                                {srv.priceTiers.map((tier) => (
                                  <button
                                    key={tier.id}
                                    type="button"
                                    onClick={() =>
                                      setSelectedTiers((prev) => ({ ...prev, [srv.id]: tier.id }))
                                    }
                                    className={`px-2.5 py-1 rounded text-[11px] font-medium cursor-pointer border ${
                                      activeTierId === tier.id
                                        ? 'border-[#C86D7E] bg-[#C86D7E] text-white'
                                        : 'border-[#B8A99A]/40 hover:border-[#C86D7E]'
                                    }`}
                                  >
                                    {isBn ? tier.labelBn : tier.labelEn} (৳{tier.price.toLocaleString()})
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {packages.map((pkg) => {
                  const selected = selectedPackageId === pkg.id;
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#C86D7E] bg-[#C86D7E]/10 shadow-sm'
                          : 'border-[#B8A99A]/30 hover:border-[#B8A99A]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif font-semibold text-base">
                          {isBn ? pkg.nameBn : pkg.nameEn}
                        </h4>
                        <span
                          className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                            selected
                              ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                              : 'border-[#B8A99A]'
                          }`}
                        >
                          {selected && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                      <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1">
                        {isBn ? pkg.taglineBn : pkg.taglineEn}
                      </p>
                      <div className="mt-3 flex items-baseline gap-2 tabular-nums">
                        <span className="text-base font-semibold text-[#C86D7E]">
                          ৳{pkg.packagePrice.toLocaleString()}
                        </span>
                        <span className="text-xs line-through text-[#8C7E70]">
                          ৳{pkg.regularPrice.toLocaleString()}
                        </span>
                        <span className="text-xs text-[#666666] dark:text-[#BFB8AE] ml-auto">
                          {pkg.totalDurationMinutes} {isBn ? 'মি.' : 'min'}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Compatible Add-Ons */}
            {compatibleAddons.length > 0 && (
              <div className="pt-4 border-t border-[#B8A99A]/25">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-[#666666] dark:text-[#CFC8BF] mb-3">
                  {isBn ? 'ঐচ্ছিক অ্যাড-অন সেবা' : 'Compatible Add-On Enhancements'}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {compatibleAddons.map((addon) => {
                    const added = selectedAddonIds.includes(addon.id);
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleAddonSelection(addon.id)}
                        className={`text-left rounded-xl border p-3 flex items-start gap-3 transition-colors cursor-pointer ${
                          added
                            ? 'border-[#C86D7E] bg-[#C86D7E]/10'
                            : 'border-[#B8A99A]/30 hover:border-[#B8A99A]'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                            added
                              ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                              : 'border-[#B8A99A]'
                          }`}
                        >
                          {added && <Check className="w-3 h-3" />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium">
                            {isBn ? addon.nameBn : addon.nameEn}
                          </p>
                          <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-0.5 tabular-nums">
                            +৳{addon.price.toLocaleString()} • +{addon.durationMinutes}{' '}
                            {isBn ? 'মি.' : 'min'}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: BEAUTY SPECIALIST SELECTION */}
        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-base font-serif font-semibold">
              {isBn ? 'বিউটি বিশেষজ্ঞ নির্বাচন করুন' : 'Select Your Beauty Specialist'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setStaffSelectionType('any_available');
                setPreferredStaffId('');
              }}
              className={`w-full text-left rounded-2xl border p-4 flex items-center justify-between gap-4 transition-all cursor-pointer ${
                staffSelectionType === 'any_available'
                  ? 'border-[#C86D7E] bg-[#C86D7E]/10'
                  : 'border-[#B8A99A]/30 hover:border-[#B8A99A]'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#C86D7E]/15 flex items-center justify-center text-[#C86D7E]">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-medium text-sm">
                    {isBn ? 'যেকোনো উপলব্ধ বিশেষজ্ঞ' : 'Any Available Eligible Specialist'}
                  </p>
                  <p className="text-xs text-[#666666] dark:text-[#BFB8AE]">
                    {isBn
                      ? 'আপনার নির্বাচিত সময়ে আমাদের সেরা ফ্রি বিশেষজ্ঞ স্বয়ংক্রিয়ভাবে যুক্ত হবেন'
                      : 'Maximum slot flexibility — matched automatically with our top-rated free specialist.'}
                  </p>
                </div>
              </div>
              <span
                className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                  staffSelectionType === 'any_available'
                    ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                    : 'border-[#B8A99A]'
                }`}
              >
                {staffSelectionType === 'any_available' && <Check className="w-3 h-3" />}
              </span>
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {eligibleSpecialists.map((sp) => {
                const selected =
                  staffSelectionType === 'preferred' && preferredStaffId === sp.id;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => {
                      setStaffSelectionType('preferred');
                      setPreferredStaffId(sp.id);
                    }}
                    className={`text-left rounded-2xl border p-3.5 flex items-center gap-3.5 transition-all cursor-pointer ${
                      selected
                        ? 'border-[#C86D7E] bg-[#C86D7E]/10 shadow-sm'
                        : 'border-[#B8A99A]/30 hover:border-[#B8A99A]'
                    }`}
                  >
                    <img
                      src={sp.photo}
                      alt={sp.nameEn}
                      className="w-14 h-14 rounded-full object-cover border border-[#B8A99A]/30 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-sm truncate">
                        {isBn ? sp.nameBn : sp.nameEn}
                      </p>
                      <p className="text-xs text-[#8C7E70] truncate">
                        {isBn ? sp.designationBn : sp.designationEn}
                      </p>
                      <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-1 tabular-nums">
                        ★ {sp.rating.toFixed(1)} • {sp.experienceYears}{' '}
                        {isBn ? 'বছরের অভিজ্ঞতা' : 'yrs exp.'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 3: INTERACTIVE AVAILABILITY CALENDAR */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-serif font-semibold flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#C86D7E]" />
                  <span>{isBn ? 'উপলব্ধতার ক্যালেন্ডার' : 'Interactive Availability Calendar'}</span>
                </h3>
                <p className="text-xs text-[#666666] dark:text-[#BFB8AE] mt-0.5">
                  {isBn
                    ? 'উপলব্ধ বা আংশিক বুকড দিন নির্বাচন করে এগিয়ে যান।'
                    : 'Choose an Available or Partially Booked date to view live parlour slots.'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={visibleMonth <= currentMonthKey}
                  onClick={() => setVisibleMonth((m) => shiftMonthKey(m, -1))}
                  aria-label="Previous month"
                  className="p-2 rounded-lg border border-[#B8A99A]/40 hover:border-[#C86D7E] disabled:opacity-35 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="min-w-[130px] text-center text-sm font-semibold">
                  {formatMonthTitle(visibleMonth, language)}
                </span>
                <button
                  type="button"
                  onClick={() => setVisibleMonth((m) => shiftMonthKey(m, 1))}
                  aria-label="Next month"
                  className="p-2 rounded-lg border border-[#B8A99A]/40 hover:border-[#C86D7E] cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Availability Status Legend */}
            <div className="flex flex-wrap items-center gap-3 text-[11px] bg-white/70 dark:bg-[#141413] px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/25">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                {isBn ? 'উপলব্ধ (Available)' : 'Available'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                {isBn ? 'সীমিত স্লট (Partially Booked)' : 'Partially Booked'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                {isBn ? 'সম্পূর্ণ বুকড (Booked)' : 'Booked'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                {isBn ? 'বন্ধ (Closed)' : 'Closed'}
              </span>
            </div>

            {calendarLoading ? (
              <div className="py-12 text-center text-sm opacity-65">
                {isBn ? 'ক্যালেন্ডারের খালি তারিখ লোড হচ্ছে...' : 'Loading real-time calendar availability...'}
              </div>
            ) : calendarError ? (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-sm text-rose-600 dark:text-rose-400">
                {calendarError}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#B8A99A]/30 bg-white dark:bg-[#141413] p-3.5 sm:p-4 space-y-2">
                <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase tracking-wider text-[#8C7E70] pb-1">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd) => (
                    <div key={wd}>{wd}</div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {Array.from({ length: calendarWeekdayOffset }).map((_, i) => (
                    <div key={`pad-${i}`} className="h-16 sm:h-18" />
                  ))}
                  {calendarDays.map((dayObj) => {
                    const dayNum = Number(dayObj.date.split('-')[2]);
                    const selectable = dayObj.status === 'Available' || dayObj.status === 'Partially Booked';
                    const isSelected = date === dayObj.date;
                    return (
                      <button
                        key={dayObj.date}
                        type="button"
                        disabled={!selectable}
                        title={dayObj.reason || `${dayObj.status} (${dayObj.remainingSlots} slots open)`}
                        onClick={() => setDate(dayObj.date)}
                        className={`h-16 sm:h-18 rounded-xl border p-1.5 flex flex-col items-center justify-between transition-all tabular-nums ${
                          isSelected
                            ? 'bg-[#C86D7E] border-[#C86D7E] text-white shadow-sm cursor-pointer'
                            : !selectable
                              ? dayObj.status === 'Booked'
                                ? 'bg-rose-500/8 border-rose-500/25 text-rose-500/75 cursor-not-allowed'
                                : dayObj.status === 'Closed'
                                  ? 'bg-slate-200/50 dark:bg-slate-800/40 border-[#B8A99A]/20 opacity-60 cursor-not-allowed'
                                  : 'border-[#B8A99A]/15 opacity-35 cursor-not-allowed'
                              : dayObj.status === 'Partially Booked'
                                ? 'border-amber-500/45 bg-amber-500/8 hover:border-[#C86D7E] cursor-pointer'
                                : 'border-emerald-500/35 bg-emerald-500/5 hover:border-[#C86D7E] cursor-pointer'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between px-0.5">
                          <span className="text-xs sm:text-sm font-bold">{dayNum}</span>
                          <span
                            className={`w-2 h-2 rounded-full ${
                              isSelected
                                ? 'bg-white'
                                : dayObj.status === 'Available'
                                  ? 'bg-emerald-500'
                                  : dayObj.status === 'Partially Booked'
                                    ? 'bg-amber-500'
                                    : dayObj.status === 'Booked'
                                      ? 'bg-rose-500'
                                      : 'bg-slate-400'
                            }`}
                          />
                        </div>
                        <span className="text-[9px] sm:text-[10px] font-medium truncate max-w-full">
                          {dayObj.status === 'Closed'
                            ? isBn
                              ? 'বন্ধ'
                              : 'Closed'
                            : dayObj.status === 'Booked'
                              ? isBn
                                ? 'পূর্ণ'
                                : 'Full'
                              : dayObj.status === 'Past'
                                ? '—'
                                : `${dayObj.remainingSlots} ${isBn ? 'স্লট' : 'open'}`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {selectedCalendarDay && (
              <div className="p-3 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#B8A99A]/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <strong>{isBn ? 'নির্বাচিত তারিখ:' : 'Selected Date:'}</strong>{' '}
                  <span className="tabular-nums font-semibold text-[#C86D7E]">{date}</span>
                </span>
                <span className="font-medium">
                  {selectedCalendarDay.status} · {selectedCalendarDay.remainingSlots}/
                  {selectedCalendarDay.totalSlots} {isBn ? 'স্লট উপলব্ধ' : 'slots remaining'}
                </span>
              </div>
            )}
          </div>
        )}

        {/* STEP 4: LIVE TIME SLOT SELECTION */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-serif font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#C86D7E]" />
                <span>
                  {isBn
                    ? `সময় স্লট (${date})`
                    : `Live Slot Availability — ${date}`}
                </span>
              </h3>
              <span className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
                {pricingSummary.totalDuration} {isBn ? 'মিনিট সেশন' : 'min session'}
              </span>
            </div>

            {slotsLoading ? (
              <div className="py-12 text-center text-sm text-[#666666] dark:text-[#BFB8AE]">
                {isBn ? 'খালি সময়সূচী যাচাই করা হচ্ছে...' : 'Checking real-time specialist schedule...'}
              </div>
            ) : slotStatus !== 'open' || slots.filter((s) => s.available).length === 0 ? (
              <div className="p-5 rounded-2xl border border-amber-500/35 bg-amber-500/10 text-sm space-y-2">
                <p className="font-medium">
                  {slotReason ||
                    (isBn
                      ? 'নির্বাচিত তারিখে কোনো খালি স্লট নেই।'
                      : 'No open slots match your selection on this date.')}
                </p>
                <p className="text-xs opacity-80">
                  {isBn
                    ? 'অন্য তারিখ বা “যেকোনো উপলব্ধ বিশেষজ্ঞ” নির্বাচন করে দেখুন।'
                    : 'Try another calendar date or switch specialist preference to Any Available Specialist.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {[
                  { label: isBn ? 'সকাল (Morning)' : 'Morning', items: morningSlots },
                  { label: isBn ? 'দুপুর (Afternoon)' : 'Afternoon', items: afternoonSlots },
                  { label: isBn ? 'সন্ধ্যা (Evening)' : 'Evening', items: eveningSlots },
                ].map(
                  (grp) =>
                    grp.items.length > 0 && (
                      <div key={grp.label}>
                        <p className="text-xs uppercase tracking-wider font-semibold text-[#8C7E70] mb-2">
                          {grp.label}
                        </p>
                        <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                          {grp.items.map((sl) => {
                            const selected = startTime === sl.time;
                            return (
                              <button
                                key={sl.time}
                                type="button"
                                disabled={!sl.available}
                                onClick={() => setStartTime(sl.time)}
                                title={sl.reason}
                                className={`py-2 px-2.5 rounded-xl border text-xs font-medium tabular-nums transition-all ${
                                  !sl.available
                                    ? 'border-[#B8A99A]/20 opacity-40 line-through cursor-not-allowed'
                                    : selected
                                      ? 'border-[#C86D7E] bg-[#C86D7E] text-white cursor-pointer shadow-sm'
                                      : 'border-[#B8A99A]/35 hover:border-[#C86D7E] cursor-pointer'
                                }`}
                              >
                                {sl.time}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ),
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 5: CUSTOMER / GUEST DETAILS (WITH REQUIRED ADDRESS) */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-serif font-semibold flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#C86D7E]" />
                <span>{isBn ? 'আপনার যোগাযোগ ও ঠিকানার তথ্য' : 'Guest Contact & Address Details'}</span>
              </h3>
              {isLoggedIn && (
                <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                  {isBn ? 'অ্যাকাউন্ট থেকে স্বয়ংক্রিয়ভাবে পূরণকৃত' : 'Signed-in ALVINA Member'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium mb-1">
                  {isBn ? 'পূর্ণ নাম *' : 'Full Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={isBn ? 'আপনার নাম' : 'Nusrat Jahan'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">
                  {isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-sm tabular-nums"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#C86D7E]" />
                  <span>{isBn ? 'সম্পূর্ণ ঠিকানা *' : 'Address *'}</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder={
                    isBn
                      ? 'যেমন: বাসা নং, রোড, এলাকা / ঢাকা'
                      : 'House, Road, Area (for booking verification & guest record)'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  {isBn ? 'ইমেইল (ঐচ্ছিক)' : 'Email Address (Optional)'}
                </label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="guest@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium mb-1">
                  {isBn
                    ? 'বিশেষ নির্দেশনা / ত্বক বা চুলের তথ্য (ঐচ্ছিক)'
                    : 'Consultation Notes / Skin & Hair Sensitivities (Optional)'}
                </label>
                <textarea
                  rows={3}
                  value={specialNotes}
                  onChange={(e) => setSpecialNotes(e.target.value)}
                  placeholder={
                    isBn
                      ? 'যেমন: সংবেদনশীল ত্বক, ব্রাইডাল ড্রেস কালার বা কোনো অ্যালার্জি থাকলে উল্লেখ করুন...'
                      : 'e.g., sensitive cheeks, henna-treated hair, wedding saree undertone...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: REVIEW & PAYMENT OPTIONS */}
        {step === 6 && (
          <div className="space-y-5">
            <h3 className="text-base font-serif font-semibold flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#C86D7E]" />
              <span>{isBn ? 'সারসংক্ষেপ ও পেমেন্ট পদ্ধতি' : 'Review Appointment & Payment'}</span>
            </h3>

            {/* Booking Recap Card */}
            <div className="rounded-2xl border border-[#B8A99A]/30 bg-[#F5F2EA]/60 dark:bg-[#151413] p-4 space-y-2.5 text-sm">
              <div className="flex flex-wrap justify-between gap-2 pb-2 border-b border-[#B8A99A]/20">
                <div>
                  <p className="text-xs uppercase tracking-wider text-[#8C7E70]">
                    {isBn ? 'অতিথি ও ঠিকানা' : 'Guest & Address'}
                  </p>
                  <p className="font-medium">
                    {customerName} · <span className="tabular-nums">{customerPhone}</span>
                  </p>
                  <p className="text-xs opacity-75">{customerAddress}</p>
                </div>
                <div className="text-right tabular-nums">
                  <p className="text-xs uppercase tracking-wider text-[#8C7E70]">
                    {isBn ? 'তারিখ ও সময়' : 'Date & Slot'}
                  </p>
                  <p className="font-semibold text-[#C86D7E]">
                    {date} • {startTime} ({pricingSummary.totalDuration} {isBn ? 'মি.' : 'min'})
                  </p>
                  <p className="text-[11px] opacity-70">{isBn ? activeBranch?.nameBn : activeBranch?.nameEn}</p>
                </div>
              </div>

              {bookingType === 'package' && selectedPackage ? (
                <div className="flex justify-between">
                  <span>{isBn ? selectedPackage.nameBn : selectedPackage.nameEn}</span>
                  <span className="font-medium tabular-nums">
                    ৳{selectedPackage.packagePrice.toLocaleString()}
                  </span>
                </div>
              ) : (
                selectedServices.map((s) => {
                  const tier =
                    s.priceTiers && selectedTiers[s.id]
                      ? s.priceTiers.find((t) => t.id === selectedTiers[s.id])
                      : s.priceTiers?.[0];
                  const price = tier ? tier.price : s.price;
                  return (
                    <div key={s.id} className="flex justify-between">
                      <span>
                        {isBn ? s.nameBn : s.nameEn}
                        {tier ? ` (${isBn ? tier.labelBn : tier.labelEn})` : ''}
                      </span>
                      <span className="font-medium tabular-nums">৳{price.toLocaleString()}</span>
                    </div>
                  );
                })
              )}

              {selectedAddons.map((a) => (
                <div key={a.id} className="flex justify-between text-xs text-[#666666] dark:text-[#BFB8AE]">
                  <span>+ {isBn ? a.nameBn : a.nameEn}</span>
                  <span className="tabular-nums">+৳{a.price.toLocaleString()}</span>
                </div>
              ))}

              {/* Promo Code Input */}
              <div className="pt-2 border-t border-[#B8A99A]/20 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7E70]" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder={isBn ? 'প্রোমো কোড থাকলে লিখুন' : 'Promo or coupon code'}
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#B8A99A]/40 bg-white dark:bg-[#121211] text-xs uppercase"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2 rounded-lg border border-[#C86D7E] text-[#C86D7E] hover:bg-[#C86D7E] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {isBn ? 'প্রয়োগ' : 'Apply'}
                </button>
              </div>
              {couponMessage && (
                <p className="text-xs text-[#C86D7E] font-medium">{couponMessage}</p>
              )}

              {pricingSummary.discount > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>{isBn ? 'কুপন ছাড়' : 'Promo Discount'}</span>
                  <span className="tabular-nums">-৳{pricingSummary.discount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex justify-between font-semibold text-base pt-2 border-t border-[#B8A99A]/30">
                <span>{isBn ? 'মোট বিল' : 'Total Service Fee'}</span>
                <span className="tabular-nums">৳{pricingSummary.total.toLocaleString()}</span>
              </div>
            </div>

            {/* Payment Option Picker */}
            <div className="space-y-3">
              <p className="text-xs uppercase tracking-wider font-semibold text-[#8C7E70]">
                {isBn ? 'পেমেন্ট অপশন' : 'Payment Timing'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {pricingSummary.advanceRequired === 0 && (activeBranch?.paymentSettings.payAtParlourEnabled ?? true) && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentOption('pay_at_parlour');
                      setPaymentMethod('Pay at Parlour');
                    }}
                    className={`p-3 rounded-xl border text-left cursor-pointer ${
                      paymentOption === 'pay_at_parlour'
                        ? 'border-[#C86D7E] bg-[#C86D7E]/10'
                        : 'border-[#B8A99A]/35'
                    }`}
                  >
                    <p className="text-sm font-medium">{isBn ? 'পার্লারে পেমেন্ট' : 'Pay at Parlour'}</p>
                    <p className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
                      ৳0 {isBn ? 'অগ্রিম' : 'due today'}
                    </p>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPaymentOption('advance');
                    if (paymentMethod === 'Pay at Parlour' || paymentMethod === 'Cash') setPaymentMethod('bKash');
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    paymentOption === 'advance'
                      ? 'border-[#C86D7E] bg-[#C86D7E]/10'
                      : 'border-[#B8A99A]/35'
                  }`}
                >
                  <p className="text-sm font-medium">
                    {isBn ? 'অগ্রিম ডিপোজিট' : 'Advance Deposit'}
                  </p>
                  <p className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
                    ৳{(pricingSummary.advanceRequired || Math.round(pricingSummary.total * 0.25)).toLocaleString()}{' '}
                    {isBn ? 'এখন' : 'now'}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPaymentOption('full');
                    if (paymentMethod === 'Pay at Parlour' || paymentMethod === 'Cash') setPaymentMethod('bKash');
                  }}
                  className={`p-3 rounded-xl border text-left cursor-pointer ${
                    paymentOption === 'full'
                      ? 'border-[#C86D7E] bg-[#C86D7E]/10'
                      : 'border-[#B8A99A]/35'
                  }`}
                >
                  <p className="text-sm font-medium">{isBn ? 'সম্পূর্ণ পেমেন্ট' : 'Full Payment'}</p>
                  <p className="text-xs text-[#666666] dark:text-[#BFB8AE] tabular-nums">
                    ৳{pricingSummary.total.toLocaleString()} {isBn ? 'এখন' : 'now'}
                  </p>
                </button>
              </div>

              {(paymentOption === 'advance' || paymentOption === 'full') && (
                <div className="rounded-xl border border-[#B8A99A]/35 p-4 space-y-3 bg-white/70 dark:bg-[#121211]">
                  <div className="flex flex-wrap gap-2">
                    {(['bKash', 'Nagad', 'Rocket', 'Bank', 'Cash'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setPaymentMethod(m)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer border ${
                          paymentMethod === m
                            ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                            : 'border-[#B8A99A]/40'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>

                  {!['Pay at Parlour', 'Cash'].includes(paymentMethod) && (
                    <>
                      <div className="text-xs text-[#55504B] dark:text-[#CFC8BF] bg-[#F5F2EA] dark:bg-[#1D1B1A] p-3 rounded-lg space-y-1">
                        <p className="font-semibold">
                          {isBn
                            ? `৳${amountPayableNow.toLocaleString()} পাঠান (${paymentMethod}):`
                            : `Send ৳${amountPayableNow.toLocaleString()} via ${paymentMethod}:`}
                        </p>
                        {paymentAccounts
                          .filter((a) => String(a.provider).toLowerCase().includes(paymentMethod.toLowerCase()))
                          .slice(0, 1)
                          .map((acc) => (
                            <p key={acc.id} className="tabular-nums">
                              {acc.provider} ({acc.accountType || 'Merchant'}): {acc.accountNumber}
                            </p>
                          ))}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder={isBn ? 'প্রেরকের নম্বর (01XXXXXXXXX)' : 'Sender number (01XXXXXXXXX)'}
                          className="px-3 py-2 rounded-lg border border-[#B8A99A]/40 bg-transparent text-xs tabular-nums"
                        />
                        <input
                          type="text"
                          value={referenceTrxId}
                          onChange={(e) => setReferenceTrxId(e.target.value)}
                          placeholder={isBn ? 'ট্রানজেকশন আইডি (TrxID) *' : 'Transaction ID (TrxID) *'}
                          className="px-3 py-2 rounded-lg border border-[#B8A99A]/40 bg-transparent text-xs uppercase"
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* STEP 7: CONFIRMATION SUMMARY */}
        {step === 7 && confirmedBooking && (
          <div className="text-center space-y-5 py-3">
            <div className="w-14 h-14 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C86D7E] font-semibold">
                {confirmedBooking.bookingNumber} • {confirmedBooking.status}
              </p>
              <h3 className="text-2xl font-serif font-semibold mt-1">
                {confirmedBooking.status === 'Confirmed'
                  ? isBn
                    ? 'আপনার অ্যাপয়েন্টমেন্ট নিশ্চিত হয়েছে'
                    : 'Your Appointment Is Confirmed'
                  : isBn
                    ? 'আপনার বুকিং অনুরোধ গৃহীত হয়েছে'
                    : 'Appointment Request Received'}
              </h3>
              <p className="text-sm text-[#666666] dark:text-[#BFB8AE] mt-1">
                {isBn
                  ? 'পার্লারে আসার সময় আপনার বুকিং নম্বরটি সাথে রাখুন।'
                  : 'Please present your booking number upon arrival at the parlour reception desk.'}
              </p>
            </div>

            <div className="max-w-lg mx-auto rounded-2xl border border-[#B8A99A]/35 bg-[#F5F2EA]/70 dark:bg-[#151413] p-5 text-left space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <span className="text-[#666666] dark:text-[#BFB8AE]">{isBn ? 'পার্লার ভেন্যু' : 'Parlour Venue'}</span>
                <span className="font-medium text-right">
                  {isBn ? confirmedBooking.branchNameBn : confirmedBooking.branchNameEn}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#666666] dark:text-[#BFB8AE]">{isBn ? 'অতিথির ঠিকানা' : 'Address'}</span>
                <span className="font-medium text-right">
                  {confirmedBooking.customerAddress || customerAddress}
                </span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="text-[#666666] dark:text-[#BFB8AE]">
                  {isBn ? 'বিশেষজ্ঞ' : 'Specialist'}
                </span>
                <span className="font-medium text-right">
                  {isBn ? confirmedBooking.assignedStaffNameBn : confirmedBooking.assignedStaffNameEn}
                </span>
              </div>
              <div className="flex justify-between tabular-nums gap-3">
                <span className="text-[#666666] dark:text-[#BFB8AE]">
                  {isBn ? 'তারিখ ও সময়' : 'Date & Time'}
                </span>
                <span className="font-semibold text-[#C86D7E] text-right">
                  {confirmedBooking.date} • {confirmedBooking.startTime} – {confirmedBooking.endTime}
                </span>
              </div>
              <div className="flex justify-between tabular-nums gap-3">
                <span className="text-[#666666] dark:text-[#BFB8AE]">
                  {isBn ? 'মোট / পরিশোধিত' : 'Total / Paid'}
                </span>
                <span className="font-medium text-right">
                  ৳{confirmedBooking.totalAmount.toLocaleString()} / ৳
                  {confirmedBooking.paidAmount.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {onOpenAccountBookings && (
                <button
                  type="button"
                  onClick={() => {
                    handleClose();
                    onOpenAccountBookings();
                  }}
                  className="px-5 py-2.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold tracking-wide cursor-pointer hover:opacity-95"
                >
                  {isBn ? 'বুকিং পরিচালনা / রিশিডিউল' : 'Manage / Reschedule Booking'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setConfirmedBooking(null);
                  setStep(1);
                  navigateBeauty('home');
                  if (mode === 'modal') handleClose();
                }}
                className="px-5 py-2.5 rounded-full border border-[#B8A99A]/45 text-xs font-semibold cursor-pointer hover:border-[#C86D7E]"
              >
                {isBn ? 'বিউটি পার্লারে ফিরে যান' : 'Back to Beauty Parlour'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Controls */}
      {step < 7 && (
        <div className="px-5 sm:px-7 py-4 border-t border-[#B8A99A]/25 bg-[#F5F2EA]/70 dark:bg-[#151413] flex items-center justify-between gap-4">
          <div className="text-xs sm:text-sm tabular-nums">
            <span className="text-[#666666] dark:text-[#BFB8AE]">{isBn ? 'মোট: ' : 'Total: '}</span>
            <span className="font-semibold text-[#C86D7E]">
              ৳{pricingSummary.total.toLocaleString()}
            </span>
            <span className="text-[#8C7E70] ml-2">
              • {pricingSummary.totalDuration} {isBn ? 'মি.' : 'min'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="px-4 py-2 rounded-full border border-[#B8A99A]/45 text-xs font-semibold flex items-center gap-1.5 cursor-pointer hover:border-[#C86D7E]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{isBn ? 'পেছনে' : 'Back'}</span>
              </button>
            )}

            {step < 6 ? (
              <button
                type="button"
                disabled={!canGoNext()}
                onClick={() => setStep((s) => Math.min(6, s + 1))}
                className="px-5 py-2 rounded-full bg-[#C86D7E] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed hover:opacity-95"
              >
                <span>{isBn ? 'পরবর্তী ধাপ' : 'Continue'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmBooking}
                className="px-6 py-2.5 rounded-full bg-[#C86D7E] text-white text-xs font-semibold cursor-pointer disabled:opacity-50 hover:opacity-95"
              >
                {submitting
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Confirming...'
                  : pricingSummary.bookingMode === 'request'
                    ? isBn
                      ? 'বুকিং অনুরোধ পাঠান'
                      : 'Submit Appointment Request'
                    : isBn
                      ? 'অ্যাপয়েন্টমেন্ট নিশ্চিত করুন'
                      : 'Confirm Appointment'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );

  if (mode === 'page') {
    return <div className="py-6">{content}</div>;
  }

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      {content}
    </div>
  );
};
