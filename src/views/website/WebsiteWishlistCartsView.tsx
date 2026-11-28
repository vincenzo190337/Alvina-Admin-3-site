import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  MessageCircle,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
} from 'lucide-react';
import {
  CartStatusType,
  GuestCartSession,
  Language,
  Order,
  Product,
  PromoCode,
  RegisteredWebCustomer,
  SystemConfig,
} from '../../types';
import { INITIAL_CONFIG } from '../../data/initialData';

interface WebsiteWishlistCartsViewProps {
  initialTab?: 'wishlist' | 'carts';
  hideHeader?: boolean;
  registeredCustomers?: RegisteredWebCustomer[];
  products?: Product[];
  guestCartSessions?: GuestCartSession[];
  orders?: Order[];
  coupons?: PromoCode[];
  config?: SystemConfig;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const WebsiteWishlistCartsView: React.FC<WebsiteWishlistCartsViewProps> = ({
  initialTab = 'wishlist',
  hideHeader = false,
  registeredCustomers = [],
  products = [],
  guestCartSessions = [],
  orders = [],
  coupons = [],
  config = INITIAL_CONFIG,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'wishlist' | 'carts'>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);
  const [cartFilter, setCartFilter] = useState<'All' | CartStatusType>('All');
  const [selectedCouponById, setSelectedCouponById] = useState<Record<string, string>>({});
  const [manualRecoveryLog, setManualRecoveryLog] = useState<Record<string, string>>({});

  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const wishlistSummary = useMemo(() => {
    const counts = new Map<number, number>();
    const custRows: { customer: RegisteredWebCustomer; items: Product[] }[] = [];

    registeredCustomers.forEach((c) => {
      const ids = c.wishlistProductIds || [];
      if (ids.length === 0) return;
      const items: Product[] = [];
      ids.forEach((pid) => {
        counts.set(pid, (counts.get(pid) || 0) + 1);
        const prod = productMap.get(pid);
        if (prod) items.push(prod);
      });
      custRows.push({ customer: c, items });
    });

    const topProducts = Array.from(counts.entries())
      .map(([productId, count]) => ({
        product: productMap.get(productId),
        productId,
        count,
      }))
      .filter((x) => x.product)
      .sort((a, b) => b.count - a.count);

    // Measure actual conversions: wishlist product IDs that appear in active carts or placed orders by the same customer phone
    let wishlistToCartCount = 0;
    let wishlistToOrderCount = 0;

    registeredCustomers.forEach((c) => {
      const wishSet = new Set(c.wishlistProductIds || []);
      if (wishSet.size === 0) return;
      const cleanPhone = (c.phone || '').replace(/[^0-9+]/g, '');

      const hasInCart = guestCartSessions.some(
        (s) =>
          (s.customerId === c.id || (s.customerPhone || '').replace(/[^0-9+]/g, '') === cleanPhone) &&
          s.items.some((it) => wishSet.has(it.productId))
      );
      if (hasInCart) wishlistToCartCount += 1;

      const hasInOrder = orders.some(
        (o) =>
          !o.deletedAt &&
          (o.phone || '').replace(/[^0-9+]/g, '') === cleanPhone &&
          (o.items || []).some((it) => it.productId && wishSet.has(it.productId))
      );
      if (hasInOrder) wishlistToOrderCount += 1;
    });

    const totalWishlisted = Array.from(counts.values()).reduce((s, n) => s + n, 0);
    return {
      totalWishlisted,
      customersWithWishlist: custRows.length,
      topProducts,
      custRows,
      wishlistToCartCount,
      wishlistToOrderCount,
    };
  }, [registeredCustomers, productMap, guestCartSessions, orders]);

  const deriveCartStatus = (sess: GuestCartSession): CartStatusType => {
    if (sess.cartStatus) return sess.cartStatus;
    if (sess.activityType === 'Converted') return 'Converted to Order';
    if (sess.activityType === 'Cleared') return 'Cleared Cart';
    if (sess.activityType === 'Expired') return 'Expired Cart';
    return 'Active Cart';
  };

  const filteredCarts = useMemo(() => {
    return guestCartSessions.filter((s) => cartFilter === 'All' || deriveCartStatus(s) === cartFilter);
  }, [guestCartSessions, cartFilter]);

  const buildWhatsAppHref = (phone: string, text: string) => {
    const digits = (phone || config.whatsapp || '').replace(/[^0-9]/g, '');
    const waDigits = digits.startsWith('01') ? `88${digits}` : digits;
    return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-5 text-xs">
      {!hideHeader && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Heart className="w-5 h-5 text-rose-400" />
            <span>{isBn ? 'কার্ট ও উইশলিস্ট' : 'Cart & Wishlist'}</span>
          </h2>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('carts')}
              className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                activeTab === 'carts'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              Carts ({guestCartSessions.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('wishlist')}
              className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                activeTab === 'wishlist'
                  ? 'bg-[#0F2342] text-white keep-white'
                  : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              Wishlist ({wishlistSummary.totalWishlisted})
            </button>
          </div>
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Total Wishlisted Items</div>
              <div className="text-2xl font-bold font-mono text-[var(--admin-text)] mt-1">
                {wishlistSummary.totalWishlisted}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Customers with Wishlist</div>
              <div className="text-2xl font-bold font-mono text-[#60A5FA] mt-1">
                {wishlistSummary.customersWithWishlist}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Wishlist → Cart Customers</div>
              <div className="text-2xl font-bold font-mono text-amber-400 mt-1">
                {wishlistSummary.wishlistToCartCount}
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[11px] text-[var(--admin-text-muted)]">Wishlist → Order Customers</div>
              <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
                {wishlistSummary.wishlistToOrderCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#60A5FA]" />
                <span>Most Wishlisted Products</span>
              </h3>
              {wishlistSummary.topProducts.length === 0 ? (
                <div className="p-4 text-center text-[var(--admin-text-muted)]">
                  No customer wishlists saved yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {wishlistSummary.topProducts.map(({ product, productId, count }) => (
                    <div
                      key={productId}
                      className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <img
                          src={product!.image}
                          alt={product!.name}
                          className="w-10 h-10 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold text-[var(--admin-text)] truncate">{product!.name}</div>
                          <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                            ৳{product!.price} · Stock: {product!.stock}
                          </div>
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 font-mono font-bold shrink-0">
                        ♥ {count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
              <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--admin-text)]">Customer Wishlist Activity</h3>
              </div>
              <div className="divide-y divide-[var(--admin-border)]">
                {wishlistSummary.custRows.length === 0 ? (
                  <div className="p-6 text-center text-[var(--admin-text-muted)]">
                    No customer wishlist records yet.
                  </div>
                ) : (
                  wishlistSummary.custRows.map(({ customer, items }) => {
                    const hasConsent = customer.notificationPreferences?.marketingConsent !== false;
                    const msgText = `Hi ${customer.name}, items from your ALVINA wishlist (${items
                      .map((i) => i.name)
                      .slice(0, 2)
                      .join(', ')}) are available now!`;
                    return (
                      <div key={customer.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="font-bold text-[var(--admin-text)]">
                            {customer.name}{' '}
                            <span className="font-mono text-[#60A5FA] ml-1">{customer.phone}</span>
                          </div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            {items.map((it) => `${it.name} (${it.stock > 0 ? 'In Stock' : 'Out of Stock'})`).join(' · ')}
                          </div>
                        </div>
                        {hasConsent && customer.phone ? (
                          <a
                            href={buildWhatsAppHref(customer.phone, msgText)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={() => onNotify?.('info', `Opening WhatsApp message draft for ${customer.name}.`)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1.5"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Offer</span>
                          </a>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-500/20 text-slate-300 text-[10px] font-semibold">
                            No Marketing Consent
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'carts' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-[#60A5FA]" />
              <span>Customer & Guest Cart Recovery Queue</span>
            </h3>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(
                ['All', 'Active Cart', 'Abandoned Cart', 'Converted to Order', 'Cleared Cart', 'Expired Cart'] as const
              ).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setCartFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    cartFilter === st
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Customer / Guest</th>
                  <th className="p-3">Cart Items</th>
                  <th className="p-3 text-right">Total</th>
                  <th className="p-3">Status</th>
                  <th className="p-3">Last Activity</th>
                  <th className="p-3 text-right">Recovery</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredCarts.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                      No cart sessions matching filter.
                    </td>
                  </tr>
                ) : (
                  filteredCarts.map((sess) => {
                    const statusLabel = deriveCartStatus(sess);
                    const chosenCoupon = selectedCouponById[sess.id] || '';
                    const waText = `Assalamu Alaikum ${
                      sess.customerName || 'Valued Shopper'
                    }, your ALVINA bag (${sess.items
                      .map((i) => i.name)
                      .join(', ')}) worth ৳${sess.cartTotal.toLocaleString()} is waiting.${
                      chosenCoupon ? ` Use coupon ${chosenCoupon} at checkout!` : ''
                    }`;

                    return (
                      <tr key={sess.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">
                            {sess.customerName || 'Guest Visitor'}
                          </div>
                          <div className="font-mono text-[11px] text-[#60A5FA]">
                            {sess.customerPhone || sess.customerEmail || sess.sessionId}
                          </div>
                        </td>
                        <td className="p-3 text-[var(--admin-text)] max-w-xs">
                          {sess.items.length === 0 ? (
                            <span className="text-[var(--admin-text-muted)]">
                              <ShoppingBag className="w-3 h-3 inline mr-1" />
                              {statusLabel === 'Converted to Order'
                                ? `Order #${sess.relatedOrderId || ''}`
                                : 'Empty'}
                            </span>
                          ) : (
                            sess.items.map((it) => `${it.name} (${it.size || 'Std'}) ×${it.qty}`).join(', ')
                          )}
                        </td>
                        <td className="p-3 text-right font-mono font-bold text-emerald-400">
                          ৳{(sess.cartTotal || 0).toLocaleString()}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              statusLabel === 'Converted to Order'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : statusLabel === 'Abandoned Cart' || statusLabel === 'Expired Cart'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {statusLabel}
                          </span>
                          {manualRecoveryLog[sess.id] && (
                            <div className="text-[10px] text-emerald-400 mt-0.5">
                              {manualRecoveryLog[sess.id]}
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                          {(sess.updatedAt || sess.timestamp || '').slice(0, 16).replace('T', ' ')}
                        </td>
                        <td className="p-3 text-right">
                          {sess.customerPhone && statusLabel !== 'Converted to Order' ? (
                            <div className="inline-flex items-center gap-1.5">
                              <select
                                value={chosenCoupon}
                                onChange={(e) =>
                                  setSelectedCouponById((p) => ({ ...p, [sess.id]: e.target.value }))
                                }
                                className="px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px]"
                              >
                                <option value="">No Coupon</option>
                                {coupons
                                  .filter((c) => c.status === 'Active')
                                  .map((c) => (
                                    <option key={c.id} value={c.code}>
                                      {c.code}
                                    </option>
                                  ))}
                              </select>
                              <a
                                href={buildWhatsAppHref(sess.customerPhone, waText)}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  setManualRecoveryLog((p) => ({
                                    ...p,
                                    [sess.id]: `Initiated ${new Date().toLocaleTimeString()}`,
                                  }));
                                  onNotify?.('info', 'WhatsApp recovery draft opened.');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>Recover</span>
                              </a>
                            </div>
                          ) : (
                            <span className="text-[11px] text-[var(--admin-text-muted)]">
                              {statusLabel === 'Converted to Order' ? 'Converted' : 'No Phone'}
                            </span>
                          )}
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
    </div>
  );
};
