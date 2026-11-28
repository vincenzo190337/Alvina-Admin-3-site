import React, { useEffect, useMemo } from 'react';
import {
  Order,
  CrmCustomer,
  CustomerNoteRecord,
  CustomerGroupRecord,
  GuestCartSession,
  RegisteredWebCustomer,
  Language,
} from '../types';
import {
  X,
  Phone,
  ShieldCheck,
  ShieldAlert,
  MessageCircle,
  ShoppingCart,
  StickyNote,
  Package,
  Globe,
  Store,
  FileEdit,
  Users,
} from 'lucide-react';

interface CustomerProfileDrawerProps {
  customerPhone: string | null;
  orders: Order[];
  crmCustomers?: CrmCustomer[];
  registeredCustomers?: RegisteredWebCustomer[];
  guestCartSessions?: GuestCartSession[];
  customerNotes?: CustomerNoteRecord[];
  customerGroups?: CustomerGroupRecord[];
  onClose: () => void;
  onOpenOrder?: (order: Order) => void;
  onOpen360?: (phone: string) => void;
  lang?: Language;
}

const normPhone = (val?: string) => (val || '').replace(/\D/g, '').slice(-11);

export const CustomerProfileDrawer: React.FC<CustomerProfileDrawerProps> = ({
  customerPhone,
  orders,
  crmCustomers = [],
  registeredCustomers = [],
  guestCartSessions = [],
  customerNotes = [],
  customerGroups = [],
  onClose,
  onOpen360,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  useEffect(() => {
    if (!customerPhone) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [customerPhone, onClose]);

  const cleanTargetPhone = useMemo(() => normPhone(customerPhone || ''), [customerPhone]);

  const customerOrders = useMemo(
    () =>
      orders.filter((o) => {
        if (o.deletedAt) return false;
        const cleanOPhone = normPhone(o.phone);
        return Boolean(cleanOPhone && cleanTargetPhone && cleanOPhone === cleanTargetPhone);
      }),
    [orders, cleanTargetPhone]
  );

  const crmRecord = useMemo(
    () => crmCustomers.find((c) => normPhone(c.phone) === cleanTargetPhone),
    [crmCustomers, cleanTargetPhone]
  );

  const webAccount = useMemo(
    () => registeredCustomers.find((r) => normPhone(r.phone) === cleanTargetPhone),
    [registeredCustomers, cleanTargetPhone]
  );

  const matchedNotes = useMemo(
    () => customerNotes.filter((n) => normPhone(n.phone) === cleanTargetPhone),
    [customerNotes, cleanTargetPhone]
  );

  const matchedCarts = useMemo(
    () =>
      guestCartSessions.filter(
        (s) =>
          (cleanTargetPhone && normPhone(s.customerPhone) === cleanTargetPhone) ||
          (webAccount && s.customerId === webAccount.id)
      ),
    [guestCartSessions, cleanTargetPhone, webAccount]
  );

  const matchedGroups = useMemo(
    () =>
      customerGroups.filter((g) =>
        (g.memberPhones || []).some((p) => normPhone(p) === cleanTargetPhone)
      ),
    [customerGroups, cleanTargetPhone]
  );

  const productStats = useMemo(() => {
    const map = new Map<string, { name: string; sku?: string; image?: string; qty: number; spend: number }>();
    customerOrders.forEach((o) => {
      o.items.forEach((it) => {
        const key = it.name;
        const prev = map.get(key) || { name: it.name, sku: it.sku, image: it.image, qty: 0, spend: 0 };
        prev.qty += it.qty;
        prev.spend += it.price * it.qty;
        if (!prev.image && it.image) prev.image = it.image;
        if (!prev.sku && it.sku) prev.sku = it.sku;
        map.set(key, prev);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.qty - a.qty);
  }, [customerOrders]);

  if (!customerPhone) return null;

  const latestOrder = customerOrders[0];
  const customerName = webAccount?.name || crmRecord?.name || latestOrder?.customer || (isBn ? 'কাস্টমার' : 'Customer');
  const customerAddress = webAccount?.address || crmRecord?.address || latestOrder?.address || 'Dhaka, Bangladesh';
  const customerEmail = webAccount?.email || crmRecord?.email;
  const customerIdDisplay = webAccount?.id || (crmRecord ? `CRM-${crmRecord.id}` : `CUST-${cleanTargetPhone.slice(-6) || '0000'}`);

  const totalSpent = customerOrders.reduce((sum, o) => sum + Number(o.total || 0), 0) || crmRecord?.totalSpent || 0;
  const deliveredOrders = customerOrders.filter((o) => o.status === 'Delivered');
  const failedOrReturnedOrders = customerOrders.filter(
    (o) =>
      o.status === 'Return' ||
      o.status === 'Returned' ||
      o.status === 'Delivery Cancel' ||
      o.status === 'Cancelled' ||
      o.status === 'Failed Delivery'
  );
  const finalizedCount = deliveredOrders.length + failedOrReturnedOrders.length;
  const deliverySuccessRate =
    finalizedCount > 0 ? Math.round((deliveredOrders.length / finalizedCount) * 100) : crmRecord?.totalOrders ? Math.round(((crmRecord.deliveredCount || 0) / Math.max(1, (crmRecord.deliveredCount || 0) + (crmRecord.cancelledCount || 0))) * 100) : 100;
  const returnRate = finalizedCount > 0 ? Math.round((failedOrReturnedOrders.length / finalizedCount) * 100) : 0;

  let vipTier = isBn ? 'রেগুলার সদস্য' : 'Regular Member';
  let vipBadgeColor = 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]';
  if (totalSpent >= 12000 || customerOrders.length >= 5) {
    vipTier = isBn ? 'ডায়মন্ড ভিআইপি' : 'Diamond VIP';
    vipBadgeColor = 'bg-[#FDF2F8] text-[#831843] border-[#F9A8D4]';
  } else if (totalSpent >= 5000 || customerOrders.length >= 3) {
    vipTier = isBn ? 'গোল্ড সদস্য' : 'Gold Member';
    vipBadgeColor = 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/40';
  }

  const isHighRisk =
    returnRate > 40 ||
    Boolean(crmRecord && (crmRecord.fraudRiskScore === 'High Risk / Fraud' || crmRecord.isBlacklisted));

  const websiteCount = customerOrders.filter((o) => (o.source || '').toLowerCase().includes('web')).length;
  const posCount = customerOrders.filter((o) => (o.source || '').toLowerCase().includes('pos')).length;
  const manualCount = customerOrders.length - websiteCount - posCount;

  const p = customerPhone.replace(/\D/g, '');
  const intl = p.startsWith('880') ? p : p.startsWith('0') ? '88' + p : '880' + p;
  const waUrl = `https://wa.me/${intl}`;

  return (
    <div className="alvina-modal-backdrop fixed inset-0 z-50 overflow-hidden bg-black/50 backdrop-blur-sm">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-8">
        <aside className="alvina-drawer-panel w-screen max-w-lg bg-[var(--admin-surface)] border-l border-[var(--admin-border)] flex flex-col justify-between overflow-hidden">
          {/* Header (Customer 360° Unified Header) */}
          <div className="p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              {webAccount?.avatarUrl ? (
                <img
                  src={webAccount.avatarUrl}
                  alt={customerName}
                  className="w-12 h-12 rounded-2xl object-cover border border-[#F9A8D4] shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-[#FDF2F8] border border-[#F9A8D4] flex items-center justify-center text-[#831843] text-lg font-bold shrink-0">
                  {customerName.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-[var(--admin-text)] text-base truncate">{customerName}</h3>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${vipBadgeColor}`}>
                    {vipTier}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--admin-text-muted)] mt-0.5">
                  <span className="font-mono text-[#831843] font-bold">{customerIdDisplay}</span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3 text-[#EC4899]" />
                    {customerPhone}
                  </span>
                  {customerEmail && <span className="truncate">· {customerEmail}</span>}
                </div>
                {webAccount && (
                  <div className="text-[10px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                    Joined: {(webAccount.createdAt || '').slice(0, 10)} · Last Active: {(webAccount.lastActivityAt || webAccount.lastLoginAt || webAccount.createdAt || '').slice(0, 16).replace('T', ' ')}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Customer 360 Metrics + Channel Mix */}
          <div className="p-4 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] space-y-3">
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase font-semibold">
                  {isBn ? 'মোট অর্ডার' : 'Orders'}
                </div>
                <div className="text-base font-bold text-[var(--admin-text)] font-mono mt-0.5 tabular-nums">
                  {customerOrders.length || crmRecord?.totalOrders || 0}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase font-semibold">
                  {isBn ? 'সর্বমোট ব্যয়' : 'Spend'}
                </div>
                <div className="text-base font-bold text-[#831843] font-mono mt-0.5 tabular-nums">
                  ৳{totalSpent.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase font-semibold">
                  {isBn ? 'সফলতা হার' : 'Delv. Rate'}
                </div>
                <div className={`text-base font-bold font-mono mt-0.5 tabular-nums ${deliverySuccessRate >= 80 ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {deliverySuccessRate}%
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)] uppercase font-semibold">
                  {isBn ? 'রিটার্ন হার' : 'Return'}
                </div>
                <div className={`text-base font-bold font-mono mt-0.5 tabular-nums ${returnRate > 30 ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {returnRate}%
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <Globe className="w-3 h-3 text-sky-500" />
                {isBn ? `ওয়েবসাইট: ${websiteCount}` : `Website: ${websiteCount}`}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <FileEdit className="w-3 h-3 text-[#EC4899]" />
                {isBn ? `ম্যানুয়াল: ${manualCount}` : `Manual: ${manualCount}`}
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                <Store className="w-3 h-3 text-emerald-500" />
                {isBn ? `শোরুম: ${posCount}` : `Showroom: ${posCount}`}
              </span>
              {webAccount && (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-700 font-bold">
                  {isBn ? 'নিবন্ধিত ওয়েব অ্যাকাউন্ট' : 'Registered Web Account'}
                </span>
              )}
              {matchedGroups.map((g) => (
                <span key={g.id} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold">
                  <Users className="w-3 h-3" />
                  {g.name}
                </span>
              ))}
            </div>

            {crmRecord && ((crmRecord.externalOrdersCount || 0) > 0 || (crmRecord.externalTotalSpent || 0) > 0) && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-800 dark:text-amber-300">
                <span className="font-bold">Imported External History (Isolated):</span>{' '}
                {crmRecord.externalOrdersCount || 0} orders · ৳{(crmRecord.externalTotalSpent || 0).toLocaleString()}
              </div>
            )}
          </div>

          {/* Body: 360° Activity, Notes, Top Items, Order History */}
          <div className="flex-1 p-5 overflow-y-auto space-y-5">
            {/* Risk Status */}
            {isHighRisk ? (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-xs text-rose-400">
                <ShieldAlert className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-bold">{isBn ? 'উচ্চ ঝুঁকি সতর্কতা:' : 'High Return Risk:'}</span>{' '}
                  {isBn ? 'ডেলিভারি চার্জ অগ্রিম ছাড়া পার্সেল পাঠানো ঝুঁকিপূর্ণ।' : 'Collect advance delivery fee before dispatch.'}
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-2.5 text-xs text-emerald-400">
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <div>
                  <span className="font-bold">{isBn ? 'বিশ্বস্ত ক্রেতা:' : 'Verified Buyer:'}</span>{' '}
                  {isBn ? 'ডেলিভারি রেকর্ড ভালো এবং রিটার্ন ঝুঁকি কম।' : 'Healthy delivery completion and low return risk.'}
                </div>
              </div>
            )}

            {/* Address */}
            <div className="text-[11px] text-[var(--admin-text-muted)]">
              {isBn ? 'ডেলিভারি ঠিকানা:' : 'Default Delivery Address:'}{' '}
              <span className="text-[var(--admin-text)] font-medium">{customerAddress}</span>
            </div>

            {/* Frequent / Purchased Products Breakdown */}
            {productStats.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--admin-text)] uppercase tracking-wider flex items-center gap-1.5">
                  <Package className="w-3.5 h-3.5 text-[#EC4899]" />
                  <span>{isBn ? 'কেনা পণ্যের সারসংক্ষেপ' : 'Purchased Products Summary'}</span>
                </div>
                <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] divide-y divide-[var(--admin-border)] text-xs">
                  {productStats.slice(0, 6).map((ps) => (
                    <div key={ps.name} className="px-3 py-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {ps.image && (
                          <img src={ps.image} alt={ps.name} className="w-7 h-7 rounded-lg object-cover border border-[var(--admin-border)] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--admin-text)] truncate">{ps.name}</div>
                          {ps.sku && <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{ps.sku}</div>}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-[#831843] font-bold shrink-0">
                        ×{ps.qty} · ৳{ps.spend.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Website & Guest Cart Activity */}
            {matchedCarts.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--admin-text)] uppercase tracking-wider flex items-center gap-1.5">
                  <ShoppingCart className="w-3.5 h-3.5 text-[#EC4899]" />
                  <span>{isBn ? 'ওয়েবসাইট কার্ট অ্যাক্টিভিটি' : 'Website Cart & Browsing Activity'}</span>
                </div>
                <div className="space-y-2">
                  {matchedCarts.slice(0, 4).map((sc) => (
                    <div key={sc.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] space-y-1">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-[#831843]">{sc.cartStatus || sc.activityType}</span>
                        <span className="font-mono text-[var(--admin-text-muted)]">
                          {new Date(sc.updatedAt || sc.timestamp).toLocaleString(isBn ? 'bn-BD' : 'en-US')}
                        </span>
                      </div>
                      <div className="text-[var(--admin-text-muted)] font-mono">
                        IP: {sc.ipAddress} · {sc.browser} / {sc.device}
                      </div>
                      <div className="text-[var(--admin-text)]">
                        {sc.items.map((it) => `${it.name} ×${it.qty}`).join(', ')} (৳{sc.cartTotal.toLocaleString()})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Customer Notes */}
            {matchedNotes.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-[var(--admin-text)] uppercase tracking-wider flex items-center gap-1.5">
                  <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                  <span>{isBn ? 'সংরক্ষিত কাস্টমার নোট' : 'Customer Notes & Follow-ups'}</span>
                </div>
                <div className="space-y-2">
                  {matchedNotes.map((n) => (
                    <div key={n.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs space-y-1">
                      <div className="flex items-center justify-between text-[10px] text-[var(--admin-text-muted)]">
                        <span className="font-mono">{n.date}{n.followUpDate ? ` · Follow-up: ${n.followUpDate}` : ''}</span>
                        {n.invoiceId && <span className="font-mono text-[#831843] font-bold">{n.invoiceId}</span>}
                      </div>
                      <p className="text-[var(--admin-text)]">{n.note}</p>
                      {n.tags?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {n.tags.map((tg) => (
                            <span key={tg} className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[10px] font-bold">
                              {tg}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Complete Orders History */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-[var(--admin-text)] uppercase tracking-wider flex items-center justify-between">
                <span>{isBn ? 'অর্ডার ও ক্রয় ইতিহাস' : 'Complete Order History'}</span>
                <span className="text-[11px] text-[var(--admin-text-muted)] font-mono">{customerOrders.length}</span>
              </div>

              <div className="space-y-2.5">
                {customerOrders.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[var(--admin-text-muted)]">
                    {isBn ? 'এই কাস্টমারের কোনো অর্ডার রেকর্ড পাওয়া যায়নি।' : 'No order records found for this customer.'}
                  </div>
                ) : (
                  customerOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[var(--admin-text)]">
                            {ord.invoiceNo || `#${ord.id}`}
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text-muted)]">
                            {ord.source || 'Manual'}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]">
                          {ord.status}
                        </span>
                      </div>

                      <div className="text-[11px] text-[var(--admin-text)] space-y-0.5">
                        {ord.items.map((it, i) => (
                          <div key={i} className="flex justify-between">
                            <span className="truncate pr-2">
                              • {it.name} ×{it.qty} {it.size ? `[${it.size}]` : ''}
                            </span>
                            <span className="font-mono text-[var(--admin-text-muted)]">৳{(it.price * it.qty).toLocaleString()}</span>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[var(--admin-border)] flex items-center justify-between text-[11px]">
                        <span className="text-[var(--admin-text-muted)] font-mono">
                          {new Date(ord.date).toLocaleDateString(isBn ? 'bn-BD' : 'en-US')} · {ord.courierService || ord.deliveryMethod}
                        </span>
                        <span className="font-mono font-bold text-[#831843]">৳{ord.total.toLocaleString()}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap items-center gap-2">
            {onOpen360 && (
              <button
                type="button"
                onClick={() => onOpen360(customerPhone)}
                className="flex-1 py-2.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] hover:bg-[#FBCFE8] text-[#831843] font-bold text-xs cursor-pointer"
              >
                {isBn ? 'সম্পূর্ণ ৩৬০° প্রোফাইল' : 'Open Full Customer 360'}
              </button>
            )}
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#128C7E] to-[#25D366] text-white font-bold text-xs flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{isBn ? 'হোয়াটসঅ্যাপ' : 'WhatsApp'}</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] font-medium text-xs hover:bg-[var(--admin-soft-bg)] cursor-pointer"
            >
              {isBn ? 'বন্ধ' : 'Close'}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
