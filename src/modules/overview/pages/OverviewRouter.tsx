/**
 * ALVINA ERP - OVERVIEW MODULE ROUTER
 * Routes Dashboard Overview, Business Analytics, Live Activity Summary, and Notification Center.
 */

import React, { useState } from 'react';
import { DashboardView } from '../../../views/DashboardView';
import { AnalyticsPage } from './AnalyticsPage';
import { NotificationsPage } from './NotificationsPage';
import { InvoiceModal } from '../../../components/InvoiceModal';
import { auditService } from '../../../services/audit/auditService';
import { notificationService } from '../../../services/notifications/notificationsService';
import {
  Order,
  OrderStatus,
  Product,
  StaffMember,
  SystemConfig,
  Merchant,
  CrmCustomer,
  CourierService,
  ApprovalRequest,
  GuestCartSession,
  ProductVariant,
} from '../../../types';
import { Activity, ShoppingBag, Package, ShieldCheck, Bell, ArrowRight } from 'lucide-react';

const DEFAULT_OVERVIEW_CONFIG: SystemConfig = {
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

interface OverviewRouterProps {
  pageId: string;
  orders: Order[];
  products: Product[];
  variants?: ProductVariant[];
  guestCartSessions?: GuestCartSession[];
  merchants?: Merchant[];
  customers?: CrmCustomer[];
  couriers?: CourierService[];
  approvals?: ApprovalRequest[];
  config?: SystemConfig;
  staff?: StaffMember[];
  lang: 'en' | 'bn';
  onNavigate: (pageId: string) => void;
  onUpdateOrderStatus?: (orderId: number, status: OrderStatus, reason?: string) => void;
  onOpenOrderModal?: (order: Order) => void;
  onOpenProductModal?: () => void;
  onSaveProduct?: (product: Product) => Promise<any> | void;
}

export const OverviewRouter: React.FC<OverviewRouterProps> = ({
  pageId,
  orders,
  products,
  variants = [],
  guestCartSessions = [],
  merchants = [],
  customers = [],
  couriers = [],
  approvals = [],
  config,
  lang,
  onNavigate,
  onUpdateOrderStatus,
  onOpenOrderModal,
  onSaveProduct,
}) => {
  const [invoiceOrder, setInvoiceOrder] = useState<Order | null>(null);
  const activeConfig = config || DEFAULT_OVERVIEW_CONFIG;
  const isBn = lang === 'bn';

  if (pageId === 'business_analytics') {
    return <AnalyticsPage orders={orders} products={products} lang={lang} />;
  }

  if (pageId === 'notification_center') {
    return <NotificationsPage onNavigate={onNavigate} lang={lang} />;
  }

  if (pageId === 'live_activity_summary' || pageId === 'live_activity') {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const recentOrders = activeOrders.slice(0, 8);
    const lowStockProducts = products.filter((p) => Number(p.stock || 0) <= 5);
    const pendingApprovals = approvals.filter((a) => a.status === 'Pending');
    const recentAudit = auditService.getLogs(12);
    const unreadAlerts = notificationService.getNotifications().filter((n) => !n.isRead && !n.isArchived);

    return (
      <div className="space-y-6">
        <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Activity className="w-5 h-5 text-[#0F2342]" />
              <span>{isBn ? 'লাইভ অ্যাক্টিভিটি সামারি' : 'Live Activity Summary'}</span>
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'সাম্প্রতিক অর্ডার, কম স্টক সতর্কতা, অনুমোদন পেন্ডিং ও সিস্টেম অ্যাক্টিভিটি ফিড'
                : 'Consolidated real-time activity feed across orders, stock alerts, approvals, and audit log'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('notification_center')}
            className="px-3.5 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] border border-[#0F2342] text-xs font-bold text-white keep-white flex items-center gap-1.5 cursor-pointer"
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{isBn ? 'নোটিফিকেশন সেন্টার' : 'Notification Center'}</span>
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white keep-white text-[10px] font-mono tabular-nums">
              {unreadAlerts.length}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Recent Orders Feed */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-[#0F2342]" />
                <span>{isBn ? 'সাম্প্রতিক অর্ডার প্রবাহ' : 'Recent Order Activity'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('all_orders')}
                className="text-xs text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'সকল অর্ডার' : 'All Orders'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {recentOrders.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো অর্ডার পাওয়া যায়নি' : 'No recent orders'}
                </div>
              ) : (
                recentOrders.map((o) => (
                  <div key={o.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-[var(--admin-soft-bg)]">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[var(--admin-text)] truncate">
                        #{o.orderNumber || o.id} • {o.customer}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] truncate">
                        {o.source} • {o.date}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-bold text-emerald-400 font-mono tabular-nums">
                        ৳{Number(o.total || 0).toLocaleString()}
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)]">
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Audit Events Feed */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-sky-400" />
                <span>{isBn ? 'সাম্প্রতিক সিস্টেম অডিট লগ' : 'Recent Audit Trail Events'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('activity_audit_logs')}
                className="text-xs text-sky-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'সম্পূর্ণ অডিট' : 'Full Audit'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {recentAudit.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো অডিট ইভেন্ট নেই' : 'No recent audit events recorded'}
                </div>
              ) : (
                recentAudit.map((ev) => (
                  <div key={ev.id} className="p-3.5 space-y-1 hover:bg-[var(--admin-soft-bg)]">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--admin-text)]">
                        {ev.entityType.toUpperCase()} #{ev.entityId} ({ev.action})
                      </span>
                      <span className="text-[10px] text-[var(--admin-text-muted)] font-mono tabular-nums">
                        {new Date(ev.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)] truncate">{ev.details}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Low Stock Alerts */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Package className="w-4 h-4 text-amber-400" />
                <span>{isBn ? 'কম স্টক সতর্কতা' : 'Low Stock Watchlist (≤ 5 pcs)'}</span>
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('low_stock_alerts')}
                className="text-xs text-amber-400 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'ইনভেন্টরি দেখুন' : 'Restock'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {lowStockProducts.length === 0 ? (
                <div className="p-8 text-center text-xs text-emerald-400">
                  {isBn ? 'সব পণ্যের পর্যাপ্ত স্টক রয়েছে' : 'All active SKUs have healthy stock levels'}
                </div>
              ) : (
                lowStockProducts.slice(0, 6).map((p) => (
                  <div key={p.id} className="p-3.5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-bold text-[var(--admin-text)]">{p.name}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">{p.sku}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-bold font-mono tabular-nums ${
                        p.stock === 0 ? 'bg-rose-500/20 text-rose-300' : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {p.stock} pcs
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pending Approvals */}
          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--admin-border)] flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'পেন্ডিং অনুমোদন' : 'Pending Approvals Queue'}
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('internal_approvals')}
                className="text-xs text-[#2563EB] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <span>{isBn ? 'রিভিউ করুন' : 'Review'}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-[var(--admin-border)]">
              {pendingApprovals.length === 0 ? (
                <div className="p-8 text-center text-xs text-[var(--admin-text-muted)]">
                  {isBn ? 'কোনো অনুমোদন অপেক্ষমাণ নেই' : 'No pending approval requests'}
                </div>
              ) : (
                pendingApprovals.slice(0, 6).map((ap) => (
                  <div key={ap.id} className="p-3.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-[var(--admin-text)]">{ap.amountOrDetails}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        {ap.requestedBy} • {ap.requestType}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-300">
                      {ap.status}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <DashboardView
        orders={orders}
        merchants={merchants}
        products={products}
        variants={variants}
        guestCartSessions={guestCartSessions}
        crmCustomers={customers}
        couriers={couriers}
        approvals={approvals}
        onNavigate={onNavigate as any}
        onSelectOrderForInvoice={(order) => {
          if (onOpenOrderModal) {
            onOpenOrderModal(order);
          } else {
            setInvoiceOrder(order);
          }
        }}
        onUpdateOrderStatus={onUpdateOrderStatus || (() => {})}
        onSaveProduct={onSaveProduct}
        lang={lang}
      />
      {invoiceOrder && (
        <InvoiceModal
          order={invoiceOrder}
          config={activeConfig}
          initialFormat="sticker80mm"
          lang={lang}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </>
  );
};
