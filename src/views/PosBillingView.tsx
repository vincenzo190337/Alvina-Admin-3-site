import React, { useState, useRef, useEffect } from 'react';
import { toastManager } from '../services/notifications/toastManager';
import {
  Product,
  Order,
  PosTransaction,
  SystemConfig,
  Language,
  ALL_SIZES,
  BD_MOBILE_BANKING,
  BD_BANKS,
  DISCOUNT_PERCENTAGES,
} from '../types';
import {
  Receipt,
  Search,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle,
  Package,
  Barcode,
  Camera,
  Edit2,
  ArrowLeftRight,
  X,
  Sparkles,
  Building,
  AlertTriangle,
} from 'lucide-react';

export interface HeldPosBill {
  id: string;
  heldAt: string;
  cashier: string;
  customerName: string;
  customerPhone: string;
  customerAddress?: string;
  items: {
    productId: number;
    name: string;
    sku: string;
    price: number;
    qty: number;
    size: string;
    image?: string;
  }[];
  discountPercent: number | 'custom';
  customDiscount: number;
  subtotal: number;
  total: number;
  note?: string;
}

interface PosBillingViewProps {
  products: Product[];
  orders?: Order[];
  posTransactions: PosTransaction[];
  config: SystemConfig;
  userRole?: string;
  lang?: Language;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onSaveTransaction: (tx: PosTransaction) => void;
  onUpdateTransaction?: (tx: PosTransaction) => void;
  onHoldBill?: (bill: HeldPosBill) => void;
  resumedBill?: HeldPosBill | null;
  onConsumeResumedBill?: () => void;
  onCompletePosExchange?: (payload: {
    originalOrder: Order;
    replacementItems: {
      product: Product;
      size: string;
      qty: number;
      price: number;
    }[];
    totalReplacementValue: number;
    paidDiff: number;
  }) => void;
  onNavigateToExchange?: (orderId: string, customer: string, phone: string, dress: string) => void;
}

const SKINCARE_CATEGORIES = new Set([
  'Serum',
  'Moisturizer',
  'Cleanser',
  'Sunscreen',
  'Toner',
  'Face Mask',
  'Skincare',
]);

const isSkincareProduct = (p: Product): boolean =>
  p.mainDepartment === 'Skincare' || SKINCARE_CATEGORIES.has(p.category);

const getDefaultVariantForProduct = (p: Product, fallback = '38'): string =>
  isSkincareProduct(p)
    ? p.volume || p.sizes?.[0] || 'Standard'
    : p.sizes?.[0] || fallback;

export const PosBillingView: React.FC<PosBillingViewProps> = ({
  products,
  orders = [],
  posTransactions,
  config,
  userRole = 'Admin',
  lang = 'en',
  onNotify,
  onSaveTransaction,
  onUpdateTransaction,
  onHoldBill,
  resumedBill,
  onConsumeResumedBill,
  onCompletePosExchange,
  onNavigateToExchange,
}) => {
  const isBn = lang === 'bn';
  const [posMode, setPosMode] = useState<'new' | 'exchange'>('new');
  const [posDivisionFilter, setPosDivisionFilter] = useState<'All' | 'Dress' | 'Skincare'>('All');
  const [exDivisionFilter, setExDivisionFilter] = useState<'All' | 'Dress' | 'Skincare'>('All');
  const [sizePickerProduct, setSizePickerProduct] = useState<Product | null>(null);
  const [sizePickerSelectedSize, setSizePickerSelectedSize] = useState<string>('38');

  // Exchange mode state (§15.2) — multi-item replacement cart
  const [exCustomerSearch, setExCustomerSearch] = useState('');
  const [selectedExOrder, setSelectedExOrder] = useState<Order | null>(null);
  const [exReplacementSearch, setExReplacementSearch] = useState('');
  const [exReplacementCart, setExReplacementCart] = useState<
    { product: Product; size: string; qty: number }[]
  >([]);
  const [selectedExSize, setSelectedExSize] = useState('40');

  const [searchTerm, setSearchTerm] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [addressExpanded, setAddressExpanded] = useState(false);
  const [paymentType, setPaymentType] = useState<'Cash' | 'bKash / Nagad' | 'Card'>('Cash');
  const [selectedMfs, setSelectedMfs] = useState<string>('bKash');
  const [mfsTrxId, setMfsTrxId] = useState('');
  const [selectedBank, setSelectedBank] = useState<string>('City Bank');
  const [cardLast4, setCardLast4] = useState('');

  const [selectedDiscountPercent, setSelectedDiscountPercent] = useState<number | 'custom'>(0);
  const [customDiscount, setCustomDiscount] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number | ''>('');
  const [cart, setCart] = useState<
    { product: Product; qty: number; size: string; fabric?: string; stitching?: string }[]
  >([]);
  const [editingTx, setEditingTx] = useState<PosTransaction | null>(null);

  const barcodeInputRef = useRef<HTMLInputElement>(null);
  const canSuperEdit = userRole === 'Admin' || userRole === 'Merchant' || userRole === 'Super Admin';

  const notifyLocal = (message: string, type: 'error' | 'info' = 'error') => {
    if (onNotify) {
      onNotify(type, message);
    } else {
      toastManager.show(type, message);
    }
  };

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCameraModalOpen(false);
        setEditingTx(null);
        setSizePickerProduct(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  useEffect(() => {
    if (!resumedBill) return;
    const restoredItems = resumedBill.items
      .map((it) => {
        const matched =
          products.find((p) => p.id === it.productId) ||
          products.find((p) => p.name.toLowerCase() === it.name.toLowerCase());
        if (!matched) return null;
        return {
          product: matched,
          qty: it.qty,
          size: it.size || '38',
          fabric: matched.fabric || 'Cotton',
          stitching: matched.stitching || 'Stitched',
        };
      })
      .filter(Boolean) as {
      product: Product;
      qty: number;
      size: string;
      fabric?: string;
      stitching?: string;
    }[];

    if (restoredItems.length > 0) {
      setCart(restoredItems);
    }
    setCustomerName(resumedBill.customerName || '');
    setCustomerPhone(resumedBill.customerPhone || '');
    setCustomerAddress(resumedBill.customerAddress || '');
    setSelectedDiscountPercent(resumedBill.discountPercent ?? 0);
    setCustomDiscount(resumedBill.customDiscount ?? 0);
    setPosMode('new');
    onConsumeResumedBill?.();
  }, [resumedBill, products, onConsumeResumedBill]);

  useEffect(() => {
    if (!isCameraModalOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const startCamera = async () => {
      setCameraError(null);
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setCameraError(isBn ? 'ব্রাউজারে ক্যামেরা সাপোর্ট নেই। নিচে SKU লিখুন।' : 'Camera API not available in this browser. Enter SKU below.');
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        const BarcodeDetectorCtor = (window as any).BarcodeDetector;
        if (BarcodeDetectorCtor) {
          const detector = new BarcodeDetectorCtor({ formats: ['code_128', 'ean_13', 'qr_code'] });
          const scanLoop = async () => {
            if (cancelled || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes && codes.length > 0 && codes[0].rawValue) {
                const code = String(codes[0].rawValue).trim();
                const matched = products.find(
                  (p) => p.sku.toLowerCase() === code.toLowerCase() || String(p.id) === code
                );
                if (matched) {
                  addToCart(matched, getDefaultVariantForProduct(matched));
                  notifyLocal(`${matched.name} (${matched.sku}) added`, 'info');
                  setIsCameraModalOpen(false);
                  return;
                }
              }
            } catch {
              // ignore transient decode frame errors
            }
            rafId = requestAnimationFrame(scanLoop);
          };
          rafId = requestAnimationFrame(scanLoop);
        }
      } catch {
        if (!cancelled) {
          setCameraError(isBn ? 'ক্যামেরা চালু করা যায়নি। ম্যানুয়ালি SKU দিন।' : 'Could not access camera. Use manual SKU lookup below.');
        }
      }
    };

    startCamera();
    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [isCameraModalOpen]);

  const filteredProducts = products.filter((p) => {
    if (p.status === 'Out of stock') return false;
    if (posDivisionFilter === 'Dress' && isSkincareProduct(p)) return false;
    if (posDivisionFilter === 'Skincare' && !isSkincareProduct(p)) return false;
    const q = searchTerm.toLowerCase();
    return (
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q)
    );
  });

  const addToCart = (product: Product, selectedSize?: string) => {
    const resolvedSize = selectedSize || getDefaultVariantForProduct(product);
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.size === resolvedSize);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, qty: item.qty + 1 } : item));
      }
      return [
        ...prev,
        {
          product,
          qty: 1,
          size: resolvedSize,
          fabric: isSkincareProduct(product) ? undefined : product.fabric || 'Cotton',
          stitching: isSkincareProduct(product) ? undefined : product.stitching || 'Stitched',
        },
      ];
    });
  };

  // Barcode / Dress / Skincare Scan Handler
  const handleBarcodeScan = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput.trim()) return;

    const matched = products.find(
      (p) =>
        p.sku.toLowerCase() === barcodeInput.trim().toLowerCase() ||
        String(p.id) === barcodeInput.trim() ||
        p.name.toLowerCase().includes(barcodeInput.trim().toLowerCase())
    );

    if (matched) {
      addToCart(matched, getDefaultVariantForProduct(matched));
      setBarcodeInput('');
      notifyLocal(`${matched.name} added to counter bill`, 'info');
    } else {
      notifyLocal(
        isBn
          ? `বারকোড "${barcodeInput}" দিয়ে কোনো ড্রেস বা স্কিনকেয়ার পাওয়া যায়নি।`
          : `No product found matching SKU "${barcodeInput}".`
      );
    }
  };

  const updateQty = (index: number, delta: number) => {
    setCart((prev) => {
      const item = prev[index];
      const newQty = item.qty + delta;
      if (newQty <= 0) return prev.filter((_, i) => i !== index);
      return prev.map((it, i) => (i === index ? { ...it, qty: newQty } : it));
    });
  };

  const updateSize = (index: number, size: string) => {
    setCart((prev) => prev.map((it, i) => (i === index ? { ...it, size } : it)));
  };

  const subtotal = cart.reduce((sum, item) => {
    const price = item.product.offer > 0 ? item.product.offer : item.product.price;
    return sum + price * item.qty;
  }, 0);

  // Discount calculation
  const calculatedDiscount =
    selectedDiscountPercent === 'custom'
      ? Math.max(0, customDiscount)
      : Math.round((subtotal * (Number(selectedDiscountPercent) || 0)) / 100);

  const total = Math.max(0, subtotal - calculatedDiscount);
  const numericPaid = paidAmount === '' ? total : Number(paidAmount);
  const changeAmount = Math.max(0, numericPaid - total);

  const handleCompleteSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      notifyLocal(isBn ? 'কার্টে অন্তত একটি পণ্য যোগ করুন।' : 'Please add at least one product to the cart.');
      return;
    }

    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length !== 11) {
      notifyLocal(
        isBn
          ? 'ফোন নম্বর অবশ্যই ঠিক ১১ সংখ্যার হতে হবে (কম বা বেশি হলে বিল হবে না)।'
          : 'Phone number must be exactly 11 digits (e.g. 01XXXXXXXXX). Cannot complete bill otherwise.'
      );
      return;
    }

    const tx: PosTransaction = {
      id: 'POS-' + Date.now().toString().slice(-6),
      date: new Date().toISOString(),
      cashier: config.user || 'Showroom Executive',
      customerName: customerName.trim() || 'Walking Customer',
      customerPhone: phoneDigits,
      customerAddress: customerAddress.trim() || undefined,
      items: cart.map((c) => ({
        name: c.product.name,
        price: c.product.offer > 0 ? c.product.offer : c.product.price,
        qty: c.qty,
        size: c.size,
        fabric: c.fabric,
        stitching: c.stitching,
      })),
      subtotal,
      discount: calculatedDiscount,
      discountPercent: selectedDiscountPercent === 'custom' ? undefined : Number(selectedDiscountPercent),
      total,
      paidAmount: numericPaid,
      changeAmount,
      paymentType,
      mfsProvider: paymentType === 'bKash / Nagad' ? selectedMfs : undefined,
      transactionTrxId: mfsTrxId.trim() || undefined,
      bankName: paymentType === 'Card' ? selectedBank : undefined,
      cardLast4: cardLast4.trim() || undefined,
    };

    onSaveTransaction(tx);
    notifyLocal(isBn ? `বিল ${tx.id} সম্পন্ন হয়েছে।` : `Counter bill ${tx.id} completed.`, 'info');
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setSelectedDiscountPercent(0);
    setCustomDiscount(0);
    setPaidAmount('');
    setMfsTrxId('');
    setCardLast4('');
  };

  const handleHoldCurrentBill = () => {
    if (cart.length === 0) {
      notifyLocal(isBn ? 'হোল্ড করার জন্য অন্তত একটি পণ্য যোগ করুন।' : 'Add at least one item to hold this bill.');
      return;
    }
    const phoneDigits = customerPhone.replace(/\D/g, '');
    if (phoneDigits.length !== 11) {
      notifyLocal(
        isBn
          ? 'হোল্ড বিলের জন্য কাস্টমারের ১১ সংখ্যার ফোন নম্বর দিন।'
          : 'Phone number must be exactly 11 digits before holding or completing a counter bill.'
      );
      return;
    }
    const held: HeldPosBill = {
      id: `HOLD-${Date.now().toString().slice(-6)}`,
      heldAt: new Date().toISOString(),
      cashier: config.user || 'Showroom Executive',
      customerName: customerName.trim() || 'Walk-in Customer',
      customerPhone: phoneDigits,
      customerAddress: customerAddress.trim() || undefined,
      items: cart.map((c) => ({
        productId: c.product.id,
        name: c.product.name,
        sku: c.product.sku,
        price: c.product.offer > 0 ? c.product.offer : c.product.price,
        qty: c.qty,
        size: c.size,
        image: c.product.image,
      })),
      discountPercent: selectedDiscountPercent,
      customDiscount,
      subtotal,
      total,
    };
    onHoldBill?.(held);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerAddress('');
    setSelectedDiscountPercent(0);
    setCustomDiscount(0);
    setPaidAmount('');
    setMfsTrxId('');
    setCardLast4('');
    notifyLocal(isBn ? `বিল ${held.id} হোল্ড করা হয়েছে।` : `Bill ${held.id} parked in Held Bills.`, 'info');
  };

  // Super Edit Submit
  const handleSuperEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTx) return;

    if (onUpdateTransaction) {
      onUpdateTransaction(editingTx);
    }
    setEditingTx(null);
  };

  return (
    <div className="space-y-6">

      {/* POS Top Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Receipt className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'শোরুম পিওএস ও কাউন্টার বিলিং' : 'Showroom POS & Counter Billing'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'SKU সার্চ, ক্যামেরা স্ক্যানার, মোবাইল ব্যাংকিং ও শোরুম এক্সচেঞ্জ সুবিধা'
              : 'SKU search, camera scanner, MFS & Card payments with integrated Showroom Exchange'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex p-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs">
            <button
              type="button"
              onClick={() => setPosMode('new')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                posMode === 'new' ? 'bg-[#0F2342] text-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              {isBn ? 'নতুন সেল (New)' : 'New'}
            </button>
            <button
              type="button"
              onClick={() => setPosMode('exchange')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                posMode === 'exchange' ? 'bg-[#0F2342] text-white' : 'text-[var(--admin-text-muted)]'
              }`}
            >
              {isBn ? 'এক্সচেঞ্জ (Exchange)' : 'Exchange'}
            </button>
          </div>
          <span className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border border-[var(--admin-border)]">
            {isBn ? 'কাউন্টার:' : 'Desk:'} <b>{config.user}</b>
          </span>
        </div>
      </div>

      {/* Exchange Mode Workspace (§15.2) */}
      {posMode === 'exchange' ? (
        (() => {
          const eligibleOrders = orders.filter((o) => !o.deletedAt);
          const customerMatches = exCustomerSearch.trim()
            ? eligibleOrders.filter(
                (o) =>
                  o.customer.toLowerCase().includes(exCustomerSearch.toLowerCase()) ||
                  o.phone.includes(exCustomerSearch.trim()) ||
                  (o.orderNumber || String(o.id)).toLowerCase().includes(exCustomerSearch.toLowerCase())
              )
            : eligibleOrders.slice(0, 8);
          const originalTotal = selectedExOrder?.total || 0;
          const replacementTotal = exReplacementCart.reduce((sum, item) => {
            const unitPrice = item.product.offer > 0 ? item.product.offer : item.product.price;
            return sum + unitPrice * item.qty;
          }, 0);
          const isValidUpgrade = Boolean(
            selectedExOrder && exReplacementCart.length > 0 && replacementTotal >= originalTotal
          );
          const payDiff = Math.max(0, replacementTotal - originalTotal);
          const replacementList = products
            .filter((p) => {
              if (p.status === 'Out of stock') return false;
              if (exDivisionFilter === 'Dress' && isSkincareProduct(p)) return false;
              if (exDivisionFilter === 'Skincare' && !isSkincareProduct(p)) return false;
              const q = exReplacementSearch.trim().toLowerCase();
              return (
                !q ||
                p.name.toLowerCase().includes(q) ||
                p.sku.toLowerCase().includes(q) ||
                `alv-${String(p.id).padStart(3, '0')}`.includes(q)
              );
            })
            .slice(0, 18);

          const addReplacementItem = (p: Product) => {
            const defaultSize = isSkincareProduct(p)
              ? p.volume || p.sizes?.[0] || 'Standard'
              : p.sizes?.includes(selectedExSize)
              ? selectedExSize
              : p.sizes?.[0] || selectedExSize || '40';
            setExReplacementCart((prev) => {
              const idx = prev.findIndex((x) => x.product.id === p.id && x.size === defaultSize);
              if (idx >= 0) {
                return prev.map((it, i) => (i === idx ? { ...it, qty: it.qty + 1 } : it));
              }
              return [...prev, { product: p, size: defaultSize, qty: 1 }];
            });
          };

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <div className="lg:col-span-6 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <ArrowLeftRight className="w-4 h-4 text-[#2563EB]" />
                    <span>{isBn ? '১. কাস্টমার ও পূর্বের ক্রয় খুঁজুন' : '1. Search Customer & Previous Purchase'}</span>
                  </h3>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    {isBn
                      ? 'নাম বা মোবাইল নম্বর দিয়ে কাস্টমারের আগের অর্ডার নির্বাচন করুন'
                      : 'Search by customer name, mobile number, or order # to autofill original item'}
                  </p>
                </div>

                <div className="relative">
                  <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={exCustomerSearch}
                    onChange={(e) => setExCustomerSearch(e.target.value)}
                    placeholder={isBn ? 'কাস্টমারের নাম বা মোবাইল নম্বর লিখুন...' : 'Enter customer name or mobile number...'}
                    className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>

                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {customerMatches.length === 0 ? (
                    <div className="p-6 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো পূর্বের ক্রয় পাওয়া যায়নি।' : 'No matching previous purchases found.'}
                    </div>
                  ) : (
                    customerMatches.map((ord) => {
                      const isSelected = selectedExOrder?.id === ord.id;
                      return (
                        <button
                          key={ord.id}
                          type="button"
                          onClick={() => setSelectedExOrder(ord)}
                          className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#173461]/15 border-[#2563EB]'
                              : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#2563EB]'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[var(--admin-text)]">
                              {ord.customer} · <span className="font-mono text-[#2563EB]">{ord.phone}</span>
                            </span>
                            <span className="font-mono font-bold text-emerald-500">৳{ord.total.toLocaleString()}</span>
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                            {ord.orderNumber || `#${ord.id}`} · {ord.date.slice(0, 10)} ·{' '}
                            {ord.items.map((it) => `${it.name} (${it.size || 'Std'}) ×${it.qty}`).join(', ')}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                {selectedExOrder && (
                  <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[#2563EB]/40 space-y-1">
                    <div className="font-bold text-[var(--admin-text)]">
                      {isBn ? 'নির্বাচিত মূল পণ্য:' : 'Autofilled Original Order:'}{' '}
                      <span className="font-mono text-[#2563EB]">{selectedExOrder.orderNumber || `#${selectedExOrder.id}`}</span>
                    </div>
                    <div className="text-[var(--admin-soft-text)]">
                      {selectedExOrder.customer} ({selectedExOrder.phone})
                    </div>
                    <div className="text-[var(--admin-text-muted)]">
                      {selectedExOrder.items.map((it) => `${it.name} (${it.size || 'Std'})`).join(', ')} —{' '}
                      <span className="font-mono font-bold text-[var(--admin-text)]">৳{originalTotal.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--admin-text)]">
                      {isBn ? '২. একাধিক নতুন প্রতিস্থাপন পণ্য নির্বাচন করুন' : '2. Select Replacement Products (Multiple)'}
                    </h3>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      {isBn
                        ? 'একাধিক ড্রেস বা স্কিনকেয়ার যোগ করতে পারেন — মোট মূল্য মূল অর্ডারের সমান বা বেশি হতে হবে'
                        : 'Add multiple replacement dresses or skincare items — combined total must be >= original purchase'}
                    </p>
                  </div>
                  <div className="flex p-0.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px]">
                    {(['All', 'Dress', 'Skincare'] as const).map((div) => (
                      <button
                        key={div}
                        type="button"
                        onClick={() => setExDivisionFilter(div)}
                        className={`px-2.5 py-1 rounded-md font-bold cursor-pointer ${
                          exDivisionFilter === div
                            ? 'bg-[#0F2342] text-white'
                            : 'text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {div}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="sm:col-span-2 relative">
                    <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={exReplacementSearch}
                      onChange={(e) => setExReplacementSearch(e.target.value)}
                      placeholder={isBn ? 'নতুন ড্রেস বা স্কিনকেয়ার, কোড বা SKU...' : 'Search dress or skincare name, code or SKU...'}
                      className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <select
                    value={selectedExSize}
                    onChange={(e) => setSelectedExSize(e.target.value)}
                    className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    {ALL_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {isBn ? `ডিফল্ট সাইজ ${sz}` : `Default Size ${sz}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {replacementList.map((p) => {
                    const pr = p.offer > 0 ? p.offer : p.price;
                    const inExCartQty = exReplacementCart
                      .filter((x) => x.product.id === p.id)
                      .reduce((s, x) => s + x.qty, 0);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addReplacementItem(p)}
                        className={`p-2 rounded-xl border text-left cursor-pointer transition-all relative ${
                          inExCartQty > 0
                            ? 'bg-[#173461]/15 border-[#2563EB]'
                            : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#2563EB]'
                        }`}
                      >
                        <div className="h-14 rounded-lg overflow-hidden bg-black/20 mb-1.5 relative">
                          <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                          {inExCartQty > 0 && (
                            <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-[#0F2342] text-white text-[9px] font-bold">
                              ×{inExCartQty}
                            </span>
                          )}
                        </div>
                        <div className="font-semibold text-[var(--admin-text)] truncate">{p.name}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)] truncate">{p.sku}</div>
                        <div className="font-mono font-bold text-[#2563EB]">৳{pr.toLocaleString()}</div>
                      </button>
                    );
                  })}
                </div>

                {/* Selected Replacement Cart Items */}
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1 border-t border-[var(--admin-border)] pt-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text)]">
                    <span>
                      {isBn
                        ? `নির্বাচিত প্রতিস্থাপন পণ্য (${exReplacementCart.length})`
                        : `Selected Replacement Items (${exReplacementCart.length})`}
                    </span>
                    {exReplacementCart.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setExReplacementCart([])}
                        className="text-rose-500 hover:underline cursor-pointer"
                      >
                        {isBn ? 'সব মুছুন' : 'Clear all'}
                      </button>
                    )}
                  </div>
                  {exReplacementCart.length === 0 ? (
                    <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-center text-[11px] text-[var(--admin-text-muted)]">
                      {isBn
                        ? 'উপরের তালিকা থেকে এক বা একাধিক পণ্য ক্লিক করে যোগ করুন'
                        : 'Click one or more products above to add replacement items'}
                    </div>
                  ) : (
                    exReplacementCart.map((exIt, idx) => {
                      const unitPr = exIt.product.offer > 0 ? exIt.product.offer : exIt.product.price;
                      const isSkin = isSkincareProduct(exIt.product);
                      const variantChoices = isSkin
                        ? Array.from(new Set([exIt.size, exIt.product.volume || 'Standard', ...(exIt.product.sizes || [])].filter(Boolean)))
                        : Array.from(new Set([exIt.size, ...ALL_SIZES, 'Unstitched']));
                      return (
                        <div
                          key={`${exIt.product.id}-${idx}`}
                          className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="font-semibold text-[var(--admin-text)] truncate">{exIt.product.name}</div>
                            <div className="flex items-center gap-2 mt-1">
                              <span className="font-mono font-bold text-[#2563EB]">
                                ৳{(unitPr * exIt.qty).toLocaleString()}
                              </span>
                              <select
                                value={exIt.size}
                                onChange={(e) => {
                                  const nextSize = e.target.value;
                                  setExReplacementCart((prev) =>
                                    prev.map((row, rIdx) => (rIdx === idx ? { ...row, size: nextSize } : row))
                                  );
                                }}
                                className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded px-1.5 py-0.5 text-[10px] outline-none"
                              >
                                {variantChoices.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {isSkin ? opt : `${isBn ? 'সাইজ' : 'Size'} ${opt}`}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExReplacementCart((prev) =>
                                  prev
                                    .map((row, rIdx) => (rIdx === idx ? { ...row, qty: row.qty - 1 } : row))
                                    .filter((row) => row.qty > 0)
                                )
                              }
                              className="w-6 h-6 rounded bg-[var(--admin-surface-alt)] flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-mono font-bold px-1">{exIt.qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setExReplacementCart((prev) =>
                                  prev.map((row, rIdx) => (rIdx === idx ? { ...row, qty: row.qty + 1 } : row))
                                )
                              }
                              className="w-6 h-6 rounded bg-[var(--admin-surface-alt)] flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setExReplacementCart((prev) => prev.filter((_, rIdx) => rIdx !== idx))
                              }
                              className="p-1 text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {selectedExOrder && exReplacementCart.length > 0 && (
                  <div
                    className={`p-3 rounded-xl border flex items-center justify-between gap-2 ${
                      isValidUpgrade
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-500'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {!isValidUpgrade && <AlertTriangle className="w-4 h-4 shrink-0" />}
                      <span>
                        {isBn
                          ? `মূল: ৳${originalTotal.toLocaleString()} → নতুন মোট: ৳${replacementTotal.toLocaleString()}`
                          : `Original: ৳${originalTotal.toLocaleString()} → Replacement Total: ৳${replacementTotal.toLocaleString()}`}
                      </span>
                    </div>
                    <span className="font-mono font-bold">
                      {isValidUpgrade
                        ? isBn
                          ? `প্রদেয় পার্থক্য: ৳${payDiff.toLocaleString()}`
                          : `Pay Diff: ৳${payDiff.toLocaleString()}`
                        : isBn
                        ? 'অবৈধ (মোট মূল্য সমান বা বেশি হতে হবে)'
                        : 'Blocked (Must be >= original)'}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={!isValidUpgrade}
                  onClick={() => {
                    if (!selectedExOrder || exReplacementCart.length === 0 || !isValidUpgrade) return;
                    const mappedReplacement = exReplacementCart.map((item) => ({
                      product: item.product,
                      size: item.size,
                      qty: item.qty,
                      price: item.product.offer > 0 ? item.product.offer : item.product.price,
                    }));
                    if (onCompletePosExchange) {
                      onCompletePosExchange({
                        originalOrder: selectedExOrder,
                        replacementItems: mappedReplacement,
                        totalReplacementValue: replacementTotal,
                        paidDiff: payDiff,
                      });
                    } else {
                      onSaveTransaction({
                        id: 'POS-EX-' + Date.now().toString().slice(-6),
                        date: new Date().toISOString(),
                        cashier: config.user || 'Showroom Executive',
                        customerName: selectedExOrder.customer,
                        customerPhone: selectedExOrder.phone,
                        customerAddress: selectedExOrder.address,
                        items: mappedReplacement.map((m) => ({
                          name: m.product.name,
                          price: m.price,
                          qty: m.qty,
                          size: m.size,
                        })),
                        subtotal: replacementTotal,
                        discount: originalTotal,
                        total: payDiff,
                        paidAmount: payDiff,
                        changeAmount: 0,
                        paymentType: 'Cash',
                        notes: `Showroom Multi-Item Exchange for ${selectedExOrder.orderNumber || `#${selectedExOrder.id}`}`,
                      });
                    }
                    notifyLocal(
                      isBn
                        ? `শোরুম এক্সচেঞ্জ সম্পন্ন হয়েছে (${mappedReplacement.length}টি পণ্য, পার্থক্য ৳${payDiff})।`
                        : `Showroom exchange completed (${mappedReplacement.length} item(s), Pay diff: ৳${payDiff}).`,
                      'info'
                    );
                    setSelectedExOrder(null);
                    setExReplacementCart([]);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] disabled:opacity-40 text-white font-bold cursor-pointer"
                >
                  {isBn ? 'শোরুম এক্সচেঞ্জ সম্পন্ন করুন' : 'Complete Showroom Exchange'}
                </button>
              </div>
            </div>
          );
        })()
      ) : (
      /* POS Two Column Main Grid */
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Product Catalog & Barcode Scanner */}
        <div className="lg:col-span-7 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-sm space-y-4">
          {/* Quick SKU / Barcode Form + Camera Scanner */}
          <form
            onSubmit={handleBarcodeScan}
            className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row gap-2 items-center"
          >
            <div className="relative flex-1 w-full">
              <Barcode className="w-4 h-4 text-[#2563EB] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                ref={barcodeInputRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder={isBn ? 'SKU বা প্রোডাক্ট কোড লিখে এন্টার দিন...' : 'Enter Product Code or SKU...'}
                className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB] font-mono"
              />
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-[#0F2342] text-white font-bold text-xs hover:bg-[#173461] whitespace-nowrap flex-1 sm:flex-none cursor-pointer"
              >
                {isBn ? 'যোগ করুন' : 'Add SKU'}
              </button>
              <button
                type="button"
                onClick={() => setIsCameraModalOpen(true)}
                className="p-2 rounded-lg border text-xs font-semibold flex items-center gap-1 transition-all bg-[var(--admin-surface)] text-[var(--admin-soft-text)] border-[var(--admin-border)] hover:border-[#2563EB] cursor-pointer"
                title={isBn ? 'ক্যামেরা বারকোড স্ক্যানার' : 'Camera Barcode Scanner'}
              >
                <Camera className="w-4 h-4" />
                <span className="hidden sm:inline">{isBn ? 'ক্যামেরা স্ক্যান' : 'Camera Scan'}</span>
              </button>
            </div>
          </form>

          {/* Catalog Division Filter & Search */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex p-1 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs shrink-0">
              {(['All', 'Dress', 'Skincare'] as const).map((div) => (
                <button
                  key={div}
                  type="button"
                  onClick={() => setPosDivisionFilter(div)}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    posDivisionFilter === div
                      ? 'bg-[#0F2342] text-white'
                      : 'text-[var(--admin-text-muted)]'
                  }`}
                >
                  {div === 'All'
                    ? isBn ? 'সব পণ্য' : 'All'
                    : div === 'Dress'
                    ? isBn ? 'ড্রেস' : 'Dress'
                    : isBn ? 'স্কিনকেয়ার' : 'Skincare'}
                </button>
              ))}
            </div>
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={isBn ? 'ড্রেস বা স্কিনকেয়ারের নাম/কোড খুঁজুন...' : 'Search Dress & Skincare by name or code...'}
                className="w-full pl-10 pr-4 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-[460px] overflow-y-auto pr-1">
            {filteredProducts.map((p, idx) => {
              const activePrice = p.offer > 0 ? p.offer : p.price;
              const isSkin = isSkincareProduct(p);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    if (isSkin && (!p.sizes || p.sizes.length <= 1)) {
                      const defVar = getDefaultVariantForProduct(p);
                      addToCart(p, defVar);
                      notifyLocal(`${p.name} (${defVar}) added`, 'info');
                    } else {
                      setSizePickerProduct(p);
                      setSizePickerSelectedSize(getDefaultVariantForProduct(p));
                    }
                  }}
                  className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] rounded-xl p-2 flex flex-col justify-between text-left transition-all group cursor-pointer"
                >
                  <div className="relative h-24 w-full rounded-lg bg-[var(--admin-surface)] mb-1.5 overflow-hidden flex items-center justify-center">
                    {p.image ? (
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    ) : (
                      <Package className="w-5 h-5 text-[var(--admin-text-muted)]" />
                    )}
                    <span className="absolute top-1 left-1 px-1.5 py-0.5 rounded text-[9px] font-black bg-[#0F2342] text-white">
                      {idx + 1}
                    </span>
                    <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded text-[8px] font-bold bg-[var(--admin-surface)]/90 text-[var(--admin-text)] border border-[var(--admin-border)]">
                      {isSkin ? 'Skincare' : 'Dress'}
                    </span>
                    <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded text-[9px] font-bold bg-[#0B0F17]/80 text-emerald-400 font-mono">
                      {p.stock}
                    </span>
                  </div>
                  <div className="w-full">
                    <h4 className="text-[11px] font-semibold text-[var(--admin-text)] line-clamp-1">{p.name}</h4>
                    <div className="flex items-center justify-between gap-1 mt-0.5">
                      <span className="text-[10px] text-[var(--admin-text-muted)] font-mono truncate">{p.sku}</span>
                      <span className="text-[11px] font-bold text-[#2563EB] font-mono tabular-nums">
                        ৳{activePrice.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Cart & Checkout Form */}
        <div className="lg:col-span-5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-sm flex flex-col justify-between">
          <form onSubmit={handleCompleteSale} className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'কাউন্টার বিলিং কার্ট' : 'Counter Billing Cart'}
              </h3>
              <span className="text-xs text-[var(--admin-text-muted)]">
                {isBn ? `মোট আইটেম: ${cart.length}` : `Items: ${cart.length}`}
              </span>
            </div>

            {/* Customer Information */}
            <div className="space-y-2 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'কাস্টমার নাম' : 'Customer Name'}
                  </label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Walking Customer"
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[var(--admin-text-muted)]">
                      {isBn ? 'ফোন নম্বর (১১ ডিজিট) *' : 'Phone Number (11 Digits) *'}
                    </label>
                    <span
                      className={`text-[10px] font-mono font-bold ${
                        customerPhone.replace(/\D/g, '').length === 11
                          ? 'text-emerald-600'
                          : 'text-rose-500'
                      }`}
                    >
                      {customerPhone.replace(/\D/g, '').length}/11
                    </span>
                  </div>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={14}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className={`w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border rounded-lg text-[var(--admin-text)] font-mono outline-none ${
                      customerPhone && customerPhone.replace(/\D/g, '').length !== 11
                        ? 'border-rose-500 focus:border-rose-500'
                        : 'border-[var(--admin-border)] focus:border-[#2563EB]'
                    }`}
                  />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[var(--admin-text-muted)]">
                    {isBn ? 'কাস্টমারের বিলিং ঠিকানা' : 'Customer Billing Address'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setAddressExpanded((prev) => !prev)}
                    className="text-[10px] font-bold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    {addressExpanded
                      ? isBn ? 'ছোট করুন' : 'Collapse'
                      : isBn ? 'বক্স বড় করুন' : 'Expand Box'}
                  </button>
                </div>
                <textarea
                  rows={addressExpanded ? 5 : 2}
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  placeholder={isBn ? 'বাসা, রোড, এলাকা, শহর লিখুন...' : 'House, Road, Area, City...'}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none focus:border-[#2563EB] resize-y min-h-[54px]"
                />
              </div>
            </div>

            {/* Cart Items List with Product Image, Name, Size, Qty, Price */}
            <div className="space-y-2 max-h-[210px] overflow-y-auto pr-1">
              {cart.length === 0 ? (
                <div className="py-8 text-center text-[var(--admin-text-muted)] text-xs">
                  {isBn
                    ? 'কার্টে কোনো পণ্য নেই। বাম পাশের ড্রেস বা স্কিনকেয়ার কার্ডে ক্লিক করে যোগ করুন।'
                    : 'Cart is empty. Click a Dress or Skincare product card on the left to add.'}
                </div>
              ) : (
                cart.map((item, idx) => {
                  const price = item.product.offer > 0 ? item.product.offer : item.product.price;
                  const isSkin = isSkincareProduct(item.product);
                  const sizeOrVolumeChoices = isSkin
                    ? Array.from(
                        new Set(
                          [item.size, item.product.volume || 'Standard', ...(item.product.sizes || [])].filter(Boolean)
                        )
                      )
                    : [...ALL_SIZES, 'Unstitched'];
                  return (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {item.product.image ? (
                          <img
                            src={item.product.image}
                            alt={item.product.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-[var(--admin-surface)] flex items-center justify-center shrink-0">
                            <Package className="w-4 h-4 text-[var(--admin-text-muted)]" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-[var(--admin-text)] truncate">{item.product.name}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[#2563EB] font-mono font-bold">৳{(price * item.qty).toLocaleString()}</span>
                            <select
                              value={item.size}
                              onChange={(e) => updateSize(idx, e.target.value)}
                              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded px-1.5 py-0.5 text-[11px] text-[var(--admin-text)] outline-none"
                            >
                              {sizeOrVolumeChoices.map((sz) => (
                                <option key={sz} value={sz}>
                                  {isSkin ? sz : isBn ? `সাইজ ${sz}` : `Size ${sz}`}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(idx, -1)}
                          className="w-6 h-6 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] flex items-center justify-center hover:bg-[var(--admin-soft-bg)]"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="font-mono font-bold text-[var(--admin-text)] px-1">{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(idx, 1)}
                          className="w-6 h-6 rounded bg-[var(--admin-surface)] text-[var(--admin-text)] flex items-center justify-center hover:bg-[var(--admin-soft-bg)]"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateQty(idx, -item.qty)}
                          className="p-1 rounded text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Discount Section (2% to 80% Serial) */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-[#f59e0b]" />
                  <span>{isBn ? 'ডিসকাউন্ট ছাড় (২% থেকে ৮০%):' : 'Discount (2% – 80%):'}</span>
                </span>
                <span className="text-xs font-mono font-bold text-[#2563EB]">
                  -৳{calculatedDiscount.toLocaleString()}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 max-h-16 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setSelectedDiscountPercent(0)}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedDiscountPercent === 0
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  0%
                </button>
                {DISCOUNT_PERCENTAGES.map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => setSelectedDiscountPercent(pct)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                      selectedDiscountPercent === pct
                        ? 'bg-[#0F2342] text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {pct}%
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setSelectedDiscountPercent('custom')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    selectedDiscountPercent === 'custom'
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text)]'
                  }`}
                >
                  {isBn ? 'কাস্টম ৳' : 'Custom ৳'}
                </button>
              </div>

              {selectedDiscountPercent === 'custom' && (
                <div className="pt-1">
                  <input
                    type="number"
                    min={0}
                    value={customDiscount}
                    onChange={(e) => setCustomDiscount(Number(e.target.value))}
                    placeholder={isBn ? 'কাস্টম ডিসকাউন্ট পরিমাণ (টাকা)' : 'Custom discount amount (৳)'}
                    className="w-full px-3 py-1 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[var(--admin-text)]">
                {isBn ? 'পেমেন্ট মেথড নির্বাচন করুন' : 'Select Payment Method'}
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentType('Cash')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                    paymentType === 'Cash'
                      ? 'bg-[#0F2342] text-white border-[#0F2342]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  <Banknote className="w-3.5 h-3.5" />
                  <span>{isBn ? 'ক্যাশ' : 'Cash'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('bKash / Nagad')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                    paymentType === 'bKash / Nagad'
                      ? 'bg-[#e11d48] text-[var(--admin-text)] border-[var(--admin-error-border)]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>{isBn ? 'বিকাশ / MFS' : 'MFS'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentType('Card')}
                  className={`p-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors border ${
                    paymentType === 'Card'
                      ? 'bg-[#2563eb] text-[var(--admin-text)] border-[var(--admin-border)]'
                      : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{isBn ? 'কার্ড' : 'Card'}</span>
                </button>
              </div>

              {/* bKash & BD Mobile Banking Sub-options */}
              {paymentType === 'bKash / Nagad' && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-error-border)] space-y-2 animate-in fade-in duration-200">
                  <span className="text-[11px] font-semibold text-[#fca5a5] block">
                    {isBn ? 'মোবাইল ব্যাংকিং নির্বাচন করুন:' : 'Select Mobile Banking Provider:'}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BD_MOBILE_BANKING.map((mfs) => (
                      <button
                        key={mfs}
                        type="button"
                        onClick={() => setSelectedMfs(mfs)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                          selectedMfs === mfs
                            ? 'bg-[#e11d48] text-[var(--admin-text)] shadow-sm'
                            : 'bg-[var(--admin-surface-alt)] text-[#fca5a5] border border-[var(--admin-error-border)]'
                        }`}
                      >
                        {mfs}
                      </button>
                    ))}
                  </div>
                  <div>
                    <input
                      type="text"
                      value={mfsTrxId}
                      onChange={(e) => setMfsTrxId(e.target.value)}
                      placeholder={`${selectedMfs} TrxID...`}
                      className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-error-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                </div>
              )}

              {/* BD Bank Card Sub-options */}
              {paymentType === 'Card' && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 animate-in fade-in duration-200">
                  <span className="text-[11px] font-semibold text-[var(--admin-info-text)] flex items-center gap-1">
                    <Building className="w-3 h-3" />
                    <span>{isBn ? 'ব্যাংক কার্ড নির্বাচন করুন:' : 'Select Bank Card:'}</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {BD_BANKS.map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => setSelectedBank(b)}
                        className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold transition-all ${
                          selectedBank === b
                            ? 'bg-[#2563eb] text-[var(--admin-text)]'
                            : 'bg-[var(--admin-surface-alt)] text-[var(--admin-info-text)] border border-[var(--admin-border)]'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      maxLength={4}
                      value={cardLast4}
                      onChange={(e) => setCardLast4(e.target.value)}
                      placeholder={isBn ? 'কার্ড শেষ ৪ ডিজিট' : 'Card Last 4'}
                      className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none"
                    />
                    <input
                      type="text"
                      placeholder={isBn ? 'POS স্লিপ Approval নং' : 'POS Slip Approval No'}
                      className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-xs text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Calculations Summary */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
              <div className="flex justify-between text-[var(--admin-text-muted)]">
                <span>{isBn ? 'সাবটোটাল' : 'Subtotal'}</span>
                <span className="font-mono text-[var(--admin-text)]">৳{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-[var(--admin-text-muted)]">
                <span>{isBn ? 'ডিসকাউন্ট ছাড়' : 'Discount'}</span>
                <span className="font-mono text-[#e11d48]">-৳{calculatedDiscount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[var(--admin-text)] pt-2 border-t border-[var(--admin-border)]">
                <span>{isBn ? 'সর্বমোট প্রদেয়' : 'Payable Total'}</span>
                <span className="font-mono text-[#2563EB]">৳{total.toLocaleString()}</span>
              </div>

              <div className="pt-2 grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'গ্রহীত অর্থ' : 'Paid Amount'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder={`৳${total}`}
                    className="w-full px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono font-bold text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                    {isBn ? 'ফেরতযোগ্য' : 'Change'}
                  </label>
                  <div className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg font-mono font-bold text-[#10b981]">
                    ৳{changeAmount.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2">
              {onHoldBill && (
                <button
                  type="button"
                  disabled={cart.length === 0}
                  onClick={handleHoldCurrentBill}
                  className="px-4 py-3 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] disabled:opacity-40 text-[var(--admin-text)] border border-[var(--admin-border)] font-bold text-xs transition-all cursor-pointer shrink-0"
                >
                  {isBn ? 'হোল্ড বিল' : 'Hold Bill'}
                </button>
              )}
              <button
                type="submit"
                disabled={cart.length === 0}
                className="flex-1 py-3 rounded-xl bg-[#0F2342] hover:bg-[#173461] disabled:opacity-50 text-white keep-white font-bold text-sm transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 font-bold" />
                <span>{isBn ? `বিল সম্পন্ন করুন (৳${total.toLocaleString()})` : `Complete Sale (৳${total.toLocaleString()})`}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
      )}

      {/* Completed POS Transactions & Super Edit List */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="font-bold text-[var(--admin-text)] text-sm">
              {isBn ? 'সর্বশেষ শোরুম বিক্রয় ও ক্যাশ মেমো' : 'Recent Counter Bills & Cash Receipts'}
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'ভুল হলে সুপার এডিট করুন অথবা কাস্টমার এক্সচেঞ্জ রিকোয়েস্ট তৈরি করুন' : 'Use Super Edit for authorized adjustments or open an Exchange workflow'}
            </p>
          </div>
          <span className="text-xs text-[#2563EB] font-mono">
            {isBn ? `মোট ${posTransactions.length} টি বিল` : `${posTransactions.length} bills`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-2.5 px-3">{isBn ? 'বিল নম্বর' : 'Bill No'}</th>
                <th className="py-2.5 px-3">{isBn ? 'তারিখ ও সময়' : 'Date & Time'}</th>
                <th className="py-2.5 px-3">{isBn ? 'কাস্টমার ও ফোন' : 'Customer & Phone'}</th>
                <th className="py-2.5 px-3">{isBn ? 'আইটেম ও সাইজ' : 'Items & Size'}</th>
                <th className="py-2.5 px-3">{isBn ? 'পেমেন্ট মেথড' : 'Payment'}</th>
                <th className="py-2.5 px-3">{isBn ? 'মোট বিল' : 'Total'}</th>
                <th className="py-2.5 px-3 text-right">{isBn ? 'অ্যাকশন ও এক্সচেঞ্জ' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {posTransactions.slice(0, 10).map((tx) => (
                <tr key={tx.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-[#2563EB]">{tx.id}</td>
                  <td className="py-3 px-3 font-mono text-[var(--admin-text-muted)]">{tx.date.slice(0, 16).replace('T', ' ')}</td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-[var(--admin-text)]">{tx.customerName || 'Walking'}</div>
                    {tx.customerPhone && <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">{tx.customerPhone}</div>}
                    {tx.customerAddress && <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[200px]">{tx.customerAddress}</div>}
                  </td>
                  <td className="py-3 px-3 max-w-xs">
                    {tx.items.map((it, i) => (
                      <span key={i} className="inline-block mr-2 text-[var(--admin-soft-text)]">
                        {it.name} ({it.size || '38'}) ×{it.qty}
                      </span>
                    ))}
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-medium">
                      {tx.paymentType} {tx.mfsProvider ? `(${tx.mfsProvider})` : ''} {tx.bankName ? `(${tx.bankName})` : ''}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-[var(--admin-text)]">
                    ৳{tx.total.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {canSuperEdit && (
                        <button
                          onClick={() => setEditingTx({ ...tx })}
                          className="px-2 py-1 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[#0F2342] hover:text-white font-semibold text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                          title={isBn ? 'সুপার এডিট' : 'Super Edit Bill'}
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>{isBn ? 'সুপার এডিট' : 'Super Edit'}</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          if (onNavigateToExchange) {
                            onNavigateToExchange(
                              tx.id,
                              tx.customerName || 'Walking Customer',
                              tx.customerPhone || '01XXXXXXXXX',
                              tx.items[0]?.name || 'Dress'
                            );
                          } else {
                            notifyLocal(
                              isBn
                                ? `বিল ${tx.id}-এর জন্য এক্সচেঞ্জ খোলা হয়েছে।`
                                : `Opened exchange workflow for bill ${tx.id}.`,
                              'info'
                            );
                          }
                        }}
                        className="px-2 py-1 rounded bg-[var(--admin-surface)] text-[#2563EB] hover:bg-[#173461] hover:text-white font-semibold text-[11px] flex items-center gap-1 transition-all cursor-pointer"
                        title={isBn ? 'সাইজ বা ড্রেস এক্সচেঞ্জ' : 'Exchange Item'}
                      >
                        <ArrowLeftRight className="w-3 h-3" />
                        <span>{isBn ? 'এক্সচেঞ্জ' : 'Exchange'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Camera Barcode Scanner Modal */}
      {isCameraModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
          onClick={() => setIsCameraModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-[var(--admin-text)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm flex items-center gap-2">
                <Camera className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'লাইভ বারকোড ক্যামেরা স্ক্যানার' : 'Live Barcode Camera Scanner'}</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsCameraModalOpen(false)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {cameraError ? (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500">
                {cameraError}
              </div>
            ) : (
              <div className="rounded-xl overflow-hidden bg-black aspect-video border border-[var(--admin-border)]">
                <video ref={videoRef} className="w-full h-full object-cover" muted playsInline />
              </div>
            )}

            <form
              onSubmit={(e) => {
                handleBarcodeScan(e);
                setIsCameraModalOpen(false);
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder={isBn ? 'ম্যানুয়ালি SKU কোড লিখুন...' : 'Or enter SKU manually...'}
                className="flex-1 px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#2563EB]"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white font-bold text-xs cursor-pointer"
              >
                {isBn ? 'যোগ' : 'Add'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Super Edit Modal */}
      {editingTx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop animate-in fade-in duration-200"
          onClick={() => setEditingTx(null)}
        >
          <div
            className="w-full max-w-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? `সুপার এডিট: পিওএস বিল (${editingTx.id})` : `Super Edit: POS Bill (${editingTx.id})`}</span>
              </h3>
              <button onClick={() => setEditingTx(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSuperEditSave} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'কাস্টমার নাম' : 'Customer Name'}</label>
                  <input
                    value={editingTx.customerName || ''}
                    onChange={(e) => setEditingTx({ ...editingTx, customerName: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ফোন নম্বর' : 'Phone Number'}</label>
                  <input
                    value={editingTx.customerPhone || ''}
                    onChange={(e) => setEditingTx({ ...editingTx, customerPhone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'বিলিং ঠিকানা' : 'Billing Address'}</label>
                <input
                  value={editingTx.customerAddress || ''}
                  onChange={(e) => setEditingTx({ ...editingTx, customerAddress: e.target.value })}
                  placeholder={isBn ? 'কাস্টমারের বিলিং ঠিকানা...' : 'Customer billing address...'}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'সাবটোটাল (৳)' : 'Subtotal (৳)'}</label>
                  <input
                    type="number"
                    value={editingTx.subtotal}
                    onChange={(e) => {
                      const st = Number(e.target.value);
                      const tot = Math.max(0, st - (editingTx.discount || 0));
                      setEditingTx({ ...editingTx, subtotal: st, total: tot });
                    }}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'ডিসকাউন্ট (৳)' : 'Discount (৳)'}</label>
                  <input
                    type="number"
                    value={editingTx.discount}
                    onChange={(e) => {
                      const disc = Number(e.target.value);
                      const tot = Math.max(0, (editingTx.subtotal || 0) - disc);
                      setEditingTx({ ...editingTx, discount: disc, total: tot });
                    }}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'চূড়ান্ত বিল (৳)' : 'Final Total (৳)'}</label>
                  <input
                    type="number"
                    value={editingTx.total}
                    onChange={(e) => setEditingTx({ ...editingTx, total: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'পেমেন্ট মেথড' : 'Payment Method'}</label>
                <select
                  value={editingTx.paymentType}
                  onChange={(e) => setEditingTx({ ...editingTx, paymentType: e.target.value as any })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash / Nagad">bKash / Nagad</option>
                  <option value="Card">Bank Card</option>
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1">{isBn ? 'নোট বা কারণ' : 'Adjustment Reason / Note'}</label>
                <textarea
                  rows={2}
                  value={editingTx.notes || ''}
                  onChange={(e) => setEditingTx({ ...editingTx, notes: e.target.value })}
                  placeholder={isBn ? 'সুপার এডিটের কারণ লিখুন...' : 'Enter super edit reason...'}
                  className="w-full p-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingTx(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white font-bold cursor-pointer"
                >
                  {isBn ? 'পরিবর্তন সেভ করুন' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Compact Size Picker Modal (§15.1) */}
      {sizePickerProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 alvina-modal-backdrop"
          onClick={() => setSizePickerProduct(null)}
        >
          <div
            className="w-full max-w-sm bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 shadow-2xl space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                {sizePickerProduct.image && (
                  <img
                    src={sizePickerProduct.image}
                    alt={sizePickerProduct.name}
                    className="w-12 h-12 rounded-xl object-cover border border-[var(--admin-border)]"
                  />
                )}
                <div>
                  <h4 className="font-bold text-sm text-[var(--admin-text)]">{sizePickerProduct.name}</h4>
                  <div className="font-mono text-[#2563EB]">
                    {sizePickerProduct.sku} · ৳{(sizePickerProduct.offer > 0 ? sizePickerProduct.offer : sizePickerProduct.price).toLocaleString()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSizePickerProduct(null)}
                className="p-1 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[var(--admin-text-muted)] font-semibold mb-2">
                {isSkincareProduct(sizePickerProduct)
                  ? isBn ? 'ভলিউম / অপশন নির্বাচন করুন' : 'Select Volume / Option'
                  : isBn ? 'সাইজ নির্বাচন করুন' : 'Select Size'}
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(sizePickerProduct.sizes && sizePickerProduct.sizes.length > 0
                  ? sizePickerProduct.sizes
                  : isSkincareProduct(sizePickerProduct)
                  ? [sizePickerProduct.volume || 'Standard']
                  : ['36', '38', '40', '42', '44', '46', 'Unstitched']
                ).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSizePickerSelectedSize(sz)}
                    className={`py-2 rounded-xl font-mono font-bold border cursor-pointer ${
                      sizePickerSelectedSize === sz
                        ? 'bg-[#0F2342] border-[#2563EB] text-white'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setSizePickerProduct(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCart(sizePickerProduct, sizePickerSelectedSize);
                  notifyLocal(`${sizePickerProduct.name} (${sizePickerSelectedSize}) added`, 'info');
                  setSizePickerProduct(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white font-bold cursor-pointer"
              >
                {isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
