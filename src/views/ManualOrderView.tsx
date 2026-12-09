/**
 * ALVINA ADVANCED ORDER CREATION & POS SYSTEM
 * Unified, enterprise-grade 3-Mode Order Creation Experience:
 * Mode 1: MANUAL ORDER (Social / Phone / Inbound sales)
 * Mode 2: WEBSITE ORDER (Online storefront orders import, sync, review & fast processing)
 * Mode 3: SHOWROOM POS (High-speed counter checkout, barcode scanner, thermal printing, split cash/MFS)
 *
 * Fully integrated with Alvina Products, Inventory stock reservations, Customer CRM & Fraud checks,
 * Couriers (Steadfast, Pathao, RedX, etc.), Discount rules (Fixed, %, Coupons, 5% Referral),
 * and thermal receipt (58mm/80mm) & A4 invoice generation.
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { toastManager } from '../services/notifications/toastManager';
import {
  Order,
  Product,
  OrderItem,
  CourierService,
  SystemConfig,
  DeliveryMethod,
  PaymentMethod,
  OrderSource,
  DeliveryArea,
  OrderStatus,
  CrmCustomer,
  StaffMember,
  STANDARD_SIZES,
  MAX_SIZES,
  ALL_SIZES,
  isPlusSize,
  PLUS_SIZE_SURCHARGE,
  Language,
  PersonalDeliveryMan,
} from '../types';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Search,
  Save,
  RotateCcw,
  Package,
  AlertTriangle,
  Globe,
  Receipt,
  User,
  Phone,
  Printer,
  DollarSign,
  Maximize2,
  Minimize2,
  Tag,
  CalendarClock,
  Share2,
  UserCheck,
  Upload,
  MapPin,
  CheckCircle2,
  X,
  Link2,
  Paperclip,
  StickyNote,
} from 'lucide-react';
import { normalizeBdPhone } from '../utils/fraudChecker';
import { BD_COURIER_LOCATIONS, getCourierLocationCapability } from '../utils/bdLocations';
import { normalizeOrderStatus } from '../services/workflow';
import { sounds } from '../utils/soundEffects';
import { InvoiceModal, PrintFormat } from '../components/InvoiceModal';
import { CustomerProfileDrawer } from '../components/CustomerProfileDrawer';

export type OrderCreationMode = 'manual' | 'website' | 'pos';

interface ManualOrderViewProps {
  products: Product[];
  couriers: CourierService[];
  config: SystemConfig;
  initialOrderToEdit: Order | null;
  onSaveOrder: (order: Order) => void;
  onCancel: () => void;
  existingOrders?: Order[];
  customers?: CrmCustomer[];
  staff?: StaffMember[];
  deliveryMen?: PersonalDeliveryMan[];
  onSaveDeliveryMen?: (next: PersonalDeliveryMan[]) => void;
  customOrderSources?: string[];
  onAddOrderSource?: (source: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
  onToggleLanguage?: () => void;
  initialMode?: OrderCreationMode;
}

export const ManualOrderView: React.FC<ManualOrderViewProps> = ({
  products,
  couriers,
  config,
  initialOrderToEdit,
  onSaveOrder,
  onCancel,
  existingOrders = [],
  customers = [],
  staff = [],
  deliveryMen = [],
  onSaveDeliveryMen,
  customOrderSources = [],
  onAddOrderSource,
  onNotify,
  lang = 'en',
  initialMode,
}) => {
  const isBn = lang === 'bn';
  const isEditing = Boolean(initialOrderToEdit);

  // Determine initial mode
  const determineInitialMode = (): OrderCreationMode => {
    if (initialMode) return initialMode;
    if (initialOrderToEdit?.source === 'Website') return 'website';
    if (initialOrderToEdit?.source === 'Showroom POS') return 'pos';
    return 'manual';
  };

  const [activeMode, setActiveMode] = useState<OrderCreationMode>(determineInitialMode());
  const [isFullscreen, setIsFullscreen] = useState(false);
  const showOrderNotice = (message: string, type: 'error' | 'info' = 'error') => {
    toastManager.show(type, message);
  };

  // Customer Form State
  const [customerName, setCustomerName] = useState(initialOrderToEdit?.customer || '');
  const [customerPhone, setCustomerPhone] = useState(initialOrderToEdit?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(initialOrderToEdit?.email || '');
  const [customerAddress, setCustomerAddress] = useState(initialOrderToEdit?.address || '');
  const [customerCity, setCustomerCity] = useState(initialOrderToEdit?.area === 'dhaka' ? 'Dhaka' : 'Outside Dhaka');
  const [shippingNote, setShippingNote] = useState(initialOrderToEdit?.shippingNote || '');
  const [customerType, setCustomerType] = useState<'Regular' | 'VIP'>('Regular');
  const [assignedStaff, setAssignedStaff] = useState<string>(initialOrderToEdit?.enteredBy || staff[0]?.name || 'Admin');

  // Structured Courier Location Fields & Manual Edit Guard for AutoFill
  const [selectedDistrict, setSelectedDistrict] = useState<string>(
    initialOrderToEdit?.area === 'dhaka' ? 'Dhaka' : ''
  );
  const [selectedThana, setSelectedThana] = useState<string>('');
  const [selectedCourierArea, setSelectedCourierArea] = useState<string>(
    initialOrderToEdit?.customArea || ''
  );
  const [editedFields, setEditedFields] = useState<{
    name?: boolean;
    address?: boolean;
    district?: boolean;
    thana?: boolean;
    area?: boolean;
  }>({});
  const [pendingOverwriteConfirm, setPendingOverwriteConfirm] = useState(false);

  // Customer Autocomplete & History state
  const [phoneSearchQuery, setPhoneSearchQuery] = useState('');
  const [matchingCustomers, setMatchingCustomers] = useState<CrmCustomer[]>([]);
  const [selectedCustomerHistory, setSelectedCustomerHistory] = useState<Order[]>([]);
  const [isCustomerDrawerOpen, setIsCustomerDrawerOpen] = useState(false);

  // Only dashboard-connected active couriers (with API credentials configured)
  const connectedCouriers = couriers.filter(
    (c) => c.status === 'Active' && Boolean(c.apiKey || c.token || c.clientId)
  );
  const availableCourierNames = Array.from(
    new Set([
      ...connectedCouriers.map((c) => c.name),
      ...couriers.filter((c) => c.status === 'Active').map((c) => c.name),
      'Showroom Pickup',
      'Manual Delivery',
    ])
  ).filter(Boolean);

  // Delivery & Courier State
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>(
    initialOrderToEdit?.deliveryMethod || 'Courier'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(
    initialOrderToEdit?.paymentMethod && initialOrderToEdit.paymentMethod !== 'Cash on Delivery'
      ? initialOrderToEdit.paymentMethod
      : 'Paid'
  );
  const [orderSource, setOrderSource] = useState<OrderSource>(
    initialOrderToEdit?.source || 'Manual'
  );
  const [deliveryArea, setDeliveryArea] = useState<DeliveryArea>(
    initialOrderToEdit?.area || 'dhaka'
  );
  const [dressSize, setDressSize] = useState(initialOrderToEdit?.dressSize || '');
  const [customArea, setCustomArea] = useState(initialOrderToEdit?.customArea || '');
  const [courierService, setCourierService] = useState(
    initialOrderToEdit?.courierService || 'Manual Delivery'
  );
  const [orderStatus, setOrderStatus] = useState<OrderStatus>(
    initialOrderToEdit?.status || 'Pending'
  );
  const [orderCreationOption, setOrderCreationOption] = useState<'manual' | 'preorder'>(
    initialOrderToEdit?.status === 'Preorder' || initialOrderToEdit?.orderType === 'preorder'
      ? 'preorder'
      : 'manual'
  );
  const [preorderBookingDate, setPreorderBookingDate] = useState<string>(
    initialOrderToEdit?.preorderBookingDate ||
      initialOrderToEdit?.expectedDeliveryDate ||
      new Date().toISOString().slice(0, 10)
  );
  const [orderNote, setOrderNote] = useState(initialOrderToEdit?.note || '');
  const [orderTagInput, setOrderTagInput] = useState((initialOrderToEdit?.tags || []).join(', '));
  const [referenceLink, setReferenceLink] = useState(initialOrderToEdit?.referenceLink || '');
  const [attachmentName, setAttachmentName] = useState(initialOrderToEdit?.attachmentName || '');
  const [attachmentData, setAttachmentData] = useState(initialOrderToEdit?.attachmentData || '');
  const [showTagBox, setShowTagBox] = useState(false);
  const [showRefLinkBox, setShowRefLinkBox] = useState(false);
  const [showNoteBox, setShowNoteBox] = useState(false);
  const [showAttachmentBox, setShowAttachmentBox] = useState(false);

  // Single Transaction ID input
  const [trxId, setTrxId] = useState<string>(initialOrderToEdit?.paymentDetails?.trxId || '');

  // Cart & Inventory State
  const [cart, setCart] = useState<OrderItem[]>(
    initialOrderToEdit?.items ? [...initialOrderToEdit.items] : []
  );

  // Financials State
  const [deliveryCharge, setDeliveryCharge] = useState<number>(
    initialOrderToEdit?.charge !== undefined
      ? initialOrderToEdit.charge
      : activeMode === 'pos'
      ? 0
      : deliveryArea === 'dhaka'
      ? config.dhakaFee
      : config.outsideFee
  );
  const [manualDiscount, setManualDiscount] = useState<number>(initialOrderToEdit?.discount || 0);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCouponDiscount, setAppliedCouponDiscount] = useState(0);
  const [couponSuccessMsg, setCouponSuccessMsg] = useState('');
  const [referralDiscount, setReferralDiscount] = useState(0);
  const [advance, setAdvance] = useState<number>(initialOrderToEdit?.advance || 0);

  // POS & Upload specifics
  const [cashReceived, setCashReceived] = useState<number | ''>('');
  const [selectedDeliveryManId, setSelectedDeliveryManId] = useState<string>(
    initialOrderToEdit?.deliveryManId || ''
  );
  const [isAddSourceOpen, setIsAddSourceOpen] = useState(false);
  const [newSourceInput, setNewSourceInput] = useState('');
  const [isAddDeliveryManOpen, setIsAddDeliveryManOpen] = useState(false);
  const [dmName, setDmName] = useState('');
  const [dmPhone, setDmPhone] = useState('');
  const [dmZone, setDmZone] = useState('');
  const uploadOrderInputRef = useRef<HTMLInputElement | null>(null);

  // Catalog Browser Filter
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategory, setCatalogCategory] = useState<string>('All');
  const [catalogSizeFilter, setCatalogSizeFilter] = useState<string>('All');

  // Custom Product modal/inputs
  const [customProdName, setCustomProdName] = useState('');
  const [customProdPrice, setCustomProdPrice] = useState<number | ''>('');
  const [customProdQty, setCustomProdQty] = useState<number>(1);
  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);

  // Invoice Print Preview
  const [invoiceToPrint, setInvoiceToPrint] = useState<Order | null>(null);
  const [printFormat, setPrintFormat] = useState<PrintFormat>('sticker80mm');

  // Website Orders awaiting approval (exclude general Pending orders)
  const websiteOrders = existingOrders.filter(
    (o) =>
      !o.deletedAt &&
      o.source === 'Website' &&
      normalizeOrderStatus(o.status) !== 'Pending' &&
      !['Shipped', 'Delivered', 'Cancelled', 'Returned'].includes(normalizeOrderStatus(o.status)) &&
      o.paymentApprovalStatus !== 'Approved'
  );
  const [selectedWebsiteOrderId, setSelectedWebsiteOrderId] = useState<number | null>(null);

  // Close custom modal on Escape
  useEffect(() => {
    if (!isCustomModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsCustomModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCustomModalOpen]);

  // Initialize or reset based on mode changes
  useEffect(() => {
    if (activeMode === 'website') {
      setOrderSource('Website');
      setDeliveryMethod('Courier');
      if (orderStatus === 'Delivered') setOrderStatus('Pending');
    } else if (!initialOrderToEdit) {
      setOrderSource('Manual');
      setDeliveryMethod('Courier');
    }
  }, [activeMode]);

  const handleToggleOrderType = (isPreorder: boolean) => {
    if (isPreorder) {
      setOrderCreationOption('preorder');
      setOrderStatus('Preorder');
      setPreorderBookingDate((prev) => prev || new Date().toISOString().slice(0, 10));
    } else {
      setOrderCreationOption('manual');
      if (orderStatus === 'Preorder') setOrderStatus(activeMode === 'pos' ? 'Delivered' : 'Pending');
    }
  };

  // Handle phone search and autocompletion
  const handlePhoneChange = (val: string) => {
    setCustomerPhone(val);
    setPendingOverwriteConfirm(false);
    const clean = normalizeBdPhone(val);

    if (clean.length >= 4) {
      const matched = customers.filter((c) =>
        normalizeBdPhone(c.phone).includes(clean) || c.name.toLowerCase().includes(val.toLowerCase())
      );
      setMatchingCustomers(matched);

      // Search historical orders for this phone
      const history = existingOrders.filter((o) => !o.deletedAt && normalizeBdPhone(o.phone).includes(clean));
      setSelectedCustomerHistory(history);
    } else {
      setMatchingCustomers([]);
      setSelectedCustomerHistory([]);
    }
  };

  const applyVerifiedCustomerAutoFill = (c?: CrmCustomer, forceOverwrite = false) => {
    const matchedCrm = c || matchingCustomers[0];
    const latestOrder = selectedCustomerHistory[0];
    if (!matchedCrm && !latestOrder) return;

    const hasEditedConflict =
      !forceOverwrite &&
      ((editedFields.name && customerName.trim() !== '') ||
        (editedFields.address && customerAddress.trim() !== '') ||
        (editedFields.district && selectedDistrict !== '') ||
        (editedFields.thana && selectedThana !== '') ||
        (editedFields.area && selectedCourierArea !== ''));

    if (hasEditedConflict) {
      setPendingOverwriteConfirm(true);
      return;
    }

    const nextName = matchedCrm?.name || latestOrder?.customer || '';
    const nextPhone = matchedCrm?.phone || latestOrder?.phone || customerPhone;
    const nextEmail = matchedCrm?.email || latestOrder?.email || '';
    const nextAddress = matchedCrm?.address || latestOrder?.address || '';
    const nextArea = latestOrder?.area || deliveryArea;
    const matchedLocation = BD_COURIER_LOCATIONS.find((loc) =>
      nextAddress.toLowerCase().includes(loc.district.toLowerCase())
    );
    const matchedThana = matchedLocation?.thanas.find((t) =>
      nextAddress.toLowerCase().includes(t.name.toLowerCase())
    );
    const matchedArea = matchedThana?.areas.find((a) =>
      nextAddress.toLowerCase().includes(a.toLowerCase())
    );

    if (nextName) setCustomerName(nextName);
    if (nextPhone) setCustomerPhone(nextPhone);
    if (nextEmail) setCustomerEmail(nextEmail);
    if (nextAddress) setCustomerAddress(nextAddress);
    if (nextArea) handleAreaChange(nextArea);
    if (matchedLocation) setSelectedDistrict(matchedLocation.district);
    if (matchedThana) setSelectedThana(matchedThana.name);
    if (matchedArea || latestOrder?.customArea) {
      setSelectedCourierArea(matchedArea || latestOrder?.customArea || '');
    }
    setPendingOverwriteConfirm(false);
    setEditedFields({});
    setMatchingCustomers([]);
    sounds.playBeep();
    onNotify?.('success', isBn ? 'গ্রাহকের তথ্য অটো-ফিল করা হয়েছে।' : 'Verified customer address & profile autofilled.');
  };

  const handleSelectCustomer = (c: CrmCustomer) => {
    applyVerifiedCustomerAutoFill(c, false);
  };

  // Load an existing pending Order into form for review/approval
  const handleSelectWebsiteOrder = (wo: Order) => {
    setSelectedWebsiteOrderId(wo.id);
    setCustomerName(wo.customer || '');
    setCustomerPhone(wo.phone || '');
    setCustomerEmail(wo.email || '');
    setCustomerAddress(wo.address || '');
    setShippingNote(wo.shippingNote || '');
    setDeliveryMethod(wo.deliveryMethod || 'Courier');
    setPaymentMethod(wo.paymentMethod && wo.paymentMethod !== 'Cash on Delivery' ? wo.paymentMethod : 'Paid');
    setDeliveryArea(wo.area || 'dhaka');
    setDressSize(wo.dressSize || '');
    setOrderStatus(wo.status || 'Processing');
    if (wo.orderType === 'preorder' || wo.status === 'Preorder') {
      setOrderCreationOption('preorder');
      setPreorderBookingDate(
        wo.preorderBookingDate || wo.expectedDeliveryDate || new Date().toISOString().slice(0, 10)
      );
    }
    setCart(wo.items ? [...wo.items] : []);
    setDeliveryCharge(wo.charge !== undefined ? wo.charge : config.dhakaFee);
    setManualDiscount(wo.discount || 0);
    setAdvance(wo.advance || 0);
    setTrxId(wo.paymentDetails?.trxId || '');
    sounds.playBeep();
  };

  const handleApproveExistingOrder = (wo: Order) => {
    const approvedOrder: Order = {
      ...wo,
      status: 'Processing',
      paymentApprovalStatus: 'Approved',
      enteredBy: assignedStaff || wo.enteredBy || 'Admin',
      updatedAt: new Date().toISOString(),
    };
    sounds.playCashRegister();
    onSaveOrder(approvedOrder);
    onNotify?.('success', `Order #${wo.orderNumber || wo.id} approved and moved to Processing.`);
  };

  const handleSaveNewSource = () => {
    const clean = newSourceInput.trim();
    if (!clean) return;
    if (onAddOrderSource) {
      onAddOrderSource(clean);
    }
    setOrderSource(clean as OrderSource);
    setNewSourceInput('');
    setIsAddSourceOpen(false);
    sounds.playBeep();
    onNotify?.('success', isBn ? `অর্ডার সোর্স "${clean}" যোগ করা হয়েছে।` : `Order source "${clean}" added.`);
  };

  const handleAddDeliveryMan = () => {
    if (!dmName.trim() || !dmPhone.trim()) {
      showOrderNotice(isBn ? 'ডেলিভারি ম্যানের নাম ও ফোন দিন।' : 'Enter delivery man name and phone.');
      return;
    }
    const newMan: PersonalDeliveryMan = {
      id: `dm-${Date.now()}`,
      name: dmName.trim(),
      phone: dmPhone.trim(),
      zone: dmZone.trim() || 'Dhaka',
      status: 'Active',
      createdAt: new Date().toISOString(),
    };
    const nextList = [newMan, ...deliveryMen];
    onSaveDeliveryMen?.(nextList);
    setSelectedDeliveryManId(newMan.id);
    setCourierService(`Personal: ${newMan.name}`);
    setDmName('');
    setDmPhone('');
    setDmZone('');
    setIsAddDeliveryManOpen(false);
    sounds.playBeep();
    onNotify?.('success', isBn ? 'পার্সোনাল ডেলিভারি ম্যান যোগ হয়েছে।' : 'Personal delivery man added.');
  };

  // Cart Operations
  const addToCart = (product: Product, sizeOverride?: string) => {
    if (product.stock <= 0 && orderCreationOption !== 'preorder') {
      handleToggleOrderType(true);
      showOrderNotice(
        isBn
          ? `"${product.name}" স্টক ০ থাকায় অর্ডারটি স্বয়ংক্রিয়ভাবে Preorder মোডে সেট করা হয়েছে।`
          : `"${product.name}" has 0 stock — order automatically switched to Preorder mode.`,
        'info'
      );
    }
    sounds.playBeep();
    const sizeToUse = sizeOverride || dressSize || (product.selectedSizes?.[0] || '38');
    const isPlus = isPlusSize(sizeToUse);
    const basePrice = product.offer > 0 ? product.offer : product.price;
    const finalPrice = basePrice + (isPlus ? PLUS_SIZE_SURCHARGE : 0);

    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === sizeToUse);
      if (idx >= 0) {
        return prev.map((item, i) => (i === idx ? { ...item, qty: item.qty + 1 } : item));
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          price: finalPrice,
          qty: 1,
          size: sizeToUse,
          image: product.image,
        },
      ];
    });
  };

  const updateCartQty = (index: number, delta: number) => {
    setCart((prev) => {
      const it = prev[index];
      const nextQty = it.qty + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      return prev.map((item, i) => (i === index ? { ...item, qty: nextQty } : item));
    });
  };

  // Isolated line-item unit price adjustment (updates ONLY cart & order.items, never catalog products)
  const updateCartPrice = (index: number, nextPrice: number) => {
    setCart((prev) =>
      prev.map((item, i) => (i === index ? { ...item, price: Math.max(0, Math.round(nextPrice)) } : item))
    );
  };

  const removeCartItem = (index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  };

  const handleAddCustomProduct = () => {
    if (!customProdName.trim() || customProdPrice === '' || Number(customProdPrice) < 0) {
      showOrderNotice(isBn ? 'সঠিক কাস্টম প্রোডাক্ট নাম ও মূল্য লিখুন।' : 'Enter a valid custom product name and price.');
      return;
    }
    sounds.playBeep();
    setCart((prev) => [
      ...prev,
      {
        productId: null,
        name: customProdName.trim(),
        price: Number(customProdPrice),
        qty: Math.max(1, customProdQty),
        size: dressSize || 'Custom',
      },
    ]);
    setCustomProdName('');
    setCustomProdPrice('');
    setCustomProdQty(1);
    setIsCustomModalOpen(false);
  };

  // Coupon Application
  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    const code = couponCode.trim().toUpperCase();
    if (code === 'ALVINA5' || code === 'SAVE5') {
      const disc = Math.round(subtotal * 0.05);
      setAppliedCouponDiscount(disc);
      setCouponSuccessMsg(
        isBn
          ? `কুপন প্রয়োগ সফল! ৫% ছাড় যুক্ত হয়েছে (-৳${disc})`
          : `Coupon applied! 5% discount added (-৳${disc})`
      );
    } else if (code === 'EID100') {
      setAppliedCouponDiscount(100);
      setCouponSuccessMsg(
        isBn ? 'ঈদ ১০০ টাকা ছাড় ভাউচার যুক্ত হয়েছে (-৳১০০)' : 'EID100 voucher applied (-৳100)'
      );
    } else {
      showOrderNotice(isBn ? 'এই কুপন কোডটি অবৈধ বা মেয়াদোত্তীর্ণ।' : 'Coupon code is invalid or expired.');
      setAppliedCouponDiscount(0);
      setCouponSuccessMsg('');
    }
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const totalDiscount = manualDiscount + appliedCouponDiscount + referralDiscount;
  const grandTotal = Math.max(0, subtotal - totalDiscount + deliveryCharge);
  const due = Math.max(0, grandTotal - advance);
  const calculatedChange = cashReceived !== '' && Number(cashReceived) >= grandTotal
    ? Number(cashReceived) - grandTotal
    : 0;

  // Delivery charge calculation
  const handleAreaChange = (newArea: DeliveryArea) => {
    setDeliveryArea(newArea);
    if (activeMode === 'pos') {
      setDeliveryCharge(0);
      return;
    }
    if (newArea === 'dhaka') {
      setDeliveryCharge(config.dhakaFee);
      setCustomerCity('Dhaka');
    } else if (newArea === 'outside') {
      setDeliveryCharge(config.outsideFee);
      setCustomerCity('Outside Dhaka');
    } else if (newArea === 'sub_dhaka') {
      setDeliveryCharge(config.subDhakaFee || 100);
      setCustomerCity('Sub Dhaka');
    }
  };

  // Live Customer Performance & Delivery Success Rate Calculation (§14.1)
  // Formula: Delivered / (Delivered + Failed Delivery + Returned + Cancelled Delivery) * 100
  const matchedCustomerProfile = useMemo(() => {
    const clean = normalizeBdPhone(customerPhone);
    if (clean.length < 4 && matchingCustomers.length === 0 && selectedCustomerHistory.length === 0) {
      return null;
    }
    const matchedCrm = matchingCustomers[0] || customers.find((c) => clean.length >= 6 && normalizeBdPhone(c.phone) === clean);
    const history =
      selectedCustomerHistory.length > 0
        ? selectedCustomerHistory
        : clean.length >= 6
        ? existingOrders.filter((o) => !o.deletedAt && normalizeBdPhone(o.phone) === clean)
        : [];

    if (!matchedCrm && history.length === 0) return null;

    const totalOrders = history.length || matchedCrm?.totalOrders || 0;
    const deliveredOrders = history.filter((o) => normalizeOrderStatus(o.status) === 'Delivered').length;
    const failedDeliveries = history.filter((o) => normalizeOrderStatus(o.status) === 'Lost').length;
    const returnedOrders = history.filter((o) => normalizeOrderStatus(o.status) === 'Returned').length;
    const cancelledOrders = history.filter((o) => normalizeOrderStatus(o.status) === 'Cancelled').length;
    const eligibleCompleted = deliveredOrders + failedDeliveries + returnedOrders + cancelledOrders;
    const deliveryRate = eligibleCompleted > 0 ? Math.round((deliveredOrders / eligibleCompleted) * 100) : null;
    const totalPurchaseValue = history.reduce((sum, o) => sum + Number(o.total || 0), 0) || matchedCrm?.totalSpent || 0;
    const previousAddresses = Array.from(
      new Set([matchedCrm?.address, ...history.map((o) => o.address)].filter(Boolean) as string[])
    );

    let classification: 'New Customer' | 'Good Customer' | 'Regular Customer' | 'Risk Review Required' = 'Regular Customer';
    if (matchedCrm?.isBlacklisted || (deliveryRate !== null && deliveryRate < 60) || failedDeliveries + cancelledOrders >= 2) {
      classification = 'Risk Review Required';
    } else if (totalOrders === 0) {
      classification = 'New Customer';
    } else if (deliveryRate !== null && deliveryRate >= 90 && deliveredOrders >= 2) {
      classification = 'Good Customer';
    }

    return {
      customerId: matchedCrm?.id ? `CUS-${matchedCrm.id}` : `CUS-${(clean || 'NEW').slice(-6)}`,
      name: matchedCrm?.name || history[0]?.customer || customerName || 'Customer',
      phone: matchedCrm?.phone || history[0]?.phone || customerPhone,
      previousAddresses,
      totalOrders,
      deliveredOrders,
      failedDeliveries,
      returnedOrders,
      cancelledOrders,
      totalPurchaseValue,
      eligibleCompleted,
      deliveryRate,
      classification,
      crm: matchedCrm,
    };
  }, [customerPhone, matchingCustomers, selectedCustomerHistory, customers, existingOrders, customerName]);

  const isSelectedCourierConnected = useMemo(
    () =>
      !selectedDeliveryManId &&
      connectedCouriers.some(
        (c) => c.name.trim().toLowerCase() === (courierService || '').trim().toLowerCase()
      ),
    [selectedDeliveryManId, connectedCouriers, courierService]
  );

  const courierLocationCapability = useMemo(
    () => getCourierLocationCapability(courierService),
    [courierService]
  );

  const autoFillCourierLocationFromAddress = (addressText: string) => {
    const combinedAddr = [
      addressText,
      matchedCustomerProfile?.previousAddresses?.[0],
      selectedCustomerHistory[0]?.address,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    let matchedLoc = BD_COURIER_LOCATIONS.find((loc) =>
      combinedAddr.includes(loc.district.toLowerCase())
    );
    let matchedThana = matchedLoc?.thanas.find((t) =>
      combinedAddr.includes(t.name.toLowerCase())
    );
    let matchedArea = matchedThana?.areas.find((a) =>
      combinedAddr.includes(a.toLowerCase())
    );

    if (!matchedLoc) {
      for (const loc of BD_COURIER_LOCATIONS) {
        const tFound = loc.thanas.find((t) => combinedAddr.includes(t.name.toLowerCase()));
        if (tFound) {
          matchedLoc = loc;
          matchedThana = tFound;
          matchedArea = tFound.areas.find((a) => combinedAddr.includes(a.toLowerCase()));
          break;
        }
        for (const t of loc.thanas) {
          const aFound = t.areas.find((a) => combinedAddr.includes(a.toLowerCase()));
          if (aFound) {
            matchedLoc = loc;
            matchedThana = t;
            matchedArea = aFound;
            break;
          }
        }
        if (matchedLoc) break;
      }
    }

    if (!matchedLoc && deliveryArea === 'dhaka') {
      matchedLoc = BD_COURIER_LOCATIONS[0];
    }

    if (matchedLoc) {
      setSelectedDistrict(matchedLoc.district);
      handleAreaChange(matchedLoc.deliveryZone);
      const nextThana = matchedThana || matchedLoc.thanas[0];
      if (nextThana) {
        setSelectedThana(nextThana.name);
        setSelectedCourierArea(matchedArea || nextThana.areas[0] || '');
      }
    }
  };

  useEffect(() => {
    if (isSelectedCourierConnected) {
      autoFillCourierLocationFromAddress(customerAddress);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSelectedCourierConnected, courierService, customerAddress]);

  const selectedDistrictNode = useMemo(
    () => BD_COURIER_LOCATIONS.find((loc) => loc.district === selectedDistrict) || null,
    [selectedDistrict]
  );

  const selectedThanaNode = useMemo(
    () => selectedDistrictNode?.thanas.find((t) => t.name === selectedThana) || null,
    [selectedDistrictNode, selectedThana]
  );

  // Reset
  const resetForm = () => {
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerAddress('');
    setSelectedDistrict('');
    setSelectedThana('');
    setSelectedCourierArea('');
    setEditedFields({});
    setPendingOverwriteConfirm(false);
    setShippingNote('');
    setCart([]);
    setManualDiscount(0);
    setAppliedCouponDiscount(0);
    setReferralDiscount(0);
    setAdvance(0);
    setCashReceived('');
    setOrderNote('');
    setOrderTagInput('');
    setReferenceLink('');
    setAttachmentName('');
    setAttachmentData('');
    setShowTagBox(false);
    setShowRefLinkBox(false);
    setShowNoteBox(false);
    setShowAttachmentBox(false);
    setTrxId('');
    setPreorderBookingDate(new Date().toISOString().slice(0, 10));
    setSelectedWebsiteOrderId(null);
  };

  // Upload Order Draft JSON/CSV parser (§16.4)
  const handleUploadOrderFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(raw);
        const rec = Array.isArray(parsed) ? parsed[0] : parsed;
        if (rec?.customer) setCustomerName(String(rec.customer));
        if (rec?.phone) handlePhoneChange(String(rec.phone));
        if (rec?.address) setCustomerAddress(String(rec.address));
        if (Array.isArray(rec?.items) && rec.items.length > 0) {
          setCart(rec.items);
        }
        onNotify?.('success', 'Order JSON imported into form.');
      } else {
        const lines = raw.split(/\r?\n/).filter((l) => l.trim());
        if (lines.length >= 2) {
          const cols = lines[1].split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
          if (cols[0]) setCustomerName(cols[0]);
          if (cols[1]) handlePhoneChange(cols[1]);
          if (cols[2]) setCustomerAddress(cols[2]);
          onNotify?.('success', 'Order CSV customer details imported into form.');
        }
      }
    } catch {
      showOrderNotice('Unable to parse uploaded order file. Use valid JSON or CSV.');
    } finally {
      e.target.value = '';
    }
  };

  // Submission
  const handleSubmitOrder = (
    statusOverride?: OrderStatus,
    openPrintAfter = false
  ) => {
    if (cart.length === 0) {
      showOrderNotice(isBn ? 'অনুগ্রহ করে অন্তত একটি প্রোডাক্ট কার্টে যোগ করুন।' : 'Please add at least one product to the cart.');
      return;
    }
    if (!customerName.trim() || !customerPhone.trim() || !customerAddress.trim()) {
      showOrderNotice(
        isBn
          ? 'কাস্টমার নাম, মোবাইল নম্বর এবং সম্পূর্ণ ডেলিভারি ঠিকানা আবশ্যক।'
          : 'Customer name, phone number, and complete delivery address are required.'
      );
      return;
    }

    const existingPending =
      activeMode === 'website' && selectedWebsiteOrderId
        ? existingOrders.find((o) => o.id === selectedWebsiteOrderId) || null
        : null;

    const finalStatus: OrderStatus =
      orderCreationOption === 'preorder'
        ? 'Preorder'
        : existingPending
        ? statusOverride || 'RTS'
        : statusOverride || orderStatus;
    const orderId = existingPending
      ? existingPending.id
      : isEditing && initialOrderToEdit
      ? initialOrderToEdit.id
      : Date.now();
    const finalInvoiceNo =
      existingPending?.invoiceNo ||
      initialOrderToEdit?.invoiceNo ||
      `ALV-${orderId.toString().slice(-6)}`;

    const cleanTrxId = trxId.trim();
    const builtPaymentDetails: Order['paymentDetails'] = cleanTrxId
      ? {
          provider:
            initialOrderToEdit?.paymentDetails?.provider ||
            (paymentMethod !== 'Cash on Delivery' ? paymentMethod : 'Advance'),
          trxId: cleanTrxId,
          last4: cleanTrxId.length <= 6 ? cleanTrxId : undefined,
        }
      : { provider: 'Advance' };

    const locationAreaLabel = isSelectedCourierConnected
      ? [selectedCourierArea, selectedThana, selectedDistrict].filter(Boolean).join(', ')
      : '';
    const parsedTags = orderTagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const newOrder: Order = {
      ...(existingPending || {}),
      id: orderId,
      orderNumber: existingPending?.orderNumber || finalInvoiceNo,
      invoiceNo: finalInvoiceNo,
      date: existingPending?.date || initialOrderToEdit?.date || new Date().toISOString(),
      customer: customerName.trim(),
      phone: customerPhone.trim(),
      email: customerEmail.trim() || undefined,
      address: customerAddress.trim(),
      shippingNote: shippingNote.trim() || undefined,
      deliveryMethod,
      paymentMethod,
      paymentDetails: builtPaymentDetails,
      source: existingPending?.source || orderSource,
      area: deliveryArea,
      dressSize: dressSize || undefined,
      customArea: locationAreaLabel || customArea || undefined,
      items: cart,
      subtotal,
      charge: deliveryCharge,
      discount: totalDiscount,
      advance,
      total: grandTotal,
      due,
      status: finalStatus,
      paymentApprovalStatus: existingPending ? 'Approved' : initialOrderToEdit?.paymentApprovalStatus,
      tags: parsedTags.length > 0 ? parsedTags : undefined,
      referenceLink: referenceLink.trim() || undefined,
      attachmentName: attachmentName || undefined,
      attachmentData: attachmentData || undefined,
      note: orderNote.trim() || undefined,
      courierService,
      deliveryManId: selectedDeliveryManId || undefined,
      deliveryManName:
        deliveryMen.find((d) => d.id === selectedDeliveryManId)?.name || undefined,
      orderType: orderCreationOption,
      preorderBookingDate:
        orderCreationOption === 'preorder'
          ? preorderBookingDate || new Date().toISOString().slice(0, 10)
          : undefined,
      expectedDeliveryDate:
        orderCreationOption === 'preorder'
          ? preorderBookingDate || new Date().toISOString().slice(0, 10)
          : undefined,
      enteredBy: assignedStaff,
    };

    sounds.playBeep();
    onSaveOrder(newOrder);

    if (openPrintAfter) {
      setPrintFormat('sticker80mm');
      setInvoiceToPrint(newOrder);
    }
  };

  const allOrderSources = Array.from(
    new Set(['Facebook', 'Website', 'Manual', 'Showroom POS', 'Instagram', 'WhatsApp', 'Phone', ...customOrderSources])
  );

  // Filter Catalog Browser
  const filteredCatalog = products.filter((p) => {
    const matchesSearch =
      !catalogSearch ||
      p.name.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.sku.toLowerCase().includes(catalogSearch.toLowerCase()) ||
      p.category.toLowerCase().includes(catalogSearch.toLowerCase());
    const matchesCategory = catalogCategory === 'All' || p.category === catalogCategory;
    const matchesSize = catalogSizeFilter === 'All' || p.selectedSizes?.includes(catalogSizeFilter);
    return matchesSearch && matchesCategory && matchesSize;
  });

  const categoriesList = ['All', ...Array.from(new Set(products.map((p) => p.category).filter(Boolean)))];

  return (
    <div className={`space-y-5 text-[var(--admin-text)] ${isFullscreen ? 'fixed inset-0 z-50 bg-[var(--admin-surface-alt)] overflow-y-auto p-6' : ''}`}>

      {/* 1. TOP HEADER & COMPACT MODE CONTROLS */}
      <div className="bg-[var(--admin-surface)] p-3.5 sm:p-4 rounded-2xl border border-[var(--admin-border)] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="w-2 h-2 rounded-full bg-[#0F2342] dark:bg-[#60A5FA]" />
            <span className="text-[10px] font-bold text-[var(--admin-soft-text)] uppercase tracking-wider">
              {isBn ? 'অর্ডার ক্রিয়েশন ও অনুমোদন' : 'Order Creation & Approval'}
            </span>
            {isEditing && (
              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#0F2342]/15 text-[#0F2342] dark:text-[#60A5FA] border border-[#0F2342]/30">
                Editing #{initialOrderToEdit?.id}
              </span>
            )}
          </div>
          <h1 className="text-lg sm:text-xl font-black text-[var(--admin-text)] tracking-tight">
            {activeMode === 'website'
              ? isBn ? 'ওয়েবসাইট অর্ডার অনুমোদন' : 'Approve Website Orders'
              : isBn ? 'নতুন ম্যানুয়াল অর্ডার তৈরি' : 'Create New Order'}
          </h1>
        </div>

        {/* ORDER MODE SELECTOR: Strictly 1. Manual Order | 2. Approve Order (No Approve button inside Manual Order) */}
        <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
          <button
            type="button"
            onClick={() => setActiveMode('manual')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              activeMode !== 'website'
                ? 'bg-[#0F2342] text-white keep-white shadow'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>{isBn ? '১. ম্যানুয়াল অর্ডার' : '1. Manual Order'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('website')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              activeMode === 'website'
                ? 'bg-[#0F2342] text-white keep-white shadow'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA]" />
            <span>{isBn ? '২. অর্ডার অনুমোদন' : '2. Approve Order'}</span>
            {websiteOrders.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-[#2563EB] text-white keep-white text-[9px] font-bold font-mono">
                {websiteOrders.length}
              </span>
            )}
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetForm}
            className="p-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors"
            title="Reset Form"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] transition-colors"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-300 hover:bg-rose-500/10 transition-colors"
          >
            {isBn ? 'ফিরে যান' : 'Cancel'}
          </button>
        </div>
      </div>

      {/* 2. MODE 2: APPROVE ORDER QUEUE (PENDING ORDERS REVIEW & 1-CLICK APPROVAL WITHOUT DUPLICATION) */}
      {activeMode === 'website' && (
        <div className="bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Globe className="w-4 h-4 text-[#2563EB] dark:text-[#60A5FA]" />
                <span>
                  {isBn
                    ? 'ওয়েবসাইট অর্ডার অনুমোদন কিউ'
                    : 'Website Orders Approval Queue'}
                </span>
              </span>
            </div>
            <span className="text-xs text-[var(--admin-info-text)] bg-[var(--admin-info-bg)] px-3 py-1 rounded-xl border border-[var(--admin-border)] font-semibold">
              {isBn ? `অনুমোদনের অপেক্ষায়: ${websiteOrders.length} টি` : `Awaiting Approval: ${websiteOrders.length}`}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-72 overflow-y-auto pr-1">
            {websiteOrders.length === 0 ? (
              <div className="col-span-full py-8 text-center text-xs text-[var(--admin-text-muted)]">
                No website orders awaiting approval.
              </div>
            ) : (
              websiteOrders.map((wo) => (
                <div
                  key={wo.id}
                  className={`p-3.5 rounded-xl border text-left transition-all space-y-2 ${
                    selectedWebsiteOrderId === wo.id
                      ? 'bg-[var(--admin-surface)] border-[#0F2342] dark:border-[#60A5FA] shadow-md'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[var(--admin-text)]">
                    <span className="font-mono">#{wo.orderNumber || wo.id} · {wo.customer}</span>
                    <span className="text-emerald-500 font-mono">৳{wo.total}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                    {wo.phone} · {wo.address}
                  </div>
                  <div className="text-[11px] text-[var(--admin-soft-text)] space-y-0.5">
                    <div className="truncate font-medium">
                      {wo.items.map((it) => `${it.name} (${it.size || 'Std'} ×${it.qty})`).join(', ')}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-[var(--admin-text-muted)] flex-wrap gap-1">
                      <span>Source: <strong className="text-[var(--admin-text)]">{wo.source}</strong></span>
                      <span>Payment: <strong className="text-[var(--admin-text)]">{wo.paymentMethod}</strong></span>
                      {(wo.preorderBookingDate || wo.expectedDeliveryDate) && (
                        <span className="font-mono font-semibold text-amber-600 dark:text-amber-400">
                          Pre-order: {wo.preorderBookingDate || wo.expectedDeliveryDate}
                        </span>
                      )}
                      <span className="font-semibold text-[var(--admin-info-text)]">{wo.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleSelectWebsiteOrder(wo)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] cursor-pointer"
                    >
                      Inspect / Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApproveExistingOrder(wo)}
                      className="flex-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white keep-white text-[11px] font-bold cursor-pointer flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve Order</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* 3. MAIN WORKSPACE: 2-COLUMN LAYOUT (LEFT: FORM & CART, RIGHT: CATALOG & POS BROWSER) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT COLUMN: CUSTOMER, CART, DELIVERY & PAYMENTS (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* SECTION A: SMART CUSTOMER INFORMATION */}
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-3xl border border-[var(--admin-border)] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <User className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                <span>{isBn ? '১. কাস্টমার তথ্য ও ডেলিভারি ঠিকানা' : '1. Customer & Delivery Information'}</span>
              </h3>
              {matchedCustomerProfile && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                      matchedCustomerProfile.classification === 'Good Customer'
                        ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                        : matchedCustomerProfile.classification === 'Risk Review Required'
                        ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                        : 'bg-[var(--admin-info-bg)] text-[var(--admin-info-text)] border-[var(--admin-border)]'
                    }`}
                  >
                    {matchedCustomerProfile.classification} ·{' '}
                    {matchedCustomerProfile.deliveryRate !== null
                      ? `${matchedCustomerProfile.deliveryRate}% Success (${matchedCustomerProfile.deliveredOrders}/${matchedCustomerProfile.eligibleCompleted})`
                      : 'No completed history yet'}
                  </span>
                </div>
              )}
            </div>

            {/* Order Type (Regular vs Preorder ONLY) & Order Source Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <label className="text-[11px] text-[var(--admin-text-muted)] font-semibold block mb-1.5 flex items-center gap-1.5">
                  <CalendarClock className="w-3.5 h-3.5 text-[#0F2342] dark:text-[#60A5FA]" />
                  <span>{isBn ? 'অর্ডারের ধরন' : 'Order Type'}</span>
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleOrderType(false)}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      orderCreationOption !== 'preorder'
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {isBn ? 'রেগুলার অর্ডার' : 'Regular'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleOrderType(true)}
                    className={`py-1.5 px-2.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      orderCreationOption === 'preorder'
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                    }`}
                  >
                    {isBn ? 'প্রি-অর্ডার' : 'Preorder'}
                  </button>
                </div>
                {orderCreationOption === 'preorder' && (
                  <div className="mt-2.5 pt-2.5 border-t border-[var(--admin-border)]">
                    <label className="text-[11px] font-semibold text-[var(--admin-text)] block mb-1">
                      {isBn ? 'প্রি-অর্ডার ডেলিভারি / বুকিং তারিখ' : 'Pre-Order Date'}
                    </label>
                    <input
                      type="date"
                      value={preorderBookingDate}
                      onChange={(e) => setPreorderBookingDate(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)] outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] text-[var(--admin-text-muted)] font-semibold flex items-center gap-1.5">
                    <Share2 className="w-3.5 h-3.5 text-[#0F2342] dark:text-[#60A5FA]" />
                    <span>{isBn ? 'অর্ডার সোর্স' : 'Order Source'}</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddSourceOpen((p) => !p)}
                    className="text-[10px] font-bold text-[#0F2342] dark:text-[#60A5FA] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>{isBn ? 'সোর্স যোগ করুন' : 'Add Source'}</span>
                  </button>
                </div>
                <select
                  value={orderSource}
                  onChange={(e) => setOrderSource(e.target.value as OrderSource)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB] cursor-pointer"
                >
                  {allOrderSources.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
                {isAddSourceOpen && (
                  <div className="mt-2 flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newSourceInput}
                      onChange={(e) => setNewSourceInput(e.target.value)}
                      placeholder={isBn ? 'নতুন সোর্স (যেমন: TikTok)' : 'New source (e.g. TikTok)'}
                      className="flex-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg px-2.5 py-1 text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                    <button
                      type="button"
                      onClick={handleSaveNewSource}
                      className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold cursor-pointer"
                    >
                      {isBn ? 'যোগ' : 'Add'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {/* Phone Input with Autocomplete */}
              <div className="relative">
                <label className="text-xs text-[var(--admin-text)] font-medium block mb-1">
                  {isBn ? 'মোবাইল নম্বর' : 'Mobile Number'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                  <input
                    type="text"
                    required={activeMode !== 'pos'}
                    value={customerPhone}
                    onChange={(e) => handlePhoneChange(e.target.value)}
                    placeholder="017XXXXXXXX"
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"
                  />
                </div>

                {matchingCustomers.length > 0 && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl shadow-2xl p-1 z-30 max-h-48 overflow-y-auto">
                    {matchingCustomers.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectCustomer(c)}
                        className="w-full text-left p-2 hover:bg-[var(--admin-soft-bg)] rounded-lg transition-colors flex items-center justify-between text-xs cursor-pointer"
                      >
                        <div>
                          <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">{c.phone}</div>
                        </div>
                        <span className={`text-[10px] font-semibold ${c.isBlacklisted ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {c.isBlacklisted ? 'Blacklisted' : c.fraudRiskScore || 'Verified'}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Name */}
              <div>
                <label className="text-xs text-[var(--admin-text)] font-medium block mb-1">
                  {isBn ? 'কাস্টমারের নাম' : 'Customer Name'} <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required={activeMode !== 'pos'}
                  value={customerName}
                  onChange={(e) => {
                    setCustomerName(e.target.value);
                    setEditedFields((p) => ({ ...p, name: true }));
                  }}
                  placeholder={isBn ? 'গ্রাহকের সম্পূর্ণ নাম' : 'Full customer name'}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Matched Customer History & AutoFill Panel (§14.1 & §14.2) */}
              {matchedCustomerProfile && (
                <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[#0F2342]/30 dark:border-[#60A5FA]/30 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                        <span>{matchedCustomerProfile.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                          {matchedCustomerProfile.customerId}
                        </span>
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                        {matchedCustomerProfile.phone} · Total Spent: ৳{matchedCustomerProfile.totalPurchaseValue.toLocaleString()}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {!pendingOverwriteConfirm ? (
                        <button
                          type="button"
                          onClick={() => applyVerifiedCustomerAutoFill(matchedCustomerProfile.crm, false)}
                          className="px-3 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold text-[11px] cursor-pointer"
                        >
                          AutoFill Customer Info
                        </button>
                      ) : (
                        <div className="flex items-center gap-1.5 bg-[var(--admin-warning-bg)] border border-[var(--admin-warning-border)] px-2.5 py-1 rounded-xl">
                          <span className="text-[10px] font-semibold text-[var(--admin-warning-text)]">
                            Overwrite edited fields?
                          </span>
                          <button
                            type="button"
                            onClick={() => applyVerifiedCustomerAutoFill(matchedCustomerProfile.crm, true)}
                            className="px-2 py-0.5 rounded bg-[#0F2342] text-white keep-white text-[10px] font-bold cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingOverwriteConfirm(false)}
                            className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] text-[10px] cursor-pointer"
                          >
                            Keep Mine
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-[11px]">
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Total</div>
                      <div className="font-mono font-bold text-[var(--admin-text)]">{matchedCustomerProfile.totalOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Delivered</div>
                      <div className="font-mono font-bold text-emerald-500">{matchedCustomerProfile.deliveredOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Failed</div>
                      <div className="font-mono font-bold text-rose-500">{matchedCustomerProfile.failedDeliveries}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Returned</div>
                      <div className="font-mono font-bold text-amber-500">{matchedCustomerProfile.returnedOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Cancelled</div>
                      <div className="font-mono font-bold text-rose-500">{matchedCustomerProfile.cancelledOrders}</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      <div className="text-[var(--admin-text-muted)]">Success Rate</div>
                      <div className="font-mono font-bold text-[#0F2342] dark:text-[#60A5FA]">
                        {matchedCustomerProfile.deliveryRate !== null ? `${matchedCustomerProfile.deliveryRate}%` : 'N/A'}
                      </div>
                    </div>
                  </div>

                  <div className="text-[10px] text-[var(--admin-text-muted)] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      Formula: Delivered ÷ (Delivered + Failed Delivery + Returned + Cancelled Delivery) × 100
                    </span>
                    {matchedCustomerProfile.previousAddresses[0] && (
                      <span className="truncate max-w-xs">
                        Last Addr: <strong className="text-[var(--admin-text)]">{matchedCustomerProfile.previousAddresses[0]}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Full Address */}
              <div className="sm:col-span-2">
                <label className="text-xs text-[var(--admin-text)] font-medium block mb-1">
                  {isBn ? 'ডেলিভারি ঠিকানা' : 'Delivery Address'} <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={2}
                  required={activeMode !== 'pos'}
                  value={customerAddress}
                  onChange={(e) => {
                    setCustomerAddress(e.target.value);
                    setEditedFields((p) => ({ ...p, address: true }));
                  }}
                  placeholder={
                    activeMode === 'pos'
                      ? isBn
                        ? 'কাউন্টার সেলস (ঠিকানা ঐচ্ছিক)'
                        : 'Showroom counter sale (address optional)'
                      : isBn
                      ? 'বাড়ি নং, রোড নং, এলাকা, থানা ও জেলা...'
                      : 'House, road, area, police station, and district...'
                  }
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-2.5 text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Delivery Area Selection */}
              <div>
                <label className="text-xs text-[var(--admin-text)] font-medium block mb-1">
                  {isBn ? 'ডেলিভারি এলাকা' : 'Delivery Area'}
                </label>
                <select
                  value={deliveryArea}
                  onChange={(e) => handleAreaChange(e.target.value as DeliveryArea)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"
                >
                  <option value="dhaka">
                    {isBn ? `ঢাকার ভিতরে (৳${config.dhakaFee})` : `Inside Dhaka (৳${config.dhakaFee})`}
                  </option>
                  <option value="outside">
                    {isBn ? `ঢাকার বাইরে (৳${config.outsideFee})` : `Outside Dhaka (৳${config.outsideFee})`}
                  </option>
                  <option value="sub_dhaka">
                    {isBn ? `ঢাকা সাব-এরিয়া (৳${config.subDhakaFee || 100})` : `Sub Dhaka (৳${config.subDhakaFee || 100})`}
                  </option>
                  <option value="custom">{isBn ? 'কাস্টম এলাকা / পিকআপ' : 'Custom Area / Pickup'}</option>
                </select>
              </div>

              {/* Delivery Method Selection */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs text-[var(--admin-text)] font-medium">
                    {isBn ? 'ডেলিভারি মেথড' : 'Delivery Method'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsAddDeliveryManOpen((p) => !p)}
                    className="text-[10px] font-bold text-[#0F2342] dark:text-[#60A5FA] hover:underline flex items-center gap-0.5 cursor-pointer"
                  >
                    <UserCheck className="w-3 h-3" />
                    <span>{isBn ? 'পার্সোনাল ডেলিভারি ম্যান' : 'Personal Delivery Man'}</span>
                  </button>
                </div>
                <select
                  value={selectedDeliveryManId ? `DM:${selectedDeliveryManId}` : courierService}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val.startsWith('DM:')) {
                      const dmId = val.replace('DM:', '');
                      const dm = deliveryMen.find((d) => d.id === dmId);
                      setSelectedDeliveryManId(dmId);
                      setDeliveryMethod('Home Delivery');
                      setCourierService(dm ? `Personal: ${dm.name}` : 'Personal Delivery');
                    } else {
                      setSelectedDeliveryManId('');
                      setDeliveryMethod(val === 'Showroom Pickup' ? 'Pickup' : 'Courier');
                      setCourierService(val);
                    }
                  }}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] focus:outline-none focus:border-[#2563EB]"
                >
                  {availableCourierNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                  {deliveryMen.filter((d) => d.status === 'Active').length > 0 && (
                    <optgroup label={isBn ? 'পার্সোনাল ডেলিভারি ম্যান' : 'Personal Delivery Man'}>
                      {deliveryMen
                        .filter((d) => d.status === 'Active')
                        .map((dm) => (
                          <option key={dm.id} value={`DM:${dm.id}`}>
                            {dm.name} ({dm.phone})
                          </option>
                        ))}
                    </optgroup>
                  )}
                </select>

                {isAddDeliveryManOpen && (
                  <div className="mt-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[var(--admin-text)]">
                      <span>{isBn ? 'পার্সোনাল ডেলিভারি ম্যান ম্যানেজার' : 'Personal Delivery Man Manager'}</span>
                      <button type="button" onClick={() => setIsAddDeliveryManOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="text"
                        value={dmName}
                        onChange={(e) => setDmName(e.target.value)}
                        placeholder={isBn ? 'রাইডার নাম' : 'Rider Label'}
                        className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg px-2 py-1 text-[11px] text-[var(--admin-text)] outline-none"
                      />
                      <input
                        type="text"
                        value={dmPhone}
                        onChange={(e) => setDmPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg px-2 py-1 text-[11px] text-[var(--admin-text)] outline-none font-mono"
                      />
                      <button
                        type="button"
                        onClick={handleAddDeliveryMan}
                        className="rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold cursor-pointer"
                      >
                        {isBn ? 'যুক্ত করুন' : 'Add Rider'}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Connected Courier City / Zone / Area Box (Hidden unless a dashboard-connected courier is selected; auto-fills from address) */}
              {isSelectedCourierConnected && (
                <div className="sm:col-span-2 p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#0F2342] dark:text-[#60A5FA] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{courierService} — {isBn ? 'সিটি / জোন / এরিয়া' : 'City / Zone / Area'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => autoFillCourierLocationFromAddress(customerAddress)}
                      className="text-[10px] font-semibold text-[#0F2342] dark:text-[#60A5FA] hover:underline cursor-pointer"
                    >
                      {isBn ? 'অটো-ফিল' : 'Auto-Fill'}
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <div>
                      <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] block mb-1">
                        {isBn ? 'সিটি / জেলা' : 'City'}
                      </label>
                      <select
                        value={selectedDistrict}
                        onChange={(e) => {
                          const distName = e.target.value;
                          setSelectedDistrict(distName);
                          setSelectedThana('');
                          setSelectedCourierArea('');
                          setEditedFields((p) => ({ ...p, district: true }));
                          const node = BD_COURIER_LOCATIONS.find((l) => l.district === distName);
                          if (node) handleAreaChange(node.deliveryZone);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
                      >
                        <option value="">{isBn ? 'সিটি নির্বাচন' : 'Select City'}</option>
                        {BD_COURIER_LOCATIONS.map((loc) => (
                          <option key={loc.district} value={loc.district}>
                            {loc.district} ({loc.cityType})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] block mb-1">
                        {isBn ? 'জোন / থানা' : 'Zone'}
                      </label>
                      <select
                        value={selectedThana}
                        disabled={!selectedDistrictNode}
                        onChange={(e) => {
                          setSelectedThana(e.target.value);
                          setSelectedCourierArea('');
                          setEditedFields((p) => ({ ...p, thana: true }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] disabled:opacity-50 outline-none"
                      >
                        <option value="">{isBn ? 'জোন নির্বাচন' : 'Select Zone'}</option>
                        {(selectedDistrictNode?.thanas || []).map((t) => (
                          <option key={t.name} value={t.name}>
                            {t.name}{courierLocationCapability.fields.includes('union') && t.union ? ` (${t.union})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] block mb-1">
                        {isBn ? 'এরিয়া' : 'Area'}
                      </label>
                      <select
                        value={selectedCourierArea}
                        disabled={!selectedThanaNode}
                        onChange={(e) => {
                          const areaName = e.target.value;
                          setSelectedCourierArea(areaName);
                          setEditedFields((p) => ({ ...p, area: true }));
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] disabled:opacity-50 outline-none"
                      >
                        <option value="">{isBn ? 'এরিয়া নির্বাচন' : 'Select Area'}</option>
                        {(selectedThanaNode?.areas || []).map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              )}

              {/* Collapsible Order Meta Buttons: Tag, Reference Link, Note (Square Box), Attachment */}
              <div className="sm:col-span-2 space-y-2.5 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTagBox((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                      showTagBox || orderTagInput.trim()
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                    }`}
                  >
                    <Tag className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ট্যাগ' : 'Tag'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowRefLinkBox((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                      showRefLinkBox || referenceLink.trim()
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                    }`}
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>{isBn ? 'রেফারেন্স লিংক' : 'Reference Link'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowNoteBox((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                      showNoteBox || orderNote.trim()
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                    }`}
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                    <span>{isBn ? 'নোট' : 'Note'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowAttachmentBox((prev) => !prev)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold transition-colors cursor-pointer ${
                      showAttachmentBox || attachmentName
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)] hover:bg-[var(--admin-soft-bg)]'
                    }`}
                  >
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>{isBn ? 'অ্যাটাচমেন্ট' : 'Attachment'}</span>
                  </button>
                </div>

                {showTagBox && (
                  <div className="p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] flex items-center gap-1 mb-1">
                      <Tag className="w-3 h-3" />
                      <span>{isBn ? 'ট্যাগ' : 'Tag'}</span>
                    </label>
                    <input
                      type="text"
                      value={orderTagInput}
                      onChange={(e) => setOrderTagInput(e.target.value)}
                      placeholder="VIP, Urgent"
                      className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                )}

                {showRefLinkBox && (
                  <div className="p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] flex items-center gap-1 mb-1">
                      <Link2 className="w-3 h-3" />
                      <span>{isBn ? 'রেফারেন্স লিংক' : 'Reference Link'}</span>
                    </label>
                    <input
                      type="url"
                      value={referenceLink}
                      onChange={(e) => setReferenceLink(e.target.value)}
                      placeholder="https://..."
                      className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                )}

                {showNoteBox && (
                  <div className="w-52 h-52 p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col">
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] flex items-center gap-1">
                        <StickyNote className="w-3 h-3" />
                        <span>{isBn ? 'নোট' : 'Note'}</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowNoteBox(false)}
                        className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                    <textarea
                      value={orderNote}
                      onChange={(e) => setOrderNote(e.target.value)}
                      placeholder={isBn ? 'অর্ডার নোট লিখুন...' : 'Write order note...'}
                      className="flex-1 w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-2 text-xs text-[var(--admin-text)] resize-none outline-none focus:border-[#2563EB]"
                    />
                  </div>
                )}

                {showAttachmentBox && (
                  <div className="p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <label className="text-[10px] font-semibold text-[var(--admin-text-muted)] flex items-center gap-1 mb-1">
                      <Paperclip className="w-3 h-3" />
                      <span>{isBn ? 'অ্যাটাচমেন্ট' : 'Attachment'}</span>
                    </label>
                    <div className="flex items-center gap-1.5">
                      <label className="flex-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-2.5 py-1.5 text-xs text-[var(--admin-text)] truncate cursor-pointer hover:border-[#2563EB]">
                        <input
                          type="file"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setAttachmentName(file.name);
                            const reader = new FileReader();
                            reader.onload = () => setAttachmentData(String(reader.result || ''));
                            reader.readAsDataURL(file);
                          }}
                        />
                        {attachmentName || (isBn ? 'ফাইল যোগ করুন' : 'Attach file')}
                      </label>
                      {attachmentName && (
                        <button
                          type="button"
                          onClick={() => {
                            setAttachmentName('');
                            setAttachmentData('');
                          }}
                          className="p-1.5 text-rose-500 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Previous Order History Hint */}
            {selectedCustomerHistory.length > 0 && (
              <div className="bg-[var(--admin-surface-alt)] p-2.5 rounded-xl border border-[var(--admin-border)] flex items-center justify-between text-xs">
                <span className="text-[var(--admin-text-muted)]">
                  {isBn ? 'অতীত অর্ডার:' : 'Past Orders:'}{' '}
                  <strong className="text-[var(--admin-text)]">{selectedCustomerHistory.length}</strong> ·{' '}
                  {isBn ? 'মোট ক্রয়:' : 'Total Spent:'}{' '}
                  <strong className="text-emerald-400">
                    ৳{selectedCustomerHistory.reduce((s, o) => s + o.total, 0)}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={() => setIsCustomerDrawerOpen(true)}
                  className="text-[#0F2342] dark:text-[#60A5FA] hover:underline font-bold text-[11px] cursor-pointer"
                >
                  {isBn ? 'বিস্তারিত প্রোফাইল →' : 'View Profile →'}
                </button>
              </div>
            )}
          </div>

          {/* SECTION B: ORDER PRODUCTS CART & VARIANTS */}
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-3xl border border-[var(--admin-border)] space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                <span>{isBn ? '২. নির্বাচিত প্রোডাক্ট ও সাইজ ভ্যারিয়েন্ট' : '2. Cart Items & Variants'}</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsCustomModalOpen(true)}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] text-xs font-semibold border border-[var(--admin-border)] transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'কাস্টম প্রোডাক্ট' : 'Custom Product'}</span>
                </button>
                <span className="text-xs text-[var(--admin-text-muted)] font-mono">
                  {cart.length} {isBn ? 'আইটেম' : 'items'} ({cart.reduce((s, i) => s + i.qty, 0)}{' '}
                  {isBn ? 'পিস' : 'pcs'})
                </span>
              </div>
            </div>

            {/* Cart Table */}
            {cart.length === 0 ? (
              <div className="p-8 text-center bg-[var(--admin-surface-alt)] rounded-2xl border border-dashed border-[var(--admin-border)] text-[var(--admin-text-muted)] space-y-2">
                <ShoppingBag className="w-8 h-8 mx-auto text-[var(--admin-text-muted)]" />
                <div className="text-xs font-semibold text-[var(--admin-text-muted)]">
                  {isBn ? 'কার্টে কোনো প্রোডাক্ট যোগ করা হয়নি' : 'No products in cart yet'}
                </div>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'ডানপাশের ক্যাটালগ থেকে প্রোডাক্টে ক্লিক করে কার্টে যোগ করুন'
                    : 'Click a product on the right to add it to the order cart'}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {cart.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl flex items-center justify-between gap-3 hover:border-[var(--admin-border)] transition-all"
                  >
                    <div className="flex items-center gap-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-11 h-11 rounded-xl object-cover border border-[var(--admin-border)]"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-xl bg-[var(--admin-surface)] flex items-center justify-center text-xs font-bold text-[#0F2342] dark:text-[#60A5FA]">
                          ALV
                        </div>
                      )}
                      <div>
                        <div className="text-xs font-bold text-[var(--admin-text)] line-clamp-1">{item.name}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)] flex items-center gap-2 mt-0.5">
                          {item.size && (
                            <span className="px-1.5 py-0.2 rounded bg-[var(--admin-surface)] text-[var(--admin-soft-text)] font-mono text-[10px]">
                              Size: {item.size}
                            </span>
                          )}
                          <span className="font-mono text-emerald-400">৳{item.price}</span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity + Isolated Unit Price Controls & Line Total */}
                    <div className="flex flex-wrap items-center gap-2.5">
                      {/* Isolated Item Price Adjuster (updates only cart item, never catalog product) */}
                      <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)]" title={isBn ? 'শুধুমাত্র এই অর্ডারের জন্য ইউনিট মূল্য পরিবর্তন' : 'Adjust unit price for this order only'}>
                        <button
                          type="button"
                          onClick={() => updateCartPrice(idx, item.price - 50)}
                          className="w-5 h-6 rounded-md bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] text-xs font-bold"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          min={0}
                          value={item.price}
                          onChange={(e) => updateCartPrice(idx, Number(e.target.value))}
                          className="w-14 text-center font-mono font-bold text-xs bg-transparent text-[var(--admin-text)] outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => updateCartPrice(idx, item.price + 50)}
                          className="w-5 h-6 rounded-md bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] text-xs font-bold"
                        >
                          +
                        </button>
                      </div>

                      <div className="flex items-center gap-1 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)]">
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, -1)}
                          className="w-6 h-6 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] flex items-center justify-center transition-colors"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center font-mono font-bold text-xs text-[var(--admin-text)]">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(idx, 1)}
                          className="w-6 h-6 rounded-lg bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] flex items-center justify-center transition-colors"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right w-16">
                        <span className="text-xs font-bold font-mono text-[var(--admin-text)]">
                          ৳{item.price * item.qty}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeCartItem(idx)}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SECTION C: ADVANCED DISCOUNTS, PAYMENTS & SUMMARY */}
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-3xl border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] pb-3 border-b border-[var(--admin-border)] flex items-center justify-between">
              <span className="flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-[#0F2342] dark:text-[#60A5FA]" />
                <span>{isBn ? '৩. মূল্য, ছাড়, পেমেন্ট ও সামারি' : '3. Pricing, Discount & Payments'}</span>
              </span>
              <span className="text-xs text-emerald-500 font-bold font-mono">
                {isBn ? `সর্বমোট: ৳${grandTotal}` : `Total: ৳${grandTotal}`}
              </span>
            </h3>

            {/* Discount Inputs & Coupon Form */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ছাড় / ডিসকাউন্ট (৳)' : 'Discount (৳)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={manualDiscount}
                  onChange={(e) => setManualDiscount(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'ডেলিভারি চার্জ (৳)' : 'Delivery Charge (৳)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-mono"
                />
              </div>

              <div>
                <label className="text-[11px] text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'অগ্রিম পরিশোধ (৳)' : 'Advance Paid (৳)'}
                </label>
                <input
                  type="number"
                  min="0"
                  value={advance}
                  onChange={(e) => setAdvance(Math.max(0, Number(e.target.value)))}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-mono"
                />
              </div>
            </div>

            {/* Coupon Code Input */}
            <form onSubmit={handleApplyCoupon} className="flex items-center gap-2 pt-1">
              <div className="relative flex-1">
                <Tag className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  placeholder={isBn ? 'কুপন কোড (যেমন: ALVINA5, EID100)...' : 'Promo / coupon code (e.g. ALVINA5, EID100)...'}
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-8 pr-3 py-1.5 text-xs text-[var(--admin-text)] uppercase placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#2563EB]"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] text-xs font-bold border border-[var(--admin-border)] transition-colors cursor-pointer"
              >
                {isBn ? 'প্রয়োগ' : 'Apply'}
              </button>
            </form>
            {couponSuccessMsg && (
              <div className="text-[11px] text-emerald-500 bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20">
                {couponSuccessMsg}
              </div>
            )}

            {/* Single Transaction ID Box */}
            <div className="pt-2">
              <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs">
                <label className="text-[11px] text-[var(--admin-text-muted)] font-semibold block mb-1">
                  {isBn ? 'ট্রানজেকশন আইডি' : 'Transaction ID'}
                </label>
                <input
                  type="text"
                  value={trxId}
                  onChange={(e) => setTrxId(e.target.value)}
                  placeholder="Enter transaction ID"
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-[var(--admin-text)] font-mono outline-none focus:border-[#2563EB]"
                />
              </div>
            </div>

            {/* Bottom Financial Matrix */}
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
              <div className="flex justify-between text-[var(--admin-text-muted)]">
                <span>
                  {isBn
                    ? `প্রোডাক্ট সাবটোটাল (${cart.reduce((s, i) => s + i.qty, 0)} পিস):`
                    : `Subtotal (${cart.reduce((s, i) => s + i.qty, 0)} pcs):`}
                </span>
                <span className="font-mono text-[var(--admin-text)]">৳{subtotal}</span>
              </div>
              {totalDiscount > 0 && (
                <div className="flex justify-between text-rose-500">
                  <span>{isBn ? 'মোট ছাড়:' : 'Discount:'}</span>
                  <span className="font-mono">-৳{totalDiscount}</span>
                </div>
              )}
              {deliveryCharge > 0 && (
                <div className="flex justify-between text-[var(--admin-text-muted)]">
                  <span>{isBn ? 'ডেলিভারি চার্জ:' : 'Delivery Charge:'}</span>
                  <span className="font-mono text-[var(--admin-text)]">+৳{deliveryCharge}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[var(--admin-text)] pt-2 border-t border-[var(--admin-border)]">
                <span>{isBn ? 'সর্বমোট প্রদেয়:' : 'Grand Total:'}</span>
                <span className="font-mono text-[#0F2342] dark:text-[#60A5FA] text-base">৳{grandTotal}</span>
              </div>
              {advance > 0 && (
                <div className="flex justify-between text-emerald-500 text-xs">
                  <span>{isBn ? 'অগ্রিম পরিশোধিত:' : 'Advance Paid:'}</span>
                  <span className="font-mono">৳{advance}</span>
                </div>
              )}
              <div className="flex justify-between text-xs font-bold text-[var(--admin-warning-text)]">
                <span>{isBn ? 'অবশিষ্ট বকেয়া (সিওডি):' : 'Due Amount (COD):'}</span>
                <span className="font-mono">৳{due}</span>
              </div>
            </div>

            {/* Order Action Buttons (§16.4: CREATE ORDER + Upload Order beside it, NO Approve button in Manual Order creation) */}
            <div className="flex flex-wrap items-center gap-2 pt-2">
              {activeMode === 'website' && selectedWebsiteOrderId ? (
                <button
                  type="button"
                  onClick={() => handleSubmitOrder('Processing')}
                  className="flex-1 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white keep-white font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>APPROVE SELECTED ORDER</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSubmitOrder(orderCreationOption === 'preorder' ? 'Preorder' : 'Pending')}
                  className="flex-1 py-3 px-4 rounded-2xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white font-black text-xs shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>
                    {orderCreationOption === 'preorder'
                      ? isBn ? 'প্রি-অর্ডার তৈরি করুন' : 'CREATE PREORDER'
                      : isEditing
                      ? isBn ? 'অর্ডার আপডেট করুন' : 'UPDATE ORDER'
                      : isBn ? 'অর্ডার তৈরি করুন' : 'CREATE ORDER'}
                  </span>
                </button>
              )}

              <input
                ref={uploadOrderInputRef}
                type="file"
                accept=".json,.csv"
                onChange={handleUploadOrderFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => uploadOrderInputRef.current?.click()}
                className="py-3 px-4 rounded-2xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-bold text-xs border border-[var(--admin-border)] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{isBn ? 'অর্ডার আপলোড' : 'Upload Order'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleSubmitOrder(
                    orderCreationOption === 'preorder' ? 'Preorder' : 'Pending',
                    true
                  )
                }
                className="py-3 px-4 rounded-2xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] font-bold text-xs border border-[var(--admin-border)] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isBn ? 'সেভ ও প্রিন্ট' : 'Save & Print'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: COMPACT PRODUCT CATALOG BROWSER (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[var(--admin-surface-alt)] p-4 rounded-3xl border border-[var(--admin-border)] space-y-3 sticky top-20">
            {/* Product Search & Category Filter */}
            <div className="space-y-2">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  placeholder={isBn ? 'প্রোডাক্ট নাম বা SKU কোড খুঁজুন...' : 'Search product name or SKU code...'}
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#2563EB]"
                />
              </div>

              {/* Category Filter Chips + Count */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {categoriesList.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCatalogCategory(cat)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                        catalogCategory === cat
                          ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] border border-[var(--admin-border)]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[var(--admin-text-muted)] font-mono shrink-0">
                  {filteredCatalog.length} {isBn ? 'পণ্য' : 'items'}
                </span>
              </div>
            </div>

            {/* Compact Product Grid with Serial Badge */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-[580px] overflow-y-auto pr-1">
              {filteredCatalog.map((prod, idx) => (
                <div
                  key={prod.id}
                  onClick={() => addToCart(prod)}
                  className="p-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#0F2342] dark:hover:border-[#60A5FA] rounded-xl cursor-pointer transition-all flex flex-col justify-between group space-y-1.5"
                >
                  <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-black/20 border border-[var(--admin-border)]">
                    <img
                      src={prod.image}
                      alt={prod.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <span className="absolute top-1 left-1 px-1.5 py-0.2 rounded text-[9px] font-black bg-[#0F2342] text-white keep-white">
                      #{idx + 1}
                    </span>
                    <span className="absolute top-1 right-1 px-1.5 py-0.2 rounded text-[9px] font-mono bg-black/75 text-white keep-white">
                      {prod.sku}
                    </span>
                    <span
                      className={`absolute bottom-1 right-1 px-1.5 py-0.2 rounded text-[9px] font-bold text-white keep-white ${
                        prod.stock > 0
                          ? 'bg-emerald-600/90'
                          : 'bg-[#0F2342]/90'
                      }`}
                    >
                      {prod.stock > 0
                        ? isBn
                          ? `স্টক: ${prod.stock}`
                          : `Stock: ${prod.stock}`
                        : isBn
                        ? 'প্রি-অর্ডার'
                        : 'Preorder'}
                    </span>
                  </div>

                  <div>
                    <h4 className="text-[11px] font-bold text-[var(--admin-text)] line-clamp-1 group-hover:text-[#2563EB] transition-colors">
                      {prod.name}
                    </h4>
                    <div className="flex items-center justify-between mt-0.5">
                      <span className="text-[11px] font-bold font-mono text-emerald-500 tabular-nums">
                        ৳{prod.offer > 0 ? prod.offer : prod.price}
                      </span>
                      {prod.offer > 0 && (
                        <span className="text-[9px] text-[var(--admin-text-muted)] line-through font-mono tabular-nums">
                          ৳{prod.price}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. MODALS: CUSTOM PRODUCT, INVOICE & CUSTOMER PROFILE */}
      {isCustomModalOpen && (
        <div
          onClick={() => setIsCustomModalOpen(false)}
          className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-3xl space-y-4 text-[var(--admin-text)]"
          >
            <h4 className="text-base font-bold text-[#0F2342] dark:text-[#60A5FA] flex items-center gap-2">
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'কাস্টম প্রোডাক্ট যোগ করুন' : 'Add Custom Product'}</span>
            </h4>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-[var(--admin-text-muted)] block mb-1">
                  {isBn ? 'প্রোডাক্টের নাম' : 'Product Name'}
                </label>
                <input
                  type="text"
                  value={customProdName}
                  onChange={(e) => setCustomProdName(e.target.value)}
                  placeholder="Special Georgette Gown"
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">
                    {isBn ? 'মূল্য (৳)' : 'Price (৳)'}
                  </label>
                  <input
                    type="number"
                    value={customProdPrice}
                    onChange={(e) => setCustomProdPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">
                    {isBn ? 'পরিমাণ (Qty)' : 'Quantity'}
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={customProdQty}
                    onChange={(e) => setCustomProdQty(Math.max(1, Number(e.target.value)))}
                    className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCustomModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleAddCustomProduct}
                className="px-4 py-2 rounded-xl text-xs bg-[#0F2342] text-white keep-white font-bold hover:bg-[#173461] cursor-pointer"
              >
                {isBn ? 'কার্টে যোগ করুন' : 'Add to Cart'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Profile Drawer */}
      {isCustomerDrawerOpen && customerPhone && (
        <CustomerProfileDrawer
          customerPhone={customerPhone}
          orders={existingOrders}
          crmCustomers={customers}
          onClose={() => setIsCustomerDrawerOpen(false)}
        />
      )}

      {/* Invoice & Thermal Printing Modal */}
      {invoiceToPrint && (
        <InvoiceModal
          order={invoiceToPrint}
          config={config}
          onClose={() => setInvoiceToPrint(null)}
          initialFormat={printFormat}
          lang={lang}
        />
      )}
    </div>
  );
};
