import {
  BeautyBooking,
  BusinessCategoryScope,
  ExpenseRecord,
  Order,
  Product,
} from '../../../types';
import {
  classifyProductDivision,
  getOrderScopedRevenue,
  normalizeDateOnly,
} from '../../../utils/businessCategory';

export type ReportDateRange = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'all' | 'custom';
export type IsolatedDivision = 'Dress' | 'Skincare' | 'Beauty Parlour';

export interface ReportTableColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
}

export interface ReportExportPayload {
  filenameBase: string;
  title: string;
  subtitle?: string;
  scopeLabel: string;
  dateRangeLabel: string;
  kpis?: { label: string; value: string }[];
  columns: ReportTableColumn[];
  rows: Record<string, string | number>[];
}

export function formatMoney(amount: number): string {
  const num = Math.round(Number(amount || 0));
  return `৳${num.toLocaleString()}`;
}

export function formatPct(val: number): string {
  if (!Number.isFinite(val)) return '0.0%';
  return `${val.toFixed(1)}%`;
}

function toLocalIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDateRangeWindow(
  range: ReportDateRange,
  customFrom?: string,
  customTo?: string
): { from: string; to: string; prevFrom: string; prevTo: string } {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toLocalIso(today);

  if (range === 'daily') {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    const yIso = toLocalIso(y);
    return { from: todayIso, to: todayIso, prevFrom: yIso, prevTo: yIso };
  }

  if (range === 'weekly') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - 6);
    return { from: toLocalIso(start), to: todayIso, prevFrom: toLocalIso(prevStart), prevTo: toLocalIso(prevEnd) };
  }

  if (range === 'monthly') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - 29);
    return { from: toLocalIso(start), to: todayIso, prevFrom: toLocalIso(prevStart), prevTo: toLocalIso(prevEnd) };
  }

  if (range === 'yearly') {
    const start = new Date(today);
    start.setDate(start.getDate() - 364);
    const prevEnd = new Date(start);
    prevEnd.setDate(prevEnd.getDate() - 1);
    const prevStart = new Date(prevEnd);
    prevStart.setDate(prevStart.getDate() - 364);
    return { from: toLocalIso(start), to: todayIso, prevFrom: toLocalIso(prevStart), prevTo: toLocalIso(prevEnd) };
  }

  if (range === 'custom') {
    const f = customFrom || '';
    const t = customTo || '';
    if (f && t) {
      const fd = new Date(f);
      const td = new Date(t);
      const spanDays = Math.max(1, Math.round((td.getTime() - fd.getTime()) / 86400000) + 1);
      const prevEnd = new Date(fd);
      prevEnd.setDate(prevEnd.getDate() - 1);
      const prevStart = new Date(prevEnd);
      prevStart.setDate(prevStart.getDate() - (spanDays - 1));
      return { from: f, to: t, prevFrom: toLocalIso(prevStart), prevTo: toLocalIso(prevEnd) };
    }
    return { from: f, to: t, prevFrom: '', prevTo: '' };
  }

  // 'all': compare last 30d vs prior 30d for meaningful growth indicator while keeping window unbounded
  const start = new Date(today);
  start.setDate(start.getDate() - 29);
  const prevEnd = new Date(start);
  prevEnd.setDate(prevEnd.getDate() - 1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevStart.getDate() - 29);
  return { from: '', to: '', prevFrom: toLocalIso(prevStart), prevTo: toLocalIso(prevEnd) };
}

export function matchesReportDate(
  dateStr: string | undefined,
  range: ReportDateRange,
  customFrom?: string,
  customTo?: string
): boolean {
  if (range === 'all') return true;
  const norm = normalizeDateOnly(dateStr);
  if (!norm) return false;
  const { from, to } = getDateRangeWindow(range, customFrom, customTo);
  if (from && norm < from) return false;
  if (to && norm > to) return false;
  return true;
}

export function matchesPreviousWindow(
  dateStr: string | undefined,
  range: ReportDateRange,
  customFrom?: string,
  customTo?: string
): boolean {
  const norm = normalizeDateOnly(dateStr);
  if (!norm) return false;
  const { prevFrom, prevTo } = getDateRangeWindow(range, customFrom, customTo);
  if (!prevFrom && !prevTo) return false;
  if (prevFrom && norm < prevFrom) return false;
  if (prevTo && norm > prevTo) return false;
  return true;
}

export function computeGrowthPct(currentVal: number, previousVal: number): { pct: number; label: string; isPositive: boolean } {
  if (previousVal <= 0) {
    if (currentVal <= 0) return { pct: 0, label: '0.0%', isPositive: true };
    return { pct: 100, label: '+100.0%', isPositive: true };
  }
  const pct = ((currentVal - previousVal) / previousVal) * 100;
  const sign = pct >= 0 ? '+' : '';
  return { pct, label: `${sign}${pct.toFixed(1)}%`, isPositive: pct >= 0 };
}

export function getOrderItemsCogs(
  order: Partial<Order>,
  products: Product[],
  scope: BusinessCategoryScope
): number {
  return (order.items || []).reduce((sum, it) => {
    const prod = products.find(
      (p) =>
        (it.productId && Number(p.id) === Number(it.productId)) ||
        (it.name && p.name.toLowerCase() === String(it.name).toLowerCase())
    );
    const div = classifyProductDivision(prod, it.name);
    if (scope !== 'All' && div !== scope) return sum;
    const unitCost = Number(it.costPrice || prod?.costPrice || prod?.buyingPrice || Number(it.price || 0) * 0.58);
    return sum + unitCost * Math.max(1, Number(it.qty || 1));
  }, 0);
}

export interface TimeBucketRow {
  key: string;
  label: string;
  revenue: number;
  expenses: number;
  orders: number;
  profit: number;
}

export function buildTrendBuckets(params: {
  range: ReportDateRange;
  orders: Order[];
  beautyBookings: BeautyBooking[];
  expenses: ExpenseRecord[];
  products: Product[];
  scope: BusinessCategoryScope;
}): TimeBucketRow[] {
  const { range, orders, beautyBookings, expenses, products, scope } = params;
  const granularity: 'day' | 'month' = range === 'yearly' || range === 'all' ? 'month' : 'day';
  const bucketMap = new Map<string, TimeBucketRow>();

  const getKey = (isoDate: string) => {
    const norm = normalizeDateOnly(isoDate);
    if (!norm) return '';
    return granularity === 'month' ? norm.slice(0, 7) : norm;
  };

  const ensureBucket = (key: string): TimeBucketRow => {
    const existing = bucketMap.get(key);
    if (existing) return existing;
    const label = granularity === 'month' ? key : key.slice(5);
    const created: TimeBucketRow = { key, label, revenue: 0, expenses: 0, orders: 0, profit: 0 };
    bucketMap.set(key, created);
    return created;
  };

  orders
    .filter((o) => !o.deletedAt && !['Cancelled', 'Returned'].includes(o.status))
    .forEach((o) => {
      const k = getKey(o.date);
      if (!k) return;
      const rev = getOrderScopedRevenue(o, products, scope);
      if (rev <= 0 && scope !== 'All') return;
      const b = ensureBucket(k);
      const cogs = getOrderItemsCogs(o, products, scope);
      b.revenue += rev;
      b.orders += 1;
      b.profit += rev - cogs;
    });

  if (scope === 'All' || scope === 'Beauty Parlour') {
    beautyBookings
      .filter((b) => !['Cancelled', 'Rejected', 'No Show'].includes(b.status))
      .forEach((b) => {
        const k = getKey(b.date);
        if (!k) return;
        const row = ensureBucket(k);
        const rev = Number(b.totalAmount || 0);
        row.revenue += rev;
        row.orders += 1;
        row.profit += rev;
      });
  }

  expenses.forEach((e) => {
    const k = getKey(e.date);
    if (!k) return;
    const row = ensureBucket(k);
    const amt = Number(e.amount || 0);
    row.expenses += amt;
    row.profit -= amt;
  });

  return Array.from(bucketMap.values())
    .sort((a, b) => a.key.localeCompare(b.key))
    .slice(-14);
}

/**
 * Clean hidden-iframe print / PDF export (avoids window.open popup blocking inside iframe sandboxes).
 */
export function exportReportToPdf(payload: ReportExportPayload): void {
  const esc = (v: string | number | undefined) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const kpiHtml = (payload.kpis || [])
    .map(
      (k) => `
      <div style="border:1px solid #E5E7EB;border-radius:8px;padding:10px 12px;background:#F9FAFB;">
        <div style="font-size:10px;color:#6B7280;text-transform:uppercase;font-weight:700;">${esc(k.label)}</div>
        <div style="font-size:15px;color:#111827;font-weight:800;margin-top:4px;font-family:monospace;">${esc(k.value)}</div>
      </div>`
    )
    .join('');

  const headHtml = payload.columns
    .map(
      (c) =>
        `<th style="padding:8px 10px;text-align:${c.align === 'right' ? 'right' : 'left'};border-bottom:2px solid #E5E7EB;font-size:10px;text-transform:uppercase;color:#4B5563;">${esc(c.label)}</th>`
    )
    .join('');

  const bodyHtml = payload.rows
    .slice(0, 300)
    .map(
      (r) =>
        `<tr>${payload.columns
          .map(
            (c) =>
              `<td style="padding:7px 10px;border-bottom:1px solid #F3F4F6;text-align:${c.align === 'right' ? 'right' : 'left'};font-size:11px;color:#1F2937;${c.align === 'right' ? 'font-family:monospace;' : ''}">${esc(r[c.key])}</td>`
          )
          .join('')}</tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${esc(payload.title)} - ALVINA</title>
  <style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111827; margin: 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    tr:nth-child(even) { background: #FAFAFA; }
  </style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:2px solid #831843;padding-bottom:10px;margin-bottom:14px;">
    <div>
      <div style="font-size:11px;font-weight:800;letter-spacing:0.12em;color:#831843;text-transform:uppercase;">ALVINA ERP · REPORTS & ANALYTICS</div>
      <h1 style="margin:4px 0 0;font-size:20px;font-weight:800;color:#111827;">${esc(payload.title)}</h1>
      ${payload.subtitle ? `<div style="font-size:11px;color:#6B7280;margin-top:2px;">${esc(payload.subtitle)}</div>` : ''}
    </div>
    <div style="text-align:right;font-size:11px;color:#4B5563;">
      <div><strong>Category Scope:</strong> ${esc(payload.scopeLabel)}</div>
      <div><strong>Period:</strong> ${esc(payload.dateRangeLabel)}</div>
      <div><strong>Generated:</strong> ${new Date().toISOString().slice(0, 16).replace('T', ' ')}</div>
    </div>
  </div>
  ${kpiHtml ? `<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;">${kpiHtml}</div>` : ''}
  <table>
    <thead><tr>${headHtml}</tr></thead>
    <tbody>${bodyHtml || `<tr><td colspan="${payload.columns.length}" style="padding:20px;text-align:center;color:#6B7280;">No matching rows</td></tr>`}</tbody>
  </table>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    window.print();
    return;
  }

  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }
  }, 200);
}
