import React, { useState } from 'react';
import { ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useAlvinaWebsite } from './AlvinaWebsiteContext';
import { formatTaka } from './alvinaWebsiteData';

interface AlvinaCartDrawerProps {
  open: boolean;
  onClose: () => void;
  onProceedCheckout: (couponCode?: string, deliveryZone?: 'dhaka' | 'outside') => void;
}

export const AlvinaCartDrawer: React.FC<AlvinaCartDrawerProps> = ({ open, onClose, onProceedCheckout }) => {
  const { language, cart, cartSubtotal, updateCartQuantity, removeFromCart, clearCart, validateCoupon, isLoggedIn, deliverySettings } =
    useAlvinaWebsite();

  const isBn = language === 'bn';
  const [deliveryZone, setDeliveryZone] = useState<'dhaka' | 'outside'>('dhaka');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<string | undefined>();
  const [discountAmount, setDiscountAmount] = useState(0);
  const [freeDeliveryCoupon, setFreeDeliveryCoupon] = useState(false);
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!open) return null;

  const threshold = isLoggedIn
    ? deliverySettings.memberFreeDeliveryMin
    : deliverySettings.freeDeliveryThreshold;
  const remainingForFree = Math.max(0, threshold - cartSubtotal);
  const baseShipping =
    deliveryZone === 'dhaka'
      ? deliverySettings.insideDhakaCharge
      : deliverySettings.outsideDhakaCharge;
  const shipping = cart.length === 0 || cartSubtotal >= threshold || freeDeliveryCoupon ? 0 : baseShipping;
  const grandTotal = Math.max(0, cartSubtotal - discountAmount + shipping);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await validateCoupon(couponInput, cartSubtotal, deliveryZone);
    setCouponMsg({ ok: res.ok, text: res.message });
    if (res.ok) {
      setAppliedCoupon(couponInput.trim().toUpperCase());
      setDiscountAmount(res.discount);
      setFreeDeliveryCoupon(res.freeDelivery);
    } else {
      setAppliedCoupon(undefined);
      setDiscountAmount(0);
      setFreeDeliveryCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] bg-black/55 flex justify-end" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-white dark:bg-[#161514] border-l border-[#E8E6E3] dark:border-[#2E2C29] flex flex-col"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8E6E3] dark:border-[#2E2C29] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#F43F70]" />
            <h3 className="text-base font-bold">
              {isBn ? 'আপনার শপিং ব্যাগ' : 'Your Shopping Bag'} ({cart.reduce((s, c) => s + c.quantity, 0)})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-1.5 rounded-full hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {cart.length > 0 && (
          <div className="px-5 py-2.5 bg-[#F5F2EA] dark:bg-[#1E1D1B] border-b border-[#E8E6E3] dark:border-[#2E2C29] text-xs">
            <p className="font-medium">
              {remainingForFree === 0
                ? isBn
                  ? 'অভিনন্দন! ফ্রি ডেলিভারি আনলক হয়েছে।'
                  : 'You have unlocked Free Delivery!'
                : isBn
                ? `ফ্রি ডেলিভারির জন্য আর মাত্র ${formatTaka(remainingForFree, language)} যোগ করুন`
                : `Add ${formatTaka(remainingForFree, language)} more for Free Delivery`}
            </p>
            <div className="mt-1.5 h-1.5 rounded-full bg-[#E8E6E3] dark:bg-[#2E2C29] overflow-hidden">
              <div
                className="h-full bg-[#F43F70] transition-all duration-300"
                style={{ width: `${Math.min(100, Math.round((cartSubtotal / threshold) * 100))}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-2 opacity-70">
              <ShoppingBag className="w-10 h-10 mx-auto opacity-40" />
              <p className="text-sm font-semibold">{isBn ? 'আপনার ব্যাগ বর্তমানে খালি।' : 'Your shopping bag is empty.'}</p>
              <p className="text-xs">{isBn ? 'পছন্দের ড্রেস ও স্কিনকেয়ার যোগ করুন।' : 'Explore Dresses & Skincare to get started.'}</p>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}`}
                className="flex gap-3 p-3 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29]"
              >
                <img src={item.image} alt={item.name} className="w-16 h-20 rounded-lg object-cover object-top shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-bold leading-snug line-clamp-2">{item.name}</p>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.size)}
                      aria-label="Remove item"
                      className="text-xs opacity-50 hover:text-red-500 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px] opacity-65 mt-0.5">
                    {item.size} {item.color ? `· ${item.color}` : ''}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <div className="inline-flex items-center border border-[#E8E6E3] dark:border-[#2E2C29] rounded-lg">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.size, -1)}
                        className="p-1.5 hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="px-2.5 text-xs font-bold tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.productId, item.size, 1)}
                        className="p-1.5 hover:bg-[#F5F2EA] dark:hover:bg-[#262421]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <span className="text-xs font-bold tabular-nums">
                      {formatTaka(item.price * item.quantity, language)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Checkout Action */}
        {cart.length > 0 && (
          <div className="p-5 border-t border-[#E8E6E3] dark:border-[#2E2C29] bg-[#F5F2EA]/50 dark:bg-[#1A1917] space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDeliveryZone('dhaka')}
                className={`py-2 px-3 rounded-lg border font-semibold ${
                  deliveryZone === 'dhaka'
                    ? 'border-[#F43F70] bg-[#F43F70]/10 text-[#F43F70]'
                    : 'border-[#E8E6E3] dark:border-[#2E2C29]'
                }`}
              >
                {isBn ? `ঢাকা (৳${deliverySettings.insideDhakaCharge})` : `Dhaka (৳${deliverySettings.insideDhakaCharge})`}
              </button>
              <button
                type="button"
                onClick={() => setDeliveryZone('outside')}
                className={`py-2 px-3 rounded-lg border font-semibold ${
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

            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                  placeholder={isBn ? 'কুপন (ALVINA10 / GLOW200)' : 'Promo code (ALVINA10)'}
                  className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E8E6E3] dark:border-[#2E2C29] bg-white dark:bg-[#141413] text-xs font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg bg-[#171717] dark:bg-[#F5F2EA] text-white dark:text-[#171717] font-semibold"
              >
                {isBn ? 'প্রয়োগ' : 'Apply'}
              </button>
            </form>
            {couponMsg && (
              <p className={`text-[11px] font-medium ${couponMsg.ok ? 'text-emerald-600' : 'text-red-500'}`}>
                {couponMsg.text}
              </p>
            )}

            <div className="space-y-1.5 pt-1 tabular-nums">
              <div className="flex justify-between">
                <span className="opacity-70">{isBn ? 'সাবটোটাল:' : 'Subtotal:'}</span>
                <span className="font-semibold">{formatTaka(cartSubtotal, language)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>{isBn ? 'ডিসকাউন্ট:' : 'Discount:'}</span>
                  <span>-{formatTaka(discountAmount, language)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="opacity-70">{isBn ? 'ডেলিভারি:' : 'Delivery:'}</span>
                <span>{shipping === 0 ? (isBn ? 'ফ্রি' : 'Free') : formatTaka(shipping, language)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold pt-1.5 border-t border-[#E8E6E3] dark:border-[#2E2C29]">
                <span>{isBn ? 'সর্বমোট:' : 'Total:'}</span>
                <span className="text-[#F43F70]">{formatTaka(grandTotal, language)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={clearCart}
                className="px-3 py-3 rounded-xl border border-[#E8E6E3] dark:border-[#2E2C29] font-semibold opacity-75 hover:opacity-100"
              >
                {isBn ? 'খালি করুন' : 'Clear'}
              </button>
              <button
                type="button"
                onClick={() => onProceedCheckout(appliedCoupon, deliveryZone)}
                className="flex-1 py-3 rounded-xl bg-[#F43F70] hover:bg-[#d92657] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <span>{isBn ? 'চেকআউট করুন' : 'Proceed to Checkout'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
