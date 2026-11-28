import {
  CrmCustomer,
  CustomerGroupRecord,
  CustomerSegmentRecord,
  GuestCartSession,
  MarketingAudience,
  NewsletterSubscriber,
  Order,
  Product,
  RegisteredWebCustomer,
} from '../../../../types';

export interface UnifiedMarketingContact {
  key: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  source: string;
  orderCount: number;
  totalSpent: number;
  lastOrderDate: string;
  lastOrderDays: number;
  isNewsletterSubscribed: boolean;
  hasAbandonedCart: boolean;
  purchasedCategories: string[];
  tags: string[];
}

const normPhone = (p?: string): string => {
  const digits = String(p || '').replace(/\D+/g, '');
  return digits.length >= 11 ? digits.slice(-11) : digits;
};

export function buildUnifiedMarketingContacts(params: {
  customers: CrmCustomer[];
  registeredCustomers: RegisteredWebCustomer[];
  orders: Order[];
  guestCartSessions: GuestCartSession[];
  newsletterSubscribers: NewsletterSubscriber[];
  products: Product[];
}): UnifiedMarketingContact[] {
  const { customers, registeredCustomers, orders, guestCartSessions, newsletterSubscribers, products } = params;
  const map = new Map<string, UnifiedMarketingContact>();
  const now = Date.now();
  const productCatMap = new Map<number, string>();
  products.forEach((p) => {
    if (p.id && p.category) productCatMap.set(p.id, p.category);
  });

  const upsert = (key: string, partial: Partial<UnifiedMarketingContact>) => {
    const prev = map.get(key);
    if (!prev) {
      map.set(key, {
        key,
        name: partial.name || 'Customer',
        phone: partial.phone || '',
        email: partial.email || '',
        city: partial.city || '',
        source: partial.source || 'Direct',
        orderCount: partial.orderCount || 0,
        totalSpent: partial.totalSpent || 0,
        lastOrderDate: partial.lastOrderDate || '',
        lastOrderDays: partial.lastOrderDays ?? 999,
        isNewsletterSubscribed: Boolean(partial.isNewsletterSubscribed),
        hasAbandonedCart: Boolean(partial.hasAbandonedCart),
        purchasedCategories: partial.purchasedCategories || [],
        tags: partial.tags || [],
      });
    } else {
      map.set(key, {
        ...prev,
        name: partial.name && prev.name === 'Customer' ? partial.name : prev.name,
        phone: prev.phone || partial.phone || '',
        email: prev.email || partial.email || '',
        city: prev.city || partial.city || '',
        source: prev.source || partial.source || 'Direct',
        isNewsletterSubscribed: prev.isNewsletterSubscribed || Boolean(partial.isNewsletterSubscribed),
        hasAbandonedCart: prev.hasAbandonedCart || Boolean(partial.hasAbandonedCart),
        purchasedCategories: Array.from(new Set([...prev.purchasedCategories, ...(partial.purchasedCategories || [])])),
        tags: Array.from(new Set([...prev.tags, ...(partial.tags || [])])),
      });
    }
  };

  customers.forEach((c) => {
    const k = normPhone(c.phone) || `crm-${c.id}`;
    upsert(k, {
      name: c.name,
      phone: c.phone,
      email: c.email || '',
      city: c.area || c.district || c.address || '',
      source: c.source || 'CRM',
      orderCount: c.totalOrders || 0,
      totalSpent: c.totalSpent || 0,
      lastOrderDate: c.lastOrderDate || '',
      tags: c.tags || [],
    });
  });

  registeredCustomers.forEach((rc) => {
    const k = normPhone(rc.phone) || (rc.email ? `email-${rc.email.toLowerCase()}` : rc.id);
    upsert(k, {
      name: rc.name,
      phone: rc.phone,
      email: rc.email || '',
      city: rc.district || rc.area || rc.address || '',
      source: 'Website',
      isNewsletterSubscribed: Boolean(
        rc.email && newsletterSubscribers.some((ns) => (ns.email || '').toLowerCase() === rc.email.toLowerCase())
      ),
    });
  });

  newsletterSubscribers.forEach((ns) => {
    const emailLower = (ns.email || '').trim().toLowerCase();
    if (!emailLower) return;
    let matchedKey: string | undefined;
    map.forEach((val, key) => {
      if (val.email && val.email.toLowerCase() === emailLower) matchedKey = key;
    });
    const k = matchedKey || `email-${emailLower}`;
    upsert(k, {
      name: ns.name || emailLower.split('@')[0],
      email: ns.email,
      source: ns.source === 'landing' ? 'Landing Page' : 'Website',
      isNewsletterSubscribed: true,
    });
  });

  // Aggregate genuine active non-cancelled orders per phone
  const activeOrders = orders.filter((o) => !o.deletedAt && o.status !== 'Cancelled');
  const orderStatsByKey = new Map<string, { count: number; spent: number; lastDate: string; cats: Set<string>; city: string; source: string }>();

  activeOrders.forEach((o) => {
    const k = normPhone(o.phone) || `ord-${o.customer?.trim().toLowerCase()}`;
    if (!k) return;
    const prev = orderStatsByKey.get(k) || {
      count: 0,
      spent: 0,
      lastDate: '',
      cats: new Set<string>(),
      city: o.area || o.address || '',
      source: o.source || 'Manual',
    };
    prev.count += 1;
    prev.spent += Number(o.total || 0);
    if (!prev.lastDate || (o.date && o.date > prev.lastDate)) prev.lastDate = o.date;
    (o.items || []).forEach((it) => {
      const cat = it.productId != null ? productCatMap.get(it.productId) : undefined;
      if (cat) prev.cats.add(cat);
    });
    orderStatsByKey.set(k, prev);
    if (!map.has(k)) {
      upsert(k, {
        name: o.customer,
        phone: o.phone,
        city: o.area || o.address || '',
        source: o.source || 'Manual',
      });
    }
  });

  orderStatsByKey.forEach((st, k) => {
    const row = map.get(k);
    if (!row) return;
    const orderCount = Math.max(row.orderCount, st.count);
    const totalSpent = Math.max(row.totalSpent, st.spent);
    const lastDate = st.lastDate || row.lastOrderDate;
    let lastOrderDays = 999;
    if (lastDate) {
      const parsed = Date.parse(lastDate);
      if (!Number.isNaN(parsed)) {
        lastOrderDays = Math.max(0, Math.floor((now - parsed) / 86400000));
      }
    }
    map.set(k, {
      ...row,
      orderCount,
      totalSpent,
      lastOrderDate: lastDate,
      lastOrderDays,
      city: row.city || st.city,
      purchasedCategories: Array.from(new Set([...row.purchasedCategories, ...Array.from(st.cats)])),
    });
  });

  guestCartSessions.forEach((sess) => {
    const isAbandoned =
      sess.cartStatus === 'Abandoned Cart' ||
      (sess.activityType !== 'Converted' && sess.activityType !== 'Cleared' && (sess.items?.length || 0) > 0);
    if (!isAbandoned) return;
    const k = normPhone(sess.customerPhone) || (sess.customerEmail ? `email-${sess.customerEmail.toLowerCase()}` : `sess-${sess.id}`);
    upsert(k, {
      name: sess.customerName || 'Guest Shopper',
      phone: sess.customerPhone || '',
      email: sess.customerEmail || '',
      source: 'Website Cart',
      hasAbandonedCart: true,
    });
  });

  return Array.from(map.values());
}

export function evaluateMarketingAudience(
  audience: MarketingAudience,
  contacts: UnifiedMarketingContact[],
  customerGroups: CustomerGroupRecord[],
  customerSegments: CustomerSegmentRecord[]
): UnifiedMarketingContact[] {
  return contacts.filter((c) => {
    if (audience.staticPhones && audience.staticPhones.length > 0) {
      const p = normPhone(c.phone);
      if (p && audience.staticPhones.some((sp) => normPhone(sp) === p)) return true;
    }

    if (audience.linkedGroupId) {
      const grp = customerGroups.find((g) => g.id === audience.linkedGroupId);
      if (grp) {
        const p = normPhone(c.phone);
        if (!p || !grp.memberPhones.some((mp) => normPhone(mp) === p)) return false;
      }
    }

    if (audience.linkedSegmentId) {
      const seg = customerSegments.find((s) => s.id === audience.linkedSegmentId);
      if (seg && seg.conditions?.length) {
        const evalSegCond = (cond: CustomerSegmentRecord['conditions'][number]) => {
          const val = String(cond.value || '').toLowerCase();
          if (cond.field === 'totalOrders') {
            const num = Number(cond.value || 0);
            if (cond.operator === 'eq') return c.orderCount === num;
            if (cond.operator === 'gte') return c.orderCount >= num;
            if (cond.operator === 'lte') return c.orderCount <= num;
          }
          if (cond.field === 'totalPurchaseAmount') {
            const num = Number(cond.value || 0);
            if (cond.operator === 'gte') return c.totalSpent >= num;
            if (cond.operator === 'lte') return c.totalSpent <= num;
            if (cond.operator === 'eq') return c.totalSpent === num;
          }
          if (cond.field === 'lastPurchaseDays') {
            const num = Number(cond.value || 0);
            return c.lastOrderDays >= num;
          }
          if (cond.field === 'cartActivity') {
            return val.includes('abandon') ? c.hasAbandonedCart : true;
          }
          return true;
        };
        const segOk = seg.matchMode === 'ALL' ? seg.conditions.every(evalSegCond) : seg.conditions.some(evalSegCond);
        if (!segOk) return false;
      }
    }

    if (!audience.conditions || audience.conditions.length === 0) {
      // Fall back to semantic audienceType filtering
      switch (audience.audienceType) {
        case 'New Customers':
          return c.orderCount === 1;
        case 'Repeat Customers':
          return c.orderCount >= 2;
        case 'VIP Customers':
          return c.totalSpent >= 15000 || c.orderCount >= 5 || c.tags.some((t) => t.toLowerCase().includes('vip'));
        case 'High-Value Customers':
          return c.totalSpent >= 10000;
        case 'Cart Abandoners':
          return c.hasAbandonedCart;
        case 'Inactive Customers':
          return c.orderCount > 0 && c.lastOrderDays >= 60;
        case 'Newsletter Subscribers':
          return c.isNewsletterSubscribed;
        default:
          return true;
      }
    }

    const testCond = (cond: MarketingAudience['conditions'][number]): boolean => {
      const target = String(cond.value || '').trim().toLowerCase();
      switch (cond.field) {
        case 'orderCount': {
          const n = Number(cond.value || 0);
          if (cond.operator === 'gte') return c.orderCount >= n;
          if (cond.operator === 'lte') return c.orderCount <= n;
          return c.orderCount === n;
        }
        case 'totalSpent': {
          const n = Number(cond.value || 0);
          if (cond.operator === 'gte') return c.totalSpent >= n;
          if (cond.operator === 'lte') return c.totalSpent <= n;
          return c.totalSpent === n;
        }
        case 'lastOrderDays': {
          const n = Number(cond.value || 0);
          if (cond.operator === 'gte') return c.lastOrderDays >= n;
          if (cond.operator === 'lte') return c.lastOrderDays <= n;
          return c.lastOrderDays === n;
        }
        case 'city':
          return c.city.toLowerCase().includes(target);
        case 'source':
          return c.source.toLowerCase().includes(target);
        case 'purchasedCategory':
          return c.purchasedCategories.some((cat) => cat.toLowerCase().includes(target));
        case 'newsletterSubscribed':
          return target === 'false' ? !c.isNewsletterSubscribed : c.isNewsletterSubscribed;
        case 'abandonedCart':
          return target === 'false' ? !c.hasAbandonedCart : c.hasAbandonedCart;
        case 'customerGroup': {
          const grp = customerGroups.find((g) => g.id === cond.value || g.name.toLowerCase() === target);
          if (!grp) return false;
          const p = normPhone(c.phone);
          return Boolean(p && grp.memberPhones.some((mp) => normPhone(mp) === p));
        }
        default:
          return true;
      }
    };

    return audience.matchMode === 'ALL' ? audience.conditions.every(testCond) : audience.conditions.some(testCond);
  });
}
