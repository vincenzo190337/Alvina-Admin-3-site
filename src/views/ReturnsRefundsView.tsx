import React, { useMemo, useState } from 'react';
import {
  Order,
  Product,
  ReturnInventoryHistoryRecord,
  ReturnProductCondition,
  ReturnRefund,
  ReturnRequestItem,
  ReturnWorkflowStatus,
} from '../types';
import {
  ArrowLeftRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  History,
  Package,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  Truck,
  Trash2,
  X,
} from 'lucide-react';

export interface ProcessReturnPayload {
  returnId: number;
  action: 'review' | 'parcel_in_transit' | 'receive_parcel' | 'update_condition' | 'reject' | 'accept';
  productCondition?: ReturnProductCondition;
  itemConditions?: Record<string, ReturnProductCondition>;
  rejectionReason?: string;
  returnRecord?: ReturnRefund;
}

interface ReturnsRefundsViewProps {
  returns: ReturnRefund[];
  returnInventoryHistory?: ReturnInventoryHistoryRecord[];
  products?: Product[];
  orders?: Order[];
  userRole?: string;
  lang?: 'en' | 'bn';
  onSaveReturn: (record: ReturnRefund) => void;
  onUpdateStatus: (id: number, status: ReturnRefund['status']) => void;
  onDeleteReturn: (id: number) => void;
  onProcessReturn?: (payload: ProcessReturnPayload) => Promise<{ ok: boolean; error?: string }>;
  onNavigateToExchange?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

function classifyProductDivisionLocal(
  prod: Product | null | undefined,
  fallbackName = '',
  fallbackSku = ''
): 'Dress' | 'Skincare' | 'Beauty Parlour' {
  const sku = String(prod?.sku || fallbackSku || '').trim().toUpperCase();
  const cat = String(prod?.category || '').trim().toLowerCase();
  const name = String(prod?.name || fallbackName || '').trim().toLowerCase();

  if (sku.startsWith('BK-') || sku.startsWith('BEAUTY-') || cat.includes('beauty parlour') || cat.includes('salon')) {
    return 'Beauty Parlour';
  }
  const skincareRegex = /skin|serum|cleanser|moistur|sunscreen|cream|toner|lotion|mask|lip|face\s*wash|glow|night|eye|soap|peel|ampoule|essence/i;
  if (
    prod?.productDivision === 'Skincare' ||
    prod?.mainDepartment === 'Skincare' ||
    skincareRegex.test(cat) ||
    skincareRegex.test(name) ||
    sku.startsWith('SK-') ||
    sku.startsWith('ALV-SK')
  ) {
    return 'Skincare';
  }
  return 'Dress';
}

function getEffectiveWorkflowStatus(r: ReturnRefund): ReturnWorkflowStatus {
  if (r.workflowStatus) return r.workflowStatus;
  if (r.status === 'Rejected') return 'Rejected';
  if (r.status === 'Approved' || r.status === 'Refunded') return 'Completed';
  return 'Requested';
}

export const ReturnsRefundsView: React.FC<ReturnsRefundsViewProps> = ({
  returns,
  returnInventoryHistory = [],
  products = [],
  orders = [],
  userRole = 'Admin',
  lang = 'bn',
  onSaveReturn,
  onUpdateStatus,
  onDeleteReturn,
  onProcessReturn,
  onNavigateToExchange,
  onNotify,
}) => {
  const isBn = lang === 'bn';

  const [activeViewTab, setActiveViewTab] = useState<
    'All' | ReturnWorkflowStatus | 'Inventory History'
  >('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<
    'All' | 'Dress Inventory' | 'Skincare Inventory' | 'Beauty Parlour Service'
  >('All');

  // Create Return form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [customer, setCustomer] = useState('');
  const [phone, setPhone] = useState('');
  const [productName, setProductName] = useState('');
  const [productCode, setProductCode] = useState('');
  const [returnQty, setReturnQty] = useState<number>(1);
  const [selectedDivision, setSelectedDivision] = useState<'Dress' | 'Skincare' | 'Beauty Parlour'>('Dress');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isProductPickerOpen, setIsProductPickerOpen] = useState(false);
  const [productSearchTerm, setProductSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [refundAmount, setRefundAmount] = useState<number>(1500);
  const [refundMethod, setRefundMethod] = useState<ReturnRefund['refundMethod']>('bKash');
  const [reason, setReason] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Per-return item condition overrides before Accept
  const [conditionDrafts, setConditionDrafts] = useState<Record<string, ReturnProductCondition>>({});
  const [processingReturnId, setProcessingReturnId] = useState<number | null>(null);
  const [rejectModalReturn, setRejectModalReturn] = useState<ReturnRefund | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');

  // Super Edit active return target
  const [editingReturn, setEditingReturn] = useState<ReturnRefund | null>(null);
  const [isSuperEditPickerOpen, setIsSuperEditPickerOpen] = useState(false);
  const [superEditSearchTerm, setSuperEditSearchTerm] = useState('');

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (rejectModalReturn) setRejectModalReturn(null);
        else if (isProductPickerOpen) setIsProductPickerOpen(false);
        else if (editingReturn) setEditingReturn(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rejectModalReturn, isProductPickerOpen, editingReturn, isFormOpen]);

  const canSuperEdit = userRole === 'Admin' || userRole === 'Super Admin' || userRole === 'Manager' || userRole === 'Merchant';

  const categories = ['All', 'Three Piece', 'Kurti', 'Saree', 'Co-ord Set', 'Anarkali', 'Maxi & Dress', 'Skincare'];

  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.sku.toLowerCase().includes(productSearchTerm.toLowerCase()) ||
      p.category.toLowerCase().includes(productSearchTerm.toLowerCase());
    const matchesCat =
      selectedCategoryFilter === 'All' ||
      p.category === selectedCategoryFilter ||
      (selectedCategoryFilter === 'Skincare' && classifyProductDivisionLocal(p) === 'Skincare');
    return matchesSearch && matchesCat;
  });

  const superEditFilteredProducts = products.filter((p) =>
    p.name.toLowerCase().includes(superEditSearchTerm.toLowerCase()) ||
    p.sku.toLowerCase().includes(superEditSearchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(superEditSearchTerm.toLowerCase())
  );

  const handleSelectProduct = (p: Product) => {
    setSelectedProduct(p);
    setProductName(p.name);
    setProductCode(p.sku);
    setSelectedDivision(classifyProductDivisionLocal(p));
    setRefundAmount(p.offer > 0 ? p.offer : p.price);
    setIsProductPickerOpen(false);
  };

  const handleLookupOrder = (val: string) => {
    setOrderId(val);
    const clean = val.replace(/^#/, '').trim();
    if (!clean) return;
    const found = orders.find(
      (o) => !o.deletedAt && (String(o.id) === clean || String(o.orderNumber || '').replace(/^#/, '') === clean)
    );
    if (found) {
      setCustomer(found.customer || '');
      setPhone(found.phone || '');
      if (Array.isArray(found.items) && found.items.length > 0) {
        const first = found.items[0];
        const matchedProd = products.find((p) => p.id === first.productId || p.name === first.name);
        if (matchedProd) setSelectedProduct(matchedProd);
        setProductName(first.name);
        setProductCode(first.sku || matchedProd?.sku || String(first.productId || 'N/A'));
        setReturnQty(Math.max(1, Number(first.qty || 1)));
        setSelectedDivision(classifyProductDivisionLocal(matchedProd, first.name, first.sku));
        setRefundAmount(Number(first.price || found.total || 0) * Math.max(1, Number(first.qty || 1)));
      }
    }
  };

  const handleSelectProductForEdit = (p: Product) => {
    if (editingReturn) {
      setEditingReturn({
        ...editingReturn,
        productName: p.name,
        productCode: p.sku,
        division: classifyProductDivisionLocal(p),
        refundAmount: p.offer > 0 ? p.offer : p.price,
      });
      setIsSuperEditPickerOpen(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || !customer.trim() || !phone.trim() || !productName.trim()) {
      setFormError(isBn ? 'Order ID, কাস্টমার তথ্য এবং প্রোডাক্টের নাম আবশ্যক।' : 'Order ID, customer info, and returned product name are required.');
      return;
    }
    setFormError(null);

    const now = new Date().toISOString();
    const id = Date.now();
    const cleanOrd = orderId.trim().replace(/^#/, '');
    const qty = Math.max(1, returnQty);
    const unitPrice = qty > 0 ? Math.round(Math.max(0, refundAmount) / qty) : Math.max(0, refundAmount);
    const returnRefId = `RET-${cleanOrd}-${String(id).slice(-4)}`;

    const singleItem: ReturnRequestItem = {
      itemId: `${id}-1`,
      productId: selectedProduct?.id,
      productCode: productCode.trim() || selectedProduct?.sku || 'N/A',
      productName: productName.trim(),
      category: selectedProduct?.category || selectedDivision,
      division: selectedDivision,
      orderedQty: qty,
      returnQty: qty,
      unitPrice,
      refundSubtotal: Math.max(0, refundAmount),
      condition: 'Restock',
      stockProcessed: false,
    };

    const item: ReturnRefund = {
      id,
      returnRefId,
      orderId: cleanOrd,
      orderNumber: cleanOrd,
      customer: customer.trim(),
      phone: phone.trim(),
      productName: productName.trim(),
      productCode: singleItem.productCode,
      quantity: qty,
      division: selectedDivision,
      items: [singleItem],
      refundAmount: Math.max(0, refundAmount),
      refundMethod,
      reason: reason.trim() || 'Defect / Size issue',
      status: 'Pending',
      workflowStatus: 'Requested',
      parcelStatus: selectedDivision === 'Beauty Parlour' ? 'Not Applicable' : 'Awaiting Pickup',
      productCondition: 'Restock',
      inventoryProcessed: false,
      source: 'Admin',
      createdAt: now,
    };

    onSaveReturn(item);
    onNotify?.('success', isBn ? `রিটার্ন রিকোয়েস্ট তৈরি হয়েছে (${returnRefId})।` : `Return request created (${returnRefId}).`);
    setIsFormOpen(false);
    setOrderId('');
    setCustomer('');
    setPhone('');
    setProductName('');
    setProductCode('');
    setReturnQty(1);
    setSelectedProduct(null);
    setReason('');
  };

  const getNormalizedItems = (r: ReturnRefund): ReturnRequestItem[] => {
    if (Array.isArray(r.items) && r.items.length > 0) return r.items;
    const qty = Math.max(1, Number(r.quantity || 1));
    const matchedProd = products.find(
      (p) =>
        (r.productCode && p.sku?.toLowerCase() === r.productCode.toLowerCase()) ||
        p.name.toLowerCase() === r.productName.toLowerCase()
    );
    const division = r.division || classifyProductDivisionLocal(matchedProd, r.productName, r.productCode);
    return [
      {
        itemId: `${r.id}-1`,
        productId: matchedProd?.id,
        productCode: r.productCode || matchedProd?.sku || 'N/A',
        productName: r.productName,
        category: matchedProd?.category || division,
        division,
        orderedQty: qty,
        returnQty: qty,
        unitPrice: r.refundAmount,
        refundSubtotal: r.refundAmount,
        condition: r.productCondition || 'Restock',
        stockProcessed: Boolean(r.inventoryProcessed),
      },
    ];
  };

  const getItemCondition = (r: ReturnRefund, item: ReturnRequestItem): ReturnProductCondition => {
    const key = `${r.id}:${item.itemId}`;
    return conditionDrafts[key] || item.condition || r.productCondition || 'Restock';
  };

  const setItemCondition = (r: ReturnRefund, itemId: string, cond: ReturnProductCondition) => {
    setConditionDrafts((prev) => ({ ...prev, [`${r.id}:${itemId}`]: cond }));
  };

  const handleWorkflowAction = async (
    r: ReturnRefund,
    action: ProcessReturnPayload['action'],
    rejectionReason?: string
  ) => {
    if (processingReturnId === r.id) return;
    const items = getNormalizedItems(r);
    const itemConditions: Record<string, ReturnProductCondition> = {};
    items.forEach((it) => {
      itemConditions[it.itemId] = getItemCondition(r, it);
    });

    if (onProcessReturn) {
      setProcessingReturnId(r.id);
      try {
        const res = await onProcessReturn({
          returnId: r.id,
          action,
          productCondition: items[0] ? itemConditions[items[0].itemId] : 'Restock',
          itemConditions,
          rejectionReason,
          returnRecord: r,
        });
        if (!res.ok && res.error) {
          onNotify?.('error', res.error);
        }
      } finally {
        setProcessingReturnId(null);
      }
      return;
    }

    // Fallback if onProcessReturn isn't wired
    const now = new Date().toISOString();
    if (action === 'review') {
      onSaveReturn({ ...r, workflowStatus: 'Under Review', status: 'Pending' });
    } else if (action === 'parcel_in_transit') {
      onSaveReturn({ ...r, workflowStatus: 'Parcel In Transit', parcelStatus: 'In Transit' });
    } else if (action === 'receive_parcel') {
      onSaveReturn({ ...r, workflowStatus: 'Parcel Received', parcelStatus: 'Received', receivedAt: now });
    } else if (action === 'reject') {
      onSaveReturn({
        ...r,
        workflowStatus: 'Rejected',
        status: 'Rejected',
        rejectedAt: now,
        rejectionReason: rejectionReason || 'Rejected by Admin',
      });
    } else if (action === 'accept') {
      onSaveReturn({
        ...r,
        workflowStatus: 'Completed',
        status: 'Approved',
        parcelStatus: 'Received',
        acceptedAt: now,
      });
    }
  };

  const stats = useMemo(() => {
    let pending = 0;
    let received = 0;
    let completed = 0;
    returns.forEach((r) => {
      const wf = getEffectiveWorkflowStatus(r);
      if (wf === 'Requested' || wf === 'Under Review' || wf === 'Parcel In Transit') pending += 1;
      else if (wf === 'Parcel Received') received += 1;
      else if (wf === 'Completed') completed += 1;
    });
    return {
      total: returns.length,
      pending,
      received,
      completed,
      historyCount: returnInventoryHistory.length,
    };
  }, [returns, returnInventoryHistory]);

  const filteredReturns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return returns.filter((r) => {
      const wf = getEffectiveWorkflowStatus(r);
      if (activeViewTab !== 'All' && activeViewTab !== 'Inventory History' && wf !== activeViewTab) {
        return false;
      }
      if (!q) return true;
      return (
        String(r.returnRefId || '').toLowerCase().includes(q) ||
        String(r.orderId || '').toLowerCase().includes(q) ||
        String(r.customer || '').toLowerCase().includes(q) ||
        String(r.phone || '').toLowerCase().includes(q) ||
        String(r.productName || '').toLowerCase().includes(q) ||
        String(r.productCode || '').toLowerCase().includes(q)
      );
    });
  }, [returns, activeViewTab, searchQuery]);

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return returnInventoryHistory.filter((h) => {
      if (historyTypeFilter !== 'All' && h.inventoryType !== historyTypeFilter) return false;
      if (!q) return true;
      return (
        h.productName.toLowerCase().includes(q) ||
        h.productCode.toLowerCase().includes(q) ||
        h.orderId.toLowerCase().includes(q) ||
        h.returnRefId.toLowerCase().includes(q) ||
        h.category.toLowerCase().includes(q) ||
        h.acceptedBy.toLowerCase().includes(q)
      );
    });
  }, [returnInventoryHistory, historyTypeFilter, searchQuery]);

  const workflowTabs: Array<{ id: 'All' | ReturnWorkflowStatus | 'Inventory History'; label: string }> = [
    { id: 'All', label: isBn ? `সব (${returns.length})` : `All (${returns.length})` },
    { id: 'Requested', label: isBn ? 'রিকোয়েস্টেড' : 'Requested' },
    { id: 'Under Review', label: isBn ? 'রিভিউতে' : 'Under Review' },
    { id: 'Parcel In Transit', label: isBn ? 'পার্সেল পথে' : 'In Transit' },
    { id: 'Parcel Received', label: isBn ? 'পার্সেল রিসিভড' : 'Parcel Received' },
    { id: 'Completed', label: isBn ? 'সম্পন্ন' : 'Completed' },
    { id: 'Rejected', label: isBn ? 'বাতিল' : 'Rejected' },
    {
      id: 'Inventory History',
      label: isBn
        ? `ইনভেন্টরি হিস্ট্রি (${returnInventoryHistory.length})`
        : `Inventory History (${returnInventoryHistory.length})`,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'রিটার্ন ও ইনভেন্টরি ম্যানেজমেন্ট' : 'Return & Inventory Management'}</span>
            </h2>
            {onNavigateToExchange && (
              <div className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs ml-0 sm:ml-2">
                <span className="px-2.5 py-1 rounded-lg font-bold bg-[#2563EB] text-white">
                  {isBn ? 'রিটার্ন ও রিফান্ড' : 'Returns & Inventory'}
                </span>
                <button
                  type="button"
                  onClick={onNavigateToExchange}
                  className="px-2.5 py-1 rounded-lg font-semibold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)] transition-all flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeftRight className="w-3 h-3 text-amber-500" />
                  <span>{isBn ? 'ড্রেস এক্সচেঞ্জ' : 'Dress Exchange'}</span>
                </button>
              </div>
            )}
          </div>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'রিটার্ন রিকোয়েস্ট, পার্সেল রিসিভ, কন্ডিশন চেক (Restock / Damaged / Quarantine) এবং বিভাগভিত্তিক স্বয়ংক্রিয় স্টক আপডেট'
              : 'Review customer return requests, receive parcels, inspect condition, and commit division-isolated stock on acceptance'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsFormOpen(!isFormOpen);
            setIsProductPickerOpen(false);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{isBn ? 'নতুন রিটার্ন এন্ট্রি' : 'New Return Request'}</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: isBn ? 'মোট রিটার্ন' : 'Total Requests', value: stats.total },
          { label: isBn ? 'অপেক্ষমাণ / রিভিউ' : 'Pending / Transit', value: stats.pending },
          { label: isBn ? 'পার্সেল রিসিভড' : 'Parcel Received', value: stats.received },
          { label: isBn ? 'সম্পন্ন ও রিস্টক' : 'Completed', value: stats.completed },
          { label: isBn ? 'স্টক হিস্ট্রি এন্ট্রি' : 'Restock Logs', value: stats.historyCount },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <p className="text-[11px] font-medium text-[var(--admin-text-muted)]">{kpi.label}</p>
            <p className="text-xl font-bold text-[var(--admin-text)] mt-1 tabular-nums">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Create New Return Form */}
      {isFormOpen && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-lg space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <div>
              <h3 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'নতুন রিটার্ন রিকোয়েস্ট তৈরি (স্টক এখন আপডেট হবে না)' : 'Create Return Request (Zero stock change until Accept Return)'}
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'Order ID লিখলে অর্ডারের তথ্য অটো-লোড হবে অথবা ক্যাটালগ থেকে প্রোডাক্ট বাছাই করুন'
                  : 'Enter an Order ID to pre-fill details or select a product from catalog'}
              </p>
            </div>
            <button onClick={() => setIsFormOpen(false)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-600 dark:text-rose-300 text-xs flex items-center justify-between">
              <span>{formError}</span>
              <button type="button" onClick={() => setFormError(null)} className="cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Order ID *</label>
              <input
                required
                value={orderId}
                onChange={(e) => handleLookupOrder(e.target.value)}
                placeholder="e.g. ALV-1024"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">Customer Name *</label>
              <input
                required
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                placeholder="Customer Full Name"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'মোবাইল নম্বর *' : 'Phone *'}</label>
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
              />
            </div>

            <div className="sm:col-span-3">
              <div className="flex items-center justify-between mb-1">
                <label className="text-[var(--admin-text)] font-semibold flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#2563EB]" />
                  <span>{isBn ? 'প্রোডাক্ট নির্বাচন *' : 'Returned Product *'}</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsProductPickerOpen(true)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] hover:bg-[#2563EB] hover:text-white font-bold text-[11px] transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Search className="w-3 h-3" />
                  <span>{isBn ? `ক্যাটালগ থেকে বাছুন (${products.length})` : `Pick from Catalog (${products.length})`}</span>
                </button>
              </div>
              <div
                onClick={() => setIsProductPickerOpen(true)}
                className="w-full p-3 bg-[var(--admin-surface-alt)] border border-dashed border-[var(--admin-border)] hover:border-[#2563EB] rounded-xl text-[var(--admin-text)] cursor-pointer flex items-center justify-between transition-all"
              >
                {selectedProduct ? (
                  <div className="flex items-center gap-3">
                    <img
                      src={selectedProduct.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                      alt={selectedProduct.name}
                      className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)]"
                    />
                    <div>
                      <div className="font-bold text-[var(--admin-text)] text-xs">{selectedProduct.name}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                        SKU: {selectedProduct.sku} · {selectedProduct.category} · Stock: {selectedProduct.stock}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-[var(--admin-text-muted)]">
                    <Package className="w-4 h-4 text-[#2563EB]" />
                    <span className="font-medium text-xs">
                      {productName ? `${productName} (${productCode || 'SKU'})` : isBn ? 'ক্লিক করে প্রোডাক্ট বাছাই করুন' : 'Click to pick product from catalog'}
                    </span>
                  </div>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[11px] font-bold">
                  {selectedProduct ? (isBn ? 'পরিবর্তন' : 'Change') : isBn ? 'সিলেক্ট' : 'Select'}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'রিটার্ন সংখ্যা (Qty)' : 'Return Qty'}</label>
              <input
                type="number"
                min={1}
                value={returnQty}
                onChange={(e) => setReturnQty(Math.max(1, Number(e.target.value) || 1))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'বিভাগ (Inventory Bucket)' : 'Division / Inventory'}</label>
              <select
                value={selectedDivision}
                onChange={(e) => setSelectedDivision(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                <option value="Dress">Dress Inventory</option>
                <option value="Skincare">Skincare Inventory</option>
                <option value="Beauty Parlour">Beauty Parlour Service (No Stock)</option>
              </select>
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'রিফান্ড পরিমাণ (৳)' : 'Refund Amount (৳)'}</label>
              <input
                type="number"
                min={0}
                required
                value={refundAmount}
                onChange={(e) => setRefundAmount(Number(e.target.value))}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono font-bold"
              />
            </div>

            <div>
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'রিফান্ড মাধ্যম' : 'Refund Method'}</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value as any)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              >
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Bank">Bank Transfer</option>
                <option value="Store Credit">Store Credit</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[var(--admin-text)] mb-1 font-semibold">{isBn ? 'রিটার্ন কারণ' : 'Return Reason'}</label>
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={isBn ? 'যেমন: ফ্যাব্রিক ত্রুটি / সাইজ ইস্যু' : 'e.g. Fabric defect / Wrong size'}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="col-span-full pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl text-xs text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-all cursor-pointer"
              >
                {isBn ? 'রিটার্ন রিকোয়েস্ট তৈরি করুন' : 'Create Return Request'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Product Picker Modal */}
      {isProductPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#2563EB]" />
                  <span>{isBn ? 'প্রোডাক্ট ক্যাটালগ থেকে নির্বাচন করুন' : 'Select Returned Product'}</span>
                </h3>
                <p className="text-xs text-[var(--admin-text-muted)]">
                  {products.length} {isBn ? 'টি প্রোডাক্ট' : 'products available'}
                </p>
              </div>
              <button onClick={() => setIsProductPickerOpen(false)} className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-col sm:flex-row items-center gap-2">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-[#2563EB] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={productSearchTerm}
                  onChange={(e) => setProductSearchTerm(e.target.value)}
                  placeholder={isBn ? 'নাম, SKU বা ক্যাটাগরি দিয়ে খুঁজুন...' : 'Search by name, SKU, or category...'}
                  className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none"
                />
              </div>
              <div className="flex items-center gap-1 overflow-x-auto w-full sm:w-auto py-1">
                {categories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setSelectedCategoryFilter(c)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 cursor-pointer ${
                      selectedCategoryFilter === c
                        ? 'bg-[#2563EB] text-white'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text)]'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 overflow-y-auto space-y-2 flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {filteredProducts.map((p) => {
                  const price = p.offer > 0 ? p.offer : p.price;
                  const div = classifyProductDivisionLocal(p);
                  return (
                    <div
                      key={p.id}
                      onClick={() => handleSelectProduct(p)}
                      className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#2563EB] border border-[var(--admin-border)] flex items-center justify-between gap-3 cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={p.image || '/src/assets/images/fashion_organza_dress_1791729125639.jpg'}
                          alt={p.name}
                          className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[var(--admin-border)]"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--admin-text)] truncate text-xs">{p.name}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)] font-mono flex items-center gap-1.5 flex-wrap">
                            <span>{p.sku}</span>
                            <span>·</span>
                            <span>{div}</span>
                            <span>·</span>
                            <span>Stock: {p.stock}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs tabular-nums">৳{price}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filter & View Switcher Bar */}
      <div className="p-3 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {workflowTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveViewTab(t.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeViewTab === t.id
                  ? 'bg-[#2563EB] text-white'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {activeViewTab === 'Inventory History' && (
            <select
              value={historyTypeFilter}
              onChange={(e) => setHistoryTypeFilter(e.target.value as any)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
            >
              <option value="All">{isBn ? 'সকল ইনভেন্টরি' : 'All Inventories'}</option>
              <option value="Dress Inventory">Dress Inventory</option>
              <option value="Skincare Inventory">Skincare Inventory</option>
              <option value="Beauty Parlour Service">Beauty Parlour Service</option>
            </select>
          )}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'Order, RET ID, কাস্টমার বা SKU...' : 'Search Order, RET ID, SKU...'}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-56"
            />
          </div>
        </div>
      </div>

      {/* INVENTORY HISTORY VIEW (All 13 Required Fields) */}
      {activeViewTab === 'Inventory History' ? (
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
                <History className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'রিটার্ন ইনভেন্টরি আপডেট হিস্ট্রি' : 'Return Inventory Update History'}</span>
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'Accept Return করার পর Dress, Skincare ও Beauty Parlour-এর প্রতিটি ইনভেন্টরি পরিবর্তনের পূর্ণাঙ্গ রেকর্ড'
                  : 'Immutable audit ledger of Dress, Skincare & Beauty Parlour stock updates on Accept Return'}
              </p>
            </div>
            <span className="text-xs text-[var(--admin-text-muted)] tabular-nums">
              {filteredHistory.length} {isBn ? 'টি রেকর্ড' : 'entries'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Date & Time</th>
                  <th className="py-2.5 px-3">Return Ref ID</th>
                  <th className="py-2.5 px-3">Order ID</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">Product Code / SKU</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Inventory Type</th>
                  <th className="py-2.5 px-3">Condition</th>
                  <th className="py-2.5 px-3 text-right">Return Qty</th>
                  <th className="py-2.5 px-3 text-right">Stock Before</th>
                  <th className="py-2.5 px-3 text-right">Stock Added</th>
                  <th className="py-2.5 px-3 text-right">Stock After</th>
                  <th className="py-2.5 px-3">Accepted By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="py-10 text-center text-[var(--admin-text-muted)]">
                      {isBn
                        ? 'এখনো কোনো রিটার্ন Accept করে ইনভেন্টরি আপডেট করা হয়নি।'
                        : 'No return inventory updates recorded yet. Stock updates appear once a return is accepted.'}
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((h) => (
                    <tr key={h.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--admin-text-muted)] whitespace-nowrap">
                        {new Date(h.acceptedAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-[#2563EB] whitespace-nowrap">{h.returnRefId}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold text-[var(--admin-text)] whitespace-nowrap">#{h.orderId}</td>
                      <td className="py-2.5 px-3 font-semibold text-[var(--admin-text)]">{h.productName}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--admin-text-muted)]">{h.productCode}</td>
                      <td className="py-2.5 px-3 text-[var(--admin-text)]">{h.category}</td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            h.inventoryType === 'Skincare Inventory'
                              ? 'bg-pink-500/15 text-pink-600 dark:text-pink-400'
                              : h.inventoryType === 'Beauty Parlour Service'
                              ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                          }`}
                        >
                          {h.inventoryType}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            h.productCondition === 'Restock'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                              : h.productCondition === 'Damaged'
                              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-400'
                              : 'bg-amber-500/15 text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {h.productCondition}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums">{h.returnQuantity}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">{h.stockBefore}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                        {h.stockAdded > 0 ? `+${h.stockAdded}` : '0'}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold tabular-nums text-[var(--admin-text)]">{h.stockAfter}</td>
                      <td className="py-2.5 px-3 text-[var(--admin-text)] whitespace-nowrap">{h.acceptedBy}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* RETURNS WORKFLOW TABLE */
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'কাস্টমার রিটার্ন ও ইনভেন্টরি রিস্টক কিউ' : 'Customer Return & Inventory Approval Queue'}
              </span>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'পার্সেল রিসিভ করে প্রতিটি আইটেমের কন্ডিশন সিলেক্ট করুন এবং Accept Return ক্লিক করে স্টক আপডেট করুন'
                  : 'Receive parcel, inspect condition per item (Restock / Damaged / Quarantine), then click Accept Return to commit stock'}
              </p>
            </div>
            <span className="text-xs text-[var(--admin-text-muted)] tabular-nums">
              {filteredReturns.length} {isBn ? 'টি রেকর্ড' : 'records'}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2.5 px-3">Return & Order</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Returned Items & Condition</th>
                  <th className="py-2.5 px-3">Refund</th>
                  <th className="py-2.5 px-3">Workflow & Parcel</th>
                  <th className="py-2.5 px-3 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredReturns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'এই ফিল্টারে কোনো রিটার্ন রেকর্ড পাওয়া যায়নি।' : 'No return records match this filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredReturns.map((r, idx) => {
                    const wf = getEffectiveWorkflowStatus(r);
                    const items = getNormalizedItems(r);
                    const isLocked = Boolean(r.inventoryProcessed) || wf === 'Completed' || wf === 'Rejected';
                    const isBusy = processingReturnId === r.id;

                    return (
                      <tr key={`return-${r.id}-${idx}`} className="hover:bg-[var(--admin-soft-bg)] align-top">
                        <td className="py-3 px-3 whitespace-nowrap">
                          <div className="font-mono font-bold text-[#2563EB]">
                            {r.returnRefId || `RET-${r.orderId}-${String(r.id).slice(-4)}`}
                          </div>
                          <div className="font-mono font-semibold text-[var(--admin-text)] mt-0.5">#{r.orderId}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                            {r.source || 'Admin'} {r.createdAt ? `· ${r.createdAt.slice(0, 10)}` : ''}
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div className="font-semibold text-[var(--admin-text)]">{r.customer}</div>
                          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{r.phone}</div>
                          {r.reason && (
                            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 max-w-[180px] truncate" title={r.reason}>
                              {r.reason}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3 min-w-[290px]">
                          <div className="space-y-1.5">
                            {items.map((it) => {
                              const currentCond = getItemCondition(r, it);
                              return (
                                <div
                                  key={it.itemId}
                                  className="p-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="font-semibold text-[var(--admin-text)] text-xs flex items-center gap-1.5">
                                      <span className="truncate max-w-[170px]">{it.productName}</span>
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                                          it.division === 'Skincare'
                                            ? 'bg-pink-500/15 text-pink-600 dark:text-pink-400'
                                            : it.division === 'Beauty Parlour'
                                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                                            : 'bg-blue-500/15 text-blue-600 dark:text-blue-400'
                                        }`}
                                      >
                                        {it.division}
                                      </span>
                                    </div>
                                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)] tabular-nums">
                                      SKU: {it.productCode} {it.size ? `· ${it.size}` : ''} · Qty: {it.returnQty}/{it.orderedQty}
                                    </div>
                                  </div>

                                  <select
                                    disabled={isLocked}
                                    value={currentCond}
                                    onChange={(e) => setItemCondition(r, it.itemId, e.target.value as ReturnProductCondition)}
                                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold outline-none ${
                                      isLocked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'
                                    } bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)]`}
                                  >
                                    <option value="Restock">Restock (Add Stock)</option>
                                    <option value="Damaged">Damaged (No Sellable Stock)</option>
                                    <option value="Quarantine">Quarantine (Hold)</option>
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap tabular-nums">
                          <div className="font-mono font-bold text-rose-600 dark:text-rose-400">৳{r.refundAmount}</div>
                          <div className="text-[11px] text-[#2563EB] font-medium">{r.refundMethod}</div>
                        </td>

                        <td className="py-3 px-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                              wf === 'Completed'
                                ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                                : wf === 'Rejected'
                                ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
                                : wf === 'Parcel Received'
                                ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30'
                                : 'bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border-[var(--admin-border)]'
                            }`}
                          >
                            {wf}
                          </span>
                          <div className="text-[10px] text-[var(--admin-text-muted)] mt-1">
                            Parcel: {r.parcelStatus || (wf === 'Completed' ? 'Received' : 'Awaiting Pickup')}
                          </div>
                          {r.inventoryProcessed && (
                            <div className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Inventory Locked</span>
                            </div>
                          )}
                          {r.approvedBy && (
                            <div className="text-[10px] text-[var(--admin-text-muted)]">By: {r.approvedBy}</div>
                          )}
                        </td>

                        <td className="py-3 px-3 text-right">
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {!isLocked && wf === 'Requested' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleWorkflowAction(r, 'review')}
                                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ClipboardCheck className="w-3 h-3 text-[#2563EB]" />
                                <span>{isBn ? 'রিভিউ' : 'Review'}</span>
                              </button>
                            )}

                            {!isLocked && (wf === 'Requested' || wf === 'Under Review') && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleWorkflowAction(r, 'parcel_in_transit')}
                                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Truck className="w-3 h-3 text-amber-500" />
                                <span>{isBn ? 'ইন ট্রানজিট' : 'In Transit'}</span>
                              </button>
                            )}

                            {!isLocked && wf !== 'Parcel Received' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleWorkflowAction(r, 'receive_parcel')}
                                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <PackageCheck className="w-3 h-3 text-blue-500" />
                                <span>{isBn ? 'পার্সেল রিসিভ' : 'Receive Parcel'}</span>
                              </button>
                            )}

                            {!isLocked && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleWorkflowAction(r, 'accept')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>{isBn ? 'অ্যাক্সেপ্ট ও রিস্টক' : 'Accept Return'}</span>
                              </button>
                            )}

                            {!isLocked && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setRejectModalReturn(r);
                                  setRejectReasonInput('');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-rose-600/15 hover:bg-rose-600 hover:text-white text-rose-600 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <ShieldAlert className="w-3 h-3" />
                                <span>{isBn ? 'রিজেক্ট' : 'Reject'}</span>
                              </button>
                            )}

                            {canSuperEdit && (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingReturn({ ...r });
                                  setIsSuperEditPickerOpen(false);
                                }}
                                className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-bold text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer inline-flex items-center gap-1"
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>{isBn ? 'এডিট' : 'Edit'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteReturn(r.id)}
                              className="p-1.5 rounded-lg text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] cursor-pointer"
                              title={isBn ? 'মুছে ফেলুন' : 'Delete'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl shadow-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="font-bold text-sm text-[var(--admin-text)]">
                {isBn ? 'রিটার্ন রিজেক্ট করুন' : 'Reject Return Request'} ({rejectModalReturn.returnRefId || `#${rejectModalReturn.orderId}`})
              </h3>
              <button onClick={() => setRejectModalReturn(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[var(--admin-text-muted)]">
              {isBn
                ? 'রিজেক্ট করলে কোনো ইনভেন্টরি বা স্টক পরিবর্তন হবে না।'
                : 'Rejecting this return guarantees zero inventory/stock modification.'}
            </p>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text)]">
                {isBn ? 'রিজেকশনের কারণ' : 'Rejection Reason'}
              </label>
              <input
                value={rejectReasonInput}
                onChange={(e) => setRejectReasonInput(e.target.value)}
                placeholder={isBn ? 'যেমন: পণ্য ব্যবহৃত বা রিটার্ন সময়সীমা উত্তীর্ণ' : 'e.g. Item used / Return window expired'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectModalReturn(null)}
                className="px-3.5 py-2 rounded-xl text-[var(--admin-text-muted)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = rejectModalReturn;
                  setRejectModalReturn(null);
                  await handleWorkflowAction(target, 'reject', rejectReasonInput.trim() || 'Rejected by Admin');
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                {isBn ? 'রিজেক্ট নিশ্চিত করুন' : 'Confirm Reject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Super Edit Modal */}
      {editingReturn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl shadow-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
              <div>
                <h3 className="font-bold text-[var(--admin-text)] text-sm">
                  {isBn ? `সুপার এডিট: রিটার্ন (#${editingReturn.orderId})` : `Edit Return (#${editingReturn.orderId})`}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn ? 'তথ্য বা রিফান্ড মেথড আপডেট করুন' : 'Update return metadata or refund details'}
                </p>
              </div>
              <button onClick={() => setEditingReturn(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-[var(--admin-text)] mb-1 font-semibold flex items-center justify-between">
                  <span>{isBn ? 'প্রোডাক্ট' : 'Product'}</span>
                  <button
                    type="button"
                    onClick={() => setIsSuperEditPickerOpen(!isSuperEditPickerOpen)}
                    className="text-[#2563EB] font-bold hover:underline cursor-pointer"
                  >
                    {isSuperEditPickerOpen ? (isBn ? 'বন্ধ করুন' : 'Close list') : isBn ? 'ক্যাটালগ থেকে পরিবর্তন' : 'Switch from catalog'}
                  </button>
                </label>
                <div
                  onClick={() => setIsSuperEditPickerOpen(true)}
                  className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:border-[#2563EB] flex items-center justify-between cursor-pointer"
                >
                  <span className="font-bold text-[var(--admin-text)] text-xs">{editingReturn.productName}</span>
                  <span className="text-[10px] text-[#2563EB] font-bold">{isBn ? 'পরিবর্তন' : 'Change'}</span>
                </div>

                {isSuperEditPickerOpen && (
                  <div className="mt-2 p-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl max-h-56 overflow-y-auto space-y-2">
                    <input
                      type="text"
                      value={superEditSearchTerm}
                      onChange={(e) => setSuperEditSearchTerm(e.target.value)}
                      placeholder={isBn ? 'খুঁজুন...' : 'Search...'}
                      className="w-full px-2.5 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] text-xs outline-none"
                    />
                    <div className="space-y-1">
                      {superEditFilteredProducts.map((p) => (
                        <div
                          key={p.id}
                          onClick={() => handleSelectProductForEdit(p)}
                          className="p-1.5 rounded-lg hover:bg-[var(--admin-soft-bg)] flex items-center justify-between text-xs cursor-pointer text-[var(--admin-text)]"
                        >
                          <span className="truncate">{p.name} ({p.sku})</span>
                          <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold">
                            ৳{p.offer > 0 ? p.offer : p.price}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Customer</label>
                  <input
                    value={editingReturn.customer}
                    onChange={(e) => setEditingReturn({ ...editingReturn, customer: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Phone</label>
                  <input
                    value={editingReturn.phone}
                    onChange={(e) => setEditingReturn({ ...editingReturn, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Refund Amount (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={editingReturn.refundAmount}
                    onChange={(e) => setEditingReturn({ ...editingReturn, refundAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">Refund Method</label>
                  <select
                    value={editingReturn.refundMethod}
                    onChange={(e) => setEditingReturn({ ...editingReturn, refundMethod: e.target.value as any })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Bank">Bank Transfer</option>
                    <option value="Store Credit">Store Credit</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1 font-semibold">Reason</label>
                <input
                  value={editingReturn.reason}
                  onChange={(e) => setEditingReturn({ ...editingReturn, reason: e.target.value })}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => setEditingReturn(null)}
                  className="px-4 py-2 rounded-xl text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (editingReturn.status !== 'Approved') {
                      onUpdateStatus(editingReturn.id, editingReturn.status);
                    }
                    onSaveReturn(editingReturn);
                    setEditingReturn(null);
                  }}
                  className="px-5 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
                >
                  {isBn ? 'সংরক্ষণ করুন' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
