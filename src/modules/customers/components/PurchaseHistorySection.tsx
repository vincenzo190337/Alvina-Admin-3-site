import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BusinessCategoryScope,
  Language,
  Order,
  Product,
} from '../../../types';
import { orderMatchesCategoryScope } from '../../../utils/businessCategory';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  exportRowsToCsv,
  exportRowsToXlsx,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  ShoppingBag,
  Search,
  Download,
  FileSpreadsheet,
  Eye,
  X,
  ArrowUpDown,
  Users,
} from 'lucide-react';

interface PurchaseHistorySectionProps {
  orders: Order[];
  products?: Product[];
  beautyBookings?: BeautyBooking[];
  unifiedCustomers: UnifiedCustomerRecord[];
  initialCustomerPhone?: string | null;
  onOpen360: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

export const PurchaseHistorySection: React.FC<PurchaseHistorySectionProps> = ({
  orders,
  products = [],
  beautyBookings = [],
  unifiedCustomers,
  initialCustomerPhone,
  onOpen360,
  onNotify,
  userRole,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canExport = permissionService.hasPermission(userRole, 'customers.export', staffGrantedPermissions);

  const [search, setSearch] = useState(initialCustomerPhone || '');
  const [categoryFilter, setCategoryFilter] = useState<BusinessCategoryScope>('All');
  const [sourceFilter, setSourceFilter] = useState('All');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All');
  const [deliveryStatusFilter, setDeliveryStatusFilter] = useState('All');
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'total_desc' | 'total_asc'>('date_desc');
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const [showImportedExternal, setShowImportedExternal] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [buyersModalProduct, setBuyersModalProduct] = useState<{
    name: string;
    buyers: { name: string; phone: string; orders: number; qty: number; spend: number; lastDate: string }[];
  } | null>(null);
  const [activeTab, setActiveTab] = useState<'all' | 'products' | 'categories'>('all');

  const customerMap = useMemo(() => {
    const m = new Map<string, UnifiedCustomerRecord>();
    unifiedCustomers.forEach((c) => m.set(c.normalizedPhone, c));
    return m;
  }, [unifiedCustomers]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = orders
      .filter((o) => !o.deletedAt)
      .filter((o) => {
        if (!orderMatchesCategoryScope(o, products, categoryFilter)) return false;
        const src = o.source || 'Admin Order';
        if (sourceFilter === 'Website' && !src.toLowerCase().includes('web') && !src.toLowerCase().includes('landing')) return false;
        if (sourceFilter === 'Showroom / POS' && !src.toLowerCase().includes('pos') && !src.toLowerCase().includes('showroom')) return false;
        if (sourceFilter === 'Admin Order' && (src.toLowerCase().includes('web') || src.toLowerCase().includes('pos') || src.toLowerCase().includes('showroom'))) return false;

        const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
        if (paymentStatusFilter !== 'All' && payStatus !== paymentStatusFilter) return false;
        if (deliveryStatusFilter !== 'All' && o.status !== deliveryStatusFilter) return false;

        if (!matchesCrmDateRange(o.date, datePreset, dateFrom, dateTo)) return false;

        if (q) {
          const cust = customerMap.get(normalizeBdPhone(o.phone));
          const hit =
            String(o.id).includes(q) ||
            (o.orderNumber || '').toLowerCase().includes(q) ||
            (o.invoiceNo || '').toLowerCase().includes(q) ||
            o.customer.toLowerCase().includes(q) ||
            o.phone.includes(q) ||
            (cust?.customerCode || '').toLowerCase().includes(q) ||
            (o.items || []).some((it) => it.name.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_asc') return (Date.parse(a.date) || 0) - (Date.parse(b.date) || 0);
      if (sortBy === 'total_desc') return Number(b.total || 0) - Number(a.total || 0);
      if (sortBy === 'total_asc') return Number(a.total || 0) - Number(b.total || 0);
      return (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
    });
  }, [orders, products, categoryFilter, search, sourceFilter, paymentStatusFilter, deliveryStatusFilter, datePreset, dateFrom, dateTo, customerMap, sortBy]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return rows.slice(start, start + pageSize);
  }, [rows, safePage]);

  const allPurchaseSummary = useMemo(() => {
    const totalRevenue = rows.reduce((s, o) => s + Number(o.total || 0), 0);
    const totalItems = rows.reduce((s, o) => s + (o.items || []).reduce((k, it) => k + Number(it.qty || 1), 0), 0);
    const uniqueCustomers = new Set(rows.map((o) => normalizeBdPhone(o.phone)).filter(Boolean)).size;
    const avgValue = rows.length > 0 ? Math.round(totalRevenue / rows.length) : 0;
    return {
      uniqueCustomers,
      totalOrders: rows.length,
      totalRevenue,
      totalItems,
      avgValue,
    };
  }, [rows]);

  const matchingBookings = useMemo(() => {
    if (categoryFilter !== 'All' && categoryFilter !== 'Beauty Parlour') return [];
    const q = search.trim().toLowerCase();
    return beautyBookings.filter((b) => {
      if (!matchesCrmDateRange(b.date, datePreset, dateFrom, dateTo)) return false;
      if (q) {
        const hit =
          b.bookingNumber.toLowerCase().includes(q) ||
          b.customerName.toLowerCase().includes(q) ||
          b.customerPhone.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [beautyBookings, categoryFilter, search, datePreset, dateFrom, dateTo]);

  const externalImportedSummaries = useMemo(
    () =>
      showImportedExternal
        ? unifiedCustomers.filter((c) => c.externalOrdersCount > 0 || c.externalTotalSpent > 0)
        : [],
    [showImportedExternal, unifiedCustomers]
  );

  const productMetaMap = useMemo(() => {
    const byId = new Map<number, Product>();
    const byName = new Map<string, Product>();
    products.forEach((p) => {
      byId.set(Number(p.id), p);
      byName.set(p.name.trim().toLowerCase(), p);
    });
    return { byId, byName };
  }, [products]);

  const productHistory = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        sku: string;
        category: string;
        ordersCount: number;
        totalQty: number;
        totalRevenue: number;
        lastOrderDate: string;
        phones: Set<string>;
        buyerMap: Map<string, { name: string; phone: string; orders: number; qty: number; spend: number; lastDate: string }>;
      }
    >();
    rows.forEach((o) => {
      const ph = normalizeBdPhone(o.phone) || o.phone;
      const day = (o.date || '').slice(0, 10);
      const seenInOrder = new Set<string>();
      (o.items || []).forEach((it) => {
        const matchedProd =
          productMetaMap.byId.get(Number(it.productId)) ||
          productMetaMap.byName.get((it.name || '').trim().toLowerCase());
        const key = `${it.productId || it.name}`;
        const cur = map.get(key) || {
          key,
          name: it.name,
          sku: it.sku || matchedProd?.sku || '—',
          category: matchedProd?.category || 'General',
          ordersCount: 0,
          totalQty: 0,
          totalRevenue: 0,
          lastOrderDate: day,
          phones: new Set<string>(),
          buyerMap: new Map(),
        };
        if (!seenInOrder.has(key)) {
          cur.ordersCount += 1;
          seenInOrder.add(key);
        }
        const qty = Number(it.qty || 1);
        const spend = Number(it.price || 0) * qty;
        cur.totalQty += qty;
        cur.totalRevenue += spend;
        if (day && day > cur.lastOrderDate) cur.lastOrderDate = day;
        if (ph) {
          cur.phones.add(ph);
          const b = cur.buyerMap.get(ph) || { name: o.customer, phone: ph, orders: 0, qty: 0, spend: 0, lastDate: day };
          b.orders += 1;
          b.qty += qty;
          b.spend += spend;
          if (day > b.lastDate) b.lastDate = day;
          cur.buyerMap.set(ph, b);
        }
        map.set(key, cur);
      });
    });
    return Array.from(map.values())
      .map((item) => {
        const repeatBuyers = Array.from(item.buyerMap.values()).filter((b) => b.orders >= 2).length;
        return { ...item, repeatBuyers };
      })
      .sort((a, b) => b.totalRevenue - a.totalRevenue);
  }, [rows, productMetaMap]);

  const productSummary = useMemo(() => {
    const buyerSet = new Set<string>();
    let totalQty = 0;
    let totalRevenue = 0;
    let repeatTotal = 0;
    productHistory.forEach((p) => {
      p.phones.forEach((ph) => buyerSet.add(ph));
      totalQty += p.totalQty;
      totalRevenue += p.totalRevenue;
      repeatTotal += p.repeatBuyers;
    });
    return { buyers: buyerSet.size, totalQty, totalRevenue, repeatBuyers: repeatTotal };
  }, [productHistory]);

  const categoryHistory = useMemo(() => {
    const map = new Map<
      string,
      {
        category: string;
        ordersCount: number;
        totalQty: number;
        totalRevenue: number;
        phones: Set<string>;
        lastOrderDate: string;
      }
    >();
    rows.forEach((o) => {
      const ph = normalizeBdPhone(o.phone) || o.phone;
      const day = (o.date || '').slice(0, 10);
      const seenCats = new Set<string>();
      (o.items || []).forEach((it) => {
        const matchedProd =
          productMetaMap.byId.get(Number(it.productId)) ||
          productMetaMap.byName.get((it.name || '').trim().toLowerCase());
        const cat = matchedProd?.category || 'General';
        const cur = map.get(cat) || {
          category: cat,
          ordersCount: 0,
          totalQty: 0,
          totalRevenue: 0,
          phones: new Set<string>(),
          lastOrderDate: day,
        };
        if (!seenCats.has(cat)) {
          cur.ordersCount += 1;
          seenCats.add(cat);
        }
        cur.totalQty += Number(it.qty || 1);
        cur.totalRevenue += Number(it.price || 0) * Number(it.qty || 1);
        if (day && day > cur.lastOrderDate) cur.lastOrderDate = day;
        if (ph) cur.phones.add(ph);
        map.set(cat, cur);
      });
    });
    const arr = Array.from(map.values()).sort((a, b) => b.totalRevenue - a.totalRevenue);
    const grandTotal = arr.reduce((s, c) => s + c.totalRevenue, 0);
    return arr.map((c) => ({
      ...c,
      sharePct: grandTotal > 0 ? Math.round((c.totalRevenue / grandTotal) * 100) : 0,
    }));
  }, [rows, productMetaMap]);

  const categoryCustomerBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        phone: string;
        customerName: string;
        category: string;
        orders: number;
        spending: number;
        lastPurchase: string;
        productSpend: Map<string, number>;
      }
    >();
    rows.forEach((o) => {
      const ph = normalizeBdPhone(o.phone) || o.phone;
      const day = (o.date || '').slice(0, 10);
      const catsInOrder = new Set<string>();
      (o.items || []).forEach((it) => {
        const matchedProd =
          productMetaMap.byId.get(Number(it.productId)) ||
          productMetaMap.byName.get((it.name || '').trim().toLowerCase());
        const cat = matchedProd?.category || 'General';
        const key = `${ph}::${cat}`;
        const cur = map.get(key) || {
          key,
          phone: ph,
          customerName: o.customer,
          category: cat,
          orders: 0,
          spending: 0,
          lastPurchase: day,
          productSpend: new Map(),
        };
        if (!catsInOrder.has(cat)) {
          cur.orders += 1;
          catsInOrder.add(cat);
        }
        const amt = Number(it.price || 0) * Number(it.qty || 1);
        cur.spending += amt;
        cur.productSpend.set(it.name, (cur.productSpend.get(it.name) || 0) + amt);
        if (day > cur.lastPurchase) cur.lastPurchase = day;
        map.set(key, cur);
      });
    });
    return Array.from(map.values())
      .map((item) => {
        let topProd = '—';
        let topAmt = -1;
        item.productSpend.forEach((v, k) => {
          if (v > topAmt) {
            topAmt = v;
            topProd = k;
          }
        });
        return { ...item, mostPurchasedProduct: topProd };
      })
      .sort((a, b) => b.spending - a.spending);
  }, [rows, productMetaMap]);

  const handleExport = (format: 'csv' | 'xlsx') => {
    const fname = `alvina-${activeTab}-history-${new Date().toISOString().slice(0, 10)}`;
    if (activeTab === 'products') {
      const cols = [
        { key: 'name', label: 'Product' },
        { key: 'sku', label: 'SKU' },
        { key: 'category', label: 'Category' },
        { key: 'buyers', label: 'Unique Buyers' },
        { key: 'repeatBuyers', label: 'Repeat Buyers' },
        { key: 'ordersCount', label: 'Orders' },
        { key: 'totalQty', label: 'Qty Sold' },
        { key: 'totalRevenue', label: 'Total Revenue (BDT)' },
        { key: 'lastOrderDate', label: 'Last Purchased' },
      ];
      const data = productHistory.map((p) => ({
        name: p.name,
        sku: p.sku,
        category: p.category,
        buyers: p.phones.size,
        repeatBuyers: p.repeatBuyers,
        ordersCount: p.ordersCount,
        totalQty: p.totalQty,
        totalRevenue: p.totalRevenue,
        lastOrderDate: p.lastOrderDate,
      }));
      if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, data);
      else exportRowsToXlsx(`${fname}.xlsx`, 'Product History', cols, data);
    } else if (activeTab === 'categories') {
      const cols = [
        { key: 'customerName', label: 'Customer' },
        { key: 'phone', label: 'Phone' },
        { key: 'category', label: 'Category' },
        { key: 'orders', label: 'Total Orders' },
        { key: 'spending', label: 'Total Spending (BDT)' },
        { key: 'lastPurchase', label: 'Last Purchase' },
        { key: 'mostPurchasedProduct', label: 'Most Purchased Product' },
      ];
      const data = categoryCustomerBreakdown.map((c) => ({
        customerName: c.customerName,
        phone: c.phone,
        category: c.category,
        orders: c.orders,
        spending: c.spending,
        lastPurchase: c.lastPurchase,
        mostPurchasedProduct: c.mostPurchasedProduct,
      }));
      if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, data);
      else exportRowsToXlsx(`${fname}.xlsx`, 'Category History', cols, data);
    } else {
      const cols = [
        { key: 'customerCode', label: 'Customer ID' },
        { key: 'customerName', label: 'Customer Name' },
        { key: 'phone', label: 'Mobile Number' },
        { key: 'orderId', label: 'Order ID' },
        { key: 'source', label: 'Order Source' },
        { key: 'date', label: 'Order Date' },
        { key: 'products', label: 'Products' },
        { key: 'qty', label: 'Quantities' },
        { key: 'total', label: 'Order Total (BDT)' },
        { key: 'paymentMethod', label: 'Payment Method' },
        { key: 'paymentStatus', label: 'Payment Status' },
        { key: 'deliveryStatus', label: 'Delivery Status' },
        { key: 'courier', label: 'Courier' },
        { key: 'tracking', label: 'Tracking Number' },
      ];
      const data = rows.map((o) => {
        const cust = customerMap.get(normalizeBdPhone(o.phone));
        const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
        return {
          customerCode: cust?.customerCode || '—',
          customerName: o.customer,
          phone: o.phone,
          orderId: o.invoiceNo || o.orderNumber || `#${o.id}`,
          source: o.source || 'Admin Order',
          date: (o.date || '').slice(0, 10),
          products: (o.items || []).map((i) => i.name).join('; '),
          qty: (o.items || []).reduce((s, i) => s + Number(i.qty || 1), 0),
          total: Number(o.total || 0),
          paymentMethod: o.paymentMethod,
          paymentStatus: payStatus,
          deliveryStatus: o.status,
          courier: o.courierService || o.deliveryMethod || '—',
          tracking: o.courierTrackingCode || '—',
        };
      });
      if (format === 'csv') exportRowsToCsv(`${fname}.csv`, cols, data);
      else exportRowsToXlsx(`${fname}.xlsx`, 'Purchase History', cols, data);
    }
    onNotify?.('success', isBn ? 'ক্রয় ইতিহাস এক্সপোর্ট সম্পন্ন' : 'Purchase history exported.');
  };

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('All');
    setSourceFilter('All');
    setPaymentStatusFilter('All');
    setDeliveryStatusFilter('All');
    setDatePreset('all');
    setDateFrom('');
    setDateTo('');
    setSortBy('date_desc');
    setPage(1);
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers & CRM / Purchase History
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কাস্টমার ক্রয় ইতিহাস' : 'Purchase History'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'ওয়েবসাইট, শোরুম পিওএস ও অ্যাডমিন অর্ডারের সম্পূর্ণ ট্রানজেকশন ও ডেলিভারি রেকর্ড'
              : 'Unified ALVINA order ledger with customer linking, delivery status, courier tracking, and CSV/Excel exports'}
          </p>
        </div>

        {canExport && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleExport('csv')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => handleExport('xlsx')}
              className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
            </button>
          </div>
        )}
      </div>

      {/* Sub-view Tabs with Deep Contrast */}
      <div className="flex flex-wrap items-center gap-1.5 bg-[var(--admin-surface)] p-1.5 rounded-2xl border border-[var(--admin-border)] text-xs w-fit">
        {(
          [
            { id: 'all', labelEn: `All Purchases (${rows.length})`, labelBn: `সকল ক্রয় (${rows.length})` },
            { id: 'products', labelEn: `Product History (${productHistory.length})`, labelBn: `পণ্য ইতিহাস (${productHistory.length})` },
            { id: 'categories', labelEn: `Category History (${categoryHistory.length})`, labelBn: `ক্যাটাগরি ইতিহাস (${categoryHistory.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setPage(1);
            }}
            className={`px-3.5 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeTab === tab.id ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
            }`}
          >
            {isBn ? tab.labelBn : tab.labelEn}
          </button>
        ))}
      </div>

      {/* Summary Cards by Active Tab */}
      {activeTab === 'all' && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
          {[
            { label: 'Total Customers', val: allPurchaseSummary.uniqueCustomers },
            { label: 'Total Orders', val: allPurchaseSummary.totalOrders },
            { label: 'Total Revenue', val: `৳${allPurchaseSummary.totalRevenue.toLocaleString()}`, tone: 'text-[#831843]' },
            { label: 'Total Items', val: allPurchaseSummary.totalItems },
            { label: 'Average Purchase', val: `৳${allPurchaseSummary.avgValue.toLocaleString()}`, tone: 'text-emerald-600' },
          ].map((c) => (
            <div key={c.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{c.label}</div>
              <div className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${c.tone || 'text-[var(--admin-text)]'}`}>{c.val}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'products' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { label: 'Total Buyers', val: productSummary.buyers },
            { label: 'Total Qty Purchased', val: productSummary.totalQty },
            { label: 'Total Revenue', val: `৳${productSummary.totalRevenue.toLocaleString()}`, tone: 'text-[#831843]' },
            { label: 'Repeat Buyers', val: productSummary.repeatBuyers, tone: 'text-emerald-600' },
          ].map((c) => (
            <div key={c.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{c.label}</div>
              <div className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${c.tone || 'text-[var(--admin-text)]'}`}>{c.val}</div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'categories' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          {[
            { label: 'Total Customers', val: allPurchaseSummary.uniqueCustomers },
            { label: 'Total Orders', val: allPurchaseSummary.totalOrders },
            { label: 'Total Spending', val: `৳${allPurchaseSummary.totalRevenue.toLocaleString()}`, tone: 'text-[#831843]' },
            { label: 'Total Categories', val: categoryHistory.length, tone: 'text-emerald-600' },
          ].map((c) => (
            <div key={c.label} className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <div className="text-[10px] font-semibold text-[var(--admin-text-muted)] uppercase">{c.label}</div>
              <div className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${c.tone || 'text-[var(--admin-text)]'}`}>{c.val}</div>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
          <div className="relative lg:col-span-2">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Customer, mobile, Order ID, product..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Source: All ALVINA</option>
            <option value="Website">Website</option>
            <option value="Showroom / POS">Showroom / POS</option>
            <option value="Admin Order">Admin Order</option>
          </select>
          <select
            value={paymentStatusFilter}
            onChange={(e) => {
              setPaymentStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Payment Status: All</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial Advance</option>
            <option value="COD Pending">COD Pending</option>
          </select>
          <select
            value={deliveryStatusFilter}
            onChange={(e) => {
              setDeliveryStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">Delivery Status: All</option>
            <option value="Pending">Pending</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Shipped">Shipped</option>
            <option value="Delivered">Delivered</option>
            <option value="Returned">Returned</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowImportedExternal((v) => !v)}
              className={`flex-1 px-2.5 py-2 rounded-xl border text-[11px] cursor-pointer transition-all ${
                showImportedExternal ? DEEP_ACTIVE_BTN : INACTIVE_BTN
              }`}
            >
              External {showImportedExternal ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() =>
                setSortBy((s) =>
                  s === 'date_desc'
                    ? 'total_desc'
                    : s === 'total_desc'
                    ? 'total_asc'
                    : s === 'total_asc'
                    ? 'date_asc'
                    : 'date_desc'
                )
              }
              title="Cycle Sort"
              className="px-2.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white cursor-pointer transition-colors"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <CrmDateRangeBar
          preset={datePreset}
          onPresetChange={(p) => {
            setDatePreset(p);
            setPage(1);
          }}
          fromDate={dateFrom}
          toDate={dateTo}
          onFromDateChange={setDateFrom}
          onToDateChange={setDateTo}
          categoryScope={categoryFilter}
          onCategoryScopeChange={(sc) => {
            setCategoryFilter(sc);
            setPage(1);
          }}
          onReset={resetFilters}
          isBn={isBn}
        />
      </div>

      {/* All Purchases Table */}
      {activeTab === 'all' && (
        <>
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3 whitespace-nowrap">Customer ID</th>
                    <th className="p-3 whitespace-nowrap">Customer Name</th>
                    <th className="p-3 whitespace-nowrap">Mobile Number</th>
                    <th className="p-3 whitespace-nowrap">Order ID</th>
                    <th className="p-3 whitespace-nowrap">Source</th>
                    <th className="p-3 whitespace-nowrap">Order Date</th>
                    <th className="p-3 whitespace-nowrap">Products</th>
                    <th className="p-3 text-right whitespace-nowrap">Qty</th>
                    <th className="p-3 text-right whitespace-nowrap">Total</th>
                    <th className="p-3 whitespace-nowrap">Method</th>
                    <th className="p-3 whitespace-nowrap">Pay Status</th>
                    <th className="p-3 whitespace-nowrap">Status</th>
                    <th className="p-3 whitespace-nowrap">Courier</th>
                    <th className="p-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {pagedRows.length === 0 ? (
                    <tr>
                      <td colSpan={14} className="p-10 text-center text-[var(--admin-text-muted)]">
                        No purchase records match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    pagedRows.map((o) => {
                      const cust = customerMap.get(normalizeBdPhone(o.phone));
                      const qtySum = (o.items || []).reduce((s, it) => s + Number(it.qty || 1), 0);
                      const payStatus = Number(o.due || 0) <= 0 ? 'Paid' : Number(o.advance || 0) > 0 ? 'Partial' : 'COD Pending';
                      return (
                        <tr key={o.id} className="hover:bg-[#FDF2F8]/50">
                          <td className="p-3 font-mono font-bold text-[#831843] whitespace-nowrap">
                            {cust?.customerCode || '—'}
                          </td>
                          <td className="p-3">
                            <button
                              type="button"
                              onClick={() => onOpen360(normalizeBdPhone(o.phone))}
                              className="font-bold text-[var(--admin-text)] hover:text-[#831843] text-left cursor-pointer"
                            >
                              {o.customer}
                            </button>
                          </td>
                          <td className="p-3 font-mono whitespace-nowrap">{o.phone}</td>
                          <td className="p-3 font-mono font-bold whitespace-nowrap">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                          <td className="p-3 whitespace-nowrap">{o.source || 'Admin Order'}</td>
                          <td className="p-3 font-mono whitespace-nowrap">{(o.date || '').slice(0, 10)}</td>
                          <td className="p-3 max-w-[180px] truncate">{(o.items || []).map((i) => i.name).join(', ')}</td>
                          <td className="p-3 text-right font-mono tabular-nums">{qtySum}</td>
                          <td className="p-3 text-right font-mono tabular-nums font-bold">৳{Number(o.total || 0).toLocaleString()}</td>
                          <td className="p-3 whitespace-nowrap">{o.paymentMethod}</td>
                          <td className="p-3 whitespace-nowrap">{payStatus}</td>
                          <td className="p-3 whitespace-nowrap">
                            <span className="px-2 py-0.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold">
                              {o.status}
                            </span>
                          </td>
                          <td className="p-3 whitespace-nowrap">
                            <div>{o.courierService || o.deliveryMethod || '—'}</div>
                            {o.courierTrackingCode && <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{o.courierTrackingCode}</div>}
                          </td>
                          <td className="p-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setSelectedOrder(o)}
                                title="View Order"
                                className="p-1.5 rounded-lg bg-[#831843] text-white cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onOpen360(normalizeBdPhone(o.phone))}
                                title="View Customer 360°"
                                className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                360°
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

            {totalPages > 1 && (
              <div className="p-3 border-t border-[var(--admin-border)] flex items-center justify-between text-xs bg-[var(--admin-surface-alt)]">
                <span className="text-[var(--admin-text-muted)] font-mono">
                  Page {safePage} of {totalPages} ({rows.length} orders)
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={`px-3 py-1 rounded-lg border disabled:opacity-40 cursor-pointer ${INACTIVE_BTN}`}
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className={`px-3 py-1 rounded-lg border disabled:opacity-40 cursor-pointer ${INACTIVE_BTN}`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Beauty Parlour Bookings History */}
          {matchingBookings.length > 0 && (
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[#F9A8D4] space-y-2 text-xs">
              <div className="font-bold text-[#831843]">
                Beauty Parlour Appointments ({matchingBookings.length})
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {matchingBookings.slice(0, 30).map((bk) => (
                  <div
                    key={bk.id}
                    onClick={() => onOpen360(normalizeBdPhone(bk.customerPhone))}
                    className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer hover:border-[#831843]"
                  >
                    <div className="flex justify-between font-bold">
                      <span>{bk.customerName}</span>
                      <span className="font-mono text-[#831843]">৳{Number(bk.totalAmount || 0).toLocaleString()}</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {bk.bookingNumber} · {bk.date} {bk.startTime} · {bk.status}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Isolated Imported External Summary */}
          {showImportedExternal && externalImportedSummaries.length > 0 && (
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-amber-500/30 space-y-2 text-xs">
              <div className="font-bold text-amber-700 dark:text-amber-300">
                Imported External Historical Summaries (Strictly Separated from ALVINA Sales)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {externalImportedSummaries.map((c) => (
                  <div key={c.normalizedPhone} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    <div className="font-bold">{c.name} ({c.phone})</div>
                    <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                      External Orders: {c.externalOrdersCount} · Spend: ৳{c.externalTotalSpent.toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Product History Tab */}
      {activeTab === 'products' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                <tr>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">SKU</th>
                  <th className="p-3.5">Category</th>
                  <th className="p-3.5 text-right">Unique Buyers</th>
                  <th className="p-3.5 text-right">Repeat Buyers</th>
                  <th className="p-3.5 text-right">Orders</th>
                  <th className="p-3.5 text-right">Qty Sold</th>
                  <th className="p-3.5 text-right">Total Revenue</th>
                  <th className="p-3.5">Last Purchased</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {productHistory.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No product purchases match the current filters.
                    </td>
                  </tr>
                ) : (
                  productHistory.slice(0, 120).map((ph) => (
                    <tr key={ph.key} className="hover:bg-[#FDF2F8]/50">
                      <td className="p-3.5 font-bold text-[var(--admin-text)]">{ph.name}</td>
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">{ph.sku}</td>
                      <td className="p-3.5">{ph.category}</td>
                      <td className="p-3.5 text-right font-mono">{ph.phones.size}</td>
                      <td className="p-3.5 text-right font-mono text-emerald-600 font-bold">{ph.repeatBuyers}</td>
                      <td className="p-3.5 text-right font-mono">{ph.ordersCount}</td>
                      <td className="p-3.5 text-right font-mono font-bold">{ph.totalQty}</td>
                      <td className="p-3.5 text-right font-mono font-bold text-[#831843]">৳{ph.totalRevenue.toLocaleString()}</td>
                      <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">{ph.lastOrderDate || '—'}</td>
                      <td className="p-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setBuyersModalProduct({
                                name: ph.name,
                                buyers: Array.from(ph.buyerMap.values()).sort((a, b) => b.spend - a.spend),
                              })
                            }
                            className="px-2 py-1 rounded-lg bg-[#831843] text-white font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Users className="w-3 h-3" /> Buyers
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSearch(ph.name);
                              setActiveTab('all');
                            }}
                            className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[10px] font-bold cursor-pointer transition-colors"
                          >
                            History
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
      )}

      {/* Category History Tab */}
      {activeTab === 'categories' && (
        <div className="space-y-4 text-xs">
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                  <tr>
                    <th className="p-3.5">Category</th>
                    <th className="p-3.5 text-right">Unique Buyers</th>
                    <th className="p-3.5 text-right">Orders</th>
                    <th className="p-3.5 text-right">Units Sold</th>
                    <th className="p-3.5 text-right">Total Spend</th>
                    <th className="p-3.5 text-right">Revenue Share</th>
                    <th className="p-3.5">Last Purchased</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {categoryHistory.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No category purchase data matches the current filters.
                      </td>
                    </tr>
                  ) : (
                    categoryHistory.map((ch) => (
                      <tr key={ch.category} className="hover:bg-[#FDF2F8]/50">
                        <td className="p-3.5 font-bold text-[var(--admin-text)]">{ch.category}</td>
                        <td className="p-3.5 text-right font-mono">{ch.phones.size}</td>
                        <td className="p-3.5 text-right font-mono">{ch.ordersCount}</td>
                        <td className="p-3.5 text-right font-mono font-bold">{ch.totalQty}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-[#831843]">৳{ch.totalRevenue.toLocaleString()}</td>
                        <td className="p-3.5 text-right font-mono">{ch.sharePct}%</td>
                        <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">{ch.lastOrderDate || '—'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-bold text-sm">
              Customer Category Breakdown ({categoryCustomerBreakdown.length})
            </div>
            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] font-bold">
                  <tr>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Category</th>
                    <th className="p-3 text-right">Orders</th>
                    <th className="p-3 text-right">Spending</th>
                    <th className="p-3">Last Purchase</th>
                    <th className="p-3">Most Purchased Product</th>
                    <th className="p-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {categoryCustomerBreakdown.slice(0, 120).map((row) => (
                    <tr key={row.key} className="hover:bg-[#FDF2F8]/50">
                      <td className="p-3">
                        <div className="font-bold">{row.customerName}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{row.phone}</div>
                      </td>
                      <td className="p-3 font-semibold">{row.category}</td>
                      <td className="p-3 text-right font-mono">{row.orders}</td>
                      <td className="p-3 text-right font-mono font-bold text-[#831843]">৳{row.spending.toLocaleString()}</td>
                      <td className="p-3 font-mono">{row.lastPurchase}</td>
                      <td className="p-3 max-w-[200px] truncate">{row.mostPurchasedProduct}</td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => onOpen360(row.phone)}
                          className="px-2.5 py-1 rounded-lg bg-[#831843] text-white text-[10px] font-bold cursor-pointer"
                        >
                          View Customer
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[var(--admin-text)]">
                  Order {selectedOrder.invoiceNo || selectedOrder.orderNumber || `#${selectedOrder.id}`}
                </h3>
                <div className="text-[11px] text-[var(--admin-text-muted)]">
                  {selectedOrder.customer} · {selectedOrder.phone}
                </div>
              </div>
              <button type="button" onClick={() => setSelectedOrder(null)} className="p-1 rounded-lg cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 max-h-56 overflow-y-auto">
              {(selectedOrder.items || []).map((it, idx) => (
                <div key={idx} className="flex justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)]">
                  <span>{it.name} {it.size ? `(${it.size})` : ''} × {it.qty}</span>
                  <span className="font-mono font-bold">৳{(it.price * it.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => {
                  const ph = normalizeBdPhone(selectedOrder.phone);
                  setSelectedOrder(null);
                  onOpen360(ph);
                }}
                className="px-3 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Open Customer 360°
              </button>
              <span className="font-mono font-bold text-sm">
                Total: ৳{Number(selectedOrder.total || 0).toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Product Buyers Modal */}
      {buyersModalProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => setBuyersModalProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Buyers — {buyersModalProduct.name}</h3>
              <button type="button" onClick={() => setBuyersModalProduct(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="divide-y divide-[var(--admin-border)] max-h-72 overflow-y-auto">
              {buyersModalProduct.buyers.map((b) => (
                <div key={b.phone} className="py-2 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold">{b.name}</div>
                    <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{b.phone} · {b.orders} order(s) · Qty {b.qty}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-[#831843]">৳{b.spend.toLocaleString()}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setBuyersModalProduct(null);
                        onOpen360(b.phone);
                      }}
                      className="px-2 py-1 rounded-lg bg-[#831843] text-white font-bold text-[10px] cursor-pointer"
                    >
                      360°
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
