import React, { useEffect, useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyPackage,
  BeautyService,
  Order,
  Product,
  PurchaseOrder,
  ReturnInventoryHistoryRecord,
  ReturnRefund,
  StockAuditRecord,
  StockMovementRecord,
} from '../../../types';
import {
  classifyProductDivision,
  normalizeDateOnly,
  orderMatchesCategoryScope,
} from '../../../utils/businessCategory';
import {
  formatMoney,
  formatPct,
  IsolatedDivision,
  matchesReportDate,
  ReportDateRange,
  ReportExportPayload,
} from '../utils/reportHelpers';
import {
  KpiCardItem,
  ReportBarChart,
  ReportDataTable,
  ReportDonutShareCard,
  ReportKpiGrid,
  ReportSubPageTabs,
} from './ReportPrimitives';
import { Boxes, Package } from 'lucide-react';

export type ProductsInventorySubPage = 'product_report' | 'inventory_report';

interface ProductsInventoryReportProps {
  initialSubPage?: ProductsInventorySubPage;
  products: Product[];
  orders: Order[];
  purchases: PurchaseOrder[];
  stockMovements: StockMovementRecord[];
  stockAudits: StockAuditRecord[];
  returns: ReturnRefund[];
  returnInventoryHistory: ReturnInventoryHistoryRecord[];
  beautyServices: BeautyService[];
  beautyPackages: BeautyPackage[];
  beautyBookings: BeautyBooking[];
  division: IsolatedDivision;
  dateRange: ReportDateRange;
  customFrom: string;
  customTo: string;
  canViewProfit: boolean;
  isBn: boolean;
  onExportStateChange: (payload: ReportExportPayload) => void;
}

export const ProductsInventoryReport: React.FC<ProductsInventoryReportProps> = ({
  initialSubPage = 'product_report',
  products,
  orders,
  purchases,
  stockMovements,
  stockAudits,
  returns,
  returnInventoryHistory,
  beautyServices,
  beautyPackages,
  beautyBookings,
  division,
  dateRange,
  customFrom,
  customTo,
  canViewProfit,
  isBn,
  onExportStateChange,
}) => {
  const [subPage, setSubPage] = useState<ProductsInventorySubPage>(initialSubPage);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setSubPage(initialSubPage);
  }, [initialSubPage]);

  const data = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt && !['Cancelled', 'Returned'].includes(o.status));
    const windowOrders =
      division === 'Beauty Parlour'
        ? []
        : activeOrders
            .filter((o) => matchesReportDate(o.date, dateRange, customFrom, customTo))
            .filter((o) => orderMatchesCategoryScope(o, products, division));

    if (division === 'Beauty Parlour') {
      const windowBeauty = beautyBookings.filter((b) => matchesReportDate(b.date, dateRange, customFrom, customTo));
      const validBeauty = windowBeauty.filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status));
      const activeServices = beautyServices.filter((s) => s.isActive).length;
      const inactiveServices = beautyServices.length - activeServices;

      const srvMap = new Map<
        string,
        { sku: string; name: string; category: string; active: string; qty: number; revenue: number; profit: number }
      >();
      beautyServices.forEach((s) => {
        srvMap.set(s.id, {
          sku: s.slug || s.id,
          name: s.nameEn,
          category: 'Beauty Service',
          active: s.isActive ? 'Active' : 'Inactive',
          qty: 0,
          revenue: 0,
          profit: 0,
        });
      });
      validBeauty.forEach((b) => {
        (b.serviceSnapshots || []).forEach((snap) => {
          const cur = srvMap.get(snap.serviceId) || {
            sku: snap.serviceId,
            name: snap.nameEn,
            category: snap.tierLabelEn || 'Beauty Service',
            active: 'Active',
            qty: 0,
            revenue: 0,
            profit: 0,
          };
          cur.qty += 1;
          cur.revenue += Number(snap.price || 0);
          cur.profit += Number(snap.price || 0);
          srvMap.set(snap.serviceId, cur);
        });
      });

      const serviceList = Array.from(srvMap.values()).sort((a, b) => b.revenue - a.revenue);
      const lowSellingServices = [...serviceList].sort((a, b) => a.qty - b.qty).slice(0, 5);
      const returnHistoryBeauty = returnInventoryHistory.filter(
        (h) => h.inventoryType === 'Beauty Parlour Service' && matchesReportDate(h.acceptedAt, dateRange, customFrom, customTo)
      );

      return {
        isBeauty: true,
        totalProducts: beautyServices.length + beautyPackages.length,
        activeProducts: activeServices + beautyPackages.filter((p) => p.isActive).length,
        inactiveProducts: inactiveServices + beautyPackages.filter((p) => !p.isActive).length,
        topSelling: serviceList.slice(0, 5),
        lowSelling: lowSellingServices,
        productPerfList: serviceList,
        categoryPerfList: [{ category: 'Beauty Services', items: beautyServices.length, sold: serviceList.reduce((s, r) => s + r.qty, 0), revenue: serviceList.reduce((s, r) => s + r.revenue, 0), stock: beautyPackages.length }],
        totalUnitsAvailable: beautyServices.filter((s) => s.isActive).length,
        soldUnits: serviceList.reduce((s, r) => s + r.qty, 0),
        lowStockCount: 0,
        outOfStockCount: inactiveServices,
        stockCostValue: 0,
        stockRetailValue: beautyServices.reduce((s, srv) => s + Number(srv.price || srv.originalPrice || 0), 0),
        stockInCount: beautyServices.length,
        stockOutCount: serviceList.reduce((s, r) => s + r.qty, 0),
        purchaseUnits: 0,
        returnedDamagedCount: returnHistoryBeauty.reduce((s, r) => s + Number(r.damagedAdded || 0), 0),
        inventoryRows: beautyServices.map((s) => ({
          sku: s.slug || s.id,
          name: s.nameEn,
          category: 'Beauty Service / Kit',
          available: s.isActive ? 1 : 0,
          sold: srvMap.get(s.id)?.qty || 0,
          status: s.isActive ? 'Available' : 'Inactive',
          retailValue: formatMoney(s.price || s.originalPrice || 0),
        })),
        movementHistory: [] as { date: string; product: string; type: string; qtyChange: number; prev: number; next: number; by: string }[],
      };
    }

    // Strict Dress or Skincare isolation!
    const scopedProducts = products.filter((p) => classifyProductDivision(p) === division);
    const activeProducts = scopedProducts.filter((p) => p.status === 'Active' || !p.status).length;
    const inactiveProducts = scopedProducts.length - activeProducts;

    const perfMap = new Map<
      number,
      { id: number; sku: string; name: string; category: string; active: string; qty: number; stock: number; revenue: number; profit: number }
    >();
    scopedProducts.forEach((p) => {
      perfMap.set(Number(p.id), {
        id: Number(p.id),
        sku: p.sku,
        name: p.name,
        category: p.category,
        active: p.status === 'Active' || !p.status ? 'Active' : p.status,
        qty: 0,
        stock: Number(p.stock || 0),
        revenue: 0,
        profit: 0,
      });
    });

    windowOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        const prod = products.find(
          (p) => Number(p.id) === Number(it.productId) || p.name.toLowerCase() === String(it.name || '').toLowerCase()
        );
        if (classifyProductDivision(prod, it.name) !== division) return;
        const pid = Number(prod?.id || it.productId || 0);
        const qty = Math.max(1, Number(it.qty || 1));
        const rev = Number(it.price || 0) * qty;
        const cogs = Number(it.costPrice || prod?.costPrice || prod?.buyingPrice || Number(it.price || 0) * 0.58) * qty;
        const existing = perfMap.get(pid) || {
          id: pid,
          sku: prod?.sku || it.sku || `SKU-${pid || it.name.slice(0, 6)}`,
          name: prod?.name || it.name,
          category: prod?.category || division,
          active: prod?.status || 'Active',
          qty: 0,
          stock: Number(prod?.stock || 0),
          revenue: 0,
          profit: 0,
        };
        existing.qty += qty;
        existing.revenue += rev;
        existing.profit += rev - cogs;
        perfMap.set(pid, existing);
      });
    });

    const productPerfList = Array.from(perfMap.values()).sort((a, b) => b.revenue - a.revenue);
    const topSelling = productPerfList.slice(0, 5);
    const lowSelling = [...productPerfList].sort((a, b) => a.qty - b.qty).slice(0, 5);

    const catMap = new Map<string, { category: string; items: number; sold: number; revenue: number; stock: number }>();
    productPerfList.forEach((p) => {
      const cur = catMap.get(p.category) || { category: p.category, items: 0, sold: 0, revenue: 0, stock: 0 };
      cur.items += 1;
      cur.sold += p.qty;
      cur.revenue += p.revenue;
      cur.stock += p.stock;
      catMap.set(p.category, cur);
    });
    const categoryPerfList = Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue);

    // Inventory stats isolated to division
    const totalUnitsAvailable = scopedProducts.reduce((s, p) => s + Number(p.stock || 0), 0);
    const soldUnits = productPerfList.reduce((s, p) => s + p.qty, 0);
    const lowStockCount = scopedProducts.filter((p) => Number(p.stock || 0) > 0 && Number(p.stock || 0) <= 5).length;
    const outOfStockCount = scopedProducts.filter((p) => Number(p.stock || 0) <= 0).length;
    const stockCostValue = scopedProducts.reduce(
      (s, p) => s + Number(p.stock || 0) * Number(p.costPrice || p.buyingPrice || p.price * 0.58),
      0
    );
    const stockRetailValue = scopedProducts.reduce((s, p) => s + Number(p.stock || 0) * Number(p.price || 0), 0);

    const scopedProductIds = new Set(scopedProducts.map((p) => Number(p.id)));
    const scopedMovements = stockMovements.filter((m) => {
      if (!matchesReportDate(m.date, dateRange, customFrom, customTo)) return false;
      if (scopedProductIds.has(Number(m.productId))) return true;
      return classifyProductDivision(undefined, m.productName) === division;
    });

    const scopedPurchases = purchases.filter((pu) => {
      if (!matchesReportDate(pu.date, dateRange, customFrom, customTo)) return false;
      return classifyProductDivision(undefined, pu.itemName) === division;
    });
    const purchaseUnits = scopedPurchases.reduce((s, p) => s + Number(p.quantity || 0), 0);

    const stockInCount =
      scopedMovements.filter((m) => m.quantityChange > 0).reduce((s, m) => s + m.quantityChange, 0) +
      purchaseUnits;
    const stockOutCount =
      scopedMovements.filter((m) => m.quantityChange < 0).reduce((s, m) => s + Math.abs(m.quantityChange), 0) ||
      soldUnits;

    const invTypeTarget = division === 'Skincare' ? 'Skincare Inventory' : 'Dress Inventory';
    const scopedReturnHist = returnInventoryHistory.filter(
      (h) => h.inventoryType === invTypeTarget && matchesReportDate(h.acceptedAt, dateRange, customFrom, customTo)
    );
    const scopedReturns = returns.filter(
      (r) => (r.division || 'Dress') === division && matchesReportDate(r.createdAt || r.acceptedAt, dateRange, customFrom, customTo)
    );
    const returnedDamagedCount =
      scopedReturnHist.reduce((s, h) => s + Number(h.returnQuantity || 0), 0) ||
      scopedReturns.reduce((s, r) => s + Number(r.quantity || 1), 0);

    const movementHistory = [
      ...scopedMovements.map((m) => ({
        date: normalizeDateOnly(m.date),
        product: m.productName,
        type: m.type,
        qtyChange: m.quantityChange,
        prev: m.previousStock,
        next: m.newStock,
        by: m.performedBy || 'System',
      })),
      ...stockAudits
        .filter((a) => matchesReportDate(a.date, dateRange, customFrom, customTo))
        .filter((a) => classifyProductDivision(undefined, a.productName) === division)
        .map((a) => ({
          date: normalizeDateOnly(a.date),
          product: a.productName,
          type: `Stock Audit (${a.status})`,
          qtyChange: a.difference,
          prev: a.systemStock,
          next: a.physicalStock,
          by: a.auditor,
        })),
    ].sort((a, b) => b.date.localeCompare(a.date));

    const inventoryRows = productPerfList.map((p) => {
      const prodObj = scopedProducts.find((sp) => Number(sp.id) === p.id);
      const avail = Number(prodObj?.stock ?? p.stock);
      const status = avail <= 0 ? 'Out of Stock' : avail <= 5 ? 'Low Stock' : 'In Stock';
      return {
        sku: p.sku,
        name: p.name,
        category: p.category,
        available: avail,
        sold: p.qty,
        status,
        retailValue: formatMoney(avail * Number(prodObj?.price || 0)),
      };
    });

    return {
      isBeauty: false,
      totalProducts: scopedProducts.length,
      activeProducts,
      inactiveProducts,
      topSelling,
      lowSelling,
      productPerfList,
      categoryPerfList,
      totalUnitsAvailable,
      soldUnits,
      lowStockCount,
      outOfStockCount,
      stockCostValue,
      stockRetailValue,
      stockInCount,
      stockOutCount,
      purchaseUnits,
      returnedDamagedCount,
      inventoryRows,
      movementHistory,
    };
  }, [
    products,
    orders,
    purchases,
    stockMovements,
    stockAudits,
    returns,
    returnInventoryHistory,
    beautyServices,
    beautyPackages,
    beautyBookings,
    division,
    dateRange,
    customFrom,
    customTo,
  ]);

  const viewSpec = useMemo(() => {
    if (subPage === 'product_report') {
      const kpis: KpiCardItem[] = [
        { label: isBn ? 'মোট পণ্য (Total)' : `Total ${division} Items`, value: String(data.totalProducts) },
        {
          label: isBn ? 'সক্রিয় / নিষ্ক্রিয়' : 'Active / Inactive',
          value: `${data.activeProducts} / ${data.inactiveProducts}`,
          tone: 'sky',
        },
        {
          label: isBn ? 'শীর্ষ বিক্রিত পণ্য' : 'Top Selling Product',
          value: data.topSelling[0]?.name.slice(0, 22) || '—',
          sublabel: data.topSelling[0] ? `${data.topSelling[0].qty} sold · ${formatMoney(data.topSelling[0].revenue)}` : undefined,
          tone: 'emerald',
        },
        {
          label: isBn ? 'কম বিক্রিত (Low Selling)' : 'Lowest Selling Item',
          value: data.lowSelling[0]?.name.slice(0, 22) || '—',
          sublabel: data.lowSelling[0] ? `${data.lowSelling[0].qty} sold` : undefined,
          tone: 'amber',
        },
      ];
      const columns = [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: isBn ? 'পণ্যের নাম' : 'Product / Service' },
        { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
        { key: 'status', label: isBn ? 'স্ট্যাটাস' : 'Status' },
        { key: 'sold', label: isBn ? 'বিক্রিত' : 'Sold Qty', align: 'right' as const },
        { key: 'revenue', label: isBn ? 'রেভিনিউ' : 'Revenue', align: 'right' as const },
        { key: 'profit', label: isBn ? 'লাভ' : 'Profit', align: 'right' as const },
      ];
      const rows = data.productPerfList.map((p) => ({
        sku: p.sku,
        name: p.name,
        category: p.category,
        status: p.active,
        sold: p.qty,
        revenue: formatMoney(p.revenue),
        profit: canViewProfit ? formatMoney(p.profit) : 'Restricted',
      }));
      return {
        titleEn: `Product Report (${division})`,
        titleBn: `পণ্য রিপোর্ট (${division})`,
        kpis,
        columns,
        rows,
      };
    }

    const kpis: KpiCardItem[] = [
      {
        label: isBn ? 'মোট / অ্যাভেইলেবল স্টক' : 'Available Stock Units',
        value: String(data.totalUnitsAvailable),
        sublabel: `${isBn ? 'বিক্রিত:' : 'Sold:'} ${data.soldUnits}`,
        tone: 'sky',
      },
      {
        label: isBn ? 'লো স্টক / স্টক আউট' : 'Low Stock / Out of Stock',
        value: `${data.lowStockCount} / ${data.outOfStockCount}`,
        tone: data.outOfStockCount > 0 ? 'rose' : 'amber',
      },
      {
        label: isBn ? 'মোট স্টক ভ্যালু' : 'Stock Value (Retail)',
        value: formatMoney(data.stockRetailValue),
        sublabel: canViewProfit ? `${isBn ? 'ক্রয়মূল্য:' : 'Cost:'} ${formatMoney(data.stockCostValue)}` : undefined,
        tone: 'emerald',
      },
      {
        label: isBn ? 'স্টক ইন / আউট / রিটার্ন' : 'Stock In / Out / Returned',
        value: `+${data.stockInCount} / -${data.stockOutCount} / ${data.returnedDamagedCount}`,
        sublabel: `${isBn ? 'পারচেজ:' : 'Purchased:'} ${data.purchaseUnits}`,
        tone: 'pink',
      },
    ];
    const columns = [
      { key: 'sku', label: 'SKU' },
      { key: 'name', label: isBn ? 'পণ্য' : 'Product / Item' },
      { key: 'category', label: isBn ? 'ক্যাটাগরি' : 'Category' },
      { key: 'available', label: isBn ? 'মজুদ' : 'Available', align: 'right' as const },
      { key: 'sold', label: isBn ? 'বিক্রিত' : 'Sold', align: 'right' as const },
      { key: 'status', label: isBn ? 'স্টক অবস্থা' : 'Stock Status' },
      { key: 'retailValue', label: isBn ? 'স্টক ভ্যালু' : 'Stock Value', align: 'right' as const },
    ];
    return {
      titleEn: `Inventory Report (${division} Stock)`,
      titleBn: `ইনভেন্টরি রিপোর্ট (${division} স্টক)`,
      kpis,
      columns,
      rows: data.inventoryRows,
    };
  }, [subPage, data, division, canViewProfit, isBn]);

  useEffect(() => {
    onExportStateChange({
      filenameBase: `alvina_${subPage}_${division.toLowerCase().replace(/\s+/g, '_')}`,
      title: isBn ? viewSpec.titleBn : viewSpec.titleEn,
      subtitle: `${isBn ? 'আলাদা স্টক/বিভাগ:' : 'Strict Isolated Stock Scope:'} ${division}`,
      scopeLabel: division,
      dateRangeLabel: dateRange,
      kpis: viewSpec.kpis.map((k) => ({ label: k.label, value: k.value })),
      columns: viewSpec.columns,
      rows: viewSpec.rows,
    });
  }, [subPage, division, dateRange, viewSpec, isBn, onExportStateChange]);

  return (
    <div className="space-y-4">
      <ReportSubPageTabs
        tabs={[
          { id: 'product_report', labelEn: 'Product Report', labelBn: 'পণ্য রিপোর্ট', icon: Package },
          { id: 'inventory_report', labelEn: 'Inventory Report', labelBn: 'ইনভেন্টরি রিপোর্ট', icon: Boxes },
        ]}
        activeTab={subPage}
        onChange={setSubPage}
        isBn={isBn}
      />

      <ReportKpiGrid items={viewSpec.kpis} cols={4} />

      {subPage === 'product_report' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportBarChart
            title={isBn ? `শীর্ষ ৫ পণ্য বিক্রয় (${division})` : `Top 5 Products Revenue (${division})`}
            items={data.topSelling.map((p) => ({ label: p.name.slice(0, 14), value: p.revenue }))}
            primaryLabel={isBn ? 'রেভিনিউ' : 'Revenue'}
            primaryColor="#9D174D"
          />
          <ReportDonutShareCard
            title={isBn ? `ক্যাটাগরি অনুযায়ী পণ্যের পারফরম্যান্স (${division})` : `Category Performance (${division})`}
            segments={data.categoryPerfList.slice(0, 5).map((c, idx) => ({
              label: `${c.category} (${c.sold} sold)`,
              value: c.revenue,
              color: ['#9D174D', '#0F766E', '#2563EB', '#D97706', '#6D28D9'][idx % 5],
            }))}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <ReportBarChart
            title={isBn ? `ক্যাটাগরি অনুযায়ী ইনভেন্টরি মজুদ (${division})` : `Category Stock Distribution (${division})`}
            items={data.categoryPerfList.map((c) => ({ label: c.category.slice(0, 14), value: c.stock }))}
            primaryLabel={isBn ? 'স্টক ইউনিট' : 'Units in Stock'}
            valuePrefix=""
            primaryColor="#0F766E"
          />
          <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? `ইনভেন্টরি অ্যাডজাস্টমেন্ট ও মুভমেন্ট হিস্টোরি (${division})` : `Stock Movement & Adjustment History (${division})`}
            </h3>
            <div className="overflow-x-auto max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] text-[10px] uppercase font-bold">
                  <tr>
                    <th className="p-2">{isBn ? 'তারিখ' : 'Date'}</th>
                    <th className="p-2">{isBn ? 'পণ্য' : 'Product'}</th>
                    <th className="p-2">{isBn ? 'ধরন' : 'Type'}</th>
                    <th className="p-2 text-right">{isBn ? 'পরিবর্তন' : 'Delta'}</th>
                    <th className="p-2 text-right">{isBn ? 'নতুন স্টক' : 'After'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {data.movementHistory.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-5 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'এই বিভাগে কোনো স্টক মুভমেন্ট নেই' : 'No stock adjustment or movement entries'}
                      </td>
                    </tr>
                  ) : (
                    data.movementHistory.slice(0, 30).map((mv, idx) => (
                      <tr key={idx}>
                        <td className="p-2 font-mono">{mv.date}</td>
                        <td className="p-2 font-semibold text-[var(--admin-text)]">{mv.product}</td>
                        <td className="p-2">{mv.type}</td>
                        <td
                          className={`p-2 text-right font-mono tabular-nums font-bold ${
                            mv.qtyChange >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {mv.qtyChange > 0 ? `+${mv.qtyChange}` : mv.qtyChange}
                        </td>
                        <td className="p-2 text-right font-mono tabular-nums">{mv.next}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      <ReportDataTable
        title={isBn ? viewSpec.titleBn : viewSpec.titleEn}
        columns={viewSpec.columns}
        rows={viewSpec.rows}
        search={search}
        onSearchChange={setSearch}
        scopeBadge={division}
        isBn={isBn}
      />
    </div>
  );
};
