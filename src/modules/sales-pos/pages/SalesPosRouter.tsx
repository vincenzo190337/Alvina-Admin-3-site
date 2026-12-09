/**
 * ALVINA ERP - SALES & POS MODULE ROUTER
 * Handles POS Dashboard, Counter Billing, Sales History, Cashier Sessions, POS Exchange/Upgrade, and Live POS Reports.
 */

import React, { useState, useEffect } from 'react';
import { PosBillingView, HeldPosBill } from '../../../views/PosBillingView';
import {
  Product,
  Order,
  OrderStatus,
  PosTransaction,
  SystemConfig,
  CashierSessionRecord,
  ExchangeRecord,
  Warehouse,
  Store,
  StockTransferRecord,
  ALL_SIZES,
} from '../../../types';
import { INITIAL_CONFIG } from '../../../data/initialData';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Receipt,
  Clock,
  Unlock,
  BarChart3,
  Eye,
  X,
  Plus,
  ArrowLeftRight,
  AlertTriangle,
  Wallet,
  Package,
  Printer,
  Users,
  FileText,
  SlidersHorizontal,
  UserCheck,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  PackageCheck,
  Sparkles,
  Shirt,
} from 'lucide-react';
import { InvoiceModal } from '../../../components/InvoiceModal';
import { getProductDivision } from '../../../views/website/helpers';

const HELD_BILLS_STORAGE_KEY = 'alvina_pos_held_bills';

interface SalesPosRouterProps {
  pageId: string;
  products: Product[];
  orders: Order[];
  exchanges?: ExchangeRecord[];
  config?: SystemConfig;
  cashierSessions?: CashierSessionRecord[];
  warehouses?: Warehouse[];
  stores?: Store[];
  stockTransfers?: StockTransferRecord[];
  onSaveStockTransfers?: (next: StockTransferRecord[]) => void;
  onSaveCashierSessions?: (next: CashierSessionRecord[]) => void;
  onApproveCashierDeposit?: (
    sessionId: string,
    depositId: string,
    decision: 'Approved' | 'Rejected'
  ) => Promise<{ ok: boolean; error?: string }>;
  onPosExchange?: (payload: {
    originalOrderId: string;
    customer: string;
    phone: string;
    originalItems: any[];
    replacementItems: any[];
    reason?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onSaveOrder: (order: Order) => void;
  onCompletePosSale?: (order: Order, tx?: PosTransaction) => void;
  heldBills?: HeldPosBill[];
  onParkHeldBill?: (bill: HeldPosBill) => void;
  onResumeHeldBill?: (bill: HeldPosBill) => void;
  onDeleteHeldBill?: (billId: string) => void;
  onUpdateOrderStatus?: (orderId: number, status: OrderStatus | string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  lang?: 'en' | 'bn';
}

export const SalesPosRouter: React.FC<SalesPosRouterProps> = ({
  pageId,
  products,
  orders,
  exchanges = [],
  config,
  cashierSessions = [],
  warehouses = [],
  stores = [],
  stockTransfers = [],
  onSaveStockTransfers,
  onSaveCashierSessions,
  onApproveCashierDeposit,
  onPosExchange,
  onSaveOrder,
  onCompletePosSale,
  heldBills: externalHeldBills,
  onParkHeldBill,
  onResumeHeldBill,
  onDeleteHeldBill,
  onNotify,
  onNavigate,
  userName,
  userRole = 'Admin',
  staffGrantedPermissions = [],
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activeConfig = config || INITIAL_CONFIG;
  const activeOperatorName = userName || activeConfig.user || 'Showroom Staff';

  const posOrders = orders.filter((o) => o.source === 'Showroom POS' && !o.deletedAt);

  const mappedTransactions: PosTransaction[] = posOrders.map((o) => ({
    id: o.invoiceNo || `POS-${o.id}`,
    date: o.date,
    cashier: o.enteredBy || 'Counter Desk',
    customerName: o.customer,
    customerPhone: o.phone,
    items: o.items.map((it) => ({
      name: it.name,
      price: it.price,
      qty: it.qty,
      size: it.size,
    })),
    subtotal: o.subtotal,
    discount: o.discount || 0,
    total: o.total,
    paidAmount: o.advance || o.total,
    changeAmount: Math.max(0, (o.advance || o.total) - o.total),
    paymentType:
      o.paymentMethod === 'bKash' || o.paymentMethod === 'Nagad'
        ? 'bKash / Nagad'
        : o.paymentMethod === 'Bank Transfer' || o.paymentMethod === 'Paid'
        ? 'Card'
        : 'Cash',
    notes: o.note,
  }));

  const [detailOrder, setDetailOrder] = useState<Order | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);

  // Showroom Customers state (§15.3)
  const [showroomCustSearch, setShowroomCustSearch] = useState('');
  const [selectedShowroomCustKey, setSelectedShowroomCustKey] = useState<string | null>(null);

  // Showroom Inventory division filter & search
  const [showroomInvDivision, setShowroomInvDivision] = useState<'All' | 'Dress' | 'Skincare'>('All');
  const [showroomInvSearch, setShowroomInvSearch] = useState('');

  // Cashier Sessions Modals (§16)
  const [isOpeningModal, setIsOpeningModal] = useState(false);
  const [newOpeningCash, setNewOpeningCash] = useState('5000');
  const [newStaffName, setNewStaffName] = useState(activeOperatorName);
  const [newStaffType, setNewStaffType] = useState<'Cashier' | 'Manager' | 'Others'>('Cashier');
  const [newCashierRole, setNewCashierRole] = useState('Counter Desk 01');
  const [newShiftLabel, setNewShiftLabel] = useState('Morning Shift');
  const [staffHistoryFilter, setStaffHistoryFilter] = useState('All');

  const [depositSessionId, setDepositSessionId] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositReference, setDepositReference] = useState('');
  const [depositNote, setDepositNote] = useState('');
  const [approvingDepositId, setApprovingDepositId] = useState<string | null>(null);

  const [adjustmentSessionId, setAdjustmentSessionId] = useState<string | null>(null);
  const [adjustmentAmount, setAdjustmentAmount] = useState('');
  const [adjustmentReason, setAdjustmentReason] = useState('');

  const [sessionProductsModal, setSessionProductsModal] = useState<CashierSessionRecord | null>(null);
  const [sessionStatementModal, setSessionStatementModal] = useState<CashierSessionRecord | null>(null);

  // POS Returns & Multi-Dress Exchange State (§19: new total >= old total)
  const [posExOrderSearch, setPosExOrderSearch] = useState('');
  const [exchangeBillId, setExchangeBillId] = useState<string>('');
  const [posExProductSearch, setPosExProductSearch] = useState('');
  const [exchangeNewProductId, setExchangeNewProductId] = useState<string>('');
  const [exchangeNewSize, setExchangeNewSize] = useState<string>('40');
  const [exchangeNewQty, setExchangeNewQty] = useState<number>(1);
  const [posExReplacementCart, setPosExReplacementCart] = useState<
    Array<{ lineId: string; productId: number; name: string; sku: string; size: string; qty: number; price: number; image?: string }>
  >([]);
  const [posExReason, setPosExReason] = useState('');
  const [exchangeNotice, setExchangeNotice] = useState<string | null>(null);
  const [isPosExSubmitting, setIsPosExSubmitting] = useState(false);

  // Held Bills State (persisted via Laravel API when controlled, fallback localStorage in standalone/demo)
  const [localHeldBills, setLocalHeldBills] = useState<HeldPosBill[]>(() => {
    try {
      const raw = localStorage.getItem(HELD_BILLS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const heldBills = externalHeldBills !== undefined ? externalHeldBills : localHeldBills;
  const [resumedHeldBill, setResumedHeldBill] = useState<HeldPosBill | null>(null);
  const [heldSearch, setHeldSearch] = useState('');
  const [salesSearch, setSalesSearch] = useState('');

  // Stock Requests State
  const showroomLocations = Array.from(
    new Set([
      ...warehouses.filter((w) => w.type === 'Showroom Outlet').map((w) => w.name),
      ...stores.filter((s) => s.type === 'Showroom').map((s) => s.name),
      'Main Showroom',
    ])
  ).filter(Boolean);
  const hubLocations = Array.from(
    new Set([
      ...warehouses.filter((w) => w.type !== 'Showroom Outlet').map((w) => w.name),
      'Central Warehouse',
    ])
  ).filter(Boolean);
  const [reqFromLocation, setReqFromLocation] = useState(hubLocations[0] || 'Central Warehouse');
  const [reqToLocation, setReqToLocation] = useState(showroomLocations[0] || 'Main Showroom');
  const [reqProductId, setReqProductId] = useState<string>(products[0] ? String(products[0].id) : '');
  const [reqQty, setReqQty] = useState<number>(5);
  const [reqNote, setReqNote] = useState('');
  const [reqStatusFilter, setReqStatusFilter] = useState<'All' | 'Pending' | 'In Transit' | 'Completed'>('All');

  useEffect(() => {
    if (externalHeldBills !== undefined) return;
    try {
      localStorage.setItem(HELD_BILLS_STORAGE_KEY, JSON.stringify(localHeldBills));
    } catch {
      // ignore storage quota errors
    }
  }, [localHeldBills, externalHeldBills]);

  const handleParkHeldBill = (bill: HeldPosBill) => {
    if (onParkHeldBill) {
      onParkHeldBill(bill);
    } else {
      setLocalHeldBills((prev) => [bill, ...prev]);
    }
  };

  const handleResumeHeldBill = (bill: HeldPosBill) => {
    setResumedHeldBill(bill);
    if (onResumeHeldBill) {
      onResumeHeldBill(bill);
    } else {
      setLocalHeldBills((prev) => prev.filter((b) => b.id !== bill.id));
    }
    onNavigate('new_sale');
  };

  const canApproveDeposits =
    ['Super Admin', 'Admin', 'Manager'].includes(userRole) ||
    permissionService.hasPermission(userRole, 'cashier.approve_deposit', staffGrantedPermissions);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpeningModal(false);
        setDepositSessionId(null);
        setAdjustmentSessionId(null);
        setSessionProductsModal(null);
        setSessionStatementModal(null);
        setDetailOrder(null);
        setSelectedShowroomCustKey(null);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const getSessionMatchedSales = (s: CashierSessionRecord) => {
    const openedMs = new Date(s.openedAt).getTime();
    const closedMs = s.closedAt ? new Date(s.closedAt).getTime() : Number.MAX_SAFE_INTEGER;
    return posOrders.filter((o) => {
      if (s.soldOrderIds.includes(o.id)) return true;
      const oMs = new Date(o.date).getTime();
      return oMs >= openedMs && oMs <= closedMs;
    });
  };

  const computeSessionFinancials = (s: CashierSessionRecord) => {
    const matchedSales = getSessionMatchedSales(s);
    const totalSales = matchedSales.reduce((sum, o) => sum + Number(o.total || 0), 0);
    const cashSales = matchedSales
      .filter((o) => !['bKash', 'Nagad', 'Bank Transfer'].includes(o.paymentMethod) && !String(o.shippingNote || '').includes('Card'))
      .reduce((sum, o) => sum + Number(o.total || 0), 0);
    const otherPaymentSales = Math.max(0, totalSales - cashSales);
    const totalDeposit = (s.cashDeposits || []).reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const pendingDeposit = (s.cashDeposits || [])
      .filter((d) => !d.status || d.status === 'Pending')
      .reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const approvedDeposit = (s.cashDeposits || [])
      .filter((d) => d.status === 'Approved')
      .reduce((sum, d) => sum + Number(d.amount || 0), 0);
    const adjustmentsSum = (s.adjustments || []).reduce((sum, a) => sum + Number(a.amount || 0), 0);
    const expectedClosingCash = s.openingCash + cashSales + approvedDeposit + adjustmentsSum;
    const closingCash = s.status === 'Closed' && typeof s.closingCash === 'number' ? s.closingCash : expectedClosingCash;
    return {
      matchedSales,
      totalSales,
      cashSales,
      otherPaymentSales,
      totalDeposit,
      pendingDeposit,
      approvedDeposit,
      adjustmentsSum,
      closingCash,
    };
  };

  const handleOpenRegister = () => {
    const newSession: CashierSessionRecord = {
      id: `SES-${Date.now().toString().slice(-4)}`,
      staffName: newStaffName.trim() || activeOperatorName,
      staffType: newStaffType,
      cashierRole: newCashierRole.trim() || 'Counter Desk 01',
      shiftLabel: newShiftLabel.trim() || 'Counter Shift',
      openedAt: new Date().toISOString(),
      openingCash: Math.max(0, Number(newOpeningCash) || 0),
      cashDeposits: [],
      adjustments: [],
      status: 'Open',
      soldOrderIds: [],
    };
    onSaveCashierSessions?.([newSession, ...cashierSessions]);
    setIsOpeningModal(false);
    onNotify?.('success', isBn ? 'নতুন ক্যাশ ড্রয়ার সেশন শুরু হয়েছে।' : 'Cash drawer session opened.');
  };

  const handleAddDeposit = () => {
    if (!depositSessionId || !Number(depositAmount)) return;
    const amt = Math.max(0, Number(depositAmount));
    const next = cashierSessions.map((s) =>
      s.id === depositSessionId
        ? {
            ...s,
            cashDeposits: [
              ...s.cashDeposits,
              {
                id: `dep-${Date.now()}`,
                amount: amt,
                time: new Date().toISOString(),
                note: depositNote.trim() || (isBn ? 'ক্যাশ ডিপোজিট' : 'Cash Deposit'),
                status: 'Pending' as const,
                cashierName: activeOperatorName,
                reference: depositReference.trim() || `REF-${Date.now().toString().slice(-5)}`,
              },
            ],
          }
        : s
    );
    onSaveCashierSessions?.(next);
    setDepositSessionId(null);
    setDepositAmount('');
    setDepositReference('');
    setDepositNote('');
    onNotify?.(
      'info',
      isBn
        ? `৳${amt} ডিপোজিট রিকোয়েস্ট জমা হয়েছে (অনুমোদনের অপেক্ষায়)।`
        : `Deposit request of ৳${amt} submitted (Pending office approval).`
    );
  };

  const handleDepositDecision = async (sessionId: string, depositId: string, decision: 'Approved' | 'Rejected') => {
    if (!canApproveDeposits) {
      onNotify?.('error', 'Missing cashier.approve_deposit permission.');
      return;
    }
    setApprovingDepositId(depositId);
    if (onApproveCashierDeposit) {
      const res = await onApproveCashierDeposit(sessionId, depositId, decision);
      setApprovingDepositId(null);
      if (!res?.ok) {
        onNotify?.('error', res?.error || 'Could not update deposit approval.');
        return;
      }
      onNotify?.('success', `Deposit ${depositId} marked ${decision}.`);
      return;
    }
    const now = new Date().toISOString();
    onSaveCashierSessions?.(
      cashierSessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              cashDeposits: s.cashDeposits.map((d) =>
                d.id === depositId ? { ...d, status: decision, approvedBy: activeOperatorName, approvalTime: now } : d
              ),
            }
          : s
      )
    );
    setApprovingDepositId(null);
    onNotify?.('success', `Deposit ${depositId} marked ${decision}.`);
  };

  const handleAddAdjustment = () => {
    const rawNum = Number(adjustmentAmount);
    if (!adjustmentSessionId || !rawNum || isNaN(rawNum)) return;
    const next = cashierSessions.map((s) =>
      s.id === adjustmentSessionId
        ? {
            ...s,
            adjustments: [
              ...(s.adjustments || []),
              {
                id: `adj-${Date.now()}`,
                amount: rawNum,
                reason: adjustmentReason.trim() || (isBn ? 'ড্রয়ার সমন্বয়' : 'Drawer Adjustment'),
                time: new Date().toISOString(),
                staffName: activeOperatorName,
              },
            ],
          }
        : s
    );
    onSaveCashierSessions?.(next);
    setAdjustmentSessionId(null);
    setAdjustmentAmount('');
    setAdjustmentReason('');
    onNotify?.('success', isBn ? 'সেশন সমন্বয় সংরক্ষিত হয়েছে।' : 'Cashier session adjustment saved.');
  };

  const handleCloseRegister = (s: CashierSessionRecord) => {
    const metrics = computeSessionFinancials(s);
    const next = cashierSessions.map((item) =>
      item.id === s.id
        ? {
            ...item,
            status: 'Closed' as const,
            closedAt: new Date().toISOString(),
            closingCash: metrics.closingCash,
          }
        : item
    );
    onSaveCashierSessions?.(next);
    onNotify?.('info', isBn ? `সেশন ${s.id} ক্লোজ করা হয়েছে।` : `Session ${s.id} closed.`);
  };

  // Showroom Customers Directory & Profile (§15.3)
  if (pageId === 'showroom_customers') {
    const custMap = new Map<
      string,
      {
        key: string;
        name: string;
        phone: string;
        orders: Order[];
        totalSpent: number;
        lastDate: string;
      }
    >();

    posOrders.forEach((o) => {
      const cleanPhone = (o.phone || '').trim();
      const key = cleanPhone && cleanPhone !== '01700000000' ? cleanPhone : `walkin-${(o.customer || 'Walk-in').toLowerCase()}-${o.id}`;
      const existing = custMap.get(key);
      if (existing) {
        existing.orders.push(o);
        existing.totalSpent += Number(o.total || 0);
        if (new Date(o.date).getTime() > new Date(existing.lastDate).getTime()) {
          existing.lastDate = o.date;
        }
      } else {
        custMap.set(key, {
          key,
          name: o.customer || 'Walk-in Customer',
          phone: cleanPhone || '-',
          orders: [o],
          totalSpent: Number(o.total || 0),
          lastDate: o.date,
        });
      }
    });

    const q = showroomCustSearch.trim().toLowerCase();
    const customerList = Array.from(custMap.values())
      .sort((a, b) => new Date(b.lastDate).getTime() - new Date(a.lastDate).getTime())
      .filter((c) => {
        if (!q) return true;
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.orders.some((o) => (o.invoiceNo || String(o.id)).toLowerCase().includes(q))
        );
      });

    const selectedCust = selectedShowroomCustKey ? custMap.get(selectedShowroomCustKey) || null : null;

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'শোরুম কাস্টমার ও ক্রয় ইতিহাস' : 'Showroom Customers Directory'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'শোরুম POS থেকে কেনাকাটা করা কাস্টমারদের বিস্তারিত প্রোফাইল, অর্ডার আইডি এবং পণ্য তালিকা'
                : 'Click any showroom customer to inspect Order IDs, Purchase IDs, products bought, and transaction history'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={showroomCustSearch}
                onChange={(e) => setShowroomCustSearch(e.target.value)}
                placeholder={isBn ? 'নাম, ফোন বা বিল আইডি...' : 'Search name, phone, bill ID...'}
                className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-56"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('new_sale')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer shrink-0"
            >
              {isBn ? '+ নতুন বিল' : '+ New POS Bill'}
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'কাস্টমার' : 'Customer'}</th>
                  <th className="p-3.5">{isBn ? 'অর্ডার আইডি' : 'Order / Bill IDs'}</th>
                  <th className="p-3.5">{isBn ? 'কেনাকাটার সংখ্যা' : 'Purchases'}</th>
                  <th className="p-3.5">{isBn ? 'মোট ব্যয়' : 'Total Spent'}</th>
                  <th className="p-3.5">{isBn ? 'সর্বশেষ তারিখ' : 'Last Purchase'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'প্রোফাইল' : 'Profile'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {customerList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো শোরুম কাস্টমার পাওয়া যায়নি।' : 'No Showroom POS customers recorded yet.'}
                    </td>
                  </tr>
                ) : (
                  customerList.map((c) => (
                    <tr
                      key={c.key}
                      onClick={() => setSelectedShowroomCustKey(c.key)}
                      className="hover:bg-[var(--admin-soft-bg)] cursor-pointer transition-colors"
                    >
                      <td className="p-3.5">
                        <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{c.phone}</div>
                      </td>
                      <td className="p-3.5 font-mono text-[#2563EB]">
                        {c.orders
                          .slice(0, 3)
                          .map((o) => o.invoiceNo || `#${o.id}`)
                          .join(', ')}
                        {c.orders.length > 3 && ` +${c.orders.length - 3}`}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">
                        {c.orders.length} {isBn ? 'টি বিল' : 'bills'}
                      </td>
                      <td className="p-3.5 font-mono font-bold text-emerald-500 tabular-nums">
                        ৳{c.totalSpent.toLocaleString()}
                      </td>
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">
                        {new Date(c.lastDate).toLocaleDateString(isBn ? 'bn-BD' : 'en-US')}
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedShowroomCustKey(c.key);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#0F2342]/10 text-[#2563EB] font-bold text-[11px] cursor-pointer"
                        >
                          {isBn ? 'বিস্তারিত দেখুন' : 'View Profile'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Showroom Customer Profile Modal */}
        {selectedCust && (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setSelectedShowroomCustKey(null)}
          >
            <div
              className="w-full max-w-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-[var(--admin-text)] max-h-[88vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between border-b border-[var(--admin-border)] pb-3">
                <div>
                  <h4 className="font-bold text-base">{selectedCust.name}</h4>
                  <p className="text-xs font-mono text-[var(--admin-text-muted)] mt-0.5">
                    {selectedCust.phone} · {selectedCust.orders.length} {isBn ? 'টি শোরুম অর্ডার' : 'Showroom Purchases'} ·{' '}
                    <span className="text-emerald-500 font-bold">৳{selectedCust.totalSpent.toLocaleString()}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedShowroomCustKey(null)}
                  className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                {selectedCust.orders.map((ord) => (
                  <div key={ord.id} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#2563EB]">
                          {isBn ? 'অর্ডার' : 'Order'} #{ord.id}
                        </span>
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                          {isBn ? 'পারচেজ আইডি:' : 'Purchase ID:'} {ord.invoiceNo || ord.orderNumber || `POS-${ord.id}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                          {new Date(ord.date).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                        </span>
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="px-2 py-0.5 rounded bg-[#0F2342] text-white keep-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Printer className="w-3 h-3" />
                          <span>{isBn ? 'রিসিপ্ট' : 'Print'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-[var(--admin-border)] text-xs">
                      {ord.items.map((it, idx) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            {it.image && <img src={it.image} alt="" className="w-7 h-7 rounded object-cover" />}
                            <div>
                              <div className="font-semibold">{it.name}</div>
                              <div className="text-[10px] text-[var(--admin-text-muted)]">
                                Size: {it.size || 'Std'} · Qty: {it.qty}
                              </div>
                            </div>
                          </div>
                          <span className="font-mono font-bold tabular-nums">৳{(it.price * it.qty).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[var(--admin-border)]">
                      <span className="text-[var(--admin-text-muted)]">
                        {isBn ? 'পেমেন্ট মাধ্যম:' : 'Payment:'} <strong className="text-[var(--admin-text)]">{ord.paymentMethod}</strong> ·{' '}
                        {isBn ? 'ক্যাশিয়ার:' : 'Cashier:'} {ord.enteredBy || 'Counter Desk'}
                      </span>
                      <span className="font-mono font-bold text-emerald-500 tabular-nums">
                        {isBn ? 'মোট:' : 'Paid:'} ৳{ord.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {invoiceOrder && (
          <InvoiceModal
            order={invoiceOrder}
            config={activeConfig}
            initialFormat="sticker80mm"
            lang={lang}
            onClose={() => setInvoiceOrder(null)}
          />
        )}
      </div>
    );
  }

  // Cash Handover & Deposit Approval Reconciliation (§18.1)
  if (pageId === 'cash_handover' || pageId === 'pos_cash_handover') {
    const agg = cashierSessions.reduce(
      (acc, s) => {
        const m = computeSessionFinancials(s);
        acc.opening += Number(s.openingCash || 0);
        acc.totalSales += m.totalSales;
        acc.cashSales += m.cashSales;
        acc.otherSales += m.otherPaymentSales;
        acc.totalDeposit += m.totalDeposit;
        acc.pendingDeposit += m.pendingDeposit;
        acc.approvedDeposit += m.approvedDeposit;
        acc.closingCash += m.closingCash;
        return acc;
      },
      { opening: 0, totalSales: 0, cashSales: 0, otherSales: 0, totalDeposit: 0, pendingDeposit: 0, approvedDeposit: 0, closingCash: 0 }
    );

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Wallet className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'ক্যাশ হ্যান্ডওভার ও ডিপোজিট অনুমোদন' : 'Cash Handover & Deposit Approval Desk'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'ক্যাশিয়ারের জমা দেওয়া ডিপোজিট যাচাই করে অফিস স্টাফ অনুমোদন বা বাতিল করতে পারবেন'
                : 'Authorized office review for cashier deposit requests with separate cash, digital, pending, and approved breakdown'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cashier_sessions')}
            className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
          >
            {isBn ? 'ক্যাশিয়ার সেশন ম্যানেজ' : 'Manage Cashier Sessions'}
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Opening Cash</div>
            <div className="text-xl font-black text-[var(--admin-text)] mt-1 font-mono tabular-nums">৳{agg.opening.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Total Sales</div>
            <div className="text-xl font-black text-[#2563EB] mt-1 font-mono tabular-nums">৳{agg.totalSales.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Cash Sales</div>
            <div className="text-xl font-black text-emerald-500 mt-1 font-mono tabular-nums">৳{agg.cashSales.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Other Payment Sales</div>
            <div className="text-xl font-black text-sky-500 mt-1 font-mono tabular-nums">৳{agg.otherSales.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Total Deposit</div>
            <div className="text-xl font-black text-[var(--admin-text)] mt-1 font-mono tabular-nums">৳{agg.totalDeposit.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-amber-500/30">
            <div className="text-[11px] text-amber-500">Pending Deposit</div>
            <div className="text-xl font-black text-amber-500 mt-1 font-mono tabular-nums">৳{agg.pendingDeposit.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-emerald-500/30">
            <div className="text-[11px] text-emerald-500">Approved Deposit</div>
            <div className="text-xl font-black text-emerald-500 mt-1 font-mono tabular-nums">৳{agg.approvedDeposit.toLocaleString()}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[#0F2342]/10 border border-[#2563EB]/30">
            <div className="text-[11px] text-[#2563EB] font-bold">Closing Cash</div>
            <div className="text-xl font-black text-[#2563EB] mt-1 font-mono tabular-nums">৳{agg.closingCash.toLocaleString()}</div>
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--admin-border)] text-sm font-bold text-[var(--admin-text)]">
            {isBn ? 'ক্যাশ ডিপোজিট অনুমোদন কিউ' : 'Handover & Cash Deposit Approval Queue'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                <tr>
                  <th className="p-3.5">Session / Cashier</th>
                  <th className="p-3.5">Reference & Note</th>
                  <th className="p-3.5">Submitted At</th>
                  <th className="p-3.5">Amount</th>
                  <th className="p-3.5">Approval Status</th>
                  <th className="p-3.5">Reviewed By</th>
                  <th className="p-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {cashierSessions.flatMap((ses) =>
                  ses.cashDeposits.map((dep) => {
                    const st = dep.status || 'Pending';
                    return (
                      <tr key={dep.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3.5">
                          <div className="font-mono font-bold text-[var(--admin-text)]">{ses.id}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            {dep.cashierName || ses.staffName || ses.cashierRole}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="font-mono font-semibold text-[var(--admin-text)]">{dep.reference || dep.id}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">{dep.note || 'Cash Deposit'}</div>
                        </td>
                        <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                          {new Date(dep.time).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                        </td>
                        <td className="p-3.5 font-mono font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{Number(dep.amount || 0).toLocaleString()}
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                              st === 'Approved'
                                ? 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30'
                                : st === 'Rejected'
                                ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                                : 'bg-amber-500/15 text-amber-500 border-amber-500/30'
                            }`}
                          >
                            {st}
                          </span>
                        </td>
                        <td className="p-3.5 text-[11px] text-[var(--admin-text-muted)]">
                          <div>{dep.approvedBy || '—'}</div>
                          {dep.approvalTime && (
                            <div className="font-mono text-[10px]">{new Date(dep.approvalTime).toLocaleString()}</div>
                          )}
                        </td>
                        <td className="p-3.5 text-right">
                          {st === 'Pending' && canApproveDeposits ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={approvingDepositId === dep.id}
                                onClick={() => handleDepositDecision(ses.id, dep.id, 'Approved')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white keep-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                disabled={approvingDepositId === dep.id}
                                onClick={() => handleDepositDecision(ses.id, dep.id, 'Rejected')}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white keep-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <XCircle className="w-3 h-3" />
                                <span>Reject</span>
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {st === 'Pending' ? 'Awaiting Authorized Staff' : st}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
                {cashierSessions.every((ses) => ses.cashDeposits.length === 0) && (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-xs text-[var(--admin-text-muted)]">
                      {isBn
                        ? 'এখনো কোনো ক্যাশ ডিপোজিট এন্ট্রি নেই — ক্যাশিয়ার সেশন থেকে ডিপোজিট যুক্ত করুন'
                        : 'No handover deposits recorded yet — submit a deposit inside any open Cashier Session'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Sales History Page
  if (pageId === 'sales_history' || pageId === 'showroom_sales') {
    const q = salesSearch.trim().toLowerCase();
    const filteredSales = posOrders.filter((o) => {
      if (!q) return true;
      return (
        String(o.invoiceNo || o.orderNumber || o.id).toLowerCase().includes(q) ||
        (o.customer || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q)
      );
    });

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Receipt className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'শোরুম সেলস ইতিহাস' : 'Showroom Sales'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'সকল কাউন্টার বিল, কাস্টমার রিসিপ্ট ও প্রোডাক্ট ডিটেইলস'
                : 'Live Showroom POS bills synchronized with Orders & Inventory'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={salesSearch}
                onChange={(e) => setSalesSearch(e.target.value)}
                placeholder={isBn ? 'বিল #, নাম বা ফোন...' : 'Search bill #, customer, phone...'}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-52"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('new_sale')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
            >
              {isBn ? '+ নতুন সেল' : '+ New Sale'}
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3.5">{isBn ? 'বিল / ইনভয়েস' : 'Invoice / Bill'}</th>
                  <th className="p-3.5">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="p-3.5">{isBn ? 'গ্রাহক' : 'Customer'}</th>
                  <th className="p-3.5">{isBn ? 'পণ্য' : 'Items'}</th>
                  <th className="p-3.5">{isBn ? 'পেমেন্ট' : 'Payment'}</th>
                  <th className="p-3.5">{isBn ? 'মোট' : 'Total'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো শোরুম সেল পাওয়া যায়নি।' : 'No Showroom sales matching filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((o) => (
                    <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5 font-mono font-bold text-[#2563EB]">
                        {o.invoiceNo || `#${o.id}`}
                      </td>
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">
                        {new Date(o.date).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{o.phone}</div>
                      </td>
                      <td className="p-3.5 text-[var(--admin-text)]">
                        {o.items.map((it) => `${it.name} (${it.size || 'Std'}) ×${it.qty}`).join(', ')}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] text-[11px]">
                          {o.paymentMethod}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono font-bold text-emerald-500 tabular-nums">
                        ৳{o.total.toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDetailOrder(o)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{isBn ? 'বিস্তারিত' : 'Details'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setInvoiceOrder(o)}
                            className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>{isBn ? 'প্রিন্ট' : 'Print'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bill Detail Modal */}
        {detailOrder && (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setDetailOrder(null)}
          >
            <div
              className="w-full max-w-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-[var(--admin-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
                <div>
                  <h4 className="font-bold text-base">
                    {isBn ? 'বিল ডিটেইলস' : 'Counter Bill Details'} · {detailOrder.invoiceNo || `#${detailOrder.id}`}
                  </h4>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">{detailOrder.customer} ({detailOrder.phone})</p>
                </div>
                <button type="button" onClick={() => setDetailOrder(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="divide-y divide-[var(--admin-border)] max-h-60 overflow-y-auto text-xs">
                {detailOrder.items.map((it, idx) => (
                  <div key={idx} className="py-2 flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-[var(--admin-text)]">{it.name}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">Size: {it.size || 'Std'} · Qty: {it.qty}</div>
                    </div>
                    <span className="font-mono font-bold text-[#2563EB] tabular-nums">৳{it.price * it.qty}</span>
                  </div>
                ))}
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between text-xs font-bold">
                <span>{isBn ? 'মোট পরিশোধ' : 'Total Paid'}</span>
                <span className="font-mono text-emerald-500 tabular-nums">৳{detailOrder.total.toLocaleString()}</span>
              </div>
            </div>
          </div>
        )}

        {invoiceOrder && (
          <InvoiceModal
            order={invoiceOrder}
            config={activeConfig}
            initialFormat="sticker80mm"
            lang={lang}
            onClose={() => setInvoiceOrder(null)}
          />
        )}
      </div>
    );
  }

  // Held Bills Management Page
  if (pageId === 'held_bills' || pageId === 'pos_held_bills' || pageId === 'showroom_held_bills') {
    const q = heldSearch.trim().toLowerCase();
    const visibleHeld = heldBills.filter((b) => {
      if (!q) return true;
      return (
        b.id.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.customerPhone.toLowerCase().includes(q) ||
        b.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });
    const totalHeldAmount = heldBills.reduce((sum, b) => sum + Number(b.total || 0), 0);

    const handleCompleteHeldBillNow = (bill: HeldPosBill) => {
      const heldPhoneDigits = String(bill.customerPhone || '').replace(/\D/g, '');
      if (heldPhoneDigits.length !== 11) {
        onNotify?.(
          'error',
          isBn
            ? 'বিল সম্পন্ন করতে কাস্টমারের ১১ সংখ্যার ফোন নম্বর প্রয়োজন।'
            : 'Phone number must be exactly 11 digits to complete this held bill.'
        );
        return;
      }
      const orderId = Date.now();
      const invoiceNo = `POS-${orderId.toString().slice(-6)}`;
      const newOrder: Order = {
        id: orderId,
        orderNumber: invoiceNo,
        invoiceNo,
        date: new Date().toISOString(),
        customer: bill.customerName || 'Walk-in Customer',
        phone: heldPhoneDigits,
        address: bill.customerAddress?.trim() || 'Showroom Counter Billing',
        deliveryMethod: 'Pickup',
        paymentMethod: 'Paid',
        source: 'Showroom POS',
        area: 'dhaka',
        items: bill.items.map((it) => ({
          productId: it.productId,
          name: it.name,
          qty: it.qty,
          price: it.price,
          size: it.size || '38',
          image: it.image,
        })),
        subtotal: bill.subtotal,
        charge: 0,
        discount: Math.max(0, bill.subtotal - bill.total),
        advance: bill.total,
        total: bill.total,
        due: 0,
        status: 'Delivered',
        enteredBy: bill.cashier || activeOperatorName,
        shippingNote: `Resumed Held Bill ${bill.id}`,
      };
      if (onCompletePosSale) {
        onCompletePosSale(newOrder);
      } else {
        onSaveOrder(newOrder);
      }
      if (onDeleteHeldBill) {
        onDeleteHeldBill(bill.id);
      } else {
        setLocalHeldBills((prev) => prev.filter((x) => x.id !== bill.id));
      }
      onNotify?.('success', `Held bill ${bill.id} completed as ${invoiceNo}.`);
    };

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface-alt)] p-4 sm:p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'হেল্ড বিলস' : 'Held Bills'}</span>
              <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                {heldBills.length}
              </span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'পিওএস কাউন্টার থেকে হোল্ড করা বিলগুলো পুনরায় চালু করুন বা সম্পন্ন করুন'
                : `Parked counter bills awaiting customer checkout · Total Held Value: ৳${totalHeldAmount.toLocaleString()}`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={heldSearch}
                onChange={(e) => setHeldSearch(e.target.value)}
                placeholder={isBn ? 'হোল্ড বিল খুঁজুন...' : 'Search held bills...'}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-52"
              />
            </div>
            <button
              type="button"
              onClick={() => onNavigate('new_sale')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
            >
              {isBn ? '+ নতুন সেল' : '+ New Sale'}
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          {visibleHeld.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-[var(--admin-text-muted)]">
              <Clock className="w-8 h-8 mx-auto opacity-40" />
              <div className="text-sm font-semibold text-[var(--admin-text)]">
                {isBn ? 'কোনো হেল্ড বিল নেই' : 'No Held Bills Parked'}
              </div>
              <p className="text-xs">
                {isBn
                  ? 'New Sale পেজ থেকে "Hold Bill" বাটনে ক্লিক করলে বিল এখানে সেভ হবে।'
                  : 'Click "Hold Bill" inside New Sale to park an active counter bill here for later checkout.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--admin-border)]">
              {visibleHeld.map((bill) => (
                <div
                  key={bill.id}
                  className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[var(--admin-soft-bg)] transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-[#2563EB]">{bill.id}</span>
                      <span className="font-bold text-[var(--admin-text)]">{bill.customerName}</span>
                      {bill.customerPhone && (
                        <span className="font-mono text-[var(--admin-text-muted)]">{bill.customerPhone}</span>
                      )}
                      <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                        {new Date(bill.heldAt).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                      </span>
                    </div>
                    <div className="text-xs text-[var(--admin-soft-text)]">
                      {bill.items.map((it) => `${it.name} (${it.size}) ×${it.qty}`).join(', ')}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-sm text-emerald-500 mr-2 tabular-nums">
                      ৳{bill.total.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResumeHeldBill(bill)}
                      className="px-3 py-1.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
                    >
                      {isBn ? 'রিজিউম বিল' : 'Resume in New Sale'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCompleteHeldBillNow(bill)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white keep-white text-xs font-bold cursor-pointer"
                    >
                      {isBn ? 'সম্পন্ন করুন' : 'Complete Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (onDeleteHeldBill) {
                          onDeleteHeldBill(bill.id);
                        } else {
                          setLocalHeldBills((prev) => prev.filter((x) => x.id !== bill.id));
                        }
                        onNotify?.('info', `Removed held bill ${bill.id}.`);
                      }}
                      className="p-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                      title="Discard Held Bill"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Showroom Stock Requests Page
  if (pageId === 'stock_requests' || pageId === 'showroom_stock_requests' || pageId === 'pos_stock_requests') {
    const handleCreateStockRequest = (e: React.FormEvent) => {
      e.preventDefault();
      const prod = products.find((p) => String(p.id) === reqProductId) || products[0];
      if (!prod || reqQty <= 0) {
        onNotify?.('error', isBn ? 'সঠিক পণ্য ও পরিমাণ নির্বাচন করুন।' : 'Select a valid product and quantity.');
        return;
      }
      const nextRequest: StockTransferRecord = {
        id: `REQ-${Date.now().toString().slice(-5)}`,
        date: new Date().toISOString().slice(0, 10),
        transferMode: 'Office to Showroom',
        fromLocation: reqFromLocation || 'Central Warehouse',
        toLocation: reqToLocation || 'Main Showroom',
        items: [
          {
            productId: prod.id,
            productName: prod.name,
            sku: prod.sku,
            qty: Math.max(1, Number(reqQty)),
          },
        ],
        status: 'Pending',
        note: reqNote.trim() || 'Showroom Stock Request',
        createdBy: activeOperatorName,
      };
      onSaveStockTransfers?.([nextRequest, ...stockTransfers]);
      setReqNote('');
      setReqQty(5);
      onNotify?.('success', `Stock request ${nextRequest.id} submitted for ${prod.name}.`);
    };

    const handleUpdateTransferStatus = (trId: string, nextStatus: StockTransferRecord['status']) => {
      onSaveStockTransfers?.(
        stockTransfers.map((tr) => (tr.id === trId ? { ...tr, status: nextStatus } : tr))
      );
      onNotify?.('success', `Stock request ${trId} marked as ${nextStatus}.`);
    };

    const showroomTransfers = stockTransfers.filter((tr) => {
      if (reqStatusFilter !== 'All' && tr.status !== reqStatusFilter) return false;
      return true;
    });

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
                <PackageCheck className="w-5 h-5 text-[#2563EB]" />
                <span>{isBn ? 'শোরুম স্টক রিকোয়েস্ট' : 'Showroom Stock Requests'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                {isBn
                  ? 'সেন্ট্রাল ওয়্যারহাউজ বা অফিস থেকে শোরুমে স্টক চাহিদা পাঠান এবং ট্র্যাক করুন'
                  : 'Request inventory refills from central hubs to showroom outlets and track delivery'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {(['All', 'Pending', 'In Transit', 'Completed'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setReqStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                    reqStatusFilter === st
                      ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-[var(--admin-border)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateStockRequest} className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs">
            <select
              value={reqFromLocation}
              onChange={(e) => setReqFromLocation(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {hubLocations.map((loc) => (
                <option key={loc} value={loc}>
                  From: {loc}
                </option>
              ))}
            </select>
            <select
              value={reqToLocation}
              onChange={(e) => setReqToLocation(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {showroomLocations.map((loc) => (
                <option key={loc} value={loc}>
                  To: {loc}
                </option>
              ))}
            </select>
            <select
              value={reqProductId}
              onChange={(e) => setReqProductId(e.target.value)}
              className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) · Stock: {p.stock}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={reqQty}
              onChange={(e) => setReqQty(Math.max(1, Number(e.target.value) || 1))}
              placeholder="Qty"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'রিকোয়েস্ট পাঠান' : 'Submit Request'}</span>
            </button>
            <input
              type="text"
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
              placeholder={isBn ? 'নোট (ঐচ্ছিক, যেমন: উইকেন্ড শোরুম রিফিল)...' : 'Note (optional, e.g. Weekend showroom size refill)...'}
              className="sm:col-span-6 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </form>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5">Request ID</th>
                  <th className="p-3.5">Route (From → To)</th>
                  <th className="p-3.5">Requested Items</th>
                  <th className="p-3.5">Requested By</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {showroomTransfers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো স্টক রিকোয়েস্ট পাওয়া যায়নি।' : 'No stock requests found.'}
                    </td>
                  </tr>
                ) : (
                  showroomTransfers.map((tr) => (
                    <tr key={tr.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5">
                        <div className="font-mono font-bold text-[#2563EB]">{tr.id}</div>
                        <div className="text-[10.5px] font-mono text-[var(--admin-text-muted)]">{tr.date}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-[var(--admin-text)]">
                          {tr.fromLocation} → {tr.toLocation}
                        </div>
                        {tr.note && <div className="text-[11px] text-[var(--admin-text-muted)]">{tr.note}</div>}
                      </td>
                      <td className="p-3.5">
                        {tr.items.map((it, idx) => (
                          <div key={idx} className="text-[var(--admin-text)]">
                            {it.productName} <span className="font-mono text-[var(--admin-text-muted)]">×{it.qty}</span>
                          </div>
                        ))}
                      </td>
                      <td className="p-3.5 text-[var(--admin-soft-text)]">{tr.createdBy || 'Showroom'}</td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            tr.status === 'Completed'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : tr.status === 'In Transit'
                              ? 'bg-sky-500/15 text-sky-500'
                              : 'bg-amber-500/15 text-amber-500'
                          }`}
                        >
                          {tr.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {tr.status === 'Pending' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateTransferStatus(tr.id, 'In Transit')}
                              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[11px] font-semibold cursor-pointer"
                            >
                              Dispatch
                            </button>
                          )}
                          {tr.status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => handleUpdateTransferStatus(tr.id, 'Completed')}
                              className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-bold cursor-pointer"
                            >
                              Mark Received
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Cashier Sessions Page (§18)
  if (pageId === 'cashier_sessions' || pageId === 'pos_sessions' || pageId === 'showroom_sessions') {
    const uniqueStaffNames = Array.from(
      new Set(cashierSessions.map((s) => s.staffName || s.cashierRole).filter(Boolean))
    );
    const filteredSessions =
      staffHistoryFilter === 'All'
        ? cashierSessions
        : cashierSessions.filter((s) => (s.staffName || s.cashierRole) === staffHistoryFilter);

    const resolveProductMeta = (item: { productId?: number | null; name: string; image?: string }) => {
      const matched = products.find(
        (p) => (item.productId && p.id === item.productId) || p.name.toLowerCase() === item.name.toLowerCase()
      );
      return {
        image: item.image || matched?.image || '',
        code: matched ? `ALV-${String(matched.id).padStart(3, '0')}` : item.productId ? `ALV-${item.productId}` : 'N/A',
        sku: matched?.sku || 'N/A',
      };
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)]">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'ক্যাশিয়ার সেশন ও ড্রয়ার ব্যবস্থাপনা' : 'Cashier Sessions & Register Control'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'ওপেনিং ক্যাশ, মোট/ক্যাশ/অন্যান্য বিক্রয়, মোট/অপেক্ষমাণ/অনুমোদিত ডিপোজিট, ক্লোজিং ও বিক্রিত ড্রেস তালিকা'
                : 'Separate tracking of Opening Cash, Total/Cash/Other Sales, Total/Pending/Approved Deposits, Closing Cash & Sold Items'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {uniqueStaffNames.length > 0 && (
              <select
                value={staffHistoryFilter}
                onChange={(e) => setStaffHistoryFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none"
              >
                <option value="All">{isBn ? 'সকল স্টাফ' : 'All Staff History'}</option>
                {uniqueStaffNames.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => {
                setNewStaffName(activeOperatorName);
                setIsOpeningModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white font-bold text-xs transition-colors cursor-pointer"
            >
              <Unlock className="w-4 h-4" />
              <span>{isBn ? 'নতুন রেজিস্টার খুলুন' : 'Open New Drawer'}</span>
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'সেশন ও স্টাফ' : 'Session & Staff'}</th>
                  <th className="p-3.5">{isBn ? 'ওপেনিং ক্যাশ' : 'Opening Cash'}</th>
                  <th className="p-3.5">{isBn ? 'বিক্রয় (মোট / ক্যাশ / অন্যান্য)' : 'Sales (Total / Cash / Other)'}</th>
                  <th className="p-3.5">{isBn ? 'ডিপোজিট (মোট / পেন্ডিং / অনুমোদিত)' : 'Deposits (Total / Pending / Approved)'}</th>
                  <th className="p-3.5">{isBn ? 'ক্লোজিং ক্যাশ' : 'Closing Cash'}</th>
                  <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredSessions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো ক্যাশিয়ার সেশন পাওয়া যায়নি।' : 'No cashier sessions opened yet.'}
                    </td>
                  </tr>
                ) : (
                  filteredSessions.map((s) => {
                    const fin = computeSessionFinancials(s);
                    return (
                      <tr key={s.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                        <td className="p-3.5">
                          <div className="font-mono font-bold text-[var(--admin-text)]">{s.id}</div>
                          <div className="font-semibold text-[var(--admin-text)] flex items-center gap-1.5 mt-0.5">
                            <UserCheck className="w-3.5 h-3.5 text-[#2563EB]" />
                            <span>{s.staffName || s.cashierRole}</span>
                            <span className="px-1.5 py-0.5 rounded bg-[#173461]/15 text-[#2563EB] text-[10px] font-bold">
                              {s.staffType || 'Cashier'}
                            </span>
                          </div>
                          <div className="text-[10px] text-[var(--admin-text-muted)] font-mono mt-0.5">
                            {s.shiftLabel} · {new Date(s.openedAt).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                          </div>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{s.openingCash.toLocaleString()}
                        </td>
                        <td className="p-3.5 font-mono tabular-nums space-y-0.5">
                          <div className="font-bold text-emerald-500">Total: ৳{fin.totalSales.toLocaleString()}</div>
                          <div className="text-[10px] text-[var(--admin-text)]">Cash: ৳{fin.cashSales.toLocaleString()}</div>
                          <div className="text-[10px] text-[#2563EB]">Other: ৳{fin.otherPaymentSales.toLocaleString()}</div>
                        </td>
                        <td className="p-3.5 font-mono tabular-nums space-y-0.5">
                          <div className="font-bold text-[var(--admin-text)]">Total: ৳{fin.totalDeposit.toLocaleString()}</div>
                          <div className="text-[10px] text-amber-500">Pending: ৳{fin.pendingDeposit.toLocaleString()}</div>
                          <div className="text-[10px] text-emerald-500">Approved: ৳{fin.approvedDeposit.toLocaleString()}</div>
                        </td>
                        <td className="p-3.5 font-mono font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{fin.closingCash.toLocaleString()}
                          {fin.adjustmentsSum !== 0 && (
                            <div className="text-[10px] text-amber-500 font-normal">
                              Adj: {fin.adjustmentsSum >= 0 ? `+৳${fin.adjustmentsSum}` : `-৳${Math.abs(fin.adjustmentsSum)}`}
                            </div>
                          )}
                        </td>
                        <td className="p-3.5">
                          {s.status === 'Closed' ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-text)] border border-[var(--admin-border)]">
                              {isBn ? 'বন্ধ' : 'Closed'}
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                              {isBn ? 'সক্রিয়' : 'Open'}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex flex-wrap justify-end items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSessionStatementModal(s)}
                              className="px-2.5 py-1 rounded-lg bg-[#173461]/15 text-[#2563EB] text-[11px] font-bold cursor-pointer flex items-center gap-1"
                            >
                              <FileText className="w-3 h-3" />
                              <span>{isBn ? 'স্টেটমেন্ট' : 'Statement'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSessionProductsModal(s)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-soft-text)] text-[11px] font-semibold cursor-pointer"
                            >
                              {isBn ? 'বিক্রিত পণ্য' : 'Sold Items'}
                            </button>
                            {s.status === 'Open' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setDepositSessionId(s.id)}
                                  className="px-2.5 py-1 rounded-lg bg-[#2563EB]/15 text-[#2563EB] text-[11px] font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <Wallet className="w-3 h-3" />
                                  <span>{isBn ? 'ডিপোজিট' : 'Deposit'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setAdjustmentSessionId(s.id)}
                                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 text-[11px] font-bold cursor-pointer flex items-center gap-1"
                                >
                                  <SlidersHorizontal className="w-3 h-3" />
                                  <span>{isBn ? 'সমন্বয়' : 'Adjust'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleCloseRegister(s)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 hover:bg-rose-600 hover:text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  {isBn ? 'শিফট ক্লোজ' : 'Close'}
                                </button>
                              </>
                            )}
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

        {/* Open Register Modal */}
        {isOpeningModal && (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setIsOpeningModal(false)}
          >
            <div
              className="w-full max-w-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-[var(--admin-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <h4 className="text-base font-bold">{isBn ? 'কাউন্টার ড্রয়ার খুলুন' : 'Open Counter Cash Drawer'}</h4>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-[var(--admin-text-muted)] block mb-1">{isBn ? 'স্টাফের নাম' : 'Staff Name'}</label>
                    <input
                      type="text"
                      value={newStaffName}
                      onChange={(e) => setNewStaffName(e.target.value)}
                      className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--admin-text-muted)] block mb-1">{isBn ? 'স্টাফ ধরন' : 'Staff Type'}</label>
                    <select
                      value={newStaffType}
                      onChange={(e) => setNewStaffType(e.target.value as 'Cashier' | 'Manager' | 'Others')}
                      className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                    >
                      <option value="Cashier">Cashier</option>
                      <option value="Manager">Manager</option>
                      <option value="Others">Others</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">{isBn ? 'কাউন্টার ডেস্ক' : 'Counter Desk / Role'}</label>
                  <input
                    type="text"
                    value={newCashierRole}
                    onChange={(e) => setNewCashierRole(e.target.value)}
                    className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">{isBn ? 'শিফটের নাম' : 'Shift Label (Flexible / Custom)'}</label>
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
                    {['Morning Shift', 'Afternoon Shift', 'Evening Shift', 'Night Shift', 'Full Day', 'Eid Special'].map((lbl) => (
                      <button
                        key={lbl}
                        type="button"
                        onClick={() => setNewShiftLabel(lbl)}
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border cursor-pointer ${
                          newShiftLabel === lbl
                            ? 'bg-[#173461] border-[#2563EB] text-white'
                            : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                        }`}
                      >
                        {lbl}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={newShiftLabel}
                    onChange={(e) => setNewShiftLabel(e.target.value)}
                    className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="text-xs text-[var(--admin-text-muted)] block mb-1">{isBn ? 'ওপেনিং ক্যাশ (৳)' : 'Opening Cash (৳)'}</label>
                  <input
                    type="number"
                    value={newOpeningCash}
                    onChange={(e) => setNewOpeningCash(e.target.value)}
                    className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsOpeningModal(false)}
                  className="px-4 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="button"
                  onClick={handleOpenRegister}
                  className="px-4 py-2 rounded-xl text-xs bg-[#0F2342] text-white font-bold cursor-pointer"
                >
                  {isBn ? 'শুরু করুন' : 'Start Session'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Deposit Request Modal (§18.1) */}
        {depositSessionId && (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setDepositSessionId(null)}
          >
            <div
              className="w-full max-w-sm bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-[var(--admin-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <h4 className="text-base font-bold">{isBn ? 'ক্যাশ ডিপোজিট রিকোয়েস্ট' : 'Submit Cash Deposit Request'}</h4>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                  {isBn
                    ? 'জমা করার পর অফিস অনুমোদনের আগ পর্যন্ত স্ট্যাটাস Pending থাকবে।'
                    : 'Submitted deposits remain Pending until reviewed & approved by office authority.'}
                </p>
              </div>
              <div className="space-y-3">
                <input
                  type="number"
                  min={1}
                  value={depositAmount}
                  onChange={(e) => setDepositAmount(e.target.value)}
                  placeholder={isBn ? 'টাকার পরিমাণ (৳)' : 'Deposit Amount (৳)'}
                  className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                />
                <input
                  type="text"
                  value={depositReference}
                  onChange={(e) => setDepositReference(e.target.value)}
                  placeholder={isBn ? 'ব্যাংক/স্লিপ রেফারেন্স (যেমন: SLIP-102)' : 'Reference / Slip No (e.g. SLIP-102)'}
                  className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                />
                <input
                  type="text"
                  value={depositNote}
                  onChange={(e) => setDepositNote(e.target.value)}
                  placeholder={isBn ? 'নোট / উৎস' : 'Source / Note'}
                  className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setDepositSessionId(null)} className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] cursor-pointer">
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button type="button" onClick={handleAddDeposit} className="px-4 py-2 rounded-xl text-xs bg-[#0F2342] text-white font-bold cursor-pointer">
                  {isBn ? 'জমা দিন (Pending)' : 'Submit Deposit'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Drawer Adjustment Modal */}
        {adjustmentSessionId && (
          <div
            className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
            onClick={() => setAdjustmentSessionId(null)}
          >
            <div
              className="w-full max-w-sm bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-[var(--admin-text)]"
              onClick={(e) => e.stopPropagation()}
            >
              <h4 className="text-base font-bold">{isBn ? 'ক্যাশ ড্রয়ার সমন্বয়' : 'Cash Session Adjustment'}</h4>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn ? 'যোগের জন্য ধনাত্মক ও বিয়োগের জন্য ঋণাত্মক সংখ্যা লিখুন' : 'Enter positive (+) or negative (-) amount with reason'}
              </p>
              <div className="space-y-3">
                <input
                  type="number"
                  value={adjustmentAmount}
                  onChange={(e) => setAdjustmentAmount(e.target.value)}
                  placeholder={isBn ? 'সমন্বয় পরিমাণ (যেমন: -200 বা 500)' : 'Amount (e.g. -200 or 500)'}
                  className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)] font-mono"
                />
                <input
                  type="text"
                  value={adjustmentReason}
                  onChange={(e) => setAdjustmentReason(e.target.value)}
                  placeholder={isBn ? 'সমন্বয়ের কারণ' : 'Adjustment Reason'}
                  className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-2 text-xs text-[var(--admin-text)]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setAdjustmentSessionId(null)} className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] cursor-pointer">
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button type="button" onClick={handleAddAdjustment} className="px-4 py-2 rounded-xl text-xs bg-amber-500 text-black font-bold cursor-pointer">
                  {isBn ? 'সমন্বয় সেভ' : 'Save Adjustment'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Session Full Statement Modal (§18 & §18.2) */}
        {sessionStatementModal && (() => {
          const ses = cashierSessions.find((x) => x.id === sessionStatementModal.id) || sessionStatementModal;
          const fin = computeSessionFinancials(ses);
          const soldItems = fin.matchedSales.flatMap((o) =>
            o.items.map((it, idx) => ({
              ...it,
              orderRef: o.invoiceNo || `#${o.id}`,
              key: `${o.id}-${idx}`,
              meta: resolveProductMeta(it),
            }))
          );

          return (
            <div
              className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setSessionStatementModal(null)}
            >
              <div
                className="w-full max-w-4xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-[var(--admin-text)] max-h-[90vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between border-b border-[var(--admin-border)] pb-3">
                  <div>
                    <h4 className="font-bold text-base flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#2563EB]" />
                      <span>{isBn ? 'ক্যাশিয়ার সেশন স্টেটমেন্ট' : 'Cashier Session Statement'} · {ses.id}</span>
                    </h4>
                    <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                      {ses.staffName || ses.cashierRole} ({ses.staffType || 'Cashier'}) · {ses.shiftLabel} · Opened {new Date(ses.openedAt).toLocaleString()}
                      {ses.closedAt ? ` · Closed ${new Date(ses.closedAt).toLocaleString()}` : ' · Still Open'}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSessionStatementModal(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* 8 Separate Mandatory Cash Figures (§18) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)]">1. Opening Cash</div>
                    <div className="font-mono font-bold mt-0.5 text-sm">৳{ses.openingCash.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)]">2. Total Sales</div>
                    <div className="font-mono font-bold text-emerald-500 mt-0.5 text-sm">৳{fin.totalSales.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)]">3. Cash Sales</div>
                    <div className="font-mono font-bold mt-0.5 text-sm">৳{fin.cashSales.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)]">4. Other Payment Sales</div>
                    <div className="font-mono font-bold text-[#2563EB] mt-0.5 text-sm">৳{fin.otherPaymentSales.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-[var(--admin-text-muted)]">5. Total Deposit</div>
                    <div className="font-mono font-bold mt-0.5 text-sm">৳{fin.totalDeposit.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-amber-500 font-bold">6. Pending Deposit</div>
                    <div className="font-mono font-bold text-amber-500 mt-0.5 text-sm">৳{fin.pendingDeposit.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    <div className="text-[10px] text-emerald-500 font-bold">7. Approved Deposit</div>
                    <div className="font-mono font-bold text-emerald-500 mt-0.5 text-sm">৳{fin.approvedDeposit.toLocaleString()}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#0F2342] text-white border border-[#2563EB]">
                    <div className="text-[10px] text-slate-300 font-bold">8. Closing Cash</div>
                    <div className="font-mono font-black text-white text-sm mt-0.5">৳{fin.closingCash.toLocaleString()}</div>
                  </div>
                </div>

                {/* Deposits & Approval Audit (§18.1) */}
                {ses.cashDeposits.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold">{isBn ? 'ডিপোজিট ও অনুমোদন লগ' : 'Cash Deposits & Approval Audit'}</div>
                    <div className="divide-y divide-[var(--admin-border)] rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] px-3 text-xs">
                      {ses.cashDeposits.map((d) => {
                        const st = d.status || 'Pending';
                        return (
                          <div key={d.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-[var(--admin-text)]">৳{d.amount.toLocaleString()}</span> ·{' '}
                              <span className="font-semibold">{d.cashierName || ses.staffName || 'Cashier'}</span> ·{' '}
                              <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">{d.reference || d.id}</span> ·{' '}
                              <span className="text-[10px] text-[var(--admin-text-muted)]">{new Date(d.time).toLocaleString()}</span>
                              {d.approvedBy && (
                                <div className="text-[10px] text-emerald-500 mt-0.5">
                                  Reviewed by {d.approvedBy} at {d.approvalTime ? new Date(d.approvalTime).toLocaleString() : ''}
                                </div>
                              )}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                st === 'Approved' ? 'bg-emerald-500/15 text-emerald-500' :
                                st === 'Rejected' ? 'bg-rose-500/15 text-rose-500' :
                                'bg-amber-500/15 text-amber-500'
                              }`}>
                                {st}
                              </span>
                              {st === 'Pending' && canApproveDeposits && (
                                <>
                                  <button
                                    type="button"
                                    disabled={approvingDepositId === d.id}
                                    onClick={() => handleDepositDecision(ses.id, d.id, 'Approved')}
                                    className="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={approvingDepositId === d.id}
                                    onClick={() => handleDepositDecision(ses.id, d.id, 'Rejected')}
                                    className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Sold Items Detail Table Inside Session (§18.2) */}
                <div className="space-y-1.5">
                  <div className="text-xs font-bold">
                    {isBn ? 'সেশনের বিক্রিত পণ্য তালিকা' : 'Sold Items Inside Session'} ({soldItems.length})
                  </div>
                  <div className="max-h-60 overflow-y-auto rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)]">
                    {soldItems.length === 0 ? (
                      <div className="py-5 text-center text-xs text-[var(--admin-text-muted)]">
                        {isBn ? 'এই সেশনে এখনো কোনো পণ্য বিক্রয় হয়নি' : 'No sold items recorded in this session'}
                      </div>
                    ) : (
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase">
                          <tr>
                            <th className="p-2.5">Product</th>
                            <th className="p-2.5">Code / SKU</th>
                            <th className="p-2.5">Size</th>
                            <th className="p-2.5">Qty</th>
                            <th className="p-2.5">Unit Price</th>
                            <th className="p-2.5 text-right">Total</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--admin-border)]">
                          {soldItems.map((it) => (
                            <tr key={it.key}>
                              <td className="p-2.5">
                                <div className="flex items-center gap-2">
                                  {it.meta.image ? (
                                    <img src={it.meta.image} alt={it.name} className="w-9 h-9 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                                  ) : (
                                    <div className="w-9 h-9 rounded-lg bg-[var(--admin-surface-alt)] flex items-center justify-center shrink-0">
                                      <Package className="w-4 h-4 text-[var(--admin-text-muted)]" />
                                    </div>
                                  )}
                                  <div>
                                    <div className="font-semibold text-[var(--admin-text)]">{it.name}</div>
                                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{it.orderRef}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="p-2.5 font-mono text-[11px]">
                                <div>{it.meta.code}</div>
                                <div className="text-[10px] text-[var(--admin-text-muted)]">{it.meta.sku}</div>
                              </td>
                              <td className="p-2.5 font-mono">{it.size || 'Std'}</td>
                              <td className="p-2.5 font-mono font-bold">{it.qty}</td>
                              <td className="p-2.5 font-mono">৳{Number(it.price).toLocaleString()}</td>
                              <td className="p-2.5 font-mono font-bold text-right text-emerald-500">৳{(Number(it.price) * it.qty).toLocaleString()}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Sold Items Breakdown Modal (§18.2) */}
        {sessionProductsModal && (() => {
          const soldItems = getSessionMatchedSales(sessionProductsModal).flatMap((o) =>
            o.items.map((it, idx) => ({
              ...it,
              orderRef: o.invoiceNo || `#${o.id}`,
              key: `${o.id}-${idx}`,
              meta: resolveProductMeta(it),
            }))
          );
          return (
            <div
              className="alvina-modal-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
              onClick={() => setSessionProductsModal(null)}
            >
              <div
                className="w-full max-w-3xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-[var(--admin-text)] max-h-[85vh] overflow-y-auto"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
                  <h4 className="font-bold text-sm flex items-center gap-2">
                    <Package className="w-4 h-4 text-[#2563EB]" />
                    <span>{isBn ? 'সেশনের বিক্রিত পণ্য' : 'Session Sold Items'} ({sessionProductsModal.id})</span>
                  </h4>
                  <button type="button" onClick={() => setSessionProductsModal(null)} className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {soldItems.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো বিক্রিত পণ্য নেই' : 'No sold items in this session'}
                  </div>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase">
                      <tr>
                        <th className="p-2.5">Dress & Image</th>
                        <th className="p-2.5">Product Code</th>
                        <th className="p-2.5">SKU</th>
                        <th className="p-2.5">Size</th>
                        <th className="p-2.5">Qty</th>
                        <th className="p-2.5">Unit Price</th>
                        <th className="p-2.5 text-right">Total Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {soldItems.map((item) => (
                        <tr key={item.key}>
                          <td className="p-2.5">
                            <div className="flex items-center gap-2">
                              {item.meta.image ? (
                                <img src={item.meta.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                              ) : (
                                <div className="w-10 h-10 rounded-lg bg-[var(--admin-surface)] flex items-center justify-center shrink-0">
                                  <Package className="w-4 h-4 text-[var(--admin-text-muted)]" />
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-[var(--admin-text)]">{item.name}</div>
                                <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{item.orderRef}</div>
                              </div>
                            </div>
                          </td>
                          <td className="p-2.5 font-mono">{item.meta.code}</td>
                          <td className="p-2.5 font-mono text-[var(--admin-text-muted)]">{item.meta.sku}</td>
                          <td className="p-2.5 font-mono">{item.size || 'Std'}</td>
                          <td className="p-2.5 font-mono font-bold">{item.qty}</td>
                          <td className="p-2.5 font-mono">৳{Number(item.price).toLocaleString()}</td>
                          <td className="p-2.5 font-mono font-bold text-emerald-500 text-right tabular-nums">
                            ৳{(Number(item.price) * item.qty).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          );
        })()}
      </div>
    );
  }

  // POS Returns & Multi-Product Exchange (§19)
  if (pageId === 'pos_returns' || pageId === 'showroom_returns') {
    const filteredPosOrders = posOrders.filter((o) => {
      const q = posExOrderSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        o.customer.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        String(o.invoiceNo || o.orderNumber || o.id).toLowerCase().includes(q) ||
        o.items.some((it) => it.name.toLowerCase().includes(q))
      );
    });

    const selectedOld = posOrders.find((o) => String(o.id) === exchangeBillId);
    const oldAmount = selectedOld?.total || 0;

    const filteredReplacementProducts = products.filter((p) => {
      if (p.status === 'Out of stock') return false;
      const q = posExProductSearch.trim().toLowerCase();
      if (!q) return true;
      const code = `alv-${String(p.id).padStart(3, '0')}`;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        code.includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });

    const replacementTotal = posExReplacementCart.reduce((sum, item) => sum + item.price * item.qty, 0);
    const isUpgradeValid = Boolean(selectedOld && posExReplacementCart.length > 0 && replacementTotal >= oldAmount);
    const diffDue = Math.max(0, replacementTotal - oldAmount);

    const handleAddReplacementDress = () => {
      const prod = products.find((p) => String(p.id) === exchangeNewProductId);
      if (!prod) return;
      const unitPrice = prod.offer > 0 ? prod.offer : prod.price;
      const qty = Math.max(1, Number(exchangeNewQty) || 1);
      setPosExReplacementCart((prev) => {
        const existingIdx = prev.findIndex((i) => i.productId === prod.id && i.size === exchangeNewSize);
        if (existingIdx >= 0) {
          return prev.map((it, idx) => (idx === existingIdx ? { ...it, qty: it.qty + qty } : it));
        }
        return [
          ...prev,
          {
            lineId: `${prod.id}-${exchangeNewSize}-${Date.now()}`,
            productId: prod.id,
            name: prod.name,
            sku: prod.sku,
            size: exchangeNewSize,
            qty,
            price: unitPrice,
            image: prod.image,
          },
        ];
      });
      setExchangeNotice(null);
    };

    const handlePosExchangeSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedOld || posExReplacementCart.length === 0) {
        setExchangeNotice(isBn ? 'পূর্বের বিল এবং অন্তত একটি নতুন ড্রেস নির্বাচন করুন।' : 'Select an original POS bill and add at least one replacement dress.');
        return;
      }
      if (replacementTotal < oldAmount) {
        setExchangeNotice(
          isBn
            ? `এক্সচেঞ্জ শর্ত: নতুন মোট মূল্য (৳${replacementTotal.toLocaleString()}) অবশ্যই পূর্বের বিলের (৳${oldAmount.toLocaleString()}) সমান বা বেশি হতে হবে।`
            : `Exchange Policy: Replacement total (৳${replacementTotal.toLocaleString()}) must be >= original bill (৳${oldAmount.toLocaleString()}).`
        );
        return;
      }

      setIsPosExSubmitting(true);
      try {
        if (onPosExchange) {
          const res = await onPosExchange({
            originalOrderId: selectedOld.orderNumber || String(selectedOld.id),
            customer: selectedOld.customer,
            phone: selectedOld.phone,
            originalItems: selectedOld.items.map((it) => ({
              productId: it.productId || null,
              name: it.name,
              price: it.price,
              qty: it.qty,
              size: it.size || 'Std',
              image: it.image,
            })),
            replacementItems: posExReplacementCart.map((it) => ({
              productId: it.productId,
              name: it.name,
              sku: it.sku,
              price: it.price,
              qty: it.qty,
              size: it.size,
              image: it.image,
            })),
            reason: posExReason.trim() || 'POS Multi-Dress Counter Exchange',
          });
          if (!res.ok) {
            setExchangeNotice(res.error || 'Could not process POS exchange.');
            setIsPosExSubmitting(false);
            return;
          }
        } else {
          onSaveOrder({
            ...selectedOld,
            deletedAt: new Date().toISOString(),
            status: 'Returned',
          });
          const newId = Date.now();
          onSaveOrder({
            ...selectedOld,
            id: newId,
            orderNumber: `POS-EX-${newId.toString().slice(-5)}`,
            invoiceNo: `INV-POS-EX-${newId.toString().slice(-5)}`,
            date: new Date().toISOString(),
            deletedAt: undefined,
            status: 'Delivered',
            items: posExReplacementCart.map((it) => ({
              productId: it.productId,
              name: it.name,
              price: it.price,
              qty: it.qty,
              size: it.size,
              image: it.image,
            })),
            subtotal: replacementTotal,
            discount: 0,
            charge: 0,
            advance: diffDue,
            total: replacementTotal,
            due: 0,
            note: `POS Exchange for #${selectedOld.id} (Additional Paid: ৳${diffDue})`,
          });
        }

        setExchangeBillId('');
        setExchangeNewProductId('');
        setPosExReplacementCart([]);
        setPosExReason('');
        setExchangeNotice(null);
        onNotify?.(
          'success',
          isBn ? `এক্সচেঞ্জ সম্পন্ন! অতিরিক্ত প্রদেয় ৳${diffDue.toLocaleString()}` : `POS Exchange completed! Additional payment: ৳${diffDue.toLocaleString()}`
        );
      } finally {
        setIsPosExSubmitting(false);
      }
    };

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-4 rounded-2xl border border-[var(--admin-border)]">
          <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'পিওএস রিটার্ন ও মাল্টি-ড্রেস এক্সচেঞ্জ' : 'POS Returns & Multi-Dress Exchanges'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কাস্টমার, মোবাইল বা অর্ডার দিয়ে খুঁজুন, একাধিক ড্রেস যোগ করুন; প্রতিস্থাপন মূল্য পূর্বের মূল্যের সমান বা বেশি হতে হবে।'
              : 'Search by customer, mobile, order or SKU; supports multiple replacement dresses per transaction (New Value >= Original Value).'}
          </p>
        </div>

        <form onSubmit={handlePosExchangeSubmit} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-5">
          {exchangeNotice && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-500 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{exchangeNotice}</span>
            </div>
          )}

          {/* Step 1: Search & Select Original POS Bill */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? '১. কাস্টমার / মোবাইল / অর্ডার নম্বর খুঁজুন' : '1. Search Original POS Bill (Customer / Mobile / Order / Dress)'}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={posExOrderSearch}
                  onChange={(e) => setPosExOrderSearch(e.target.value)}
                  placeholder="Name, 01..., INV-POS..."
                  className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>
              <select
                value={exchangeBillId}
                onChange={(e) => {
                  setExchangeBillId(e.target.value);
                  setExchangeNotice(null);
                }}
                className="w-full px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none"
              >
                <option value="">{isBn ? '-- পূর্বের পিওএস বিল বাছুন --' : '-- Choose Original POS Bill --'}</option>
                {filteredPosOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.invoiceNo || `#${o.id}`} · {o.customer} ({o.phone}) · ৳{o.total.toLocaleString()}
                  </option>
                ))}
              </select>

              {selectedOld && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[#2563EB]/30 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--admin-text)]">
                      {selectedOld.customer} · <span className="font-mono text-[#2563EB]">{selectedOld.phone}</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-500">Original: ৳{oldAmount.toLocaleString()}</span>
                  </div>
                  <div className="space-y-1">
                    {selectedOld.items.map((it, idx) => {
                      const prodMatch = products.find((p) => p.id === it.productId || p.name === it.name);
                      const img = it.image || prodMatch?.image;
                      return (
                        <div key={idx} className="flex items-center justify-between gap-2 py-1 border-t border-[var(--admin-border)]">
                          <div className="flex items-center gap-2">
                            {img && <img src={img} alt={it.name} className="w-7 h-7 rounded object-cover border border-[var(--admin-border)]" />}
                            <span>{it.name} · Size {it.size || 'Std'} ×{it.qty}</span>
                          </div>
                          <span className="font-mono">৳{(it.price * it.qty).toLocaleString()}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Step 2: Search Replacement Dresses by Name / Code / SKU & Add Multiple */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? '২. প্রতিস্থাপন ড্রেস খুঁজুন (নাম / কোড / SKU)' : '2. Add Replacement Dresses (Name / Code / SKU)'}
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={posExProductSearch}
                  onChange={(e) => setPosExProductSearch(e.target.value)}
                  placeholder="Dress name, ALV-001, SKU..."
                  className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <select
                  value={exchangeNewProductId}
                  onChange={(e) => setExchangeNewProductId(e.target.value)}
                  className="sm:col-span-6 px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none"
                >
                  <option value="">{isBn ? '-- ড্রেস নির্বাচন করুন --' : '-- Choose Dress --'}</option>
                  {filteredReplacementProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku}) · ৳{(p.offer > 0 ? p.offer : p.price).toLocaleString()}
                    </option>
                  ))}
                </select>
                <select
                  value={exchangeNewSize}
                  onChange={(e) => setExchangeNewSize(e.target.value)}
                  className="sm:col-span-3 px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none"
                >
                  {[...ALL_SIZES, 'Unstitched'].map((sz) => (
                    <option key={sz} value={sz}>{sz}</option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={exchangeNewQty}
                  onChange={(e) => setExchangeNewQty(Math.max(1, Number(e.target.value) || 1))}
                  className="sm:col-span-3 px-2.5 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] font-mono outline-none"
                />
              </div>
              <button
                type="button"
                disabled={!exchangeNewProductId}
                onClick={handleAddReplacementDress}
                className="w-full py-2 rounded-xl bg-[#173461] hover:bg-[#0F2342] disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'প্রতিস্থাপন তালিকায় যোগ করুন' : 'Add Dress to Exchange List'}</span>
              </button>
            </div>
          </div>

          {/* Multi-Dress Replacement Cart */}
          {posExReplacementCart.length > 0 && (
            <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] overflow-hidden">
              <div className="px-3.5 py-2 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-xs font-bold flex items-center justify-between">
                <span>Replacement Items ({posExReplacementCart.length})</span>
                <span className="font-mono text-[#2563EB]">New Total: ৳{replacementTotal.toLocaleString()}</span>
              </div>
              <div className="divide-y divide-[var(--admin-border)]">
                {posExReplacementCart.map((item) => (
                  <div key={item.lineId} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {item.image && (
                        <img src={item.image} alt={item.name} className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--admin-text)] truncate">{item.name}</div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                          ALV-{String(item.productId).padStart(3, '0')} · {item.sku} · Size {item.size}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="font-mono">৳{item.price.toLocaleString()} × {item.qty}</span>
                      <span className="font-mono font-bold text-emerald-500">৳{(item.price * item.qty).toLocaleString()}</span>
                      <button
                        type="button"
                        onClick={() => setPosExReplacementCart((prev) => prev.filter((x) => x.lineId !== item.lineId))}
                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <input
              type="text"
              value={posExReason}
              onChange={(e) => setPosExReason(e.target.value)}
              placeholder={isBn ? 'এক্সচেঞ্জের কারণ (ঐচ্ছিক)' : 'Exchange note / reason (optional)'}
              className="px-3 py-2 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none"
            />
            {selectedOld && posExReplacementCart.length > 0 && (
              <div className={`p-3 rounded-xl border text-xs flex items-center justify-between font-semibold ${isUpgradeValid ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500' : 'bg-rose-500/10 border-rose-500/30 text-rose-500'}`}>
                <span>Original: ৳{oldAmount.toLocaleString()} → New: ৳{replacementTotal.toLocaleString()}</span>
                <span className="font-mono font-bold">
                  {isUpgradeValid ? `Additional Payable: ৳${diffDue.toLocaleString()}` : 'Blocked (< Original Value)'}
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={!isUpgradeValid || isPosExSubmitting}
            className="px-5 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173461] disabled:opacity-40 text-white font-bold text-xs cursor-pointer"
          >
            {isPosExSubmitting
              ? isBn ? 'প্রসেস হচ্ছে...' : 'Processing...'
              : isBn ? 'এক্সচেঞ্জ সম্পন্ন ও স্টক আপডেট করুন' : 'Complete Multi-Dress POS Exchange'}
          </button>
        </form>

        {/* POS & Showroom Exchange History */}
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h4 className="font-bold text-sm text-[var(--admin-text)]">
              {isBn ? 'সম্পন্ন পিওএস ও শোরুম এক্সচেঞ্জ ইতিহাস' : 'POS & Showroom Exchange History'}
            </h4>
            <span className="text-xs font-mono text-[#2563EB]">{exchanges.length} records</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase">
                <tr>
                  <th className="p-3">Ref</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Returned Items</th>
                  <th className="p-3">Replacement Items</th>
                  <th className="p-3">Diff Paid</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {exchanges.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">No exchange records yet.</td>
                  </tr>
                ) : (
                  exchanges.slice(0, 20).map((ex) => (
                    <tr key={ex.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3 font-mono font-bold text-[#2563EB]">
                        <div>{ex.exchangeNumber || `EX-${ex.id}`}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">Order #{ex.originalOrderId || ex.orderId}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-[var(--admin-text)]">{ex.customer}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{ex.phone}</div>
                      </td>
                      <td className="p-3 text-[var(--admin-soft-text)]">{ex.oldDress}</td>
                      <td className="p-3 text-[var(--admin-text)] font-medium">{ex.newDress}</td>
                      <td className="p-3 font-mono font-bold text-emerald-500">
                        ৳{Number(ex.priceDifference ?? ex.charge ?? 0).toLocaleString()}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                          {ex.twoWayStatus || ex.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Showroom Overview / POS Dashboard / Reports (Live Metrics + Quick Navigation across all 8 Showroom Sales pages)
  if (
    pageId === 'pos_reports' ||
    pageId === 'pos_dashboard' ||
    pageId === 'pos_overview' ||
    pageId === 'pos_terminal_dashboard' ||
    pageId === 'showroom_overview'
  ) {
    const todayStr = new Date().toDateString();
    const todayOrders = posOrders.filter((o) => new Date(o.date).toDateString() === todayStr);
    const todayRevenue = todayOrders.reduce((s, o) => s + o.total, 0);
    const totalRevenue = posOrders.reduce((s, o) => s + o.total, 0);
    const cashOrdersCount = posOrders.filter((o) => o.paymentMethod === 'Cash on Delivery' || o.paymentMethod === 'Paid').length;
    const cashPercent = posOrders.length > 0 ? Math.round((cashOrdersCount / posOrders.length) * 100) : 0;
    const openSessionsCount = cashierSessions.filter((s) => s.status === 'Open').length;
    const pendingStockRequestsCount = stockTransfers.filter((tr) => tr.status === 'Pending').length;

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-4 sm:p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'শোরুম সেলস ওভারভিউ' : 'Showroom Sales Overview'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn ? 'সরাসরি শোরুম পিওএস অর্ডার ও সেশন থেকে লাইভ হিসাব' : 'Real-time overview of Showroom POS sales, held bills, sessions, and stock requests'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate('held_bills')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? `হেল্ড বিল (${heldBills.length})` : `Held Bills (${heldBills.length})`}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('new_sale')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold cursor-pointer"
            >
              {isBn ? '+ নতুন সেল' : '+ New Sale'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'আজকের কাউন্টার বিক্রয়' : 'Today Sales'}</span>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
              ৳{todayRevenue.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 font-mono">
              {isBn ? `সর্বমোট: ৳${totalRevenue.toLocaleString()}` : `All-time: ৳${totalRevenue.toLocaleString()}`}
            </div>
          </div>

          <div
            onClick={() => onNavigate('sales_history')}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer hover:border-[#2563EB] transition-colors"
          >
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট সেলস বিল' : 'Total Sales Bills'}</span>
            <div className="text-2xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
              {posOrders.length}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? `আজ: ${todayOrders.length} টি বিল · ক্যাশ ${cashPercent}%` : `Today: ${todayOrders.length} bills · ${cashPercent}% Cash`}
            </div>
          </div>

          <div
            onClick={() => onNavigate('cashier_sessions')}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer hover:border-[#2563EB] transition-colors"
          >
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'চলমান সেশন / হেল্ড বিল' : 'Open Sessions / Held Bills'}</span>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#2563EB] mt-1">
              {openSessionsCount} / {heldBills.length}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'সেশন ও হেল্ড বিল ম্যানেজ করুন →' : 'Manage active shifts & parked bills →'}
            </div>
          </div>

          <div
            onClick={() => onNavigate('stock_requests')}
            className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer hover:border-[#2563EB] transition-colors"
          >
            <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'পেন্ডিং স্টক রিকোয়েস্ট' : 'Pending Stock Requests'}</span>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-500 mt-1">
              {pendingStockRequestsCount}
            </div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
              {isBn ? 'স্টক রিকোয়েস্ট দেখুন →' : 'Review showroom stock requests →'}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Showroom Inventory (with Dress & Skincare option buttons)
  if (pageId === 'showroom_inventory') {
    const dressItems = products.filter((p) => getProductDivision(p) === 'Dress');
    const skincareItems = products.filter((p) => getProductDivision(p) === 'Skincare');

    const divisionFiltered = products.filter((p) => {
      if (showroomInvDivision !== 'All' && getProductDivision(p) !== showroomInvDivision) return false;
      const q = showroomInvSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.sku || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q)
      );
    });

    const totalStockUnits = divisionFiltered.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const lowStockCount = divisionFiltered.filter((p) => Number(p.stock || 0) <= 5).length;

    return (
      <div className="space-y-6">
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Package className="w-5 h-5 text-[#2563EB]" />
              <span>{isBn ? 'শোরুম ইনভেন্টরি (ড্রেস ও স্কিনকেয়ার)' : 'Showroom Inventory'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'ড্রেস এবং স্কিনকেয়ার অপশন বাটন দিয়ে শোরুমের স্টক আলাদাভাবে দেখুন'
                : 'Inspect live showroom stock across Dress and Skincare divisions'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Dress & Skincare Option Buttons */}
            <div className="flex items-center gap-1.5 bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)] text-xs">
              <button
                type="button"
                onClick={() => setShowroomInvDivision('All')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                  showroomInvDivision === 'All'
                    ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'সকল' : 'All'} ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setShowroomInvDivision('Dress')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  showroomInvDivision === 'Dress'
                    ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>{isBn ? 'ড্রেস' : 'Dress'} ({dressItems.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setShowroomInvDivision('Skincare')}
                className={`px-3.5 py-1.5 rounded-lg font-bold transition-colors cursor-pointer inline-flex items-center gap-1.5 ${
                  showroomInvDivision === 'Skincare'
                    ? 'bg-[#0F2342] text-white keep-white shadow-sm'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{isBn ? 'স্কিনকেয়ার' : 'Skincare'} ({skincareItems.length})</span>
              </button>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={showroomInvSearch}
                onChange={(e) => setShowroomInvSearch(e.target.value)}
                placeholder={isBn ? 'নাম, SKU বা ক্যাটাগরি...' : 'Search name, SKU, category...'}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-52"
              />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('stock_requests')}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>{isBn ? 'স্টক রিকোয়েস্ট' : 'Request Stock'}</span>
            </button>
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'মোট পণ্য (SKU)' : 'Matching SKUs'}
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[var(--admin-text)] mt-1">
              {divisionFiltered.length}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'মোট স্টক ইউনিট' : 'Available Stock Units'}
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-emerald-500 mt-1">
              {totalStockUnits.toLocaleString()} pcs
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'লো স্টক সতর্কতা (≤ ৫)' : 'Low Stock Items (≤ 5)'}
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-amber-500 mt-1">
              {lowStockCount}
            </div>
          </div>
        </div>

        {/* Inventory Table */}
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)] uppercase text-[10px] tracking-wider font-bold">
                  <th className="p-3.5">{isBn ? 'পণ্য ও SKU' : 'Product & SKU'}</th>
                  <th className="p-3.5">{isBn ? 'বিভাগ' : 'Division'}</th>
                  <th className="p-3.5">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                  <th className="p-3.5">{isBn ? 'সাইজ ব্রেকডাউন' : 'Sizes / Variants'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'মূল্য (৳)' : 'Price'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'স্টক' : 'Stock'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {divisionFiltered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো পণ্য পাওয়া যায়নি' : 'No showroom inventory items match the selected filter'}
                    </td>
                  </tr>
                ) : (
                  divisionFiltered.map((p) => {
                    const div = getProductDivision(p);
                    const activePrice = p.offer > 0 && p.offer < p.price ? p.offer : p.price;
                    const designEntries = (p.designs || []).filter((d) => Number(d.quantity) > 0);
                    const sizeList = (p.selectedSizes && p.selectedSizes.length > 0 ? p.selectedSizes : p.sizes) || [];
                    return (
                      <tr key={p.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            {p.image ? (
                              <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                            ) : (
                              <div className="w-10 h-10 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-center shrink-0">
                                <Package className="w-4 h-4 text-[var(--admin-text-muted)]" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="font-bold text-[var(--admin-text)] truncate max-w-[240px]">{p.name}</div>
                              <div className="text-[11px] font-mono text-[#2563EB]">{p.sku}</div>
                            </div>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              div === 'Skincare'
                                ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                                : 'bg-indigo-500/10 text-indigo-500 border-indigo-500/30'
                            }`}
                          >
                            {div}
                          </span>
                        </td>
                        <td className="p-3.5 text-[var(--admin-soft-text)]">{p.category}</td>
                        <td className="p-3.5">
                          {designEntries.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {designEntries.slice(0, 5).map((d) => (
                                <span key={d.designName} className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-mono">
                                  {d.designName}: {d.quantity}
                                </span>
                              ))}
                              {designEntries.length > 5 && (
                                <span className="text-[10px] text-[var(--admin-text-muted)]">+{designEntries.length - 5}</span>
                              )}
                            </div>
                          ) : sizeList.length > 0 ? (
                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                              {sizeList.slice(0, 6).map((sz) => (
                                <span key={sz} className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-mono">
                                  {sz}
                                </span>
                              ))}
                              {sizeList.length > 6 && (
                                <span className="text-[10px] text-[var(--admin-text-muted)]">+{sizeList.length - 6}</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {p.volume || 'Standard'}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{Number(activePrice || 0).toLocaleString()}
                        </td>
                        <td className="p-3.5 text-right font-mono tabular-nums">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              Number(p.stock || 0) <= 0
                                ? 'bg-rose-500/15 text-rose-500'
                                : Number(p.stock || 0) <= 5
                                ? 'bg-amber-500/15 text-amber-500'
                                : 'bg-emerald-500/15 text-emerald-500'
                            }`}
                          >
                            {p.stock} pcs
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigate('new_sale')}
                            className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-semibold cursor-pointer"
                          >
                            {isBn ? 'POS-এ খুলুন' : 'Bill in POS'}
                          </button>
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
    );
  }

  // Default: New Sale / Counter Billing Terminal
  return (
    <PosBillingView
      products={products}
      orders={posOrders}
      posTransactions={mappedTransactions}
      config={activeConfig}
      userRole={userRole}
      lang={lang}
      onNotify={onNotify}
      onHoldBill={handleParkHeldBill}
      resumedBill={resumedHeldBill}
      onConsumeResumedBill={() => setResumedHeldBill(null)}
      onSaveTransaction={(tx) => {
        const txPhoneDigits = String(tx.customerPhone || '').replace(/\D/g, '');
        if (txPhoneDigits.length !== 11) {
          onNotify?.(
            'error',
            isBn
              ? 'ফোন নম্বর অবশ্যই ১১ ডিজিটের হতে হবে।'
              : 'Phone number must be exactly 11 digits.'
          );
          return;
        }
        const orderId = Date.now();
        const invoiceNo = tx.id.startsWith('POS-') ? tx.id : `POS-${orderId.toString().slice(-6)}`;
        const newOrder: Order = {
          id: orderId,
          orderNumber: invoiceNo,
          invoiceNo,
          date: tx.date || new Date().toISOString(),
          customer: tx.customerName || 'Walk-in Customer',
          phone: txPhoneDigits,
          address: tx.customerAddress?.trim() || 'Showroom Counter Billing',
          deliveryMethod: 'Pickup',
          paymentMethod:
            tx.paymentType === 'Card'
              ? 'Paid'
              : tx.paymentType === 'bKash / Nagad'
              ? 'bKash'
              : 'Paid',
          source: 'Showroom POS',
          area: 'dhaka',
          items: tx.items.map((it) => {
            const matched = products.find((p) => p.name === it.name);
            return {
              productId: matched ? matched.id : null,
              name: it.name,
              qty: it.qty,
              price: it.price,
              size:
                it.size ||
                (matched?.mainDepartment === 'Skincare' || matched?.category === 'Skincare'
                  ? matched.volume || 'Standard'
                  : '38'),
              image: matched?.image,
            };
          }),
          subtotal: tx.subtotal,
          charge: 0,
          discount: tx.discount || 0,
          advance: tx.total,
          total: tx.total,
          due: 0,
          status: 'Delivered',
          enteredBy: tx.cashier || activeOperatorName,
          shippingNote: `POS Receipt: ${invoiceNo}`,
        };
        if (onCompletePosSale) {
          onCompletePosSale(newOrder, tx);
        } else {
          onSaveOrder(newOrder);
        }
        if (onSaveCashierSessions) {
          const openSession = cashierSessions.find((s) => s.status === 'Open');
          if (openSession) {
            onSaveCashierSessions(
              cashierSessions.map((s) =>
                s.id === openSession.id
                  ? { ...s, soldOrderIds: [...s.soldOrderIds, orderId] }
                  : s
              )
            );
          }
        }
      }}
      onCompletePosExchange={({ originalOrder, replacementItems, totalReplacementValue, paidDiff }) => {
        onSaveOrder({
          ...originalOrder,
          deletedAt: new Date().toISOString(),
          status: 'Exchange Request',
        });

        const newId = Date.now();
        const exInvoice = `INV-POS-EX-${newId.toString().slice(-5)}`;
        onSaveOrder({
          ...originalOrder,
          id: newId,
          orderNumber: `POS-EX-${newId.toString().slice(-5)}`,
          invoiceNo: exInvoice,
          date: new Date().toISOString(),
          deletedAt: undefined,
          status: 'Delivered',
          items: replacementItems.map((it) => ({
            productId: it.product.id,
            name: it.product.name,
            price: it.price,
            qty: it.qty,
            size: it.size,
            image: it.product.image,
          })),
          subtotal: totalReplacementValue,
          discount: 0,
          charge: 0,
          advance: totalReplacementValue,
          total: totalReplacementValue,
          due: 0,
          enteredBy: activeOperatorName,
          note: `POS Exchange for #${originalOrder.id} (${replacementItems.length} item(s), Paid Diff: ৳${paidDiff})`,
        });

        onNotify?.(
          'success',
          isBn
            ? `এক্সচেঞ্জ সম্পন্ন (${exInvoice})! ${replacementItems.length}টি পণ্য, প্রদেয় পার্থক্য ৳${paidDiff}`
            : `POS Exchange completed (${exInvoice})! ${replacementItems.length} item(s), upgrade paid: ৳${paidDiff}`
        );
      }}
      onNavigateToExchange={() => {
        onNavigate('pos_returns');
      }}
    />
  );
};
