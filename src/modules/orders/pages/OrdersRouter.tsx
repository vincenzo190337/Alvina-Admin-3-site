/**
 * ALVINA ERP - ORDER MANAGEMENT MODULE ROUTER
 * Handles All Orders, Website Orders, Manual Orders, Pre-orders, Return & Exchange,
 * Order Sources, Personal Delivery Man, Deleted Orders (30/90-Day Trash), and Order Audit History.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { OrdersView } from '../../../views/OrdersView';
import { ManualOrderView } from '../../../views/ManualOrderView';
import { PreOrdersView } from '../../../views/PreOrdersView';
import { ReturnsRefundsView } from '../../../views/ReturnsRefundsView';
import { ExchangeView } from '../../../views/ExchangeView';
import { InvoiceModal, PrintFormat } from '../../../components/InvoiceModal';
import { CourierExportModal } from '../../../components/CourierExportModal';
import {
  Order,
  OrderStatus,
  Product,
  StaffMember,
  Store,
  CourierService,
  SystemConfig,
  CrmCustomer,
  ExchangeRecord,
  PreOrder,
  ReturnRefund,
  PersonalDeliveryMan,
  ReturnedInspectionRecord,
  ExchangeReceivingCheck,
  Warehouse,
} from '../../../types';
import { auditService } from '../../../services/audit/auditService';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  FileText,
  Clock,
  Trash2,
  RotateCcw,
  Plus,
  Globe,
  UserCheck,
  Phone,
  MapPin,
  X,
  Package,
  Printer,
  Search,
  Eye,
  EyeOff,
} from 'lucide-react';

interface OrdersRouterProps {
  pageId: string;
  orders: Order[];
  products: Product[];
  customers?: CrmCustomer[];
  staff?: StaffMember[];
  stores?: Store[];
  warehouses?: Warehouse[];
  couriers?: CourierService[];
  config?: SystemConfig;
  exchanges?: ExchangeRecord[];
  inspections?: ReturnedInspectionRecord[];
  preorders?: PreOrder[];
  returns?: ReturnRefund[];
  deliveryMen?: PersonalDeliveryMan[];
  customOrderSources?: string[];
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  onSaveOrder: (order: Order) => void;
  onSaveConfig?: (cfg: SystemConfig) => void;
  onDeleteOrder: (id: number) => void;
  onRestoreOrder?: (id: number) => void;
  onPermanentDeleteOrder?: (id: number) => void;
  onUpdateStatus?: (id: number, status: OrderStatus | string, reason?: string) => void;
  onSaveExchange?: (ex: ExchangeRecord, replacementOrder?: Order | null) => void | Promise<void>;
  onUpdateExchangeStatus?: (exchangeId: number, twoWayStatus: string) => Promise<{ ok: boolean; error?: string }>;
  onReceiveAcceptExchange?: (exchangeId: number, receivingCheck: ExchangeReceivingCheck) => Promise<{ ok: boolean; error?: string }>;
  onSavePreOrder?: (po: PreOrder) => void;
  onDeletePreOrder?: (id: number) => void;
  onSaveReturn?: (ret: ReturnRefund) => void;
  onDeleteReturn?: (id: number) => void;
  onSaveDeliveryMen?: (next: PersonalDeliveryMan[]) => void;
  onAddOrderSource?: (src: string) => void;
  onRemoveOrderSource?: (src: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  orderToEdit?: Order | null;
  onCancelEdit?: () => void;
  onNavigate: (pageId: string) => void;
  lang?: 'en' | 'bn';
}

const DEFAULT_CONFIG: SystemConfig = {
  user: 'admin',
  password: '',
  storeName: 'ALVINA',
  storeAddress: 'Dhaka',
  whatsapp: '01956591199',
  defaultCourier: 'Steadfast Courier',
  dhakaFee: 80,
  outsideFee: 150,
  subDhakaFee: 100,
};

const CORE_ORDER_SOURCES = [
  'Website',
  'Facebook Page',
  'WhatsApp',
  'Instagram',
  'Phone Call',
  'Showroom POS',
  'Manual',
];

export const OrdersRouter: React.FC<OrdersRouterProps> = ({
  pageId,
  orders,
  products,
  customers = [],
  staff = [],
  stores = [],
  warehouses = [],
  couriers = [],
  config,
  exchanges = [],
  inspections = [],
  preorders = [],
  returns = [],
  deliveryMen = [],
  customOrderSources = [],
  userRole = 'Admin',
  userName = 'Admin Desk',
  staffGrantedPermissions = [],
  onSaveOrder,
  onSaveConfig,
  onDeleteOrder,
  onRestoreOrder,
  onPermanentDeleteOrder,
  onUpdateStatus,
  onSaveExchange,
  onUpdateExchangeStatus,
  onReceiveAcceptExchange,
  onSavePreOrder,
  onDeletePreOrder,
  onSaveReturn,
  onDeleteReturn,
  onSaveDeliveryMen,
  onAddOrderSource,
  onRemoveOrderSource,
  onNotify,
  orderToEdit,
  onCancelEdit,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activeConfig = config || DEFAULT_CONFIG;

  const [editingOrder, setEditingOrder] = useState<Order | null>(orderToEdit || null);
  const [exchangeTargetOrder, setExchangeTargetOrder] = useState<Order | null>(null);
  const [invoiceState, setInvoiceState] = useState<{ order: Order; orders?: Order[]; format: PrintFormat } | null>(null);
  const [courierExportOrders, setCourierExportOrders] = useState<Order[] | null>(null);
  const [returnTab, setReturnTab] = useState<'returns' | 'exchanges'>(
    pageId === 'exchange_requests' || pageId === 'exchange' ? 'exchanges' : 'returns'
  );

  // Order sources local input
  const [newSourceName, setNewSourceName] = useState('');

  // Personal delivery man form & parcel list filter
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderVehicle, setRiderVehicle] = useState('Motorcycle');
  const [riderZone, setRiderZone] = useState('Dhaka Metro');
  const [personalRiderFilter, setPersonalRiderFilter] = useState<string>('All');
  const [personalParcelSearch, setPersonalParcelSearch] = useState<string>('');

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);
  const deletedOrders = useMemo(() => orders.filter((o) => Boolean(o.deletedAt)), [orders]);

  useEffect(() => {
    if (orderToEdit) {
      setEditingOrder(orderToEdit);
    }
  }, [orderToEdit]);

  useEffect(() => {
    if (pageId !== 'manual_orders' && pageId !== 'manualOrder') {
      setEditingOrder(null);
    }
    if (pageId !== 'exchange_requests' && pageId !== 'exchange' && pageId !== 'return_requests') {
      setExchangeTargetOrder(null);
    }
    if (pageId === 'exchange_requests' || pageId === 'exchange') {
      setReturnTab('exchanges');
    } else if (pageId === 'return_requests' || pageId === 'returns') {
      setReturnTab('returns');
    }
  }, [pageId]);

  // Deleted Orders (Configurable 30 / 90-Day Retention Trash + Recovery & Purge Audit Log)
  if (pageId === 'deleted_orders') {
    const retentionDays: 30 | 90 = activeConfig.ordersRetentionDays === 90 ? 90 : 30;
    const canRestore =
      userRole === 'Super Admin' ||
      permissionService.hasPermission(userRole, 'orders.restore', staffGrantedPermissions);
    const canPurgePerm =
      userRole === 'Super Admin' ||
      permissionService.hasPermission(userRole, 'orders.permanent_delete', staffGrantedPermissions);
    const trashAuditLogs = auditService
      .getLogs(250)
      .filter(
        (l) =>
          l.entityType === 'order' &&
          (l.action === 'DELETE' ||
            l.details.toLowerCase().includes('restored') ||
            l.details.toLowerCase().includes('purged') ||
            l.details.toLowerCase().includes('deleted orders'))
      );

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-500" />
              <span>{isBn ? 'ডিলিট করা অর্ডার' : 'Deleted Orders'}</span>
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="text-xs font-semibold text-[var(--admin-text-muted)] flex items-center gap-1.5">
              <span>{isBn ? 'সংরক্ষণ সময়:' : 'Retention:'}</span>
              <select
                value={retentionDays}
                onChange={(e) => {
                  const days = Number(e.target.value) === 90 ? 90 : 30;
                  onSaveConfig?.({ ...activeConfig, ordersRetentionDays: days });
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-bold text-[var(--admin-text)] outline-none"
              >
                <option value={30}>{isBn ? '৩০ দিন' : '30 Days'}</option>
                <option value={90}>{isBn ? '৯০ দিন' : '90 Days'}</option>
              </select>
            </label>
            <button
              type="button"
              onClick={() => onNavigate('all_orders')}
              className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-soft-text)] cursor-pointer"
            >
              {isBn ? 'সকল অর্ডার দেখুন' : 'Back to All Orders'}
            </button>
          </div>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'অর্ডার #' : 'Order #'}</th>
                  <th className="p-3.5">{isBn ? 'কাস্টমার ও ফোন' : 'Customer & Phone'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'মোট (৳)' : 'Total'}</th>
                  <th className="p-3.5">{isBn ? 'ডিলিট হওয়ার তারিখ' : 'Deleted At'}</th>
                  <th className="p-3.5">{isBn ? 'বাকি সময়' : 'Retention Left'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {deletedOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'ট্র্যাশে কোনো ডিলিট করা অর্ডার নেই' : 'Trash is empty — no deleted orders waiting recovery'}
                    </td>
                  </tr>
                ) : (
                  deletedOrders.map((o) => {
                    const delMs = o.deletedAt ? Date.parse(o.deletedAt) : Date.now();
                    const daysElapsed = Math.max(0, Math.floor((Date.now() - delMs) / (86400 * 1000)));
                    const daysLeft = Math.max(0, retentionDays - daysElapsed);
                    const canPurgeNow = canPurgePerm && (userRole === 'Super Admin' || daysElapsed >= retentionDays);
                    return (
                      <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3.5 font-mono font-bold text-[#0F2342] dark:text-[#60A5FA]">#{o.orderNumber || o.id}</td>
                        <td className="p-3.5">
                          <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">
                            {o.phone} {o.deletedBy ? `· Deleted by ${o.deletedBy}` : ''}
                          </div>
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold text-[var(--admin-text)] tabular-nums">
                          ৳{Number(o.total || 0).toLocaleString()}
                        </td>
                        <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">
                          {o.deletedAt ? new Date(o.deletedAt).toLocaleString(isBn ? 'bn-BD' : 'en-US') : '—'}
                        </td>
                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)] font-mono tabular-nums">
                            {daysLeft} {isBn ? 'দিন বাকি' : 'days left'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={!canRestore}
                              onClick={() => onRestoreOrder?.(o.id)}
                              className="px-3 py-1 rounded-lg bg-[var(--admin-success-bg)] hover:bg-emerald-600 disabled:opacity-40 text-[var(--admin-success-text)] hover:text-white font-bold text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{isBn ? 'রিস্টোর' : 'Restore'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!canPurgeNow}
                              title={!canPurgeNow ? `Wait ${daysLeft} days or requires Super Admin purge permission` : undefined}
                              onClick={() => onPermanentDeleteOrder?.(o.id)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--admin-error-bg)] hover:bg-rose-600 disabled:opacity-40 text-[var(--admin-error-text)] hover:text-white text-xs font-semibold cursor-pointer"
                            >
                              {isBn ? 'স্থায়ী ডিলিট' : 'Purge'}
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

        {/* Recovery & Purge Audit Log */}
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text)]">
              {isBn ? 'রিকভারি ও পার্জ অডিট লগ' : 'Recovery & Purge Audit Log'}
            </h4>
            <span className="text-[11px] font-mono text-[var(--admin-text-muted)]">{trashAuditLogs.length} events</span>
          </div>
          <div className="divide-y divide-[var(--admin-border)] max-h-60 overflow-y-auto">
            {trashAuditLogs.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--admin-text-muted)]">
                {isBn ? 'কোনো ডিলিট/রিস্টোর অডিট রেকর্ড নেই' : 'No delete, restore, or purge audit events recorded yet.'}
              </div>
            ) : (
              trashAuditLogs.slice(0, 30).map((log) => (
                <div key={log.id} className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-bold text-[#0F2342] dark:text-[#60A5FA]">#{log.entityId}</span>{' '}
                    <span className="text-[var(--admin-text)]">{log.details}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] font-mono shrink-0">
                    {log.changedBy.userName} · {new Date(log.timestamp).toLocaleString()}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // Order Sources Management
  if (pageId === 'order_sources') {
    const allSources = Array.from(new Set([...CORE_ORDER_SOURCES, ...customOrderSources]));
    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
              <span>{isBn ? 'অর্ডার সোর্স ম্যানেজমেন্ট' : 'Order Sources & Channels'}</span>
            </h3>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newSourceName.trim()) return;
              onAddOrderSource?.(newSourceName.trim());
              setNewSourceName('');
              onNotify?.('success', isBn ? 'নতুন অর্ডার সোর্স যোগ হয়েছে' : 'Order source added');
            }}
            className="flex items-center gap-2 text-xs"
          >
            <input
              type="text"
              required
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              placeholder={isBn ? 'নতুন সোর্স (যেমন: TikTok Shop)' : 'New Source (e.g. TikTok Shop)'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#0F2342]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'যোগ করুন' : 'Add Source'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {allSources.map((src) => {
            const matched = activeOrders.filter(
              (o) => (o.source || '').toLowerCase() === src.toLowerCase()
            );
            const rev = matched.reduce((s, o) => s + Number(o.total || 0), 0);
            const isCustom = !CORE_ORDER_SOURCES.includes(src);
            return (
              <div key={src} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--admin-text)]">{src}</span>
                    {isCustom && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--admin-text-muted)] mt-1 font-mono tabular-nums">
                    {matched.length} {isBn ? 'টি অর্ডার' : 'orders'} • ৳{rev.toLocaleString()}
                  </div>
                </div>
                {isCustom && onRemoveOrderSource && (
                  <button
                    type="button"
                    onClick={() => onRemoveOrderSource(src)}
                    className="p-1.5 rounded-lg bg-[var(--admin-error-bg)] hover:bg-rose-600 text-[var(--admin-error-text)] hover:text-white cursor-pointer"
                    title={isBn ? 'সরান' : 'Remove'}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Personal Delivery Man Directory & All Personal Delivery Parcels
  if (pageId === 'personal_delivery') {
    const handleAddRider = (e: React.FormEvent) => {
      e.preventDefault();
      if (!riderName.trim() || !riderPhone.trim()) return;
      const zoneLabel = riderZone.trim() || 'Dhaka Metro';
      const newRider: PersonalDeliveryMan = {
        id: `DM-${Date.now()}`,
        name: riderName.trim(),
        phone: riderPhone.trim(),
        zone: riderVehicle.trim() ? `${zoneLabel} (${riderVehicle.trim()})` : zoneLabel,
        status: 'Active',
        showInAllOrders: true,
        createdAt: new Date().toISOString(),
      };
      onSaveDeliveryMen?.([newRider, ...deliveryMen]);
      setRiderName('');
      setRiderPhone('');
      onNotify?.('success', isBn ? 'ডেলিভারি ম্যান যুক্ত হয়েছে' : 'Delivery rider added & synced with Courier select');
    };

    const handleToggleRider = (id: string) => {
      onSaveDeliveryMen?.(
        deliveryMen.map((dm) =>
          dm.id === id
            ? { ...dm, status: dm.status === 'Active' ? 'Inactive' : 'Active' }
            : dm
        )
      );
    };

    const handleToggleShowInAllOrders = (id: string) => {
      const target = deliveryMen.find((dm) => dm.id === id);
      const nextVisible = !(target?.showInAllOrders !== false);
      onSaveDeliveryMen?.(
        deliveryMen.map((dm) =>
          dm.id === id ? { ...dm, showInAllOrders: nextVisible } : dm
        )
      );
      onNotify?.(
        'info',
        nextVisible
          ? isBn
            ? `${target?.name || 'রাইডার'} All Orders মেনুতে দেখানো হবে`
            : `${target?.name || 'Rider'} is now shown in All Orders`
          : isBn
          ? `${target?.name || 'রাইডার'} All Orders মেনু থেকে লুকানো হয়েছে`
          : `${target?.name || 'Rider'} hidden from All Orders`
      );
    };

    const handleDeleteRider = (id: string) => {
      onSaveDeliveryMen?.(deliveryMen.filter((dm) => dm.id !== id));
    };

    const riderNamesLower = deliveryMen.map((dm) => dm.name.trim().toLowerCase()).filter(Boolean);
    const personalParcels = activeOrders.filter((o) => {
      const svc = (o.courierService || '').toLowerCase();
      return (
        o.deliveryMethod === 'Home Delivery' ||
        Boolean(o.deliveryManId) ||
        svc.includes('personal') ||
        svc.includes('rider') ||
        svc.includes('manual delivery') ||
        riderNamesLower.some((rName) => svc.includes(rName))
      );
    });

    const filteredPersonalParcels = personalParcels.filter((o) => {
      if (personalRiderFilter === 'Unassigned') {
        const hasRider =
          Boolean(o.deliveryManId) ||
          deliveryMen.some((dm) => (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase()));
        if (hasRider) return false;
      } else if (personalRiderFilter !== 'All') {
        const matchedRider = deliveryMen.find((dm) => dm.id === personalRiderFilter);
        const matchesId = o.deliveryManId === personalRiderFilter;
        const matchesName =
          matchedRider &&
          (o.courierService || '').toLowerCase().includes(matchedRider.name.toLowerCase());
        if (!matchesId && !matchesName) return false;
      }

      const q = personalParcelSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        String(o.orderNumber || o.id).toLowerCase().includes(q) ||
        (o.customer || '').toLowerCase().includes(q) ||
        (o.phone || '').toLowerCase().includes(q) ||
        (o.address || '').toLowerCase().includes(q)
      );
    });

    const deliveredCount = personalParcels.filter((o) => o.status === 'Delivered').length;
    const activeTransitCount = personalParcels.filter((o) =>
      ['Pending', 'RTS', 'Shipped', 'Partial'].includes(o.status)
    ).length;

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-500" />
              <span>{isBn ? 'পার্সোনাল ডেলিভারি ম্যান ও পার্সেল' : 'Personal Delivery Riders & Parcels'}</span>
            </h3>
            <div className="flex items-center gap-2 text-xs font-mono">
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                Total Parcels: <strong>{personalParcels.length}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-info-bg)] text-[var(--admin-info-text)]">
                Active: <strong>{activeTransitCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]">
                Delivered: <strong>{deliveredCount}</strong>
              </span>
            </div>
          </div>

          <form onSubmit={handleAddRider} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5 text-xs">
            <input
              type="text"
              required
              value={riderName}
              onChange={(e) => setRiderName(e.target.value)}
              placeholder={isBn ? 'ডেলিভারি ম্যানের নাম *' : 'Rider Full Name *'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              required
              value={riderPhone}
              onChange={(e) => setRiderPhone(e.target.value)}
              placeholder={isBn ? 'মোবাইল নম্বর *' : 'Phone Number *'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
            />
            <input
              type="text"
              value={riderVehicle}
              onChange={(e) => setRiderVehicle(e.target.value)}
              placeholder="Motorcycle / Van"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              value={riderZone}
              onChange={(e) => setRiderZone(e.target.value)}
              placeholder="Coverage Zone"
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white font-bold flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'রাইডার যোগ' : 'Add Rider'}</span>
            </button>
          </form>
        </div>

        {/* Riders Directory */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {deliveryMen.length === 0 ? (
            <div className="col-span-full p-8 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো পার্সোনাল ডেলিভারি ম্যান যোগ করা হয়নি' : 'No personal delivery riders added yet'}
            </div>
          ) : (
            deliveryMen.map((dm) => {
              const assignedCount = personalParcels.filter(
                (o) =>
                  o.deliveryManId === dm.id ||
                  (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase())
              ).length;
              return (
                <div key={dm.id} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[var(--admin-text)]">{dm.name}</h4>
                      <div className="text-xs text-[var(--admin-text-muted)] flex items-center gap-1 mt-0.5 font-mono">
                        <Phone className="w-3 h-3" />
                        <span>{dm.phone}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleRider(dm.id)}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer ${
                        dm.status === 'Active'
                          ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                          : 'bg-[var(--admin-warning-bg)] text-[var(--admin-warning-text)]'
                      }`}
                    >
                      {dm.status}
                    </button>
                  </div>
                  <div className="text-xs text-[var(--admin-text-muted)] flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>{dm.zone || 'Dhaka'}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleShowInAllOrders(dm.id)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-semibold cursor-pointer transition-colors ${
                        dm.showInAllOrders !== false
                          ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                      }`}
                      title={isBn ? 'All Orders মেনুতে দেখান বা লুকান' : 'Toggle visibility in All Orders bar'}
                    >
                      {dm.showInAllOrders !== false ? (
                        <Eye className="w-3 h-3" />
                      ) : (
                        <EyeOff className="w-3 h-3" />
                      )}
                      <span>
                        {dm.showInAllOrders !== false
                          ? isBn
                            ? 'All Orders-এ চালু'
                            : 'Show in All Orders'
                          : isBn
                          ? 'All Orders-এ বন্ধ'
                          : 'Hidden in All Orders'}
                      </span>
                    </button>
                  </div>
                  <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => setPersonalRiderFilter(personalRiderFilter === dm.id ? 'All' : dm.id)}
                      className="text-[var(--admin-text)] font-mono tabular-nums font-semibold hover:underline cursor-pointer"
                    >
                      {assignedCount} {isBn ? 'টি পার্সেল' : 'parcels'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteRider(dm.id)}
                      className="text-rose-500 hover:text-rose-400 text-xs font-semibold cursor-pointer"
                    >
                      {isBn ? 'রিমুভ' : 'Remove'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* All Personal Delivery Parcels */}
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 text-[var(--admin-text)]" />
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'সকল পার্সোনাল ডেলিভারি পার্সেল' : 'All Personal Delivery Parcels'}
              </h4>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                {filteredPersonalParcels.length}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={personalParcelSearch}
                  onChange={(e) => setPersonalParcelSearch(e.target.value)}
                  placeholder={isBn ? 'অর্ডার, কাস্টমার, ফোন...' : 'Search parcel, customer, phone...'}
                  className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] outline-none w-52"
                />
              </div>
              <select
                value={personalRiderFilter}
                onChange={(e) => setPersonalRiderFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] outline-none cursor-pointer"
              >
                <option value="All">All Riders ({personalParcels.length})</option>
                <option value="Unassigned">Unassigned</option>
                {deliveryMen.map((dm) => (
                  <option key={dm.id} value={dm.id}>
                    {dm.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'পার্সেল #' : 'Parcel #'}</th>
                  <th className="p-3.5">{isBn ? 'কাস্টমার ও ঠিকানা' : 'Customer & Address'}</th>
                  <th className="p-3.5">{isBn ? 'আইটেম' : 'Items'}</th>
                  <th className="p-3.5">{isBn ? 'অ্যাসাইন্ড রাইডার' : 'Assigned Rider'}</th>
                  <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'মোট / বাকি' : 'Total / COD'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredPersonalParcels.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো পার্সোনাল ডেলিভারি পার্সেল পাওয়া যায়নি' : 'No personal delivery parcels found matching filter'}
                    </td>
                  </tr>
                ) : (
                  filteredPersonalParcels.map((o) => {
                    const matchedRider =
                      deliveryMen.find((dm) => dm.id === o.deliveryManId) ||
                      deliveryMen.find((dm) =>
                        (o.courierService || '').toLowerCase().includes(dm.name.toLowerCase())
                      );
                    return (
                      <tr key={o.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                        <td className="p-3.5 align-top">
                          <div className="font-mono font-bold text-[var(--admin-text)]">
                            #{o.orderNumber || o.id}
                          </div>
                          <div className="text-[10.5px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                            {new Date(o.date).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-3.5 align-top max-w-[240px]">
                          <div className="font-semibold text-[var(--admin-text)]">{o.customer}</div>
                          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{o.phone}</div>
                          <div className="text-[10.5px] text-[var(--admin-text-muted)] line-clamp-2 mt-0.5">
                            {o.address}
                          </div>
                        </td>
                        <td className="p-3.5 align-top">
                          <div className="font-semibold text-[var(--admin-text)]">
                            {o.items?.reduce((s, it) => s + Number(it.qty || 1), 0) || 1} pcs
                          </div>
                          <div className="text-[10.5px] text-[var(--admin-text-muted)] truncate max-w-[160px]">
                            {o.items?.map((it) => it.name).join(', ') || 'Order items'}
                          </div>
                        </td>
                        <td className="p-3.5 align-top">
                          <select
                            value={matchedRider?.id || ''}
                            onChange={(e) => {
                              const rider = deliveryMen.find((dm) => dm.id === e.target.value);
                              onSaveOrder({
                                ...o,
                                deliveryMethod: 'Home Delivery',
                                deliveryManId: rider?.id,
                                courierService: rider
                                  ? `Personal Delivery - ${rider.name}`
                                  : 'Personal Delivery',
                              });
                              onNotify?.(
                                'success',
                                rider
                                  ? `Assigned #${o.orderNumber || o.id} to ${rider.name}`
                                  : `Unassigned rider for #${o.orderNumber || o.id}`
                              );
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] text-[var(--admin-text)] outline-none cursor-pointer"
                          >
                            <option value="">Unassigned (Personal)</option>
                            {deliveryMen.map((dm) => (
                              <option key={dm.id} value={dm.id}>
                                {dm.name} ({dm.phone})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3.5 align-top">
                          <select
                            value={o.status}
                            onChange={(e) => {
                              const nextStatus = e.target.value as OrderStatus;
                              if (onUpdateStatus) {
                                onUpdateStatus(o.id, nextStatus);
                              } else {
                                onSaveOrder({ ...o, status: nextStatus });
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] outline-none cursor-pointer"
                          >
                            <option value="Pending">Pending</option>
                            <option value="RTS">RTS</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Pending Return">Pending Return</option>
                            <option value="Returned">Returned</option>
                            <option value="Partial">Partial</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="p-3.5 align-top text-right font-mono tabular-nums">
                          <div className="font-bold text-[var(--admin-text)]">
                            ৳{Number(o.total || 0).toLocaleString()}
                          </div>
                          <div className="text-[10.5px] text-[var(--admin-text-muted)]">
                            Due: ৳{Number(o.due ?? o.total ?? 0).toLocaleString()}
                          </div>
                        </td>
                        <td className="p-3.5 align-top text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setInvoiceState({
                                  order: o,
                                  format: 'sticker80mm',
                                })
                              }
                              className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[11px] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
                              title="Print Sticker"
                            >
                              <Printer className="w-3 h-3" />
                              <span>Print</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingOrder(o)}
                              className="px-2.5 py-1 rounded-lg bg-[#0F2342] text-white keep-white text-[11px] font-semibold cursor-pointer"
                            >
                              Edit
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

        {invoiceState && (
          <InvoiceModal
            order={invoiceState.order}
            orders={invoiceState.orders}
            config={activeConfig}
            initialFormat={invoiceState.format}
            lang={lang}
            onClose={() => setInvoiceState(null)}
          />
        )}
      </div>
    );
  }

  // Order Audit History view
  if (pageId === 'order_audit_history') {
    const orderLogs = auditService.getLogs(500).filter((l) => l.entityType === 'order' || l.entityType === 'workflow');
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
              <span>{isBn ? 'অর্ডার অডিট হিস্টোরি' : 'Order Audit History'}</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('all_orders')}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-soft-text)] cursor-pointer"
          >
            {isBn ? 'সকল অর্ডার দেখুন' : 'View All Orders'}
          </button>
        </div>

        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden divide-y divide-[var(--admin-border)]">
          {orderLogs.length === 0 ? (
            <div className="py-12 text-center text-[var(--admin-text-muted)]">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#0F2342] dark:text-[#60A5FA]" />
              <p className="text-sm">{isBn ? 'এখনো কোনো অডিট রেকর্ড এন্ট্রি হয়নি' : 'No audit entries recorded yet'}</p>
            </div>
          ) : (
            orderLogs.map((log) => (
              <div key={log.id} className="p-4 flex items-center justify-between gap-4 hover:bg-[var(--admin-soft-bg)] transition-colors">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn ? `অর্ডার #${log.entityId}` : `Order #${log.entityId}`}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                      {log.action}
                    </span>
                    <span className="text-xs text-[var(--admin-text-muted)]">• {log.details}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    {isBn ? 'ব্যবহারকারী:' : 'User:'}{' '}
                    <span className="text-[var(--admin-text)] font-medium">{log.changedBy.userName}</span> ({log.changedBy.role}) •{' '}
                    {new Date(log.timestamp).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  // Pre-orders page
  if (pageId === 'preorders') {
    return (
      <PreOrdersView
        preorders={preorders}
        userRole={userRole}
        lang={lang}
        onSavePreorder={(po) => onSavePreOrder?.(po)}
        onDeletePreorder={(id) => onDeletePreOrder?.(id)}
        onConvertToRegularOrder={(po) => {
          const orderId = Date.now();
          const matchedProd = products.find(
            (p) => p.name.trim().toLowerCase() === (po.productName || '').trim().toLowerCase()
          );
          const addrLower = (po.customerAddress || '').toLowerCase();
          const area: Order['area'] =
            addrLower && !addrLower.includes('dhaka') ? 'outside' : 'dhaka';
          const charge =
            area === 'outside' ? Number(activeConfig.outsideFee || 150) : Number(activeConfig.dhakaFee || 80);
          const total = Math.max(0, Number(po.totalPrice || 0) + charge);
          const adv = Math.max(0, Number(po.advancePaid || 0));
          const newOrder: Order = {
            id: orderId,
            orderNumber: `ALV-PO-${String(orderId).slice(-5)}`,
            invoiceNo: `INV-PO-${String(orderId).slice(-5)}`,
            date: new Date().toISOString(),
            customer: po.customer,
            phone: po.phone,
            address: po.customerAddress || 'Dhaka',
            area,
            deliveryMethod: 'Courier',
            paymentMethod: adv >= total ? 'Paid' : 'Cash on Delivery',
            dressSize: po.size || '38',
            source: 'Manual',
            orderType: 'manual',
            items: [
              {
                productId: matchedProd?.id ?? null,
                name: po.productName,
                price: Number(po.totalPrice || 0),
                qty: 1,
                size: po.size || '38',
                image: matchedProd?.image,
              },
            ],
            subtotal: Number(po.totalPrice || 0),
            discount: 0,
            charge,
            total,
            advance: adv,
            due: Math.max(0, total - adv),
            status: 'Pending',
            courierService: activeConfig.defaultCourier || 'Steadfast Courier',
            courierStatus: 'Pending',
            preorderBookingDate: po.bookingDate,
            expectedDeliveryDate: po.expectedDate,
            note: `Converted from Preorder #${po.id}${po.note ? ` · ${po.note}` : ''}`,
          };
          onSaveOrder(newOrder);
          onSavePreOrder?.({ ...po, status: 'Ready to Dispatch', convertedOrderId: orderId });
          onNotify?.(
            'success',
            isBn
              ? `প্রি-অর্ডার #${po.id} রেগুলার অর্ডারে কনভার্ট হয়েছে।`
              : `Preorder #${po.id} converted to regular Pending Order.`
          );
        }}
      />
    );
  }

  // Combined Return & Exchange hub (preserves direct exchange navigation + tabs)
  if (
    pageId === 'return_requests' ||
    pageId === 'returns' ||
    pageId === 'exchange_requests' ||
    pageId === 'exchange'
  ) {
    return (
      <div className="space-y-4">
        <div className="bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)] inline-flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setReturnTab('returns')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              returnTab === 'returns'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            {isBn ? 'রিটার্ন ও রিফান্ড' : 'Return & Refund'} ({returns.length})
          </button>
          <button
            type="button"
            onClick={() => setReturnTab('exchanges')}
            className={`px-4 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
              returnTab === 'exchanges'
                ? 'bg-[#0F2342] text-white keep-white'
                : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
            }`}
          >
            {isBn ? 'এক্সচেঞ্জ' : 'Exchange'} ({exchanges.length})
          </button>
        </div>

        {returnTab === 'exchanges' ? (
          <ExchangeView
            exchanges={exchanges}
            orders={activeOrders}
            products={products}
            couriers={couriers}
            deliveryMen={deliveryMen}
            staff={staff}
            inspections={inspections}
            exchangePolicy={activeConfig.exchangePolicy}
            userRole={userRole}
            userName={userName}
            staffGrantedPermissions={staffGrantedPermissions}
            initialSelectedOrder={exchangeTargetOrder}
            onSaveExchange={(ex, replacementOrder) => onSaveExchange?.(ex, replacementOrder)}
            onUpdateExchangeStatus={onUpdateExchangeStatus}
            onReceiveAcceptExchange={onReceiveAcceptExchange}
            onDeleteExchange={(id) => {
              const target = exchanges.find((x) => x.id === id);
              if (target && onSaveExchange) onSaveExchange({ ...target, status: 'Rejected', twoWayStatus: 'Rejected' });
            }}
            onSaveOrder={onSaveOrder}
            onNotify={onNotify}
            onNavigateToReturns={() => setReturnTab('returns')}
            onNavigate={onNavigate}
            lang={lang}
          />
        ) : (
          <ReturnsRefundsView
            returns={returns}
            products={products}
            onSaveReturn={(ret) => onSaveReturn?.(ret)}
            onUpdateStatus={(id, status) => {
              const target = returns.find((r) => r.id === id);
              if (target && onSaveReturn) onSaveReturn({ ...target, status });
            }}
            onDeleteReturn={(id) => onDeleteReturn?.(id)}
          />
        )}
      </div>
    );
  }

  // Manual Order Form / Approve Order
  if (pageId === 'manual_orders' || pageId === 'manualOrder' || pageId === 'create_order' || Boolean(editingOrder)) {
    return (
      <ManualOrderView
        products={products}
        onSaveOrder={(order) => {
          onSaveOrder(order);
          setEditingOrder(null);
          if (onCancelEdit) onCancelEdit();
          onNavigate('all_orders');
        }}
        initialOrderToEdit={editingOrder || orderToEdit || null}
        onCancel={() => {
          setEditingOrder(null);
          if (onCancelEdit) onCancelEdit();
          onNavigate('all_orders');
        }}
        couriers={couriers}
        existingOrders={activeOrders}
        customers={customers}
        staff={staff}
        deliveryMen={deliveryMen}
        onSaveDeliveryMen={onSaveDeliveryMen}
        customOrderSources={customOrderSources}
        onAddOrderSource={onAddOrderSource}
        onNotify={onNotify}
        lang={lang}
        config={activeConfig}
      />
    );
  }

  const statusMap: Record<string, string> = {
    pending_orders: 'Pending',
    confirmed_orders: 'Pending',
    processing_orders: 'RTS',
    ready_to_ship: 'RTS',
    shipped_orders: 'Shipped',
    delivered_orders: 'Delivered',
    hold_orders: 'Pending',
    failed_deliveries: 'Lost',
    cancelled_orders: 'Cancelled',
    returned_orders: 'Returned',
  };

  const initialStatusFilter = statusMap[pageId] || 'All';
  const initialSourceFilter =
    pageId === 'website_orders'
      ? 'Website'
      : pageId === 'showroom_orders'
      ? 'Showroom POS'
      : 'All';
  const scopedListOrders =
    pageId === 'manual_order_list'
      ? activeOrders.filter((o) => o.source !== 'Website' && o.source !== 'Showroom POS')
      : pageId === 'showroom_orders'
      ? activeOrders.filter((o) => o.source === 'Showroom POS')
      : activeOrders;

  return (
    <>
      <OrdersView
        orders={scopedListOrders}
        products={products}
        couriers={couriers}
        deliveryMen={deliveryMen}
        stores={stores}
        warehouses={warehouses}
        staff={staff}
        customOrderSources={customOrderSources}
        config={activeConfig}
        initialStatusFilter={initialStatusFilter}
        initialSourceFilter={initialSourceFilter}
        userRole={userRole}
        userName={userName}
        staffGrantedPermissions={staffGrantedPermissions}
        onAddOrderSource={onAddOrderSource}
        onEditOrder={(order) => {
          setEditingOrder(order);
        }}
        onDeleteOrder={onDeleteOrder}
        onUpdateStatus={(id, st, reason) => {
          if (onUpdateStatus) {
            onUpdateStatus(id, st, reason);
          } else {
            const target = orders.find((o) => o.id === id);
            if (target) onSaveOrder({ ...target, status: st });
          }
        }}
        onUpdateOrder={onSaveOrder}
        onOpenInvoice={(order, fmt, batchList) => {
          setInvoiceState({
            order,
            orders: batchList,
            format: (fmt as PrintFormat) || 'sticker80mm',
          });
        }}
        onNewOrder={() => {
          setEditingOrder(null);
          onNavigate('manual_orders');
        }}
        onOpenBulkCourier={(selectedList) => {
          setCourierExportOrders(selectedList);
        }}
        onOpenCourierSettings={() => onNavigate('courier_services')}
        onNavigateToExchange={(order) => {
          setExchangeTargetOrder(order);
          setReturnTab('exchanges');
          onNavigate('exchange_requests');
        }}
        onNavigateToReturn={() => {
          setReturnTab('returns');
          onNavigate('return_requests');
        }}
        lang={lang}
      />

      {invoiceState && (
        <InvoiceModal
          order={invoiceState.order}
          orders={invoiceState.orders}
          config={activeConfig}
          initialFormat={invoiceState.format}
          lang={lang}
          onClose={() => setInvoiceState(null)}
        />
      )}

      {courierExportOrders && courierExportOrders.length > 0 && (
        <CourierExportModal
          orders={courierExportOrders}
          onClose={() => setCourierExportOrders(null)}
          onCopySuccess={() => {}}
        />
      )}
    </>
  );
};
