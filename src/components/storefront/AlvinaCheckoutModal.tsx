import React, { useEffect, useState } from 'react';
import {
  Banknote,
  Building2,
  CheckCircle2,
  Copy,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { LocalOrderRecord, useAlvinaWebsite } from './AlvinaWebsiteContext';
import { buildWhatsappLink, formatTaka, STORE_PAYMENT_CONFIG, validateBdPhone11 } from './alvinaWebsiteData';

interface LandingOrderAttribution {
  landingPageId: number;
  landingPageSlug: string;
  abVariant?: 'A' | 'B';
  utmSource?: string;
  utmCampaign?: string;
}

interface AlvinaCheckoutModalProps {
  open: boolean;
  initialCoupon?: string;
  initialZone?: 'dhaka' | 'outside';
  landingAttribution?: LandingOrderAttribution | null;
  onOrderConfirmed?: (order: LocalOrderRecord) => void;
  onClose: () => void;
  onOpenAccountCreate: () => void;
  onViewOrders: () => void;
}

export const AlvinaCheckoutModal: React.FC<AlvinaCheckoutModalProps> = ({
  open,
  initialCoupon,
  initialZone = 'dhaka',
  landingAttribution,
  onOrderConfirmed,
  onClose,
  onOpenAccountCreate,
  onViewOrders,
}) => {
  const {
    language,
    cart,
    cartSubtotal,
    addresses,
    userProfile,
    isLoggedIn,
    receivingBanks,
    deliverySettings,
    paymentSettings,
    validateCoupon,
    placeOrder,
    syncCheckoutDraft,
    showToast,
  } = useAlvinaWebsite();

  const isBn = language === 'bn';
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [district, setDistrict] = useState('Dhaka');
  const [area, setArea] = useState('');
  const [note, setNote] = useState('');
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'outside'>(initialZone);
  const [couponCode, setCouponCode] = useState(initialCoupon || '');
  const [discount, setDiscount] = useState(0);
  const [freeDeliveryByCoupon, setFreeDeliveryByCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'COD' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank'>('COD');
  const [senderNumber, setSenderNumber] = useState('');
  const [trxId, setTrxId] = useState('');
  const [selectedBankId, setSelectedBankId] = useState(receivingBanks[0]?.id || 'bank-city');
  const [senderAccountName, setSenderAccountName] = useState('');
  const [bankRef, setBankRef] = useState('');
  const [receiptName, setReceiptName] = useState<string | undefined>();
  const [receiptPreview, setReceiptPreview] = useState<string | undefined>();
  const [saveAddress, setSaveAddress] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<LocalOrderRecord | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmedOrder(null);
      setErrorMsg(null);
      return;
    }
    setDeliveryZone(initialZone);
    if (initialCoupon) setCouponCode(initialCoupon);
    const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
    if (defaultAddr) {
      setName(defaultAddr.recipientName);
      setPhone(defaultAddr.phone);
      setAddress(defaultAddr.address);
      setDistrict(defaultAddr.district || 'Dhaka');
      setArea(defaultAddr.area || '');
      setDeliveryZone(defaultAddr.deliveryZone);
    } else if (userProfile) {
      setName(userProfile.displayName);
      setPhone(userProfile.phone);
      setEmail(userProfile.email || '');
    }
  }, [open, initialZone, initialCoupon, addresses, userProfile]);

  useEffect(() => {
    if (!open || !couponCode.trim()) {
      setDiscount(0);
      setFreeDeliveryByCoupon(false);
      return;
    }
    let cancelled = false;
    void validateCoupon(couponCode, cartSubtotal, deliveryZone).then((res) => {
      if (cancelled) return;
      if (res.ok) {
        setDiscount(res.discount);
        setFreeDeliveryByCoupon(res.freeDelivery);
        setCouponFeedback(res.message);
      } else {
        setDiscount(0);
        setFreeDeliveryByCoupon(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [open, couponCode, cartSubtotal, deliveryZone, validateCoupon]);

  // Live incomplete checkout sync (1.8s debounce) so Admin sees customer draft details even before order completion
  useEffect(() => {
    if (!open || confirmedOrder) return;
    const hasDraftInput =
      Boolean(name.trim()) ||
      Boolean(phone.trim()) ||
      Boolean(address.trim()) ||
      Boolean(area.trim()) ||
      Boolean(note.trim());
    if (!hasDraftInput && cart.length === 0) return;

    const timer = window.setTimeout(() => {
      syncCheckoutDraft({
        customerName: name,
        customerPhone: phone,
        customerEmail: email,
        customerAddress: address,
        district,
        area,
        deliveryZone,
        paymentMethod,
        note,
        items: cart,
      });
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [
    open,
    confirmedOrder,
    name,
    phone,
    email,
    address,
    district,
    area,
    deliveryZone,
    paymentMethod,
    note,
    cart,
    syncCheckoutDraft,
  ]);

  if (!open) return null;

  const threshold = isLoggedIn
    ? deliverySettings.memberFreeDeliveryMin
    : deliverySettings.freeDeliveryThreshold;
  const baseShipping =
    deliveryZone === 'dhaka'
      ? deliverySettings.insideDhakaCharge
      : deliverySettings.outsideDhakaCharge;
  const deliveryCharge = cartSubtotal >= threshold || freeDeliveryByCoupon ? 0 : baseShipping;
  const grandTotal = Math.max(0, cartSubtotal - discount + deliveryCharge);
  const activeBank = receivingBanks.find((b) => b.id === selectedBankId) || receivingBanks[0];
  const liveMfsNumber =
    paymentMethod === 'bKash'
      ? paymentSettings.bkashNumber
      : paymentMethod === 'Nagad'
      ? paymentSettings.nagadNumber
      : paymentSettings.rocketNumber;

  const handleReceiptUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setReceiptPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !phone.trim() || !address.trim()) {
      setErrorMsg(isBn ? 'নাম, মোবাইল নম্বর ও ঠিকানা আবশ্যক।' : 'Name, phone number, and address are required.');
      return;
    }
    const phoneCheck = validateBdPhone11(phone);
    if (!phoneCheck.valid) {
      setErrorMsg(
        isBn
          ? `সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (বর্তমানে ${phoneCheck.digitCount} ডিজিট, যেমন: 01XXXXXXXXX)।`
          : `Please enter an exact 11-digit mobile number (entered ${phoneCheck.digitCount} digits, e.g. 01XXXXXXXXX).`
      );
      return;
    }
    if ((paymentMethod === 'bKash' || paymentMethod === 'Nagad' || paymentMethod === 'Rocket') && !trxId.trim()) {
      setErrorMsg(isBn ? 'মোবাইল ব্যাংকিং ট্রানজেকশন আইডি (TrxID) লিখুন।' : 'Please enter your MFS Transaction ID (TrxID).');
      return;
    }
    if (paymentMethod === 'Bank' && (!senderAccountName.trim() || !bankRef.trim())) {
      setErrorMsg(
        isBn
          ? 'প্রেরকের অ্যাকাউন্ট নাম ও ব্যাংক ট্রান্সফার রেফারেন্স দিন।'
          : 'Please enter sender account name and transfer reference.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrder({
        customerName: name,
        customerPhone: phoneCheck.normalized,
        customerEmail: email,
        customerAddress: address,
        district,
        area,
        note,
        deliveryZone,
        couponCode: couponCode.trim() || undefined,
        paymentMethod,
        paymentFromNumber: senderNumber || undefined,
        transactionId: trxId || undefined,
        bankTransferDetails:
          paymentMethod === 'Bank' && activeBank
            ? {
                bankId: activeBank.id,
                bankName: activeBank.bankName,
                senderAccountName: senderAccountName.trim(),
                transferReference: bankRef.trim(),
                receiptName,
                receiptPreviewLocal: receiptPreview,
              }
            : undefined,
        saveAddressForFuture: saveAddress,
        ...(landingAttribution
          ? {
              landingPageId: landingAttribution.landingPageId,
              landingPageSlug: landingAttribution.landingPageSlug,
              abVariant: landingAttribution.abVariant,
              utmSource: landingAttribution.utmSource,
              utmCampaign: landingAttribution.utmCampaign,
            }
          : {}),
      });
      setConfirmedOrder(order);
      onOrderConfirmed?.(order);
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = (txt: string, label: string) => {
    navigator.clipboard?.writeText(txt);
    showToast(isBn ? `${label} কপি হয়েছে!` : `${label} copied!`, 'info');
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
        className="w-full h-full sm:h-auto sm:max-h-[92vh] sm:max-w-3xl bg-white dark:bg-[#161514] sm:rounded-2xl border border-[#E8E6E3] dark:border-[#2E2C29] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#F43F70]" />
            <h3 className="text-base sm:text-lg font-bold">
              {confirmedOrder
                ? isBn
                  ? 'অর্ডার সফলভাবে গৃহীত হয়েছে!'
                  : 'Order Confirmed!'
                : isBn
                ? 'নিরাপদ চেকআউট'
                : 'Secure Checkout'}
            </h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#262421]">
            <X className="w-5 h-5" />
          </button>
        </div>

        {confirmedOrder ? (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-center">
            <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
            <div>
              <p className="text-xs uppercase tracking-wider opacity-65">{isBn ? 'অর্ডার নম্বর' : 'Order Number'}</p>
              <p className="text-2xl font-bold font-mono text-[#F43F70] mt-1">#{confirmedOrder.orderNumber}</p>
              <p className="text-xs opacity-75 mt-2">
                {isBn
                  ? `ধন্যবাদ ${confirmedOrder.customerName}! আমাদের টিম শীঘ্রই ${confirmedOrder.customerPhone} নম্বরে যোগাযোগ করবে।`
                  : `Thank you ${confirmedOrder.customerName}! Our team will call ${confirmedOrder.customerPhone} to confirm dispatch.`}
              </p>
            </div>

            <div className="max-w-md mx-auto p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] text-left space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="opacity-70">{isBn ? 'পেমেন্ট মাধ্যম:' : 'Payment Method:'}</span>
                <span className="font-bold">{confirmedOrder.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="opacity-70">{isBn ? 'ডেলিভারি এলাকা:' : 'Delivery Zone:'}</span>
                <span className="font-bold">
                  {confirmedOrder.deliveryZone === 'dhaka' ? (isBn ? 'ঢাকার ভেতরে' : 'Inside Dhaka') : isBn ? 'ঢাকার বাইরে' : 'Outside Dhaka'}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
                <span>{isBn ? 'মোট মূল্য:' : 'Order Total:'}</span>
                <span className="text-[#F43F70]">{formatTaka(confirmedOrder.total, language)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <a
                href={buildWhatsappLink(
                  `Hello ALVINA, my order #${confirmedOrder.orderNumber} (Total ৳${confirmedOrder.total}) has been placed.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-[#25D366] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                {isBn ? 'হোয়াটসঅ্যাপে অর্ডার নিশ্চিত করুন' : 'Confirm on WhatsApp'}
              </a>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewOrders();
                }}
                className="px-5 py-2.5 rounded-full bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] text-xs font-semibold"
              >
                {isBn ? 'অর্ডার ট্র্যাক করুন' : 'View My Orders'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="flex-1 overflow-y-auto p-5 space-y-5">
            {!isLoggedIn && (
              <div className="p-3 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between gap-2 text-xs">
                <span>
                  {isBn
                    ? 'মেম্বার অ্যাকাউন্ট তৈরি করলে পাচ্ছেন ৳১০০ ছাড় ও অটো-ফিল ঠিকানা!'
                    : 'Sign up free for WELCOME100 (৳100 off) & 1-tap address autofill.'}
                </span>
                <button
                  type="button"
                  onClick={onOpenAccountCreate}
                  className="text-[#F43F70] font-bold whitespace-nowrap hover:underline"
                >
                  {isBn ? 'সাইন আপ' : 'Join Free'}
                </button>
              </div>
            )}

            {/* Saved Address Picker */}
            {addresses.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F43F70]" />
                  {isBn ? 'সংরক্ষিত ঠিকানা থেকে বেছে নিন:' : 'Quick-Fill Saved Address:'}
                </p>
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {addresses.map((addr) => (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => {
                        setName(addr.recipientName);
                        setPhone(addr.phone);
                        setAddress(addr.address);
                        setDistrict(addr.district || 'Dhaka');
                        setArea(addr.area || '');
                        setDeliveryZone(addr.deliveryZone);
                      }}
                      className="px-3 py-2 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-[#F5F2EA]/50 dark:bg-[#1E1D1B] text-left text-[11px] shrink-0 hover:border-[#F43F70]"
                    >
                      <p className="font-bold">{addr.label}</p>
                      <p className="opacity-70 max-w-[180px] truncate">{addr.address}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
              {/* Shipping Form */}
              <div className="md:col-span-7 space-y-3 text-xs">
                <h4 className="text-sm font-bold">{isBn ? 'ডেলিভারি তথ্য' : 'Delivery Details'}</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isBn ? 'পূর্ণ নাম *' : 'Full Name *'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                  />
                  <div className="space-y-1">
                    <input
                      type="tel"
                      inputMode="numeric"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={isBn ? '১১ ডিজিটের মোবাইল নম্বর (01XXXXXXXXX) *' : '11-Digit Mobile (01XXXXXXXXX) *'}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent tabular-nums"
                    />
                    {phone.trim().length > 0 && !validateBdPhone11(phone).valid && (
                      <p className="text-[10px] text-rose-500 font-medium px-1">
                        {isBn
                          ? `১১ ডিজিট প্রয়োজন (${validateBdPhone11(phone).digitCount}/11)`
                          : `Must be 11 digits (${validateBdPhone11(phone).digitCount}/11)`}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    placeholder={isBn ? 'জেলা (যেমন: ঢাকা / চট্টগ্রাম)' : 'District (e.g. Dhaka)'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                  />
                  <input
                    type="text"
                    value={area}
                    onChange={(e) => setArea(e.target.value)}
                    placeholder={isBn ? 'এলাকা / থানা (যেমন: বনানী)' : 'Area / Thana (e.g. Banani)'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                  />
                </div>
                <textarea
                  rows={2}
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={isBn ? 'বিস্তারিত ঠিকানা (বাসা, রোড, ফ্ল্যাট) *' : 'Full street address, flat & road *'}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                />

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('dhaka')}
                    className={`py-2 px-3 rounded-xl border font-semibold ${
                      deliveryZone === 'dhaka'
                        ? 'border-[#F43F70] bg-[#F43F70]/10 text-[#F43F70]'
                        : 'border-[#E8E6E3] dark:border-[#2E2C29]'
                    }`}
                  >
                    {isBn ? `ঢাকার ভেতরে (৳${deliverySettings.insideDhakaCharge})` : `Inside Dhaka (৳${deliverySettings.insideDhakaCharge})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryZone('outside')}
                    className={`py-2 px-3 rounded-xl border font-semibold ${
                      deliveryZone === 'outside'
                        ? 'border-[#F43F70] bg-[#F43F70]/10 text-[#F43F70]'
                        : 'border-[#E8E6E3] dark:border-[#2E2C29]'
                    }`}
                  >
                    {isBn
                      ? `ঢাকার বাইরে (৳${deliverySettings.outsideDhakaCharge})`
                      : `Outside Dhaka (৳${deliverySettings.outsideDhakaCharge})`}
                  </button>
                </div>

                {/* Payment Methods */}
                <div className="pt-2 space-y-2.5">
                  <h4 className="text-sm font-bold">{isBn ? 'পেমেন্ট মাধ্যম নির্বাচন করুন' : 'Payment Method'}</h4>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {(
                      [
                        { id: 'COD', label: isBn ? 'ক্যাশ অন ডেলিভারি' : 'COD', icon: Banknote, enabled: paymentSettings.codEnabled },
                        { id: 'bKash', label: 'bKash', icon: Smartphone, enabled: paymentSettings.bkashEnabled },
                        { id: 'Nagad', label: 'Nagad', icon: Smartphone, enabled: paymentSettings.nagadEnabled },
                        { id: 'Rocket', label: 'Rocket', icon: Smartphone, enabled: paymentSettings.rocketEnabled },
                        { id: 'Bank', label: isBn ? 'ব্যাংক ট্রান্সফার' : 'Bank', icon: Building2, enabled: paymentSettings.bankTransferEnabled },
                      ] as const
                    )
                      .filter((m) => m.enabled)
                      .map((m) => {
                        const Icon = m.icon;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPaymentMethod(m.id)}
                            className={`p-2 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1 ${
                              paymentMethod === m.id
                                ? 'border-[#F43F70] bg-[#F43F70]/10 text-[#F43F70]'
                                : 'border-[#E8E6E3] dark:border-[#2E2C29]'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                            <span className="truncate w-full text-center">{m.label}</span>
                          </button>
                        );
                      })}
                  </div>

                  {(paymentMethod === 'bKash' || paymentMethod === 'Nagad' || paymentMethod === 'Rocket') && (
                    <div className="p-3.5 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="font-bold">{STORE_PAYMENT_CONFIG.mobileBanking[paymentMethod].label}</p>
                          <p className="font-mono text-sm font-bold text-[#F43F70]">
                            {liveMfsNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(liveMfsNumber, `${paymentMethod} Number`)}
                          className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#141413] border border-[#E8E6E3] dark:border-[#2E2C29] inline-flex items-center gap-1 font-semibold"
                        >
                          <Copy className="w-3 h-3" /> {isBn ? 'কপি' : 'Copy'}
                        </button>
                      </div>
                      <p className="opacity-75">{STORE_PAYMENT_CONFIG.mobileBanking[paymentMethod].instructions}</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="tel"
                          value={senderNumber}
                          onChange={(e) => setSenderNumber(e.target.value)}
                          placeholder={isBn ? 'যে নম্বর থেকে পাঠিয়েছেন' : 'Sender Mobile Number'}
                          className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                        />
                        <input
                          type="text"
                          required
                          value={trxId}
                          onChange={(e) => setTrxId(e.target.value)}
                          placeholder={isBn ? 'ট্রানজেকশন আইডি (TrxID) *' : 'Transaction ID (TrxID) *'}
                          className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] font-mono"
                        />
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'Bank' && activeBank && (
                    <div className="p-3.5 rounded-xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        {receivingBanks.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBankId(b.id)}
                            className={`px-3 py-1 rounded-lg border text-[11px] font-bold ${
                              activeBank.id === b.id
                                ? 'bg-[#171717] text-white dark:bg-[#F5F2EA] dark:text-[#171717]'
                                : 'bg-white dark:bg-[#141413] border-[#E8E6E3] dark:border-[#2E2C29]'
                            }`}
                          >
                            {b.shortCode}
                          </button>
                        ))}
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold">{activeBank.bankName}</p>
                        <p>
                          {isBn ? 'অ্যাকাউন্ট নাম:' : 'Account Title:'} <strong>{activeBank.accountHolderName}</strong>
                        </p>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-[#F43F70]">A/C: {activeBank.accountNumber}</span>
                          <button
                            type="button"
                            onClick={() => copyText(activeBank.accountNumber, 'Account Number')}
                            className="px-2 py-1 rounded bg-white dark:bg-[#141413] border border-[#E8E6E3] dark:border-[#2E2C29] inline-flex items-center gap-1"
                          >
                            <Copy className="w-3 h-3" /> {isBn ? 'কপি' : 'Copy'}
                          </button>
                        </div>
                        <p className="opacity-70">
                          {activeBank.branchName} · Routing: {activeBank.routingNumber}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={senderAccountName}
                          onChange={(e) => setSenderAccountName(e.target.value)}
                          placeholder={isBn ? 'প্রেরকের অ্যাকাউন্ট নাম *' : 'Sender Account Name *'}
                          className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                        />
                        <input
                          type="text"
                          required
                          value={bankRef}
                          onChange={(e) => setBankRef(e.target.value)}
                          placeholder={isBn ? 'ট্রান্সফার রেফারেন্স *' : 'Transfer Reference No *'}
                          className="px-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413]"
                        />
                      </div>
                      <label className="flex items-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[#B8A99A] cursor-pointer">
                        <Upload className="w-4 h-4 text-[#F43F70]" />
                        <span>{receiptName || (isBn ? 'ব্যাংক রসিদ/স্ক্রিনশট আপলোড করুন (ঐচ্ছিক)' : 'Upload Transfer Receipt (Optional)')}</span>
                        <input type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
                      </label>
                    </div>
                  )}

                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={isBn ? 'ডেলিভারি নোট (ঐচ্ছিক)' : 'Delivery note (optional)'}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] bg-transparent"
                  />
                  <label className="flex items-center gap-2 text-[11px] opacity-80">
                    <input
                      type="checkbox"
                      checked={saveAddress}
                      onChange={(e) => setSaveAddress(e.target.checked)}
                      className="accent-[#F43F70]"
                    />
                    {isBn ? 'ভবিষ্যতের দ্রুত চেকআউটের জন্য ঠিকানা সংরক্ষণ করুন' : 'Save this address for future orders'}
                  </label>
                </div>
              </div>

              {/* Order Summary Box */}
              <div className="md:col-span-5 p-4 rounded-2xl bg-[#F5F2EA] dark:bg-[#1E1D1B] border border-[#E8E6E3] dark:border-[#2E2C29] space-y-3 h-fit text-xs">
                <h4 className="text-sm font-bold">{isBn ? 'অর্ডার সামারি' : 'Order Summary'}</h4>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {cart.map((c) => (
                    <div key={`${c.productId}-${c.size}`} className="flex items-center gap-2.5">
                      <img src={c.image} alt="" className="w-10 h-12 rounded object-cover shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{c.name}</p>
                        <p className="opacity-65 text-[10px]">
                          {c.size} × {c.quantity}
                        </p>
                      </div>
                      <span className="font-bold tabular-nums">{formatTaka(c.price * c.quantity, language)}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29] space-y-1.5">
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={couponCode}
                      onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                      placeholder={isBn ? 'কুপন কোড' : 'Coupon Code'}
                      className="flex-1 px-2.5 py-1.5 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] font-mono uppercase"
                    />
                  </div>
                  {couponFeedback && <p className="text-[11px] text-emerald-600 font-medium">{couponFeedback}</p>}

                  <div className="flex justify-between pt-1">
                    <span className="opacity-75">{isBn ? 'সাবটোটাল' : 'Subtotal'}</span>
                    <span className="font-semibold">{formatTaka(cartSubtotal, language)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-600">
                      <span>{isBn ? 'কুপন ছাড়' : 'Discount'}</span>
                      <span>-{formatTaka(discount, language)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="opacity-75">{isBn ? 'ডেলিভারি চার্জ' : 'Delivery'}</span>
                    <span>{deliveryCharge === 0 ? (isBn ? 'ফ্রি' : 'Free') : formatTaka(deliveryCharge, language)}</span>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
                    <span>{isBn ? 'সর্বমোট' : 'Total Payable'}</span>
                    <span className="text-[#F43F70]">{formatTaka(grandTotal, language)}</span>
                  </div>
                </div>

                {errorMsg && <p className="text-xs text-red-500 font-semibold">{errorMsg}</p>}

                <button
                  type="submit"
                  disabled={submitting || cart.length === 0}
                  className="w-full py-3 rounded-xl bg-[#F43F70] hover:bg-[#d92657] text-white text-sm font-bold transition-colors disabled:opacity-50"
                >
                  {submitting
                    ? isBn
                      ? 'অর্ডার জমা হচ্ছে...'
                      : 'Placing Order...'
                    : isBn
                    ? `অর্ডার নিশ্চিত করুন (${formatTaka(grandTotal, language)})`
                    : `Confirm Order (${formatTaka(grandTotal, language)})`}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
