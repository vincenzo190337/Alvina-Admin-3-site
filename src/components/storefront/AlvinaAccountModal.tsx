import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BatteryCharging,
  Bell,
  Building2,
  CalendarCheck,
  CalendarClock,
  Copy,
  Eye,
  Fingerprint,
  Gift,
  Heart,
  KeyRound,
  LogOut,
  MapPin,
  MessageSquarePlus,
  Moon,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Scissors,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Tag,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { AlvinaProduct, formatDate, formatTaka, getLocalizedCoupon, getLocalizedProduct } from './alvinaWebsiteData';
import {
  BeautySlotItem,
  cancelBeautyBooking,
  deleteSavedTryOnPhoto,
  fetchBeautyAvailableSlots,
  fetchMySavedTryOnPhotos,
  rescheduleBeautyBooking,
  submitBeautyServiceReview,
  submitStorefrontCustomerNote,
} from '../../services/api/backendSyncService';
import { isDemoModeActive } from '../../utils/storage';
import { useBeautyParlour } from './beauty-parlour/BeautyParlourContext';
import type { BeautyBooking, ReturnRefund, ReturnRequestItem, SavedCustomerTryOnPhoto } from '../../types';

interface AlvinaAccountModalProps {
  open: boolean;
  initialTab?: string;
  onClose: () => void;
  onSelectProduct: (product: AlvinaProduct) => void;
  onReturnToPendingOffer?: () => void;
}

export const AlvinaAccountModal: React.FC<AlvinaAccountModalProps> = ({
  open,
  initialTab = 'overview',
  onClose,
  onSelectProduct,
  onReturnToPendingOffer,
}) => {
  const {
    language,
    isLoggedIn,
    userProfile,
    orders,
    wishlist,
    catalog,
    addresses,
    addAddress,
    deleteAddress,
    setDefaultAddress,
    recentlyViewed,
    notifications,
    markAllNotificationsRead,
    updateNotificationPrefs,
    activeCoupons,
    darkMode,
    toggleDarkMode,
    batterySaver,
    toggleBatterySaver,
    keyFingerprint,
    syncStatus,
    lastSyncTime,
    hasBiometricSetup,
    enableBiometricLogin,
    disableBiometricLogin,
    loginWithBiometric,
    sendCustomerOtp,
    registerWithMobileAccount,
    loginWithMobileAccount,
    resetMobilePassword,
    loginDemoMember,
    logout,
    toggleWishlist,
    updatePersonalDates,
    showToast,
    customerReturns,
    submitReturnRequest,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const isDemo = isDemoModeActive();
  const [tab, setTab] = useState(initialTab);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'recover'>('login');
  const [showPass, setShowPass] = useState(false);

  // Auth form fields
  const [loginPhone, setLoginPhone] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regOtp, setRegOtp] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regBirthday, setRegBirthday] = useState('');
  const [regAnniversary, setRegAnniversary] = useState('');
  const [regPass, setRegPass] = useState('');
  const [recPhone, setRecPhone] = useState('');
  const [recOtp, setRecOtp] = useState('');
  const [recPass, setRecPass] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpNotice, setOtpNotice] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Add address form fields
  const [newLabel, setNewLabel] = useState('');
  const [newRecipient, setNewRecipient] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newZone, setNewZone] = useState<'dhaka' | 'outside'>('dhaka');

  // Personal dates
  const [birthdayInput, setBirthdayInput] = useState(userProfile?.birthday || '');
  const [anniversaryInput, setAnniversaryInput] = useState(userProfile?.anniversary || '');

  // Support / Customer Note sync state
  const [noteCategory, setNoteCategory] = useState<'Customer Feedback' | 'Customer Request' | 'Customer Complaint'>('Customer Request');
  const [noteOrderRef, setNoteOrderRef] = useState('');
  const [noteText, setNoteText] = useState('');
  const [sendingNote, setSendingNote] = useState(false);

  // Order Return Request form state (Full or Partial)
  const [returnOrderTargetId, setReturnOrderTargetId] = useState<string | null>(null);
  const [returnMode, setReturnMode] = useState<'full' | 'partial'>('full');
  const [returnSelections, setReturnSelections] = useState<Record<string, { checked: boolean; qty: number }>>({});
  const [returnReason, setReturnReason] = useState('');
  const [returnMethod, setReturnMethod] = useState<ReturnRefund['refundMethod']>('bKash');
  const [submittingReturn, setSubmittingReturn] = useState(false);

  // Beauty Parlour context & booking management state
  const {
    services: beautyServices,
    branches: beautyBranches,
    reviews: beautyReviews,
    favoriteServiceIds,
    toggleFavoriteService,
    myBookings,
    bookingsLoading,
    refreshMyBookings,
    registerLocalBooking,
    openBookingModal,
    navigateBeauty,
    refreshBootstrap,
  } = useBeautyParlour();

  const [bookingFilter, setBookingFilter] = useState<'upcoming' | 'history'>('upcoming');
  const [lookupPhone, setLookupPhone] = useState('');
  const [lookupNumber, setLookupNumber] = useState('');
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupFeedback, setLookupFeedback] = useState<string | null>(null);

  // Reschedule state
  const [rescheduleTarget, setRescheduleTarget] = useState<BeautyBooking | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlots, setRescheduleSlots] = useState<BeautySlotItem[]>([]);
  const [rescheduleSlotsLoading, setRescheduleSlotsLoading] = useState(false);
  const [rescheduleDateReason, setRescheduleDateReason] = useState<string | null>(null);
  const [rescheduleSelectedTime, setRescheduleSelectedTime] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [rescheduleBusy, setRescheduleBusy] = useState(false);

  // Cancel state
  const [cancelTarget, setCancelTarget] = useState<BeautyBooking | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelBusy, setCancelBusy] = useState(false);

  // Beauty Review form state
  const [beautyRevBookingId, setBeautyRevBookingId] = useState('');
  const [beautyRevServiceId, setBeautyRevServiceId] = useState('');
  const [beautyRevRating, setBeautyRevRating] = useState(5);
  const [beautyRevTitle, setBeautyRevTitle] = useState('');
  const [beautyRevComment, setBeautyRevComment] = useState('');
  const [beautyRevBusy, setBeautyRevBusy] = useState(false);
  const [beautyRevError, setBeautyRevError] = useState<string | null>(null);

  // Saved Virtual Try-On photos
  const [savedTryOnPhotos, setSavedTryOnPhotos] = useState<SavedCustomerTryOnPhoto[]>([]);
  const [savedTryOnLoading, setSavedTryOnLoading] = useState(false);

  const loadSavedTryOn = async () => {
    setSavedTryOnLoading(true);
    const res = await fetchMySavedTryOnPhotos();
    setSavedTryOnLoading(false);
    if (res.ok) setSavedTryOnPhotos(res.photos);
  };

  useEffect(() => {
    if (open) {
      setTab(initialTab || 'overview');
      setAuthError(null);
      if (initialTab === 'notifications') markAllNotificationsRead();
      if (initialTab === 'beauty-bookings') void refreshMyBookings();
      if (initialTab === 'saved-tryon' && isLoggedIn) void loadSavedTryOn();
    }
  }, [open, initialTab, isLoggedIn, markAllNotificationsRead, refreshMyBookings]);

  useEffect(() => {
    if (userProfile) {
      setBirthdayInput(userProfile.birthday || '');
      setAnniversaryInput(userProfile.anniversary || '');
    }
  }, [userProfile]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [otpCooldown]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  // Load live available slots when rescheduling a booking
  useEffect(() => {
    if (!rescheduleTarget || !rescheduleDate) return;
    let active = true;
    setRescheduleSlotsLoading(true);
    setRescheduleDateReason(null);
    setRescheduleSelectedTime('');
    void fetchBeautyAvailableSlots({
      branchId: rescheduleTarget.branchId,
      date: rescheduleDate,
      durationMinutes: rescheduleTarget.totalDurationMinutes || 60,
      bufferMinutes: rescheduleTarget.bufferMinutes || 0,
      staffId:
        rescheduleTarget.staffSelectionType === 'preferred'
          ? rescheduleTarget.assignedStaffId
          : undefined,
      serviceIds: rescheduleTarget.serviceIds,
      excludeBookingId: rescheduleTarget.id,
    }).then((res) => {
      if (!active) return;
      setRescheduleSlotsLoading(false);
      if (!res.ok) {
        setRescheduleSlots([]);
        setRescheduleDateReason(res.error || (isBn ? 'স্লট লোড করা যায়নি' : 'Could not load slots'));
        return;
      }
      if (res.dateStatus && res.dateStatus !== 'open') {
        setRescheduleDateReason(res.reason || (isBn ? 'এই তারিখে পার্লার বন্ধ' : 'Parlour closed on selected date'));
      }
      setRescheduleSlots(res.slots || []);
    });
    return () => {
      active = false;
    };
  }, [rescheduleTarget, rescheduleDate, isBn]);

  const favoriteServices = useMemo(
    () => beautyServices.filter((s) => favoriteServiceIds.includes(s.id)),
    [beautyServices, favoriteServiceIds],
  );

  const upcomingBookings = useMemo(
    () =>
      myBookings.filter((b) =>
        ['Requested', 'Confirmed', 'Rescheduled', 'Checked In', 'In Progress'].includes(b.status),
      ),
    [myBookings],
  );

  const historyBookings = useMemo(
    () => myBookings.filter((b) => ['Completed', 'Cancelled', 'Rejected', 'No Show'].includes(b.status)),
    [myBookings],
  );

  const completedBookings = useMemo(
    () => myBookings.filter((b) => b.status === 'Completed'),
    [myBookings],
  );

  if (!open) return null;

  const wishlistProducts = catalog.filter((p) => wishlist.includes(p.id));

  const nextRescheduleDates = (() => {
    const out: string[] = [];
    const base = new Date();
    for (let i = 0; i < 14; i++) {
      const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
      out.push(
        `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`,
      );
    }
    return out;
  })();

  const handleGuestLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!lookupPhone.trim() && !lookupNumber.trim()) return;
    setLookupBusy(true);
    setLookupFeedback(null);
    const found = await refreshMyBookings({
      phone: lookupPhone.trim() || undefined,
      bookingNumber: lookupNumber.trim() || undefined,
    });
    setLookupBusy(false);
    if (found.length === 0) {
      setLookupFeedback(
        isBn
          ? 'প্রদত্ত নম্বর বা বুকিং আইডিতে কোনো অ্যাপয়েন্টমেন্ট পাওয়া যায়নি।'
          : 'No beauty appointments found matching that mobile number or booking ID.',
      );
    }
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleTarget || !rescheduleDate || !rescheduleSelectedTime) return;
    setRescheduleBusy(true);
    const res = await rescheduleBeautyBooking(rescheduleTarget.id, {
      date: rescheduleDate,
      startTime: rescheduleSelectedTime,
      customerPhone: rescheduleTarget.customerPhone,
      customerId: userProfile?.uid,
      reason: rescheduleReason.trim() || undefined,
    });
    setRescheduleBusy(false);
    if (res.ok && res.booking) {
      registerLocalBooking(res.booking);
      setRescheduleTarget(null);
      setRescheduleReason('');
      showToast(
        isBn
          ? `বুকিং ${res.booking.bookingNumber} নতুন সময়ে রিশিডিউল হয়েছে`
          : `Booking ${res.booking.bookingNumber} rescheduled`,
      );
    } else {
      showToast(res.error || (isBn ? 'রিশিডিউল করা যায়নি' : 'Unable to reschedule booking'));
    }
  };

  const handleConfirmCancel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;
    setCancelBusy(true);
    const res = await cancelBeautyBooking(cancelTarget.id, {
      customerPhone: cancelTarget.customerPhone,
      customerId: userProfile?.uid,
      reason: cancelReason.trim() || undefined,
    });
    setCancelBusy(false);
    if (res.ok && res.booking) {
      registerLocalBooking(res.booking);
      setCancelTarget(null);
      setCancelReason('');
      showToast(
        isBn
          ? `বুকিং ${res.booking.bookingNumber} বাতিল করা হয়েছে`
          : `Booking ${res.booking.bookingNumber} cancelled`,
      );
    } else {
      showToast(res.error || (isBn ? 'বাতিল করা যায়নি' : 'Unable to cancel booking'));
    }
  };

  const renderBookingCards = (list: BeautyBooking[]) => {
    if (bookingsLoading && list.length === 0) {
      return (
        <p className="opacity-65 py-6 text-center">
          {isBn ? 'পার্লার বুকিং লোড হচ্ছে...' : 'Loading beauty appointments...'}
        </p>
      );
    }
    if (list.length === 0) {
      return (
        <div className="py-8 text-center space-y-3 border border-dashed border-[#E8E6E3] dark:border-[#2E2C29] rounded-2xl">
          <p className="opacity-70">
            {isBn ? 'কোনো পার্লার বুকিং পাওয়া যায়নি।' : 'No beauty parlour bookings here yet.'}
          </p>
          <button
            type="button"
            onClick={() => {
              onClose();
              openBookingModal();
            }}
            className="px-4 py-2 rounded-full bg-[#C86D7E] text-white font-semibold"
          >
            {isBn ? 'নতুন অ্যাপয়েন্টমেন্ট নিন' : 'Book In-Parlour Appointment'}
          </button>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {list.map((bk) => {
          const branch = beautyBranches.find((br) => br.id === bk.branchId);
          const canModify = ['Requested', 'Confirmed', 'Rescheduled'].includes(bk.status);
          const isReschedulingThis = rescheduleTarget?.id === bk.id;
          const isCancellingThis = cancelTarget?.id === bk.id;

          return (
            <div
              key={bk.id}
              className="p-4 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#FAF8F4]/60 dark:bg-[#1B1A18] space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono font-bold text-sm text-[#C86D7E]">{bk.bookingNumber}</span>
                  <span className="ml-2 text-[11px] opacity-65">
                    {isBn ? 'পার্লারে সরাসরি সেবা' : 'In-Parlour Visit'}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                    bk.status === 'Completed'
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                      : bk.status === 'Cancelled' || bk.status === 'No Show' || bk.status === 'Rejected'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                      : 'bg-[#C86D7E]/15 text-[#C86D7E] dark:text-[#D8A0A8]'
                  }`}
                >
                  {bk.status}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                  <span className="font-medium">{isBn ? bk.branchNameBn : bk.branchNameEn}</span>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <CalendarClock className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                  <span>
                    {bk.date} · {bk.startTime} – {bk.endTime} ({bk.totalDurationMinutes}{' '}
                    {isBn ? 'মিনিট' : 'min'})
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-[#C86D7E] shrink-0" />
                  <span>
                    {bk.assignedStaffNameEn
                      ? isBn
                        ? bk.assignedStaffNameBn || bk.assignedStaffNameEn
                        : bk.assignedStaffNameEn
                      : isBn
                      ? 'উপলব্ধ বিশেষজ্ঞ নির্ধারিত হবেন'
                      : 'Any Available Specialist'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 tabular-nums">
                  <span>
                    {isBn ? 'পেমেন্ট:' : 'Payment:'} {bk.paymentStatus} ·{' '}
                    {isBn ? 'বাকি:' : 'Due:'} {formatTaka(bk.remainingAmount, language)}
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[#E8E6E3]/80 dark:border-[#2E2C29] space-y-1">
                {bk.packageNameEn && (
                  <p className="font-semibold text-[#C86D7E]">
                    {isBn ? bk.packageNameBn || bk.packageNameEn : bk.packageNameEn}
                  </p>
                )}
                {bk.serviceSnapshots.map((s) => (
                  <div key={`${s.serviceId}-${s.tierLabelEn || ''}`} className="flex justify-between gap-2">
                    <span className="truncate">
                      · {isBn ? s.nameBn : s.nameEn}
                      {s.tierLabelEn ? ` (${isBn ? s.tierLabelBn || s.tierLabelEn : s.tierLabelEn})` : ''}
                    </span>
                    <span className="tabular-nums font-medium">{formatTaka(s.price, language)}</span>
                  </div>
                ))}
                {bk.addonSnapshots.map((a) => (
                  <div key={a.addonId} className="flex justify-between gap-2 opacity-80">
                    <span className="truncate">+ {isBn ? a.nameBn : a.nameEn}</span>
                    <span className="tabular-nums">{formatTaka(a.price, language)}</span>
                  </div>
                ))}
                <div className="flex justify-between font-bold pt-1.5">
                  <span>{isBn ? 'মোট বিল' : 'Total'}</span>
                  <span className="tabular-nums">{formatTaka(bk.totalAmount, language)}</span>
                </div>
              </div>

              {bk.statusHistory && bk.statusHistory.length > 0 && (
                <div className="pt-2 border-t border-[#E8E6E3]/80 dark:border-[#2E2C29]">
                  <p className="text-[10px] uppercase tracking-wider opacity-60 mb-1">
                    {isBn ? 'অ্যাপয়েন্টমেন্ট টাইমলাইন' : 'Status Timeline'}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] opacity-80">
                    {bk.statusHistory.map((h) => (
                      <span key={h.id}>
                        {h.newStatus} ({formatDate(h.timestamp, language)})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2 pt-1">
                {canModify && (
                  <button
                    type="button"
                    onClick={() => {
                      setCancelTarget(null);
                      setRescheduleTarget(isReschedulingThis ? null : bk);
                      setRescheduleDate(bk.date);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold hover:border-[#C86D7E]"
                  >
                    {isBn ? 'সময় পরিবর্তন' : 'Reschedule'}
                  </button>
                )}
                {canModify && (
                  <button
                    type="button"
                    onClick={() => {
                      setRescheduleTarget(null);
                      setCancelTarget(isCancellingThis ? null : bk);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-rose-300 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 font-semibold"
                  >
                    {isBn ? 'বাতিল করুন' : 'Cancel'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openBookingModal({
                      bookingType: bk.bookingType,
                      serviceIds: bk.serviceIds,
                      packageId: bk.packageId,
                      branchId: bk.branchId,
                      staffId: bk.assignedStaffId,
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold"
                >
                  {isBn ? 'আবার বুক করুন' : 'Rebook'}
                </button>
              </div>

              {/* Inline Reschedule Panel */}
              {isReschedulingThis && (
                <form
                  onSubmit={handleConfirmReschedule}
                  className="p-3.5 rounded-xl bg-white dark:bg-[#141413] border border-[#C86D7E]/40 space-y-3"
                >
                  <p className="font-bold text-[#C86D7E]">
                    {isBn ? 'নতুন তারিখ ও সময় নির্বাচন করুন' : 'Select New Date & Time'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block mb-1 opacity-70">{isBn ? 'তারিখ' : 'Date'}</label>
                      <select
                        value={rescheduleDate}
                        onChange={(e) => setRescheduleDate(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                      >
                        {nextRescheduleDates.map((iso) => (
                          <option key={iso} value={iso} className="bg-white dark:bg-[#141413]">
                            {iso}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1 opacity-70">{isBn ? 'কারণ (ঐচ্ছিক)' : 'Reason (Optional)'}</label>
                      <input
                        type="text"
                        value={rescheduleReason}
                        onChange={(e) => setRescheduleReason(e.target.value)}
                        placeholder={isBn ? 'যেমন: সময়ের পরিবর্তন' : 'e.g. Schedule shift'}
                        className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                      />
                    </div>
                  </div>
                  {rescheduleSlotsLoading ? (
                    <p className="opacity-65">{isBn ? 'খালি স্লট খোঁজা হচ্ছে...' : 'Checking available slots...'}</p>
                  ) : rescheduleDateReason ? (
                    <p className="text-rose-500 font-medium">{rescheduleDateReason}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto">
                      {rescheduleSlots
                        .filter((sl) => sl.available)
                        .map((sl) => (
                          <button
                            key={sl.time}
                            type="button"
                            onClick={() => setRescheduleSelectedTime(sl.time)}
                            className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold tabular-nums ${
                              rescheduleSelectedTime === sl.time
                                ? 'bg-[#C86D7E] border-[#C86D7E] text-white'
                                : 'border-[#E8E6E3] dark:border-[#2E2C29] hover:border-[#C86D7E]'
                            }`}
                          >
                            {sl.time}
                          </button>
                        ))}
                      {rescheduleSlots.filter((sl) => sl.available).length === 0 && (
                        <p className="opacity-70">{isBn ? 'এই দিনে কোনো স্লট খালি নেই।' : 'No open slots on this date.'}</p>
                      )}
                    </div>
                  )}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setRescheduleTarget(null)}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29]"
                    >
                      {isBn ? 'ফিরুন' : 'Back'}
                    </button>
                    <button
                      type="submit"
                      disabled={!rescheduleSelectedTime || rescheduleBusy}
                      className="px-4 py-1.5 rounded-lg bg-[#C86D7E] text-white font-semibold disabled:opacity-50"
                    >
                      {rescheduleBusy
                        ? isBn
                          ? 'সংরক্ষণ হচ্ছে...'
                          : 'Updating...'
                        : isBn
                        ? 'নিশ্চিত করুন'
                        : 'Confirm Reschedule'}
                    </button>
                  </div>
                </form>
              )}

              {/* Inline Cancel Panel */}
              {isCancellingThis && (
                <form
                  onSubmit={handleConfirmCancel}
                  className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-300 dark:border-rose-900 space-y-2.5"
                >
                  <p className="font-bold text-rose-700 dark:text-rose-300">
                    {isBn ? 'অ্যাপয়েন্টমেন্ট বাতিল নিশ্চিত করুন' : 'Confirm Cancellation'}
                  </p>
                  <p className="text-[11px] opacity-80">
                    {isBn
                      ? `বাতিলকরণ নীতি: অ্যাপয়েন্টমেন্টের কমপক্ষে ${branch?.cancelMinNoticeHours ?? 12} ঘণ্টা আগে বাতিল করলে সম্পূর্ণ অগ্রিম রিফান্ডযোগ্য।`
                      : `Policy notice: Free cancellation up to ${branch?.cancelMinNoticeHours ?? 12}h before your appointment.`}
                  </p>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder={isBn ? 'বাতিলের কারণ (ঐচ্ছিক)' : 'Reason for cancelling (optional)'}
                    className="w-full px-3 py-2 rounded-lg border border-rose-200 dark:border-rose-900 bg-white dark:bg-[#141413]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCancelTarget(null)}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29]"
                    >
                      {isBn ? 'রাখুন' : 'Keep Booking'}
                    </button>
                    <button
                      type="submit"
                      disabled={cancelBusy}
                      className="px-4 py-1.5 rounded-lg bg-rose-600 text-white font-semibold disabled:opacity-50"
                    >
                      {cancelBusy
                        ? isBn
                          ? 'বাতিল হচ্ছে...'
                          : 'Cancelling...'
                        : isBn
                        ? 'বাতিল নিশ্চিত করুন'
                        : 'Confirm Cancel'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const handleSendOtp = async (phoneValue: string, purpose: 'register' | 'reset') => {
    setAuthError(null);
    setOtpNotice(null);
    if (!phoneValue.trim()) {
      setAuthError(isBn ? 'অনুগ্রহ করে মোবাইল নম্বর দিন।' : 'Please enter your mobile number.');
      return;
    }
    setOtpSending(true);
    const res = await sendCustomerOtp(phoneValue, purpose);
    setOtpSending(false);
    if (res.ok) {
      setOtpCooldown(res.cooldownSeconds || 60);
      setOtpNotice(
        res.message ||
          (isBn ? 'আপনার মোবাইলে একটি OTP কোড পাঠানো হয়েছে।' : 'An OTP verification code has been sent to your phone.')
      );
    } else {
      setAuthError(res.error || (isBn ? 'OTP পাঠানো যায়নি।' : 'Could not send OTP code.'));
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res = await loginWithMobileAccount(loginPhone, loginPass);
    setAuthBusy(false);
    if (res.ok) {
      onReturnToPendingOffer?.();
    } else {
      setAuthError(res.error || (isBn ? 'লগইন ব্যর্থ হয়েছে।' : 'Sign in failed.'));
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res = await registerWithMobileAccount({
      name: regName,
      phone: regPhone,
      address: regAddress,
      email: regEmail || undefined,
      password: regPass,
      birthday: regBirthday || undefined,
      anniversary: regAnniversary || undefined,
      otpCode: regOtp.trim() || undefined,
    });
    setAuthBusy(false);
    if (res.ok) {
      onReturnToPendingOffer?.();
    } else {
      setAuthError(res.error || (isBn ? 'অ্যাকাউন্ট তৈরি করা যায়নি।' : 'Registration failed.'));
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    const res = await resetMobilePassword(recPhone, recPass, recOtp);
    setAuthBusy(false);
    if (res.ok) {
      setAuthMode('login');
      setLoginPhone(recPhone);
      setRecOtp('');
      setRecPass('');
      setOtpNotice(null);
    } else {
      setAuthError(res.error || (isBn ? 'পাসওয়ার্ড আপডেট করা যায়নি।' : 'Reset failed.'));
    }
  };

  const handleCopyReferral = () => {
    if (!userProfile?.referralCode) return;
    const url = `${window.location.origin}${window.location.pathname}?ref=${userProfile.referralCode}`;
    navigator.clipboard?.writeText(url);
    showToast(isBn ? 'রেফারেল লিংক কপি হয়েছে!' : 'Referral invite link copied!', 'info');
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-4xl bg-white dark:bg-[#161514] sm:rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <div className="px-5 py-4 border-b border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <User className="w-5 h-5 text-[#F43F70]" />
            <div>
              <h3 className="text-base sm:text-lg font-bold">
                {isLoggedIn
                  ? userProfile?.displayName || (isBn ? 'আমার অ্যাকাউন্ট' : 'My Account')
                  : isBn
                  ? 'ALVINA মেম্বার পোর্টাল'
                  : 'ALVINA Member Portal'}
              </h3>
              {isLoggedIn && userProfile && (
                <p className="text-[11px] opacity-65">
                  {userProfile.membershipLevel} Tier · {userProfile.points} {isBn ? 'পয়েন্ট' : 'Points'}
                </p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isLoggedIn && (
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold inline-flex items-center gap-1 hover:border-red-400 hover:text-red-500"
              >
                <LogOut className="w-3.5 h-3.5" />
                {isBn ? 'লগআউট' : 'Logout'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Auth Screen OR Dashboard Tabs */}
        {!isLoggedIn ? (
          <div className="flex-1 overflow-y-auto p-5 sm:p-7">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              <div className="md:col-span-7 space-y-4">
                <div className="flex gap-2 p-1 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B]">
                  {(
                    [
                      { id: 'login', label: isBn ? 'লগইন' : 'Sign In' },
                      { id: 'register', label: isBn ? 'নতুন অ্যাকাউন্ট' : 'Create Account' },
                      { id: 'recover', label: isBn ? 'রিসেট' : 'Reset' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setAuthMode(m.id);
                        setAuthError(null);
                      }}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold transition-colors ${
                        authMode === m.id
                          ? 'bg-white dark:bg-[#141413] text-[#F43F70] shadow-sm'
                          : 'opacity-70'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>

                {authMode === 'login' && (
                  <form onSubmit={handleLoginSubmit} className="space-y-3">
                    <input
                      type="tel"
                      required
                      value={loginPhone}
                      onChange={(e) => setLoginPhone(e.target.value)}
                      placeholder={isBn ? 'মোবাইল নম্বর (017XXXXXXXX)' : 'Mobile Number (017XXXXXXXX)'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                    />
                    <div className="relative">
                      <input
                        type={showPass ? 'text' : 'password'}
                        required
                        value={loginPass}
                        onChange={(e) => setLoginPass(e.target.value)}
                        placeholder={isBn ? 'পাসওয়ার্ড' : 'Password'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPass((s) => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-xs opacity-60"
                      >
                        {showPass ? (isBn ? 'লুকান' : 'Hide') : isBn ? 'দেখুন' : 'Show'}
                      </button>
                    </div>
                    {authError && <p className="text-xs text-red-500 font-medium">{authError}</p>}
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3 rounded-full bg-[#F43F70] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                    >
                      {authBusy ? (isBn ? 'যাচাই হচ্ছে...' : 'Signing in...') : isBn ? 'সাইন ইন করুন' : 'Sign In'}
                    </button>

                    {(isDemo || hasBiometricSetup) && (
                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        {isDemo && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await loginDemoMember();
                              if (ok) onReturnToPendingOffer?.();
                            }}
                            className="flex-1 py-2.5 px-3 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:border-[#F43F70]"
                          >
                            <Sparkles className="w-3.5 h-3.5 text-[#F43F70]" />
                            {isBn ? 'ওয়ান-ট্যাপ মেম্বার লগইন' : 'Quick Member Sign In'}
                          </button>
                        )}
                        {hasBiometricSetup && (
                          <button
                            type="button"
                            onClick={loginWithBiometric}
                            className="py-2.5 px-3 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold inline-flex items-center gap-1.5"
                          >
                            <Fingerprint className="w-4 h-4 text-[#F43F70]" />
                            {isBn ? 'বায়োমেট্রিক' : 'Biometric'}
                          </button>
                        )}
                      </div>
                    )}
                  </form>
                )}

                {authMode === 'register' && (
                  <form onSubmit={handleRegisterSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        type="text"
                        required
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        placeholder={isBn ? 'পূর্ণ নাম *' : 'Full Name *'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                      />
                      <div className="flex gap-2">
                        <input
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder={isBn ? 'মোবাইল নম্বর *' : 'Mobile Number *'}
                          className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                        />
                        {!isDemo && (
                          <button
                            type="button"
                            disabled={otpSending || otpCooldown > 0}
                            onClick={() => void handleSendOtp(regPhone, 'register')}
                            className="px-3 py-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold whitespace-nowrap hover:border-[#F43F70] disabled:opacity-50"
                          >
                            {otpSending
                              ? '...'
                              : otpCooldown > 0
                              ? `${otpCooldown}s`
                              : isBn
                              ? 'OTP পাঠান'
                              : 'Send OTP'}
                          </button>
                        )}
                      </div>
                    </div>
                    {!isDemo && (
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={regOtp}
                        onChange={(e) => setRegOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder={isBn ? '৬-সংখ্যার SMS OTP কোড (প্রয়োজনে)' : '6-digit SMS OTP Code (if required)'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514] tracking-widest"
                      />
                    )}
                    {otpNotice && authMode === 'register' && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{otpNotice}</p>
                    )}
                    <input
                      type="text"
                      required
                      value={regAddress}
                      onChange={(e) => setRegAddress(e.target.value)}
                      placeholder={isBn ? 'ডেলিভারি ঠিকানা *' : 'Delivery Address *'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                    />
                    <input
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={isBn ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <label className="block mb-1 opacity-75">{isBn ? 'জন্মদিন (ঐচ্ছিক)' : 'Birthday (Optional)'}</label>
                        <input
                          type="date"
                          value={regBirthday}
                          onChange={(e) => setRegBirthday(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 opacity-75">{isBn ? 'বিবাহবার্ষিকী (ঐচ্ছিক)' : 'Anniversary (Optional)'}</label>
                        <input
                          type="date"
                          value={regAnniversary}
                          onChange={(e) => setRegAnniversary(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                        />
                      </div>
                    </div>
                    <input
                      type={showPass ? 'text' : 'password'}
                      required
                      value={regPass}
                      onChange={(e) => setRegPass(e.target.value)}
                      placeholder={
                        isDemo
                          ? isBn
                            ? 'পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর) *'
                            : 'Password (min 4 chars) *'
                          : isBn
                          ? 'পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *'
                          : 'Password (min 8 chars) *'
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                    />
                    {authError && <p className="text-xs text-red-500 font-medium">{authError}</p>}
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-3 rounded-full bg-[#F43F70] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-60"
                    >
                      {authBusy
                        ? isBn
                          ? 'তৈরি হচ্ছে...'
                          : 'Creating Account...'
                        : isBn
                        ? 'ফ্রি অ্যাকাউন্ট তৈরি করুন'
                        : 'Create Free Account'}
                    </button>
                  </form>
                )}

                {authMode === 'recover' && (
                  <form onSubmit={handleRecoverSubmit} className="space-y-3 p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <KeyRound className="w-4 h-4 text-[#F43F70]" />
                      {isBn ? 'পাসওয়ার্ড রিসেট করুন' : 'Reset Password'}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="tel"
                        required
                        value={recPhone}
                        onChange={(e) => setRecPhone(e.target.value)}
                        placeholder={isBn ? 'নিবন্ধিত মোবাইল নম্বর *' : 'Registered Mobile Number *'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                      />
                      {!isDemo && (
                        <button
                          type="button"
                          disabled={otpSending || otpCooldown > 0}
                          onClick={() => void handleSendOtp(recPhone, 'reset')}
                          className="px-3 py-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold whitespace-nowrap hover:border-[#F43F70] disabled:opacity-50"
                        >
                          {otpSending
                            ? '...'
                            : otpCooldown > 0
                            ? `${otpCooldown}s`
                            : isBn
                            ? 'OTP পাঠান'
                            : 'Send OTP'}
                        </button>
                      )}
                    </div>
                    {!isDemo && (
                      <input
                        type="text"
                        required
                        inputMode="numeric"
                        maxLength={6}
                        value={recOtp}
                        onChange={(e) => setRecOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder={isBn ? '৬-সংখ্যার SMS OTP কোড *' : '6-digit SMS OTP Code *'}
                        className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514] tracking-widest"
                      />
                    )}
                    {otpNotice && authMode === 'recover' && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">{otpNotice}</p>
                    )}
                    <input
                      type="password"
                      required
                      value={recPass}
                      onChange={(e) => setRecPass(e.target.value)}
                      placeholder={
                        isDemo
                          ? isBn
                            ? 'নতুন পাসওয়ার্ড *'
                            : 'New Password *'
                          : isBn
                          ? 'নতুন পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর) *'
                          : 'New Password (min 8 chars) *'
                      }
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#161514]"
                    />
                    {authError && <p className="text-xs text-red-500 font-medium">{authError}</p>}
                    <button
                      type="submit"
                      disabled={authBusy}
                      className="w-full py-2.5 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-sm font-semibold disabled:opacity-60"
                    >
                      {authBusy
                        ? isBn
                          ? 'আপডেট হচ্ছে...'
                          : 'Updating...'
                        : isBn
                        ? 'পাসওয়ার্ড আপডেট করুন'
                        : 'Update Password'}
                    </button>
                  </form>
                )}
              </div>

              <div className="md:col-span-5 space-y-4">
                <div className="p-6 rounded-2xl bg-[#F5F2EA] dark:bg-[#1B1A18] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-4 text-xs">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#F43F70]" />
                    <h3 className="text-base font-bold">{isBn ? 'ALVINA মেম্বারশিপ সুবিধা' : 'Member Benefits'}</h3>
                  </div>
                  <ul className="space-y-2.5 opacity-85 leading-relaxed">
                    <li>· {isBn ? 'প্রথম অর্ডারে WELCOME100 কুপনে ৳১০০ ছাড়' : '৳100 off first order with WELCOME100'}</li>
                    <li>· {isBn ? '১-ট্যাপে অটো-ফিল ফাস্ট চেকআউট' : 'Saved address auto-fill checkout'}</li>
                    <li>· {isBn ? 'প্রতি ৳১০০ কেনাকাটায় ১ পয়েন্ট ও Gold টিয়ার' : 'Earn 1 point per ৳100 spent'}</li>
                    <li>· {isBn ? '৳১,৮০০+ অর্ডারে ফ্রি ডেলিভারি (FREESHIP)' : 'Free delivery ৳1,800+ (FREESHIP)'}</li>
                    <li>· {isBn ? 'পার্লার অ্যাপয়েন্টমেন্ট পরিচালনা ও দ্রুত রিবুক' : 'Manage beauty parlour visits & rebook'}</li>
                  </ul>
                </div>

                {/* Guest Beauty Booking Lookup without sign-in */}
                <div className="p-5 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3 text-xs">
                  <div className="flex items-center gap-2 font-bold">
                    <CalendarCheck className="w-4 h-4 text-[#C86D7E]" />
                    {isBn ? 'গেস্ট পার্লার বুকিং খুঁজুন' : 'Guest Parlour Booking Lookup'}
                  </div>
                  <form onSubmit={handleGuestLookup} className="space-y-2">
                    <input
                      type="text"
                      value={lookupNumber}
                      onChange={(e) => setLookupNumber(e.target.value)}
                      placeholder={isBn ? 'বুকিং নম্বর (যেমন: ALV-BK-00001)' : 'Booking ID (e.g. ALV-BK-00001)'}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                    />
                    <input
                      type="tel"
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder={isBn ? 'অথবা মোবাইল নম্বর' : 'Or mobile number'}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                    />
                    <button
                      type="submit"
                      disabled={lookupBusy}
                      className="w-full py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      {lookupBusy
                        ? isBn
                          ? 'খোঁজা হচ্ছে...'
                          : 'Searching...'
                        : isBn
                        ? 'বুকিং দেখুন'
                        : 'Find Appointment'}
                    </button>
                  </form>
                  {lookupFeedback && <p className="text-rose-500 text-[11px]">{lookupFeedback}</p>}
                  {myBookings.length > 0 && (
                    <div className="pt-2 space-y-2 max-h-60 overflow-y-auto">
                      {renderBookingCards(myBookings)}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col sm:flex-row overflow-hidden">
            {/* Sidebar Navigation Tabs */}
            <aside className="sm:w-52 border-b sm:border-b-0 sm:border-r border-[#E8E6E3] dark:border-[#2E2C29] p-2.5 flex sm:flex-col gap-1 overflow-x-auto no-scrollbar shrink-0 bg-[#F5F2EA]/40 dark:bg-[#1A1917]">
              {(
                [
                  { id: 'overview', label: isBn ? 'প্রোফাইল' : 'Overview', icon: User },
                  { id: 'orders', label: isBn ? `অর্ডার (${orders.length})` : `Orders (${orders.length})`, icon: Package },
                  {
                    id: 'beauty-bookings',
                    label: isBn ? `পার্লার বুকিং (${myBookings.length})` : `Beauty Bookings (${myBookings.length})`,
                    icon: CalendarCheck,
                  },
                  { id: 'beauty-reviews', label: isBn ? 'বিউটি রিভিউ' : 'Beauty Reviews', icon: Star },
                  {
                    id: 'beauty-favorites',
                    label: isBn ? `পছন্দের সেবা (${favoriteServices.length})` : `Favorite Services (${favoriteServices.length})`,
                    icon: Scissors,
                  },
                  { id: 'wishlist', label: isBn ? `উইশলিস্ট (${wishlistProducts.length})` : `Wishlist (${wishlistProducts.length})`, icon: Heart },
                  { id: 'saved-tryon', label: isBn ? 'সেভড ট্রাই-অন' : 'Saved Try-On', icon: Sparkles },
                  { id: 'coupons', label: isBn ? 'কুপন ও অফার' : 'Coupons', icon: Tag },
                  { id: 'rewards', label: isBn ? 'রিওয়ার্ডস' : 'Rewards', icon: Award },
                  { id: 'addresses', label: isBn ? 'ঠিকানা' : 'Addresses', icon: MapPin },
                  { id: 'viewed', label: isBn ? 'সম্প্রতি দেখা' : 'Recently Viewed', icon: Eye },
                  { id: 'notifications', label: isBn ? 'নোটিফিকেশন' : 'Notifications', icon: Bell },
                  { id: 'support', label: isBn ? 'সাপোর্ট ও নোট' : 'Support / Note', icon: MessageSquarePlus },
                  { id: 'security', label: isBn ? 'নিরাপত্তা ও সিংক' : 'Settings & Security', icon: ShieldCheck },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setTab(t.id);
                      if (t.id === 'notifications') markAllNotificationsRead();
                      if (t.id === 'saved-tryon') void loadSavedTryOn();
                    }}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 whitespace-nowrap text-left transition-colors ${
                      tab === t.id
                        ? 'bg-[#F43F70] text-white'
                        : 'hover:bg-[#E8E6E3]/60 dark:hover:bg-[#262421]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </aside>

            {/* Tab Panels */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {tab === 'overview' && userProfile && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B]">
                      <p className="opacity-65">{isBn ? 'মেম্বার টিয়ার' : 'Tier Level'}</p>
                      <p className="text-lg font-bold text-[#F43F70] mt-1">{userProfile.membershipLevel}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B]">
                      <p className="opacity-65">{isBn ? 'রিওয়ার্ড পয়েন্ট' : 'Reward Points'}</p>
                      <p className="text-lg font-bold mt-1">{userProfile.points} pts</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B]">
                      <p className="opacity-65">{isBn ? 'মোট অর্ডার' : 'Total Orders'}</p>
                      <p className="text-lg font-bold mt-1">{orders.length}</p>
                    </div>
                  </div>

                  {/* Personal Dates Gift Unlock */}
                  <div className="p-4 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3">
                    <div className="flex items-center gap-2 font-bold">
                      <Gift className="w-4 h-4 text-[#F43F70]" />
                      {isBn ? 'জন্মদিন ও বিবাহবার্ষিকী গিফট' : 'Birthday & Anniversary 15% Gift'}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block mb-1 opacity-70">{isBn ? 'জন্মদিন' : 'Birthday'}</label>
                        <input
                          type="date"
                          value={birthdayInput}
                          onChange={(e) => setBirthdayInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                        />
                      </div>
                      <div>
                        <label className="block mb-1 opacity-70">{isBn ? 'বিবাহবার্ষিকী' : 'Anniversary'}</label>
                        <input
                          type="date"
                          value={anniversaryInput}
                          onChange={(e) => setAnniversaryInput(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        void updatePersonalDates(birthdayInput || undefined, anniversaryInput || undefined);
                        showToast(isBn ? 'তারিখ সংরক্ষণ হয়েছে!' : 'Dates saved!');
                      }}
                      className="px-4 py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold"
                    >
                      {isBn ? 'সংরক্ষণ করুন' : 'Save Dates'}
                    </button>
                  </div>

                  {/* Affiliate Share & Earn */}
                  <div className="p-4 rounded-2xl bg-[#F5F2EA]/70 dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold flex items-center gap-1.5">
                        <Share2 className="w-4 h-4 text-[#F43F70]" />
                        {isBn ? 'রেফার অ্যান্ড আর্ন (৫% কমিশন)' : 'Affiliate Refer & Earn (5% Commission)'}
                      </p>
                      <p className="opacity-70 mt-0.5 font-mono">{userProfile.referralCode}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyReferral}
                      className="px-3.5 py-2 rounded-lg bg-[#F43F70] text-white font-semibold inline-flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {isBn ? 'লিংক কপি করুন' : 'Copy Invite Link'}
                    </button>
                  </div>
                </div>
              )}

              {tab === 'orders' && (
                <div className="space-y-3">
                  {orders.length === 0 ? (
                    <p className="opacity-65 py-8 text-center">
                      {isBn ? 'আপনার এখনো কোনো অর্ডার নেই।' : 'You have not placed any orders yet.'}
                    </p>
                  ) : (
                    orders.map((ord) => {
                      const cleanNum = String(ord.orderNumber || ord.id).replace(/^#/, '').trim();
                      const orderReturns = customerReturns.filter(
                        (r) => String(r.orderNumber || r.orderId || '').replace(/^#/, '').trim() === cleanNum
                      );
                      const isReturnOpen = returnOrderTargetId === ord.id;
                      const canRequestReturn = ord.orderStatus !== 'Cancelled';

                      const initReturnForm = () => {
                        if (isReturnOpen) {
                          setReturnOrderTargetId(null);
                          return;
                        }
                        const initSel: Record<string, { checked: boolean; qty: number }> = {};
                        ord.items.forEach((it, idx) => {
                          const key = `${it.productId}-${it.size}-${idx}`;
                          initSel[key] = { checked: true, qty: Math.max(1, it.quantity) };
                        });
                        setReturnSelections(initSel);
                        setReturnMode('full');
                        setReturnReason('');
                        setReturnMethod('bKash');
                        setReturnOrderTargetId(ord.id);
                      };

                      const handleSubmitOrderReturn = async (e: React.FormEvent) => {
                        e.preventDefault();
                        if (submittingReturn) return;
                        const itemsToReturn: ReturnRequestItem[] = [];
                        ord.items.forEach((it, idx) => {
                          const key = `${it.productId}-${it.size}-${idx}`;
                          const sel = returnSelections[key] || { checked: returnMode === 'full', qty: it.quantity };
                          const isChecked = returnMode === 'full' ? true : sel.checked;
                          if (!isChecked) return;
                          const qty = returnMode === 'full'
                            ? Math.max(1, it.quantity)
                            : Math.min(Math.max(1, it.quantity), Math.max(1, sel.qty));
                          const division: 'Dress' | 'Skincare' | 'Beauty Parlour' =
                            it.department === 'skincare' ? 'Skincare' : 'Dress';
                          itemsToReturn.push({
                            itemId: `${ord.id}-${idx + 1}`,
                            productId: it.erpProductId,
                            productCode: it.sku || String(it.erpProductId || it.productId),
                            productName: it.name,
                            category: division,
                            division,
                            size: it.size,
                            orderedQty: Math.max(1, it.quantity),
                            returnQty: qty,
                            unitPrice: it.price,
                            refundSubtotal: it.price * qty,
                            condition: 'Restock',
                            stockProcessed: false,
                          });
                        });
                        if (itemsToReturn.length === 0) {
                          showToast(
                            isBn ? 'অনুগ্রহ করে অন্তত একটি পণ্য সিলেক্ট করুন।' : 'Please select at least one item to return.',
                            'warning'
                          );
                          return;
                        }
                        setSubmittingReturn(true);
                        try {
                          const res = await submitReturnRequest({
                            orderNumber: cleanNum,
                            orderId: cleanNum,
                            customerName: ord.customerName || userProfile?.displayName || 'Customer',
                            phone: ord.customerPhone || userProfile?.phone || '',
                            refundMethod: returnMethod,
                            reason: returnReason.trim() || (isBn ? 'কাস্টমার রিটার্ন রিকোয়েস্ট' : 'Customer return request'),
                            items: itemsToReturn,
                          });
                          if (res.ok) {
                            setReturnOrderTargetId(null);
                          } else if (res.error) {
                            showToast(res.error, 'error');
                          }
                        } finally {
                          setSubmittingReturn(false);
                        }
                      };

                      return (
                        <div key={ord.id} className="p-4 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-mono font-bold text-sm text-[#F43F70]">#{ord.orderNumber}</span>
                            <div className="flex items-center gap-2">
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold">
                                {ord.orderStatus}
                              </span>
                              {canRequestReturn && (
                                <button
                                  type="button"
                                  onClick={initReturnForm}
                                  className="px-2.5 py-1 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] hover:border-[#F43F70] hover:text-[#F43F70] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>{isReturnOpen ? (isBn ? 'বন্ধ করুন' : 'Close') : isBn ? 'রিটার্ন রিকোয়েস্ট' : 'Request Return'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="opacity-70">{formatDate(ord.createdAt, language)} · {ord.paymentMethod}</p>
                          <div className="space-y-1">
                            {ord.items.map((it, idx) => (
                              <p key={`${it.productId}-${it.size}-${idx}`} className="truncate">
                                · {it.name} ({it.size}) · <span className="font-mono opacity-75">{it.sku || 'SKU'}</span> × {it.quantity}
                              </p>
                            ))}
                          </div>
                          <div className="flex justify-between font-bold pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29] tabular-nums">
                            <span>{isBn ? 'মোট:' : 'Total:'}</span>
                            <span>{formatTaka(ord.total, language)}</span>
                          </div>

                          {/* Active Return Requests on this Order */}
                          {orderReturns.length > 0 && (
                            <div className="pt-2 space-y-1.5">
                              {orderReturns.map((rr) => (
                                <div
                                  key={rr.id}
                                  className="p-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-[11px] flex items-center gap-1.5">
                                      <RotateCcw className="w-3 h-3 text-[#C86D7E]" />
                                      <span className="font-mono">{rr.returnRefId || `RET-${rr.id}`}</span>
                                      <span>·</span>
                                      <span className="truncate">{rr.productName}</span>
                                    </p>
                                    <p className="text-[10px] opacity-70 mt-0.5 tabular-nums">
                                      {isBn ? 'রিফান্ড:' : 'Refund:'} {formatTaka(rr.refundAmount, language)} ({rr.refundMethod}) ·{' '}
                                      {isBn ? 'পার্সেল:' : 'Parcel:'} {rr.parcelStatus || 'Awaiting Pickup'}
                                    </p>
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      rr.workflowStatus === 'Completed' || rr.status === 'Approved' || rr.status === 'Refunded'
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                        : rr.workflowStatus === 'Rejected' || rr.status === 'Rejected'
                                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                                    }`}
                                  >
                                    {rr.workflowStatus || rr.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}

                          {/* Inline Return Request Form (Full or Partial) */}
                          {isReturnOpen && (
                            <form
                              onSubmit={handleSubmitOrderReturn}
                              className="mt-2 p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-bold text-xs">
                                  {isBn ? 'রিটার্ন ধরন নির্বাচন করুন' : 'Select Return Scope'}
                                </span>
                                <div className="inline-flex rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] overflow-hidden">
                                  <button
                                    type="button"
                                    onClick={() => setReturnMode('full')}
                                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                                      returnMode === 'full'
                                        ? 'bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717]'
                                        : 'bg-transparent opacity-75'
                                    }`}
                                  >
                                    {isBn ? 'সম্পূর্ণ অর্ডার' : 'Full Order'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setReturnMode('partial')}
                                    className={`px-2.5 py-1 font-semibold cursor-pointer ${
                                      returnMode === 'partial'
                                        ? 'bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717]'
                                        : 'bg-transparent opacity-75'
                                    }`}
                                  >
                                    {isBn ? 'আংশিক পণ্য' : 'Partial Return'}
                                  </button>
                                </div>
                              </div>

                              <div className="space-y-1.5">
                                {ord.items.map((it, idx) => {
                                  const key = `${it.productId}-${it.size}-${idx}`;
                                  const sel = returnSelections[key] || { checked: true, qty: it.quantity };
                                  return (
                                    <div
                                      key={key}
                                      className="p-2 rounded-lg bg-[#FFFFFF] dark:bg-[#171615] border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          disabled={returnMode === 'full'}
                                          checked={returnMode === 'full' ? true : sel.checked}
                                          onChange={(e) =>
                                            setReturnSelections((prev) => ({
                                              ...prev,
                                              [key]: { ...sel, checked: e.target.checked },
                                            }))
                                          }
                                          className="accent-[#F43F70]"
                                        />
                                        <div className="min-w-0">
                                          <p className="font-semibold truncate">{it.name}</p>
                                          <p className="text-[10px] opacity-65 font-mono">
                                            SKU: {it.sku || it.productId} · {it.size} · {formatTaka(it.price, language)}
                                          </p>
                                        </div>
                                      </label>
                                      <div className="flex items-center gap-1.5 tabular-nums">
                                        <span className="text-[10px] opacity-65">{isBn ? 'পরিমাণ:' : 'Qty:'}</span>
                                        <input
                                          type="number"
                                          min={1}
                                          max={it.quantity}
                                          disabled={returnMode === 'full' || !sel.checked}
                                          value={returnMode === 'full' ? it.quantity : sel.qty}
                                          onChange={(e) =>
                                            setReturnSelections((prev) => ({
                                              ...prev,
                                              [key]: {
                                                ...sel,
                                                qty: Math.min(it.quantity, Math.max(1, Number(e.target.value) || 1)),
                                              },
                                            }))
                                          }
                                          className="w-14 px-2 py-1 rounded border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent text-center font-mono font-semibold"
                                        />
                                        <span className="text-[10px] opacity-65">/ {it.quantity}</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <div>
                                  <label className="block mb-1 font-semibold opacity-80">
                                    {isBn ? 'রিটার্নের কারণ *' : 'Return Reason *'}
                                  </label>
                                  <input
                                    required
                                    value={returnReason}
                                    onChange={(e) => setReturnReason(e.target.value)}
                                    placeholder={isBn ? 'যেমন: সাইজ সমস্যা / ভুল পণ্য / ক্ষতিগ্রস্ত' : 'e.g. Size issue / Wrong item / Damaged'}
                                    className="w-full px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#FFFFFF] dark:bg-[#171615] outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block mb-1 font-semibold opacity-80">
                                    {isBn ? 'রিফান্ড মাধ্যম' : 'Refund Method'}
                                  </label>
                                  <select
                                    value={returnMethod}
                                    onChange={(e) => setReturnMethod(e.target.value as ReturnRefund['refundMethod'])}
                                    className="w-full px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#FFFFFF] dark:bg-[#171615] outline-none"
                                  >
                                    <option value="bKash">bKash</option>
                                    <option value="Nagad">Nagad</option>
                                    <option value="Bank">Bank Transfer</option>
                                    <option value="Store Credit">Store Credit</option>
                                  </select>
                                </div>
                              </div>

                              <div className="flex items-center justify-end gap-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => setReturnOrderTargetId(null)}
                                  className="px-3 py-1.5 rounded-lg opacity-75 hover:opacity-100 cursor-pointer"
                                >
                                  {isBn ? 'বাতিল' : 'Cancel'}
                                </button>
                                <button
                                  type="submit"
                                  disabled={submittingReturn}
                                  className="px-4 py-1.5 rounded-lg bg-[#C86D7E] hover:bg-[#B35869] text-white font-semibold disabled:opacity-50 cursor-pointer"
                                >
                                  {submittingReturn
                                    ? isBn
                                      ? 'পাঠানো হচ্ছে...'
                                      : 'Submitting...'
                                    : isBn
                                    ? 'রিটার্ন রিকোয়েস্ট পাঠান'
                                    : 'Submit Return Request'}
                                </button>
                              </div>
                            </form>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'beauty-bookings' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setBookingFilter('upcoming')}
                        className={`px-3.5 py-1.5 rounded-full font-semibold ${
                          bookingFilter === 'upcoming'
                            ? 'bg-[#C86D7E] text-white'
                            : 'bg-[#F5F2EA] dark:bg-[#1E1D1B]'
                        }`}
                      >
                        {isBn ? `আসন্ন (${upcomingBookings.length})` : `Upcoming (${upcomingBookings.length})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingFilter('history')}
                        className={`px-3.5 py-1.5 rounded-full font-semibold ${
                          bookingFilter === 'history'
                            ? 'bg-[#C86D7E] text-white'
                            : 'bg-[#F5F2EA] dark:bg-[#1E1D1B]'
                        }`}
                      >
                        {isBn ? `পূর্বের ইতিহাস (${historyBookings.length})` : `History (${historyBookings.length})`}
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void refreshMyBookings()}
                        className="px-2.5 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] inline-flex items-center gap-1"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        {isBn ? 'রিফ্রেশ' : 'Refresh'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          openBookingModal();
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold"
                      >
                        {isBn ? '+ নতুন বুকিং' : '+ Book Visit'}
                      </button>
                    </div>
                  </div>

                  {/* Lookup by Booking Number or Phone */}
                  <form onSubmit={handleGuestLookup} className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={lookupNumber}
                      onChange={(e) => setLookupNumber(e.target.value)}
                      placeholder={isBn ? 'বুকিং আইডি দিয়ে খুঁজুন (ALV-BK-...)' : 'Find by Booking ID (ALV-BK-...)'}
                      className="flex-1 min-w-[160px] px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                    />
                    <input
                      type="tel"
                      value={lookupPhone}
                      onChange={(e) => setLookupPhone(e.target.value)}
                      placeholder={isBn ? 'অথবা মোবাইল নম্বর' : 'Or phone'}
                      className="w-40 px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                    />
                    <button
                      type="submit"
                      disabled={lookupBusy}
                      className="px-3.5 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold hover:border-[#C86D7E]"
                    >
                      {lookupBusy ? '...' : isBn ? 'খুঁজুন' : 'Lookup'}
                    </button>
                  </form>
                  {lookupFeedback && <p className="text-rose-500 text-[11px]">{lookupFeedback}</p>}

                  {renderBookingCards(bookingFilter === 'upcoming' ? upcomingBookings : historyBookings)}
                </div>
              )}

              {tab === 'beauty-reviews' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3">
                    <p className="font-bold text-sm">
                      {isBn ? 'সম্পন্ন পার্লার সেবার রিভিউ দিন' : 'Review a Completed Beauty Service'}
                    </p>
                    {completedBookings.length === 0 ? (
                      <p className="opacity-70">
                        {isBn
                          ? 'রিভিউ দেওয়ার জন্য অন্তত একটি সম্পন্ন (Completed) পার্লার অ্যাপয়েন্টমেন্ট প্রয়োজন।'
                          : 'Reviews are verified against completed in-parlour bookings. Complete a booking first to share your experience.'}
                      </p>
                    ) : (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          setBeautyRevError(null);
                          const chosenBooking =
                            completedBookings.find((b) => b.id === beautyRevBookingId) || completedBookings[0];
                          const chosenServiceId =
                            beautyRevServiceId || chosenBooking.serviceIds[0] || '';
                          if (!chosenBooking || !chosenServiceId || !beautyRevComment.trim()) {
                            setBeautyRevError(
                              isBn ? 'অনুগ্রহ করে সেবা এবং মন্তব্য লিখুন।' : 'Please choose a service and write a review.',
                            );
                            return;
                          }
                          setBeautyRevBusy(true);
                          const res = await submitBeautyServiceReview({
                            beautyServiceId: chosenServiceId,
                            beautyBookingId: chosenBooking.id,
                            beautyBookingNumber: chosenBooking.bookingNumber,
                            customerId: userProfile?.uid,
                            customerPhone: userProfile?.phone || chosenBooking.customerPhone,
                            customerName: userProfile?.displayName || chosenBooking.customerName,
                            rating: beautyRevRating,
                            title: beautyRevTitle.trim() || undefined,
                            comment: beautyRevComment.trim(),
                          });
                          setBeautyRevBusy(false);
                          if (res.ok) {
                            setBeautyRevTitle('');
                            setBeautyRevComment('');
                            await refreshBootstrap();
                            showToast(isBn ? 'আপনার রিভিউ যুক্ত হয়েছে!' : 'Beauty service review published!');
                          } else {
                            setBeautyRevError(res.error || (isBn ? 'রিভিউ পাঠানো যায়নি।' : 'Could not publish review.'));
                          }
                        }}
                        className="space-y-2.5"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block mb-1 opacity-70">{isBn ? 'সম্পন্ন বুকিং' : 'Completed Booking'}</label>
                            <select
                              value={beautyRevBookingId || completedBookings[0]?.id || ''}
                              onChange={(e) => {
                                setBeautyRevBookingId(e.target.value);
                                const b = completedBookings.find((x) => x.id === e.target.value);
                                if (b?.serviceIds[0]) setBeautyRevServiceId(b.serviceIds[0]);
                              }}
                              className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                            >
                              {completedBookings.map((b) => (
                                <option key={b.id} value={b.id}>
                                  {b.bookingNumber} · {b.date}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="block mb-1 opacity-70">{isBn ? 'সেবা' : 'Service'}</label>
                            <select
                              value={
                                beautyRevServiceId ||
                                (completedBookings.find((x) => x.id === beautyRevBookingId) || completedBookings[0])
                                  ?.serviceSnapshots[0]?.serviceId ||
                                ''
                              }
                              onChange={(e) => setBeautyRevServiceId(e.target.value)}
                              className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                            >
                              {(
                                completedBookings.find((x) => x.id === (beautyRevBookingId || completedBookings[0]?.id)) ||
                                completedBookings[0]
                              )?.serviceSnapshots.map((s) => (
                                <option key={s.serviceId} value={s.serviceId}>
                                  {isBn ? s.nameBn : s.nameEn}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="opacity-70">{isBn ? 'রেটিং:' : 'Rating:'}</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setBeautyRevRating(star)}
                              className={`p-1 ${star <= beautyRevRating ? 'text-amber-500' : 'opacity-30'}`}
                            >
                              <Star className="w-4 h-4 fill-current" />
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          value={beautyRevTitle}
                          onChange={(e) => setBeautyRevTitle(e.target.value)}
                          placeholder={isBn ? 'শিরোনাম (ঐচ্ছিক)' : 'Review headline (optional)'}
                          className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                        />
                        <textarea
                          rows={3}
                          required
                          value={beautyRevComment}
                          onChange={(e) => setBeautyRevComment(e.target.value)}
                          placeholder={isBn ? 'আপনার অভিজ্ঞতা লিখুন...' : 'Share your experience...'}
                          className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                        />
                        {beautyRevError && <p className="text-rose-500 text-[11px]">{beautyRevError}</p>}
                        <button
                          type="submit"
                          disabled={beautyRevBusy}
                          className="px-4 py-2 rounded-full bg-[#C86D7E] text-white font-semibold disabled:opacity-50"
                        >
                          {beautyRevBusy
                            ? isBn
                              ? 'জমা হচ্ছে...'
                              : 'Submitting...'
                            : isBn
                            ? 'রিভিউ জমা দিন'
                            : 'Publish Review'}
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Verified Customer Reviews */}
                  <div className="space-y-2.5">
                    <p className="font-bold">
                      {isBn ? 'সাম্প্রতিক পার্লার রিভিউ' : 'Verified Parlour Reviews'}
                    </p>
                    {beautyReviews
                      .filter((r) => !userProfile?.uid || r.customerId === userProfile.uid || r.customerName === userProfile.displayName)
                      .slice(0, 6)
                      .map((rev) => (
                        <div key={rev.id} className="p-3.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">{rev.beautyServiceName || rev.productName}</span>
                            <span className="text-amber-500 font-bold">{rev.rating} / 5</span>
                          </div>
                          {rev.title && <p className="font-medium">{rev.title}</p>}
                          <p className="opacity-80">{rev.comment}</p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {tab === 'beauty-favorites' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {favoriteServices.length === 0 ? (
                    <div className="col-span-full py-8 text-center space-y-3">
                      <p className="opacity-65">
                        {isBn ? 'পছন্দের বিউটি সেবা তালিকা খালি।' : 'You have no saved favorite beauty services yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          navigateBeauty('services');
                        }}
                        className="px-4 py-2 rounded-full bg-[#C86D7E] text-white font-semibold"
                      >
                        {isBn ? 'সেবাসমূহ দেখুন' : 'Explore Parlour Services'}
                      </button>
                    </div>
                  ) : (
                    favoriteServices.map((srv) => (
                      <div
                        key={srv.id}
                        className="p-3 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] flex gap-3 items-center"
                      >
                        <img
                          src={srv.images[0]}
                          alt={isBn ? srv.nameBn : srv.nameEn}
                          onClick={() => {
                            onClose();
                            navigateBeauty('service-details', { serviceSlug: srv.slug });
                          }}
                          className="w-16 h-16 rounded-xl object-cover shrink-0 cursor-pointer"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="font-bold truncate">{isBn ? srv.nameBn : srv.nameEn}</p>
                          <p className="text-[#C86D7E] font-semibold tabular-nums">
                            {formatTaka(srv.price, language)} · {srv.durationMinutes} {isBn ? 'মি.' : 'min'}
                          </p>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                openBookingModal({ bookingType: 'service', serviceIds: [srv.id] });
                              }}
                              className="px-2.5 py-1 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-[11px] font-semibold"
                            >
                              {isBn ? 'বুক করুন' : 'Book'}
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleFavoriteService(srv.id)}
                              className="text-rose-500 p-1"
                              aria-label="Remove favorite service"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {tab === 'wishlist' && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {wishlistProducts.length === 0 ? (
                    <p className="col-span-full opacity-65 py-8 text-center">
                      {isBn ? 'উইশলিস্টে কোনো পণ্য নেই।' : 'Your wishlist is empty.'}
                    </p>
                  ) : (
                    wishlistProducts.map((p) => {
                      const loc = getLocalizedProduct(p, language);
                      return (
                        <div key={p.id} className="p-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2">
                          <img
                            src={p.images[0]}
                            alt={loc.name}
                            onClick={() => {
                              onClose();
                              onSelectProduct(p);
                            }}
                            className="w-full aspect-[3/4] rounded-lg object-cover object-top cursor-pointer"
                          />
                          <p className="font-semibold truncate">{loc.name}</p>
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#F43F70]">{formatTaka(p.price, language)}</span>
                            <button
                              type="button"
                              onClick={() => toggleWishlist(p.id)}
                              className="text-red-500 p-1"
                              aria-label="Remove"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'saved-tryon' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-sm">
                        {isBn ? 'সংরক্ষিত ভার্চুয়াল ট্রাই-অন' : 'Saved Virtual Try-On Looks'}
                      </p>
                      <p className="text-[11px] opacity-65">
                        {isBn
                          ? 'এগুলো শুধু আপনার প্রাইভেট অ্যাকাউন্টে দৃশ্যমান এবং যে কোনো সময় মুছতে পারবেন।'
                          : 'Private to your account only. Delete any look at any time.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void loadSavedTryOn()}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {isBn ? 'রিফ্রেশ' : 'Refresh'}
                    </button>
                  </div>
                  {savedTryOnLoading ? (
                    <p className="opacity-65 py-8 text-center">
                      {isBn ? 'সেভ করা ছবি লোড হচ্ছে...' : 'Loading your saved try-on gallery...'}
                    </p>
                  ) : savedTryOnPhotos.length === 0 ? (
                    <p className="opacity-65 py-8 text-center border border-dashed border-[#E8E6E3] dark:border-[#2E2C29] rounded-2xl">
                      {isBn
                        ? 'এখনো কোনো ট্রাই-অন ছবি সেভ করা হয়নি। ড্রেস পাতায় গিয়ে Virtual Try-On ব্যবহার করুন।'
                        : 'No saved try-on previews yet. Try on any Dress and check "Save generated look privately" to keep it here.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {savedTryOnPhotos.map((photo) => {
                        const matchedProduct = catalog.find(
                          (p) => Number(p.erpId ?? p.id) === Number(photo.productId)
                        );
                        return (
                          <div
                            key={photo.id}
                            className="p-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#FAF8F4]/50 dark:bg-[#1B1A18] space-y-2"
                          >
                            <img
                              src={photo.resultImageDataUrl}
                              alt={photo.productName}
                              className="w-full aspect-[3/4] rounded-lg object-cover object-top"
                            />
                            <p className="font-semibold truncate">{photo.productName}</p>
                            <p className="text-[10px] opacity-60">{formatDate(photo.createdAt, language)}</p>
                            <div className="flex items-center justify-between gap-2 pt-1">
                              {matchedProduct ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    onClose();
                                    onSelectProduct(matchedProduct);
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-[11px] font-semibold"
                                >
                                  {isBn ? 'ড্রেস দেখুন' : 'View Dress'}
                                </button>
                              ) : (
                                <span />
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await deleteSavedTryOnPhoto(photo.id);
                                  if (res.ok) {
                                    setSavedTryOnPhotos((prev) => prev.filter((item) => item.id !== photo.id));
                                    showToast(isBn ? 'ছবি মুছে ফেলা হয়েছে।' : 'Saved try-on photo deleted.');
                                  } else {
                                    showToast(res.error || (isBn ? 'মুছে ফেলা যায়নি।' : 'Could not delete photo.'));
                                  }
                                }}
                                className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10"
                                aria-label="Delete saved try-on photo"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {tab === 'coupons' && (
                <div className="space-y-2.5">
                  {activeCoupons.map((cp) => {
                    const loc = getLocalizedCoupon(cp, language);
                    return (
                      <div
                        key={cp.code}
                        className="p-3.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between gap-3"
                      >
                        <div>
                          <span className="font-mono font-bold text-[#F43F70]">{cp.code}</span>
                          <p className="font-bold mt-0.5">{loc.title}</p>
                          <p className="opacity-70">{loc.description}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(cp.code);
                            showToast(`${cp.code} copied!`);
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold shrink-0"
                        >
                          {isBn ? 'কপি' : 'Copy'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'rewards' && userProfile && (
                <div className="space-y-4">
                  <div className="p-5 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B]">
                    <p className="font-bold text-base">
                      {userProfile.membershipLevel} Member · {userProfile.points} Points
                    </p>
                    <p className="opacity-75 mt-1">
                      {isBn
                        ? `মোট কেনাকাটা: ${formatTaka(userProfile.totalSpent, language)} (প্রতি ৳১০০ = ১ পয়েন্ট)`
                        : `Lifetime spend: ${formatTaka(userProfile.totalSpent, language)} (1 pt per ৳100)`}
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[
                      { name: 'Bronze', min: '৳0+' },
                      { name: 'Silver', min: '৳10,000+' },
                      { name: 'Gold', min: '৳25,000+' },
                    ].map((tier) => (
                      <div
                        key={tier.name}
                        className={`p-3 rounded-xl border ${
                          userProfile.membershipLevel === tier.name
                            ? 'border-[#F43F70] bg-[#F43F70]/10 font-bold'
                            : 'border-[#E8E6E3] dark:border-[#2E2C29] opacity-70'
                        }`}
                      >
                        <p>{tier.name}</p>
                        <p className="text-[11px] mt-0.5">{tier.min}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {tab === 'addresses' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-3.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] flex items-start justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold">
                            {addr.label} {addr.isDefault && <span className="text-[#F43F70]">(Default)</span>}
                          </p>
                          <p>{addr.recipientName} · {addr.phone}</p>
                          <p className="opacity-75">{addr.address}</p>
                        </div>
                        <div className="flex gap-2">
                          {!addr.isDefault && (
                            <button
                              type="button"
                              onClick={() => setDefaultAddress(addr.id)}
                              className="text-[11px] font-semibold text-[#F43F70]"
                            >
                              {isBn ? 'ডিফল্ট' : 'Set Default'}
                            </button>
                          )}
                          <button type="button" onClick={() => deleteAddress(addr.id)} className="text-red-500">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newRecipient.trim() || !newPhone.trim() || !newAddress.trim()) return;
                      addAddress({
                        label: newLabel.trim() || (isBn ? 'নতুন ঠিকানা' : 'Saved Address'),
                        recipientName: newRecipient.trim(),
                        phone: newPhone.trim(),
                        address: newAddress.trim(),
                        deliveryZone: newZone,
                      });
                      setNewLabel('');
                      setNewRecipient('');
                      setNewPhone('');
                      setNewAddress('');
                    }}
                    className="p-4 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] space-y-2.5"
                  >
                    <p className="font-bold flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-[#F43F70]" />
                      {isBn ? 'নতুন ঠিকানা যোগ করুন' : 'Add New Address'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={newLabel}
                        onChange={(e) => setNewLabel(e.target.value)}
                        placeholder={isBn ? 'লেবেল (বাসা/অফিস)' : 'Label (Home/Office)'}
                        className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                      />
                      <input
                        type="text"
                        required
                        value={newRecipient}
                        onChange={(e) => setNewRecipient(e.target.value)}
                        placeholder={isBn ? 'প্রাপকের নাম *' : 'Recipient Name *'}
                        className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                      />
                      <input
                        type="tel"
                        required
                        value={newPhone}
                        onChange={(e) => setNewPhone(e.target.value)}
                        placeholder={isBn ? 'মোবাইল নম্বর *' : 'Phone *'}
                        className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                      />
                    </div>
                    <input
                      type="text"
                      required
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      placeholder={isBn ? 'সম্পূর্ণ ঠিকানা *' : 'Full Street Address *'}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                    />
                    <div className="flex items-center justify-between">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setNewZone('dhaka')}
                          className={`px-3 py-1 rounded-lg border ${
                            newZone === 'dhaka' ? 'border-[#F43F70] text-[#F43F70]' : 'border-[#E8E6E3]'
                          }`}
                        >
                          {isBn ? 'ঢাকা' : 'Dhaka'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setNewZone('outside')}
                          className={`px-3 py-1 rounded-lg border ${
                            newZone === 'outside' ? 'border-[#F43F70] text-[#F43F70]' : 'border-[#E8E6E3]'
                          }`}
                        >
                          {isBn ? 'ঢাকার বাইরে' : 'Outside Dhaka'}
                        </button>
                      </div>
                      <button type="submit" className="px-4 py-2 rounded-lg bg-[#171717] text-white font-semibold">
                        {isBn ? 'সংরক্ষণ' : 'Save'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {tab === 'viewed' && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {recentlyViewed.length === 0 ? (
                    <p className="col-span-full opacity-65 py-8 text-center">
                      {isBn ? 'সম্প্রতি দেখা কোনো পণ্য নেই।' : 'No recently viewed items yet.'}
                    </p>
                  ) : (
                    recentlyViewed.map((p) => {
                      const loc = getLocalizedProduct(p, language);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onSelectProduct(p);
                          }}
                          className="p-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] text-left"
                        >
                          <img src={p.images[0]} alt="" className="w-full aspect-[3/4] rounded-lg object-cover object-top" />
                          <p className="font-semibold truncate mt-1.5">{loc.name}</p>
                          <p className="font-bold text-[#F43F70]">{formatTaka(p.price, language)}</p>
                        </button>
                      );
                    })
                  )}
                </div>
              )}

              {tab === 'notifications' && (
                <div className="space-y-3">
                  {notifications.map((n) => (
                    <div key={n.id} className="p-3.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]">
                      <div className="flex justify-between gap-2">
                        <p className="font-bold">{n.title}</p>
                        <span className="text-[10px] opacity-60">{formatDate(n.createdAt, language)}</span>
                      </div>
                      <p className="opacity-75 mt-1">{n.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {tab === 'support' && userProfile && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const clean = noteText.trim();
                    if (clean.length < 4 || sendingNote) return;
                    setSendingNote(true);
                    const res = await submitStorefrontCustomerNote({
                      customerName: userProfile.displayName,
                      phone: userProfile.phone,
                      source: noteCategory,
                      orderNumber: noteOrderRef.trim() || undefined,
                      note: clean,
                    });
                    setSendingNote(false);
                    if (res.ok) {
                      setNoteText('');
                      setNoteOrderRef('');
                      showToast(
                        isBn
                          ? 'আপনার বার্তাটি ALVINA সাপোর্ট টিমে পাঠানো হয়েছে।'
                          : 'Your message has been synced with ALVINA Support!'
                      );
                    } else {
                      showToast(
                        res.error ||
                          (isBn ? 'বার্তা পাঠানো সম্ভব হয়নি, আবার চেষ্টা করুন।' : 'Could not send message right now.')
                      );
                    }
                  }}
                  className="p-4 rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3"
                >
                  <div className="flex items-center gap-2 font-bold">
                    <MessageSquarePlus className="w-4 h-4 text-[#F43F70]" />
                    {isBn ? 'ALVINA সাপোর্ট / অনুরোধ পাঠান' : 'Send Support Message / Delivery Note'}
                  </div>
                  <p className="opacity-70 text-[11px]">
                    {isBn
                      ? 'ডেলিভারি সময়, সাইজ বা যেকোনো অনুরোধ সরাসরি আমাদের কাস্টমার কেয়ার টিমে পাঠান।'
                      : 'Send delivery preferences, sizing requests, or feedback straight to our care team.'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <label className="block mb-1 opacity-70">{isBn ? 'বিষয় / ধরন' : 'Message Type'}</label>
                      <select
                        value={noteCategory}
                        onChange={(e) => setNoteCategory(e.target.value as any)}
                        className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                      >
                        <option value="Customer Request">{isBn ? 'কাস্টমার রিকোয়েস্ট' : 'Customer Request'}</option>
                        <option value="Customer Feedback">{isBn ? 'মতামত / ফিডব্যাক' : 'Customer Feedback'}</option>
                        <option value="Customer Complaint">{isBn ? 'অভিযোগ / সাপোর্ট' : 'Customer Complaint'}</option>
                      </select>
                    </div>
                    <div>
                      <label className="block mb-1 opacity-70">{isBn ? 'অর্ডার নম্বর (ঐচ্ছিক)' : 'Order # (Optional)'}</label>
                      <input
                        type="text"
                        value={noteOrderRef}
                        onChange={(e) => setNoteOrderRef(e.target.value)}
                        placeholder="e.g. AV_2491"
                        className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block mb-1 opacity-70">{isBn ? 'আপনার বার্তা *' : 'Message *'}</label>
                    <textarea
                      required
                      rows={4}
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder={isBn ? 'আপনার বিস্তারিত লিখুন...' : 'Write your request or feedback...'}
                      className="w-full px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={sendingNote}
                    className="px-4 py-2 rounded-lg bg-[#F43F70] text-white font-semibold disabled:opacity-60"
                  >
                    {sendingNote ? (isBn ? 'পাঠানো হচ্ছে...' : 'Sending...') : isBn ? 'বার্তা পাঠান' : 'Send to Support'}
                  </button>
                </form>
              )}

              {tab === 'security' && userProfile && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B] space-y-2">
                    <p className="font-bold flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600" />
                      {isBn ? 'AES-256-GCM এনক্রিপশন ও সিংক' : 'AES-256-GCM Local Vault Encryption'}
                    </p>
                    <p className="opacity-75">
                      Fingerprint: <span className="font-mono font-bold">{keyFingerprint}</span> · Status: {syncStatus}
                    </p>
                    {lastSyncTime && (
                      <p className="opacity-60 text-[11px]">
                        {isBn ? 'সর্বশেষ সিংক:' : 'Last synced:'} {formatDate(lastSyncTime, language)}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]">
                    <div className="flex items-center gap-2.5">
                      <Fingerprint className="w-4 h-4 text-[#F43F70]" />
                      <div>
                        <p className="font-bold">{isBn ? 'বায়োমেট্রিক লগইন' : 'Biometric / Passkey Unlock'}</p>
                        <p className="opacity-65 text-[11px]">
                          {isBn ? 'ফিঙ্গারপ্রিন্ট বা ফেস-আইডি দিয়ে দ্রুত প্রবেশ' : 'Fast unlock with device biometrics'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => (hasBiometricSetup ? disableBiometricLogin() : enableBiometricLogin())}
                      className={`px-3 py-1.5 rounded-lg font-semibold ${
                        hasBiometricSetup ? 'bg-emerald-600 text-white' : 'bg-[#171717] text-white'
                      }`}
                    >
                      {hasBiometricSetup ? (isBn ? 'চালু আছে' : 'Enabled') : isBn ? 'চালু করুন' : 'Enable'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]">
                    <div className="flex items-center gap-2.5">
                      {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
                      <span className="font-bold">{isBn ? 'ডার্ক মোড' : 'Dark Mode'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleDarkMode}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold"
                    >
                      {darkMode ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]">
                    <div className="flex items-center gap-2.5">
                      <BatteryCharging className="w-4 h-4" />
                      <span className="font-bold">{isBn ? 'ব্যাটারি সাশ্রয়ী মোড' : 'Battery Saver Mode'}</span>
                    </div>
                    <button
                      type="button"
                      onClick={toggleBatterySaver}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold"
                    >
                      {batterySaver ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  <div className="p-4 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2">
                    <p className="font-bold">{isBn ? 'নোটিফিকেশন পছন্দসমূহ' : 'Notification Preferences'}</p>
                    {(
                      [
                        { key: 'orders', label: isBn ? 'অর্ডার ও ডেলিভারি আপডেট' : 'Order & Dispatch Updates' },
                        { key: 'offers', label: isBn ? 'ডিসকাউন্ট ও মেম্বার অফার' : 'Exclusive Discounts & Offers' },
                        { key: 'skincareReminders', label: isBn ? 'স্কিনকেয়ার রি-অর্ডার রিমাইন্ডার' : 'Skincare Reorder Reminders' },
                      ] as const
                    ).map((pref) => (
                      <label key={pref.key} className="flex items-center justify-between py-1">
                        <span>{pref.label}</span>
                        <input
                          type="checkbox"
                          checked={userProfile.notificationPrefs[pref.key]}
                          onChange={(e) => updateNotificationPrefs({ [pref.key]: e.target.checked })}
                          className="accent-[#F43F70]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
