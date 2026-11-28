import React, { useState, useEffect, useMemo } from 'react';
import {
  ExchangeRecord,
  ExchangePolicyConfig,
  ExchangeReceivingCheck,
  ExchangeTwoWayStatus,
  Order,
  Product,
  CourierService,
  StaffMember,
  ReturnedInspectionRecord,
  Language,
  PersonalDeliveryMan,
} from '../types';
import { INITIAL_CONFIG } from '../data/initialData';
import { permissionService } from '../services/permissions/permissionsService';
import { auditService } from '../services/audit/auditService';
import {
  ArrowLeftRight,
  Plus,
  Search,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Truck,
  PackageCheck,
  History,
  DollarSign,
  FileText,
  UserCheck,
  ShieldCheck,
  RotateCcw,
  GitBranch,
  LayoutGrid,
} from 'lucide-react';

type ExchangeHubTab =
  | 'dashboard'
  | 'requests'
  | 'create'
  | 'orders'
  | 'receiving'
  | 'history'
  | 'tracking'
  | 'financial'
  | 'audit';

interface ExchangeViewProps {
  exchanges: ExchangeRecord[];
  orders?: Order[];
  products?: Product[];
  couriers?: CourierService[];
  deliveryMen?: PersonalDeliveryMan[];
  staff?: StaffMember[];
  inspections?: ReturnedInspectionRecord[];
  exchangePolicy?: ExchangePolicyConfig;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  initialSelectedOrder?: Order | null;
  onSaveExchange: (record: ExchangeRecord, replacementOrder?: Order | null) => void | Promise<void>;
  onUpdateExchangeStatus?: (exchangeId: number, twoWayStatus: string) => Promise<{ ok: boolean; error?: string }>;
  onReceiveAcceptExchange?: (
    exchangeId: number,
    receivingCheck: ExchangeReceivingCheck
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteExchange: (id: number) => void;
  onSaveOrder?: (order: Order) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigateToReturns?: () => void;
  onNavigate?: (pageId: string) => void;
  lang?: Language;
}

const DEFAULT_POLICY: ExchangePolicyConfig = INITIAL_CONFIG.exchangePolicy!;

const TWO_WAY_STATUSES: ExchangeTwoWayStatus[] = [
  'Requested',
  'Replacement Dispatched',
  'Original Return In Transit',
  'Original Received Pending Check',
  'Received Accepted',
  'Delivered',
  'Exchange Completed',
  'Rejected',
];

export const ExchangeView: React.FC<ExchangeViewProps> = ({
  exchanges,
  orders = [],
  products = [],
  couriers = [],
  deliveryMen = [],
  staff: _staff = [],
  inspections = [],
  exchangePolicy = DEFAULT_POLICY,
  userRole = 'Admin',
  userName = 'Admin Desk',
  staffGrantedPermissions = [],
  initialSelectedOrder = null,
  onSaveExchange,
  onUpdateExchangeStatus,
  onReceiveAcceptExchange,
  onNotify,
  onNavigateToReturns,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<ExchangeHubTab>(
    initialSelectedOrder ? 'create' : 'dashboard'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Create Exchange Bill state (supports multi-product replacement cart)
  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [selectedOldOrder, setSelectedOldOrder] = useState<Order | null>(initialSelectedOrder || null);
  const [exchangeType, setExchangeType] = useState<'size' | 'product' | 'partial' | 'multi'>('size');
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [selectedReplacementProductId, setSelectedReplacementProductId] = useState<string>(
    products[0] ? String(products[0].id) : ''
  );
  const [newSize, setNewSize] = useState('40');
  const [replacementQty, setReplacementQty] = useState(1);
  const [replacementCart, setReplacementCart] = useState<
    Array<{
      lineId: string;
      productId: number | null;
      sku: string;
      name: string;
      size: string;
      qty: number;
      unitPrice: number;
      image?: string;
    }>
  >(() =>
    products[0]
      ? [
          {
            lineId: `RPL-INIT-${products[0].id}`,
            productId: products[0].id,
            sku: products[0].sku || `SKU-${products[0].id}`,
            name: products[0].name,
            size: '40',
            qty: 1,
            unitPrice: products[0].offer > 0 ? products[0].offer : products[0].price,
            image: products[0].image,
          },
        ]
      : []
  );
  const [deliveryCharge, setDeliveryCharge] = useState<number>(exchangePolicy.defaultDeliveryFee ?? 80);
  const [feePayer, setFeePayer] = useState<'customer' | 'store' | 'split'>(exchangePolicy.feePayer || 'customer');
  const [dispatchCourierChoice, setDispatchCourierChoice] = useState<string>(
    couriers.find((c) => c.status === 'Active')?.name || 'Steadfast Courier'
  );
  const [returnTrackingCode, setReturnTrackingCode] = useState<string>('');
  const [formNote, setFormNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Receiving verification drawer/selection
  const [receivingTargetId, setReceivingTargetId] = useState<number | null>(
    exchanges.find((x) => !x.receivedAccepted)?.id || exchanges[0]?.id || null
  );
  const [chkSku, setChkSku] = useState(true);
  const [chkSize, setChkSize] = useState(true);
  const [chkColor, setChkColor] = useState(true);
  const [chkQty, setChkQty] = useState(1);
  const [chkCondition, setChkCondition] = useState<ExchangeReceivingCheck['conditionStatus']>('Good / Resellable');
  const [chkNote, setChkNote] = useState('');

  const canCreate = permissionService.hasPermission(userRole, 'exchange.create', staffGrantedPermissions);
  const canReceive = permissionService.hasPermission(userRole, 'exchange.receive_original_product', staffGrantedPermissions);
  const canAcceptReceive = permissionService.hasPermission(userRole, 'exchange.accept_received_product', staffGrantedPermissions);
  const canManageStatus = permissionService.hasPermission(userRole, 'exchange.manage_status', staffGrantedPermissions);

  const activeNonDeletedOrders = useMemo(
    () => orders.filter((o) => !o.deletedAt),
    [orders]
  );

  useEffect(() => {
    if (initialSelectedOrder) {
      setSelectedOldOrder(initialSelectedOrder);
      setActiveTab('create');
    }
  }, [initialSelectedOrder]);

  useEffect(() => {
    if (!selectedReplacementProductId && products[0]) {
      setSelectedReplacementProductId(String(products[0].id));
    }
  }, [products, selectedReplacementProductId]);

  const activeCouriers = couriers.filter((c) => c.status === 'Active');
  const activeDeliveryMen = deliveryMen.filter((dm) => dm.status === 'Active');

  // Metrics
  const stats = useMemo(() => {
    const lockedCount = exchanges.filter((e) => e.deliveryStatusLocked !== false && !e.receivedAccepted).length;
    const unlockedReady = exchanges.filter((e) => e.receivedAccepted && e.twoWayStatus !== 'Delivered' && e.twoWayStatus !== 'Exchange Completed').length;
    const completedCount = exchanges.filter((e) => e.twoWayStatus === 'Delivered' || e.twoWayStatus === 'Exchange Completed').length;
    const chainedCount = exchanges.filter((e) => (e.exchangeCountNumber || 1) >= 2).length;
    const netPriceDiff = exchanges.reduce((s, e) => s + Number(e.priceDifference || 0), 0);
    const totalDeliveryFees = exchanges.reduce((s, e) => s + Number(e.charge || 0), 0);
    return { lockedCount, unlockedReady, completedCount, chainedCount, netPriceDiff, totalDeliveryFees };
  }, [exchanges]);

  // Helper to resolve chain root for any selected order (supports 2nd/3rd chained exchange)
  const selectedOrderPolicyAnalysis = useMemo(() => {
    if (!selectedOldOrder) return null;
    const rootOrderId =
      exchanges.find((ex) => String(ex.replacementOrderId) === String(selectedOldOrder.id))?.originalOrderId ||
      selectedOldOrder.originalOrderId ||
      String(selectedOldOrder.id);

    const priorForRoot = exchanges.filter(
      (ex) => String(ex.originalOrderId || ex.orderId) === String(rootOrderId)
    );
    const nextCountNumber = priorForRoot.length + 1;
    const customerExchanges = exchanges.filter(
      (ex) => ex.phone && selectedOldOrder.phone && ex.phone === selectedOldOrder.phone
    );
    const daysSinceOrder = Math.max(
      0,
      Math.floor((Date.now() - Date.parse(selectedOldOrder.date || new Date().toISOString())) / (86400 * 1000))
    );

    const violations: string[] = [];
    if (!exchangePolicy.allowMultipleExchanges && priorForRoot.length >= 1) {
      violations.push('Policy blocks multiple exchanges on the same original order.');
    }
    if (nextCountNumber >= 2 && !exchangePolicy.allowSecondThirdExchange) {
      violations.push('2nd / 3rd chained exchanges are disabled in Order Settings.');
    }
    if (nextCountNumber > exchangePolicy.maxExchangesPerOrder) {
      violations.push(`Exceeded max ${exchangePolicy.maxExchangesPerOrder} exchanges per order.`);
    }
    if (customerExchanges.length >= exchangePolicy.maxExchangesPerCustomer) {
      violations.push(`Customer reached limit of ${exchangePolicy.maxExchangesPerCustomer} exchanges.`);
    }
    if (daysSinceOrder > exchangePolicy.validityDays) {
      violations.push(`Order is ${daysSinceOrder} days old (policy window: ${exchangePolicy.validityDays} days).`);
    }
    if (exchangeType === 'size' && !exchangePolicy.allowSizeExchange) {
      violations.push('Size exchanges are currently disabled by policy.');
    }
    if (exchangeType === 'product' && !exchangePolicy.allowProductExchange) {
      violations.push('Product exchanges are currently disabled by policy.');
    }
    if ((exchangeType === 'partial' || exchangeType === 'multi') && !exchangePolicy.allowPartialExchange) {
      violations.push('Partial / multi-item exchanges are currently disabled by policy.');
    }

    return {
      rootOrderId,
      priorExchanges: priorForRoot,
      nextCountNumber,
      customerExchangeCount: customerExchanges.length,
      daysSinceOrder,
      violations,
      previousExchangeId: priorForRoot[priorForRoot.length - 1]?.id || undefined,
    };
  }, [selectedOldOrder, exchanges, exchangePolicy, exchangeType]);

  const originalOrderValue = selectedOldOrder
    ? Number(selectedOldOrder.subtotal || selectedOldOrder.total || 0)
    : 0;
  const replacementTotal = replacementCart.reduce(
    (sum, item) => sum + Number(item.unitPrice || 0) * Math.max(1, Number(item.qty || 1)),
    0
  );
  const priceDifference = replacementTotal - originalOrderValue;
  const violatesPriceUpRule = Boolean(selectedOldOrder) && replacementTotal < originalOrderValue;
  const hasStockIssue = replacementCart.some((line) => {
    const matched = products.find((p) => p.id === line.productId || (line.sku && p.sku === line.sku));
    if (!matched) return true;
    return Number(matched.stock || 0) < Math.max(1, Number(line.qty || 1));
  });

  const effectiveCustomerDeliveryFee =
    feePayer === 'store' ? 0 : feePayer === 'split' ? Math.round(deliveryCharge / 2) : deliveryCharge;

  const handleSelectOrderForCreate = (ord: Order) => {
    setSelectedOldOrder(ord);
    setFormError(null);
    if (ord.items?.[0]) {
      setNewSize(ord.items[0].size || ord.dressSize || '40');
    }
  };

  const handleAddReplacementToCart = () => {
    const p = products.find((item) => String(item.id) === selectedReplacementProductId);
    if (!p) return;
    const unitPrice = p.offer > 0 ? p.offer : p.price;
    setReplacementCart((prev) => [
      ...prev,
      {
        lineId: `RPL-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        productId: p.id,
        sku: p.sku || `SKU-${p.id}`,
        name: p.name,
        size: newSize || '40',
        qty: Math.max(1, replacementQty),
        unitPrice,
        image: p.image,
      },
    ]);
  };

  const handleSubmitCreateExchange = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!canCreate) {
      setFormError(isBn ? 'আপনার রোলে এক্সচেঞ্জ তৈরির অনুমতি নেই।' : 'Your role lacks exchange.create permission.');
      return;
    }
    if (!selectedOldOrder) {
      setFormError(isBn ? 'একটি মূল অর্ডার নির্বাচন করুন।' : 'Please select an original order.');
      return;
    }
    if (replacementCart.length === 0) {
      setFormError(isBn ? 'কমপক্ষে একটি রিপ্লেসমেন্ট পণ্য যোগ করুন।' : 'Please add at least one replacement product.');
      return;
    }
    if (replacementTotal < originalOrderValue) {
      setFormError(
        isBn
          ? 'রিপ্লেসমেন্ট পণ্যের মোট মূল্য অবশ্যই মূল পণ্যের মূল্যের সমান বা বেশি হতে হবে।'
          : 'Replacement product total must be equal to or greater than the original product value.'
      );
      return;
    }
    if (hasStockIssue) {
      setFormError(
        isBn
          ? 'নির্বাচিত রিপ্লেসমেন্ট পণ্যের পর্যাপ্ত স্টক নেই।'
          : 'Insufficient stock for one or more replacement products.'
      );
      return;
    }
    if (selectedOrderPolicyAnalysis && selectedOrderPolicyAnalysis.violations.length > 0) {
      setFormError(selectedOrderPolicyAnalysis.violations.join(' '));
      return;
    }

    setIsSubmitting(true);
    const nowIso = new Date().toISOString();
    const exchangeId = Date.now();
    const exchangeNumber = `EXC-${String(exchangeId).slice(-6)}`;
    const replacementOrderId = exchangeId + 1;
    const countNum = selectedOrderPolicyAnalysis?.nextCountNumber || 1;
    const rootOrderId = selectedOrderPolicyAnalysis?.rootOrderId || String(selectedOldOrder.id);

    const outTracking = `RPL-${String(replacementOrderId).slice(-6)}`;
    const outConsignment = `CN-${Math.floor(100000 + Math.random() * 900000)}`;
    const inTracking = returnTrackingCode.trim() || `RET-${String(exchangeId).slice(-5)}`;

    const oldItems = selectedOldOrder.items || [];
    const oldDesc = oldItems.map((i) => `${i.name} (Size ${i.size || 'Std'} ×${i.qty || 1})`).join(', ');
    const newDesc = replacementCart.map((i) => `${i.name} (Size ${i.size || 'Std'} ×${i.qty || 1})`).join(', ');

    const isPersonalRider = dispatchCourierChoice.startsWith('DM:');
    const matchedRider = isPersonalRider
      ? activeDeliveryMen.find((dm) => dm.id === dispatchCourierChoice.slice(3))
      : undefined;
    const resolvedCourierLabel = matchedRider
      ? `Personal Delivery - ${matchedRider.name}`
      : dispatchCourierChoice || 'Steadfast Courier';

    const newExchange: ExchangeRecord = {
      id: exchangeId,
      exchangeNumber,
      orderId: String(selectedOldOrder.id),
      originalOrderId: rootOrderId,
      previousExchangeId: selectedOrderPolicyAnalysis?.previousExchangeId || undefined,
      exchangeCountNumber: countNum,
      replacementOrderId,
      twoWayStatus: resolvedCourierLabel ? 'Replacement Dispatched' : 'Requested',
      exchangeType,
      deliveryStatusLocked: true,
      receivedAccepted: false,
      customer: selectedOldOrder.customer,
      phone: selectedOldOrder.phone,
      oldDress: oldDesc,
      newDress: newDesc,
      originalItems: oldItems.map((it) => ({
        productId: it.productId,
        sku: products.find((p) => p.id === it.productId)?.sku || `SKU-${it.productId || 'STD'}`,
        name: it.name,
        size: it.size || 'Std',
        qty: Number(it.qty || 1),
        price: Number(it.price || 0),
      })),
      replacementItems: replacementCart.map((r) => ({
        productId: r.productId,
        sku: r.sku,
        name: r.name,
        size: r.size,
        qty: Math.max(1, r.qty),
        price: r.unitPrice,
      })),
      originalTotal: originalOrderValue,
      replacementTotal,
      priceDifference,
      charge: Math.max(0, effectiveCustomerDeliveryFee),
      deliveryFeePayer: feePayer,
      deliveryManId: matchedRider?.id,
      deliveryManName: matchedRider?.name,
      acceptedBy: userName,
      acceptedAt: nowIso,
      status: 'Approved',
      originalConsignment: {
        courier: selectedOldOrder.courierService || 'Original Courier',
        courierName: selectedOldOrder.courierService || 'Original Courier',
        consignmentId: selectedOldOrder.courierConsignmentId,
        trackingCode: selectedOldOrder.courierTrackingCode,
        status: selectedOldOrder.status,
      },
      replacementConsignment: {
        courier: resolvedCourierLabel,
        courierName: resolvedCourierLabel,
        consignmentId: outConsignment,
        trackingCode: outTracking,
        status: 'Replacement Dispatched · Delivery Locked',
        updatedAt: nowIso,
      },
      returnConsignment: {
        courier: resolvedCourierLabel,
        courierName: resolvedCourierLabel,
        trackingCode: inTracking,
        status: 'Awaiting Original Product Return',
        updatedAt: nowIso,
      },
      inspectionResult: 'Pending Inspection',
      note: formNote.trim() || '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const codDueAdjustment = Math.max(0, priceDifference + effectiveCustomerDeliveryFee);

    const replacementOrder: Order = {
      ...selectedOldOrder,
      id: replacementOrderId,
      orderNumber: `ALV-EX-${String(replacementOrderId).slice(-5)}`,
      invoiceNo: `INV-EX-${String(replacementOrderId).slice(-5)}`,
      date: nowIso,
      deletedAt: undefined,
      source: selectedOldOrder.source || 'Website',
      dressSize: replacementCart[0]?.size || newSize,
      items: replacementCart.map((r) => ({
        productId: r.productId,
        name: r.name,
        price: r.unitPrice,
        qty: Math.max(1, r.qty),
        size: r.size,
        image: r.image,
      })),
      subtotal: replacementTotal,
      discount: 0,
      charge: Math.max(0, effectiveCustomerDeliveryFee),
      total: Math.max(0, replacementTotal + effectiveCustomerDeliveryFee),
      advance: originalOrderValue,
      due: codDueAdjustment,
      status: 'Courier Booked',
      courierService: resolvedCourierLabel,
      deliveryManId: matchedRider?.id,
      deliveryManName: matchedRider?.name,
      courierTrackingCode: outTracking,
      courierConsignmentId: outConsignment,
      courierStatus: 'In Transit',
      courierSentAt: nowIso,
      isExchangeReplacement: true,
      linkedExchangeId: exchangeId,
      originalOrderId: rootOrderId,
      exchangeStaffAcceptedBy: userName,
      note: `Two-Way Exchange ${exchangeNumber} (#${countNum}) for #${selectedOldOrder.id}${formNote.trim() ? ` · ${formNote.trim()}` : ''}`,
    };

    await onSaveExchange(newExchange, replacementOrder);
    setIsSubmitting(false);
    onNotify?.(
      'success',
      isBn
        ? `টু-ওয়ে এক্সচেঞ্জ ${exchangeNumber} তৈরি হয়েছে — মূল অর্ডার #${selectedOldOrder.id} "Exchanged" হিসেবে সংরক্ষিত।`
        : `Two-Way Exchange ${exchangeNumber} created; Original Order #${selectedOldOrder.id} preserved as Exchanged.`
    );
    setReceivingTargetId(exchangeId);
    setFormNote('');
    setActiveTab('requests');
  };

  const handleStatusChange = async (ex: ExchangeRecord, nextStatus: ExchangeTwoWayStatus) => {
    if (!canManageStatus) {
      onNotify?.('error', 'Missing exchange.manage_status permission.');
      return;
    }
    if (onUpdateExchangeStatus) {
      const res = await onUpdateExchangeStatus(ex.id, nextStatus);
      if (res?.ok && (nextStatus === 'Delivered' || nextStatus === 'Exchange Completed')) {
        await onSaveExchange({
          ...ex,
          twoWayStatus: nextStatus,
          completedBy: userName,
          completedAt: new Date().toISOString(),
        });
      }
    } else {
      if (
        (nextStatus === 'Delivered' || nextStatus === 'Exchange Completed') &&
        ex.deliveryStatusLocked !== false &&
        !ex.receivedAccepted
      ) {
        onNotify?.('error', 'Delivery status locked until returned original product is received and accepted.');
        return;
      }
      await onSaveExchange({
        ...ex,
        twoWayStatus: nextStatus,
        ...(nextStatus === 'Delivered' || nextStatus === 'Exchange Completed'
          ? { completedBy: userName, completedAt: new Date().toISOString() }
          : {}),
      });
    }
  };

  const filteredExchanges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exchanges.filter((ex) => {
      const matchStatus =
        statusFilter === 'All' || (ex.twoWayStatus || ex.status) === statusFilter;
      const matchQ =
        !q ||
        (ex.exchangeNumber || '').toLowerCase().includes(q) ||
        String(ex.orderId).toLowerCase().includes(q) ||
        String(ex.originalOrderId || '').toLowerCase().includes(q) ||
        ex.customer.toLowerCase().includes(q) ||
        (ex.phone || '').includes(q);
      return matchStatus && matchQ;
    });
  }, [exchanges, searchQuery, statusFilter]);

  const receivingTarget =
    exchanges.find((x) => x.id === receivingTargetId) ||
    exchanges.find((x) => !x.receivedAccepted) ||
    exchanges[0] ||
    null;

  const tabs: { id: ExchangeHubTab; en: string; bn: string; icon: React.ComponentType<any>; badge?: number }[] = [
    { id: 'dashboard', en: 'Dashboard', bn: 'ড্যাশবোর্ড', icon: LayoutGrid },
    { id: 'requests', en: 'Requests', bn: 'রিকোয়েস্টস', icon: ArrowLeftRight, badge: exchanges.length },
    { id: 'create', en: 'Create Bill', bn: 'এক্সচেঞ্জ বিল', icon: Plus },
    { id: 'orders', en: 'Exchange Orders', bn: 'পেইরড অর্ডার', icon: PackageCheck },
    { id: 'receiving', en: 'Receiving', bn: 'রিসিভিং লক', icon: UserCheck, badge: stats.lockedCount },
    { id: 'history', en: 'History', bn: 'চেইন হিস্টোরি', icon: GitBranch },
    { id: 'tracking', en: 'Tracking', bn: 'ট্র্যাকিং', icon: Truck },
    { id: 'financial', en: 'Financials', bn: 'হিসাব', icon: DollarSign },
    { id: 'audit', en: 'Audit', bn: 'অডিট লগ', icon: History },
  ];

  const candidateOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    return activeNonDeletedOrders.filter(
      (o) =>
        !q ||
        String(o.id).includes(q) ||
        (o.orderNumber || '').toLowerCase().includes(q) ||
        (o.customerId || '').toLowerCase().includes(q) ||
        o.customer.toLowerCase().includes(q) ||
        o.phone.includes(q)
    );
  }, [activeNonDeletedOrders, orderSearchQuery]);

  const replacementProductOptions = useMemo(() => {
    const q = productSearchQuery.trim().toLowerCase();
    return products.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        String(p.id).includes(q) ||
        (p.category || '').toLowerCase().includes(q)
    );
  }, [products, productSearchQuery]);

  const exchangeAuditLogs = useMemo(
    () =>
      auditService
        .getLogs(200)
        .filter((l) => l.entityType === 'order' || l.details.toLowerCase().includes('exchange')),
    [exchanges]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#2563EB]" />
            <span>
              {isBn
                ? 'টু-ওয়ে রিপ্লেসমেন্ট-ফার্স্ট এক্সচেঞ্জ কন্ট্রোল হাব'
                : 'Two-Way Replacement-First Exchange Control Hub'}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToReturns && (
            <button
              type="button"
              onClick={onNavigateToReturns}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-soft-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isBn ? 'রিটার্ন / রিফান্ড' : 'Returns & Refunds'}</span>
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('order_settings')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>{isBn ? 'পলিসি ও লিমিট' : 'Exchange Policy'}</span>
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isBn ? 'নতুন এক্সচেঞ্জ বিল' : 'New Exchange Bill'}</span>
            </button>
          )}
        </div>
      </div>

      {/* 9 Internal Module Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar bg-[var(--admin-surface-alt)] p-1.5 rounded-2xl border border-[var(--admin-border)]">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0F2342] text-white keep-white font-bold shadow-sm'
                  : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-soft-bg)] hover:text-[var(--admin-text)]'
              }`}
            >
              <t.icon className="w-3.5 h-3.5 shrink-0" />
              <span>{isBn ? t.bn : t.en}</span>
              {typeof t.badge === 'number' && t.badge > 0 && (
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] font-mono tabular-nums font-bold ${
                    active ? 'bg-white/20 text-white keep-white' : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'মোট এক্সচেঞ্জ' : 'Total Exchanges'}</div>
              <div className="text-2xl font-bold text-[var(--admin-text)] font-mono tabular-nums mt-1">{exchanges.length}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-amber-500/30">
              <div className="text-[11px] text-amber-500 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                <span>{isBn ? 'রিসিভিং লকড' : 'Delivery Locked'}</span>
              </div>
              <div className="text-2xl font-bold text-amber-500 font-mono tabular-nums mt-1">{stats.lockedCount}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-sky-500/30">
              <div className="text-[11px] text-sky-500 flex items-center gap-1">
                <Unlock className="w-3 h-3" />
                <span>{isBn ? 'আনলকড ও প্রস্তুত' : 'Unlocked Ready'}</span>
              </div>
              <div className="text-2xl font-bold text-sky-500 font-mono tabular-nums mt-1">{stats.unlockedReady}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-emerald-500/30">
              <div className="text-[11px] text-emerald-500">{isBn ? 'সম্পন্ন' : 'Completed'}</div>
              <div className="text-2xl font-bold text-emerald-500 font-mono tabular-nums mt-1">{stats.completedCount}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? '২য়/৩য় চেইন' : '2nd/3rd Chained'}</div>
              <div className="text-2xl font-bold text-[var(--admin-soft-text)] font-mono tabular-nums mt-1">{stats.chainedCount}</div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">{isBn ? 'ডেলিভারি ফি আয়' : 'Fee Billed'}</div>
              <div className="text-2xl font-bold text-[var(--admin-text)] font-mono tabular-nums mt-1">
                ৳{stats.totalDeliveryFees.toLocaleString()}
              </div>
            </div>
          </div>

          {/* Workflow Lock Rule Overview */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-4 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="font-bold text-[#2563EB]">1. Replacement Dispatched First</div>
              <p className="text-[var(--admin-text-muted)]">
                Original order stays preserved forever with status <strong className="text-[var(--admin-text)]">Exchanged</strong> while linked Replacement Order ships immediately.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="font-bold text-amber-500">2. Hard Delivery Lock Active</div>
              <p className="text-[var(--admin-text-muted)]">
                Status cannot advance to <strong className="text-[var(--admin-text)]">Delivered</strong> or <strong className="text-[var(--admin-text)]">Exchange Completed</strong> until returned item verification.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="font-bold text-sky-500">3. Staff Receive & Accept</div>
              <p className="text-[var(--admin-text-muted)]">
                Authorized warehouse desk checks SKU, size, color & condition and clicks <strong className="text-[var(--admin-text)]">Accept Received Product</strong>.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1">
              <div className="font-bold text-emerald-500">4. Quarantine Inspection</div>
              <p className="text-[var(--admin-text-muted)]">
                Returned stock awaits QC inside <strong className="text-[var(--admin-text)]">05 Products &rarr; Stock Receiving</strong>; only Good / Resellable units re-enter stock.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EXCHANGE REQUESTS */}
      {activeTab === 'requests' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-2.5" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? 'এক্সচেঞ্জ #, অর্ডার বা ফোন...' : 'Search Exchange #, Order, Phone...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
            >
              <option value="All">All Workflow States</option>
              {TWO_WAY_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold tracking-wider">
                  <tr>
                    <th className="p-3.5">Exchange #</th>
                    <th className="p-3.5">Customer & Chain</th>
                    <th className="p-3.5">Old vs Replacement</th>
                    <th className="p-3.5">Receiving Lock</th>
                    <th className="p-3.5">Inspection</th>
                    <th className="p-3.5 text-right">Workflow Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredExchanges.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-10 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো এক্সচেঞ্জ রেকর্ড পাওয়া যায়নি' : 'No exchange records found.'}
                      </td>
                    </tr>
                  ) : (
                    filteredExchanges.map((ex) => {
                      const isLocked = ex.deliveryStatusLocked !== false && !ex.receivedAccepted;
                      return (
                        <tr key={ex.id} className="hover:bg-[var(--admin-soft-bg)]">
                          <td className="p-3.5">
                            <div className="font-mono font-bold text-[var(--admin-soft-text)]">
                              {ex.exchangeNumber || `EXC-${String(ex.id).slice(-5)}`}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                              Orig #{ex.originalOrderId || ex.orderId}
                              {ex.replacementOrderId ? ` → #${ex.replacementOrderId}` : ''}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold text-[var(--admin-text)]">{ex.customer}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                              {ex.phone} · #{ex.exchangeCountNumber || 1} ({ex.exchangeType || 'size'})
                            </div>
                          </td>
                          <td className="p-3.5 max-w-xs">
                            <div className="text-[var(--admin-text-muted)] truncate">Return: {ex.oldDress}</div>
                            <div className="text-emerald-500 font-medium truncate">New: {ex.newDress}</div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5 flex flex-wrap gap-x-2">
                              {ex.acceptedBy && <span>Accepted: <strong className="text-[var(--admin-text)]">{ex.acceptedBy}</strong></span>}
                              {ex.receivedBy && <span>Received: <strong className="text-[var(--admin-text)]">{ex.receivedBy}</strong></span>}
                              {ex.completedBy && <span>Completed: <strong className="text-[var(--admin-text)]">{ex.completedBy}</strong></span>}
                            </div>
                          </td>
                          <td className="p-3.5">
                            {isLocked ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setReceivingTargetId(ex.id);
                                  setActiveTab('receiving');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-500 font-semibold text-[11px] cursor-pointer"
                              >
                                <Lock className="w-3 h-3" />
                                <span>Locked · Receive</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-emerald-500 font-semibold text-[11px]">
                                <Unlock className="w-3.5 h-3.5" />
                                <span>Accepted</span>
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-[11px] text-[var(--admin-text)]">
                            {ex.inspectionResult || 'Pending Inspection'}
                          </td>
                          <td className="p-3.5 text-right">
                            <select
                              disabled={!canManageStatus}
                              value={ex.twoWayStatus || ex.status}
                              onChange={(e) => handleStatusChange(ex, e.target.value as ExchangeTwoWayStatus)}
                              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px] outline-none cursor-pointer"
                            >
                              {TWO_WAY_STATUSES.map((st) => {
                                const lockRestricted =
                                  isLocked && (st === 'Delivered' || st === 'Exchange Completed');
                                return (
                                  <option key={st} value={st}>
                                    {lockRestricted ? `🔒 ${st} (Locked)` : st}
                                  </option>
                                );
                              })}
                            </select>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CREATE EXCHANGE BILL */}
      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Customer & Past Orders Picker */}
          <div className="lg:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? '১. কাস্টমার ও পূর্ববর্তী অর্ডার নির্বাচন' : '1. Search Customer & Select Past Order'}
            </h3>
            <div className="relative">
              <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-2.5" />
              <input
                value={orderSearchQuery}
                onChange={(e) => setOrderSearchQuery(e.target.value)}
                placeholder={isBn ? 'কাস্টমার নাম, আইডি, ফোন বা অর্ডার #...' : 'Search Customer Name, Customer ID, Phone or Order #...'}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
              />
            </div>

            <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1 custom-scrollbar">
              {candidateOrders.slice(0, 30).map((ord) => {
                const isSel = selectedOldOrder?.id === ord.id;
                const custCode = ord.customerId || `CUS-${String(ord.phone || ord.id).replace(/\D/g, '').slice(-5)}`;
                return (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => handleSelectOrderForCreate(ord)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#0F2342]/10 border-[#2563EB]'
                        : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#2563EB]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-mono font-bold text-[#2563EB]">
                        #{ord.orderNumber || ord.id} · <span className="text-[var(--admin-text-muted)]">{custCode}</span>
                      </span>
                      <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums">৳{Number(ord.subtotal || ord.total || 0).toLocaleString()}</span>
                    </div>
                    <div className="text-xs font-semibold text-[var(--admin-text)] mt-0.5">
                      {ord.customer} · <span className="font-mono text-[var(--admin-text-muted)]">{ord.phone}</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 flex items-center justify-between">
                      <span>Status: <strong className="text-[var(--admin-soft-text)]">{ord.status}</strong></span>
                      <span className="font-mono">{ord.date ? new Date(ord.date).toLocaleDateString() : ''}</span>
                    </div>
                    {(ord.items || []).length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {(ord.items || []).map((i, idx) => (
                          <span key={idx} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] text-[var(--admin-text)]">
                            {i.image && <img src={i.image} alt={i.name} className="w-4 h-4 rounded object-cover" />}
                            <span className="truncate max-w-[140px]">{i.name} ({i.size || 'Std'} ×{i.qty})</span>
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Multi-Product Replacement Cart + >= Price Rule */}
          <form
            onSubmit={handleSubmitCreateExchange}
            className="lg:col-span-7 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)]">
                  {isBn ? '২. রিপ্লেসমেন্ট পণ্য কার্ট ও টু-ওয়ে ডিসপ্যাচ' : '2. Replacement Products Cart & Two-Way Consignment'}
                </h3>
                {selectedOldOrder && selectedOrderPolicyAnalysis && (
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                    Selected: <strong className="text-[var(--admin-text)]">#{selectedOldOrder.orderNumber || selectedOldOrder.id}</strong> · Original Value:{' '}
                    <strong className="text-[var(--admin-text)] font-mono">৳{originalOrderValue.toLocaleString()}</strong> · Attempt{' '}
                    <strong className="text-emerald-500">#{selectedOrderPolicyAnalysis.nextCountNumber}</strong> of{' '}
                    {exchangePolicy.maxExchangesPerOrder}
                  </p>
                )}
              </div>
            </div>

            {selectedOldOrder && (
              <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[var(--admin-text-muted)]">Original Purchase Summary</span>
                    <div className="font-bold text-[var(--admin-text)]">
                      {selectedOldOrder.customerId || `CUS-${String(selectedOldOrder.phone || selectedOldOrder.id).replace(/\D/g, '').slice(-5)}`} · {selectedOldOrder.customer} ({selectedOldOrder.phone})
                    </div>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[var(--admin-text-muted)]">
                    <div>Order #{selectedOldOrder.orderNumber || selectedOldOrder.id}</div>
                    <div>Purchased: {selectedOldOrder.date ? new Date(selectedOldOrder.date).toLocaleDateString() : '—'}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(selectedOldOrder.items || []).map((it, idx) => (
                    <div key={idx} className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      {it.image && <img src={it.image} alt={it.name} className="w-7 h-7 rounded object-cover" />}
                      <div>
                        <div className="font-semibold text-[var(--admin-text)]">{it.name}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                          Size {it.size || 'Std'} · Qty {it.qty} · ৳{Number(it.price || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedOrderPolicyAnalysis && selectedOrderPolicyAnalysis.violations.length > 0 && (
              <div className="p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Exchange Policy Limit Triggered</div>
                  <div className="text-[11px] mt-0.5">{selectedOrderPolicyAnalysis.violations.join(' ')}</div>
                </div>
              </div>
            )}

            {violatesPriceUpRule && (
              <div className="p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">{isBn ? 'মূল্য সমতা/বৃদ্ধি নীতি লঙ্ঘিত' : 'Exchange Price Rule Violation'}</div>
                  <div className="text-[11px] mt-0.5">
                    Replacement product total (৳{replacementTotal.toLocaleString()}) must be equal to or greater than the original product value (৳{originalOrderValue.toLocaleString()}).
                  </div>
                </div>
              </div>
            )}

            {hasStockIssue && replacementCart.length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-500 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-[11px] font-semibold">
                  {isBn
                    ? 'কার্টের একটি বা একাধিক রিপ্লেসমেন্ট পণ্যের স্টক অপর্যাপ্ত।'
                    : 'One or more replacement items exceed available showroom/warehouse stock.'}
                </div>
              </div>
            )}

            {formError && (
              <div className="p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-[var(--admin-error-text)]">
                {formError}
              </div>
            )}

            {/* Add Replacement Product Line */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
              <div className="font-bold text-[var(--admin-text)] flex items-center justify-between">
                <span>{isBn ? 'রিপ্লেসমেন্ট পণ্য যোগ করুন' : 'Add Replacement Item(s)'}</span>
                <span className="text-[11px] text-[var(--admin-text-muted)]">Multi-dress cart supported</span>
              </div>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={productSearchQuery}
                  onChange={(e) => {
                    const val = e.target.value;
                    setProductSearchQuery(val);
                    const q = val.trim().toLowerCase();
                    const firstMatch = products.find(
                      (p) =>
                        !q ||
                        p.name.toLowerCase().includes(q) ||
                        (p.sku || '').toLowerCase().includes(q) ||
                        String(p.id).includes(q)
                    );
                    if (firstMatch) setSelectedReplacementProductId(String(firstMatch.id));
                  }}
                  placeholder={isBn ? 'পণ্য / ড্রেস নাম, কোড বা SKU খুঁজুন...' : 'Search replacement product by Name, Code, or SKU...'}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={selectedReplacementProductId}
                  onChange={(e) => setSelectedReplacementProductId(e.target.value)}
                  className="sm:col-span-6 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  {replacementProductOptions.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.name} ({p.sku} · ৳{(p.offer > 0 ? p.offer : p.price).toLocaleString()} · {p.stock} stk)
                    </option>
                  ))}
                </select>
                <select
                  value={newSize}
                  onChange={(e) => setNewSize(e.target.value)}
                  className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                >
                  {['34', '36', '38', '40', '42', '44', '46', '48', '50', '52', '54', '56', 'Free Size'].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={replacementQty}
                  onChange={(e) => setReplacementQty(Math.max(1, Number(e.target.value)))}
                  className="sm:col-span-2 px-2.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddReplacementToCart}
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white font-bold cursor-pointer"
                >
                  + Add
                </button>
              </div>

              {replacementCart.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
                  {replacementCart.map((line) => {
                    const matchedProd = products.find((p) => p.id === line.productId);
                    const thumb = line.image || matchedProd?.image;
                    const lowStock = !matchedProd || Number(matchedProd.stock || 0) < line.qty;
                    return (
                      <div key={line.lineId} className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                        <div className="flex items-center gap-2.5 min-w-0">
                          {thumb && (
                            <img src={thumb} alt={line.name} className="w-8 h-8 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="font-semibold text-[var(--admin-text)] truncate">{line.name}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                              {line.sku} · Size {line.size}
                              {lowStock && <span className="ml-2 text-amber-500 font-bold">(Low Stock: {matchedProd?.stock || 0})</span>}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 font-mono">
                          <input
                            type="number"
                            min={1}
                            value={line.qty}
                            onChange={(e) =>
                              setReplacementCart((prev) =>
                                prev.map((x) => (x.lineId === line.lineId ? { ...x, qty: Math.max(1, Number(e.target.value)) } : x))
                              )
                            }
                            className="w-14 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-center"
                          />
                          <span>× ৳{line.unitPrice.toLocaleString()}</span>
                          <span className="font-bold text-[#2563EB]">= ৳{(line.qty * line.unitPrice).toLocaleString()}</span>
                          <button
                            type="button"
                            onClick={() => setReplacementCart((prev) => prev.filter((x) => x.lineId !== line.lineId))}
                            className="text-rose-500 hover:text-rose-400 px-1.5 font-bold cursor-pointer"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">Exchange Type</label>
                <select
                  value={exchangeType}
                  onChange={(e) => setExchangeType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="size">Size Exchange (Same Style)</option>
                  <option value="product">Product Exchange (Style Swap)</option>
                  <option value="partial">Partial Order Exchange</option>
                  <option value="multi">Multi-Item Exchange</option>
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">Outbound Courier / Delivery Rider</label>
                <select
                  value={dispatchCourierChoice}
                  onChange={(e) => setDispatchCourierChoice(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <optgroup label="Courier Services">
                    {activeCouriers.map((c) => (
                      <option key={c.id} value={c.name}>
                        {c.name}
                      </option>
                    ))}
                    {!activeCouriers.some((c) => c.name === 'Steadfast Courier') && (
                      <option value="Steadfast Courier">Steadfast Courier</option>
                    )}
                  </optgroup>
                  {activeDeliveryMen.length > 0 && (
                    <optgroup label="Personal Delivery Men">
                      {activeDeliveryMen.map((dm) => (
                        <option key={dm.id} value={`DM:${dm.id}`}>
                          {dm.name} ({dm.phone})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">Delivery Fee Payer</label>
                <select
                  value={feePayer}
                  onChange={(e) => setFeePayer(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                >
                  <option value="customer">Customer Pays (৳{deliveryCharge})</option>
                  <option value="store">Company Absorbs (৳0 Billed)</option>
                  <option value="split">50/50 Split (৳{Math.round(deliveryCharge / 2)})</option>
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] font-semibold mb-1">Base Delivery Charge (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={deliveryCharge}
                  onChange={(e) => setDeliveryCharge(Math.max(0, Number(e.target.value)))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                />
              </div>

              <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] font-semibold mb-1">Inbound Return Tracking Ref</label>
                  <input
                    value={returnTrackingCode}
                    onChange={(e) => setReturnTrackingCode(e.target.value)}
                    placeholder="Auto-generated if blank"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] font-semibold mb-1">Exchange Reason & Note</label>
                  <input
                    value={formNote}
                    onChange={(e) => setFormNote(e.target.value)}
                    placeholder="e.g., Upgrade style + size 40"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Financial Preview Bar */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 font-mono tabular-nums">
              <div>
                <span className="text-[var(--admin-text-muted)]">Orig: </span>
                <strong className="text-[var(--admin-text)]">৳{originalOrderValue.toLocaleString()}</strong>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)]">Replacement: </span>
                <strong className={violatesPriceUpRule ? 'text-rose-500' : 'text-emerald-500'}>
                  ৳{replacementTotal.toLocaleString()}
                </strong>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)]">Price Diff: </span>
                <strong className={priceDifference >= 0 ? 'text-emerald-500' : 'text-rose-500'}>
                  {priceDifference >= 0 ? `+৳${priceDifference.toLocaleString()}` : `-৳${Math.abs(priceDifference).toLocaleString()}`}
                </strong>
              </div>
              <div>
                <span className="text-[var(--admin-text-muted)]">Net COD: </span>
                <strong className="text-[#2563EB]">
                  ৳{Math.max(0, priceDifference + effectiveCustomerDeliveryFee).toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                disabled={
                  isSubmitting ||
                  !canCreate ||
                  !selectedOldOrder ||
                  replacementCart.length === 0 ||
                  violatesPriceUpRule ||
                  hasStockIssue ||
                  Boolean(selectedOrderPolicyAnalysis?.violations.length)
                }
                className="px-5 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] disabled:opacity-50 text-white keep-white font-bold cursor-pointer"
              >
                {isSubmitting
                  ? 'Saving Exchange...'
                  : isBn
                  ? 'টু-ওয়ে এক্সচেঞ্জ বিল ও রিপ্লেসমেন্ট তৈরি করুন'
                  : 'Create Exchange Bill & Dispatch Replacement'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* TAB 4: EXCHANGE ORDERS (Paired Original vs Replacement) */}
      {activeTab === 'orders' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                <tr>
                  <th className="p-3.5">Exchange #</th>
                  <th className="p-3.5">Preserved Original Order</th>
                  <th className="p-3.5">Linked Replacement Order</th>
                  <th className="p-3.5">Lock & Receiving</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {exchanges.map((ex) => {
                  const orig = orders.find((o) => String(o.id) === String(ex.orderId));
                  const repl = ex.replacementOrderId
                    ? orders.find((o) => String(o.id) === String(ex.replacementOrderId))
                    : undefined;
                  return (
                    <tr key={ex.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5 font-mono font-bold text-[var(--admin-soft-text)]">
                        {ex.exchangeNumber || `EXC-${ex.id}`}
                        <div className="text-[10px] text-[var(--admin-text-muted)] font-normal">Chain #{ex.exchangeCountNumber || 1}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-mono font-bold text-[var(--admin-text)]">
                          #{orig?.orderNumber || ex.orderId} · <span className="text-[var(--admin-soft-text)]">{orig?.status || 'Exchanged'}</span>
                        </div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">Permanently Preserved ({ex.oldDress})</div>
                      </td>
                      <td className="p-3.5">
                        {repl ? (
                          <>
                            <div className="font-mono font-bold text-emerald-500">
                              #{repl.orderNumber || repl.id} · {repl.status}
                            </div>
                            <div className="text-[11px] text-[var(--admin-text-muted)]">{ex.newDress}</div>
                          </>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {ex.receivedAccepted ? (
                          <span className="text-emerald-500 font-semibold">Unlocked & Accepted</span>
                        ) : (
                          <span className="text-amber-500 font-semibold">Delivery Locked Until Accepted</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: EXCHANGE RECEIVING & ACCEPTANCE LOCK */}
      {activeTab === 'receiving' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'রিসিভিং কিউ (মূল পণ্য অপেক্ষমাণ)' : 'Receiving Verification Queue'}
            </h3>
            <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
              {exchanges.map((ex) => {
                const isSel = receivingTarget?.id === ex.id;
                const locked = ex.deliveryStatusLocked !== false && !ex.receivedAccepted;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setReceivingTargetId(ex.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      isSel
                        ? 'bg-[#0F2342]/10 border-[#2563EB]'
                        : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] hover:border-[#2563EB]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-[var(--admin-soft-text)]">
                        {ex.exchangeNumber || `EXC-${ex.id}`}
                      </span>
                      <span className={`font-semibold text-[11px] ${locked ? 'text-amber-500' : 'text-emerald-500'}`}>
                        {locked ? '🔒 Locked' : '✓ Accepted'}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--admin-text)] font-semibold mt-1">{ex.customer}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] truncate">Return Item: {ex.oldDress}</div>
                    {ex.assignedReceivingStaffName && (
                      <div className="text-[10px] text-sky-500 mt-1">
                        Assigned to: {ex.assignedReceivingStaffName}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-7 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
            {!receivingTarget ? (
              <div className="py-12 text-center text-[var(--admin-text-muted)]">Select an exchange request on the left to inspect & receive.</div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--admin-border)]">
                  <div>
                    <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                      {receivingTarget.receivedAccepted ? (
                        <Unlock className="w-4 h-4 text-emerald-500" />
                      ) : (
                        <Lock className="w-4 h-4 text-amber-500" />
                      )}
                      <span>
                        {receivingTarget.exchangeNumber || `EXC-${receivingTarget.id}`} — Original Product Receiving Desk
                      </span>
                    </h3>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Expected Returned Product: <strong className="text-[var(--admin-text)]">{receivingTarget.oldDress}</strong>
                    </p>
                  </div>
                </div>

                {/* Auto-Stamped Staff Audit Trail (no manual assignment) */}
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
                  <div>
                    <span className="text-[var(--admin-text-muted)]">Accepted By: </span>
                    <strong className="text-[var(--admin-text)]">{receivingTarget.acceptedBy || '—'}</strong>
                  </div>
                  <div>
                    <span className="text-[var(--admin-text-muted)]">Received By: </span>
                    <strong className="text-[var(--admin-text)]">{receivingTarget.receivedBy || receivingTarget.receivingCheck?.receivedBy || userName}</strong>
                  </div>
                  <div>
                    <span className="text-[var(--admin-text-muted)]">Completed By: </span>
                    <strong className="text-[var(--admin-text)]">{receivingTarget.completedBy || 'Pending'}</strong>
                  </div>
                </div>

                {/* Verification Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                    <input type="checkbox" checked={chkSku} onChange={(e) => setChkSku(e.target.checked)} className="accent-[#0F2342]" />
                    <span>Returned SKU / Style Matches</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                    <input type="checkbox" checked={chkSize} onChange={(e) => setChkSize(e.target.checked)} className="accent-[#0F2342]" />
                    <span>Returned Size Tag Verified</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)]">
                    <input type="checkbox" checked={chkColor} onChange={(e) => setChkColor(e.target.checked)} className="accent-[#0F2342]" />
                    <span>Color / Variant Verified</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[var(--admin-text-muted)]">Qty Received:</span>
                    <input
                      type="number"
                      min={1}
                      value={chkQty}
                      onChange={(e) => setChkQty(Math.max(1, Number(e.target.value)))}
                      className="w-20 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Physical Receiving Condition</label>
                    <select
                      value={chkCondition}
                      onChange={(e) => setChkCondition(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    >
                      <option value="Good / Resellable">Good / Resellable</option>
                      <option value="Damaged">Damaged</option>
                      <option value="Repair Required">Repair Required</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[var(--admin-text-muted)] mb-1">Receiving Verification Note</label>
                    <input
                      value={chkNote}
                      onChange={(e) => setChkNote(e.target.value)}
                      placeholder="Condition details, missing tag, etc."
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    />
                  </div>
                </div>

                {receivingTarget.receivedAccepted ? (
                  <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-500 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>
                        Accepted by <strong>{receivingTarget.receivingCheck?.receivedBy || userName}</strong> · Delivery lock is UNLOCKED.
                      </span>
                    </div>
                    {onNavigate && (
                      <button
                        type="button"
                        onClick={() => onNavigate('goods_received')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white keep-white font-bold text-[11px] cursor-pointer"
                      >
                        Go to Stock Inspection
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <div className="text-[11px] text-amber-500">
                      Delivery stays locked until authorized staff verifies returned garment & clicks Accept.
                    </div>
                    <button
                      type="button"
                      disabled={!canReceive || !canAcceptReceive}
                      onClick={async () => {
                        const checkPayload: ExchangeReceivingCheck = {
                          skuVerified: chkSku,
                          sizeVerified: chkSize,
                          colorVerified: chkColor,
                          qtyVerified: chkQty > 0,
                          conditionStatus: chkCondition,
                          discrepancyNote: chkNote.trim(),
                          receivedBy: userName,
                          receivedAt: new Date().toISOString(),
                          acceptedBy: userName,
                          acceptedAt: new Date().toISOString(),
                        };
                        if (onReceiveAcceptExchange) {
                          await onReceiveAcceptExchange(receivingTarget.id, checkPayload);
                        } else {
                          await onSaveExchange({
                            ...receivingTarget,
                            deliveryStatusLocked: false,
                            receivedAccepted: true,
                            twoWayStatus: 'Received Accepted',
                            receivingCheck: checkPayload,
                          });
                        }
                      }}
                      className="px-5 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] disabled:opacity-40 text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{isBn ? 'গৃহীত পণ্য অনুমোদন করুন (Accept Received)' : 'Accept Received Product'}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: EXCHANGE HISTORY (Chained Tree) */}
      {activeTab === 'history' && (
        <div className="space-y-3">
          {exchanges.map((ex) => (
            <div key={ex.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-soft-text)] flex items-center justify-center font-mono font-bold">
                  #{ex.exchangeCountNumber || 1}
                </div>
                <div>
                  <div className="font-bold text-[var(--admin-text)]">
                    Root Order #{ex.originalOrderId || ex.orderId} → {ex.exchangeNumber || `EXC-${ex.id}`}
                    {ex.replacementOrderId ? ` → Order #${ex.replacementOrderId}` : ''}
                  </div>
                  <div className="text-[var(--admin-text-muted)]">
                    {ex.customer} · {ex.oldDress} &rarr; {ex.newDress}
                  </div>
                </div>
              </div>
              <div className="text-right font-mono text-[11px] text-[var(--admin-text-muted)]">
                <div>{ex.twoWayStatus || ex.status}</div>
                <div className="text-[10px] font-sans">
                  {ex.acceptedBy ? `Accepted: ${ex.acceptedBy}` : ''}{' '}
                  {ex.receivedBy ? `· Received: ${ex.receivedBy}` : ''}{' '}
                  {ex.completedBy ? `· Completed: ${ex.completedBy}` : ''}
                </div>
                <div>{ex.updatedAt ? ex.updatedAt.slice(0, 10) : '—'}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 7: EXCHANGE TRACKING (Separate Original, Replacement & Return Consignments + Lock Guard Test) */}
      {activeTab === 'tracking' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {exchanges.map((ex) => {
            const isLocked = ex.deliveryStatusLocked !== false && !ex.receivedAccepted;
            return (
              <div key={ex.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-[var(--admin-soft-text)]">{ex.exchangeNumber || `EXC-${ex.id}`}</span>
                  <span className={`font-semibold ${isLocked ? 'text-amber-500' : 'text-emerald-500'}`}>
                    {isLocked ? '🔒 Delivery Locked' : '🔓 Delivery Unlocked'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Original Consignment (#{ex.orderId})</span>
                    <span className="font-mono text-[var(--admin-text)]">{ex.originalConsignment?.trackingCode || 'Preserved Exchanged'}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Outbound Replacement</span>
                    <span className="font-mono text-emerald-500">
                      {ex.replacementConsignment?.courierName || 'Courier'} · {ex.replacementConsignment?.trackingCode || '—'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between">
                    <span className="text-[var(--admin-text-muted)]">Inbound Return Pickup</span>
                    <span className="font-mono text-sky-500">
                      {ex.returnConsignment?.trackingCode || 'Pending Pickup'} ({ex.returnConsignment?.status || 'Waiting'})
                    </span>
                  </div>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(ex, 'Delivered')}
                    className="px-3 py-1.5 rounded-lg bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-semibold cursor-pointer"
                  >
                    Mark Delivered
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 8: FINANCIAL SUMMARY */}
      {activeTab === 'financial' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
              <tr>
                <th className="p-3.5">Exchange #</th>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5 text-right">Price Difference</th>
                <th className="p-3.5">Fee Payer</th>
                <th className="p-3.5 text-right">Delivery Billed</th>
                <th className="p-3.5 text-right">Net COD Adjustment</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)] font-mono tabular-nums">
              {exchanges.map((ex) => {
                const diff = Number(ex.priceDifference || 0);
                const fee = Number(ex.charge || 0);
                return (
                  <tr key={ex.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5 text-[var(--admin-soft-text)] font-bold">{ex.exchangeNumber || `EXC-${ex.id}`}</td>
                    <td className="p-3.5 font-sans text-[var(--admin-text)]">{ex.customer}</td>
                    <td className={`p-3.5 text-right font-bold ${diff >= 0 ? 'text-emerald-500' : 'text-amber-500'}`}>
                      {diff >= 0 ? `+৳${diff.toLocaleString()}` : `-৳${Math.abs(diff).toLocaleString()}`}
                    </td>
                    <td className="p-3.5 font-sans capitalize text-[var(--admin-text)]">{ex.deliveryFeePayer || 'customer'}</td>
                    <td className="p-3.5 text-right text-[var(--admin-text)]">৳{fee.toLocaleString()}</td>
                    <td className="p-3.5 text-right font-bold text-[#2563EB]">
                      ৳{Math.max(0, diff + fee).toLocaleString()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 9: AUDIT HISTORY */}
      {activeTab === 'audit' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] divide-y divide-[var(--admin-border)] text-xs">
          {exchangeAuditLogs.length === 0 && inspections.length === 0 ? (
            <div className="p-10 text-center text-[var(--admin-text-muted)]">No exchange or quarantine audit events recorded yet.</div>
          ) : (
            exchangeAuditLogs.slice(0, 60).map((l) => (
              <div key={l.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-[var(--admin-text)] flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{l.action} · #{l.entityId}</span>
                  </div>
                  <div className="text-[var(--admin-text-muted)] mt-0.5">{l.details}</div>
                </div>
                <div className="text-right font-mono text-[11px] text-[var(--admin-text-muted)]">
                  <div>{l.changedBy.userName} ({l.changedBy.role})</div>
                  <div>{new Date(l.timestamp).toLocaleString()}</div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
