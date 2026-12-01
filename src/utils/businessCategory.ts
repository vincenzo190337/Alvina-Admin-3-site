import * as XLSX from 'xlsx';
import {
  BeautyBooking,
  BusinessCategoryScope,
  ExpenseRecord,
  Order,
  Product,
} from '../types';

export const BUSINESS_CATEGORY_SCOPES: BusinessCategoryScope[] = [
  'All',
  'Dress',
  'Skincare',
  'Beauty Parlour',
];

export type DateFilterPreset =
  | 'today'
  | 'yesterday'
  | '7d'
  | '30d'
  | 'this_month'
  | 'last_month'
  | '365d'
  | 'this_year'
  | 'all'
  | 'custom';

const SKINCARE_REGEX =
  /skincare|serum|cleanser|moisturizer|sunscreen|toner|cream|mask|face\s*wash|lotion|lip\s*balm|essence|ampoule|scrub|peel/i;

export function classifyProductDivision(
  product?: Partial<Product> | null,
  nameHint?: string,
  categoryHint?: string
): 'Dress' | 'Skincare' {
  if (product?.productDivision === 'Skincare' || product?.mainDepartment === 'Skincare') {
    return 'Skincare';
  }
  const combined = `${product?.category || ''} ${product?.subcategory || ''} ${product?.name || ''} ${categoryHint || ''} ${nameHint || ''}`;
  if (SKINCARE_REGEX.test(combined)) {
    return 'Skincare';
  }
  return 'Dress';
}

export function getOrderCategorySplit(
  order: Partial<Order>,
  products: Product[]
): { dressAmount: number; skincareAmount: number; beautyAmount: number; primary: 'Dress' | 'Skincare' | 'Beauty Parlour' } {
  const anyOrder = order as any;
  if (anyOrder?.businessCategory === 'Beauty Parlour') {
    const total = Number(order.total || 0);
    return { dressAmount: 0, skincareAmount: 0, beautyAmount: total, primary: 'Beauty Parlour' };
  }

  const items = Array.isArray(order.items) ? order.items : [];
  if (items.length === 0) {
    const total = Number(order.total || 0);
    const hint = `${anyOrder?.businessCategory || ''} ${order.note || ''}`;
    if (SKINCARE_REGEX.test(hint)) {
      return { dressAmount: 0, skincareAmount: total, beautyAmount: 0, primary: 'Skincare' };
    }
    return { dressAmount: total, skincareAmount: 0, beautyAmount: 0, primary: 'Dress' };
  }

  let dressSub = 0;
  let skincareSub = 0;

  for (const item of items) {
    const prod = products.find(
      (p) =>
        (item.productId && Number(p.id) === Number(item.productId)) ||
        (item.name && p.name.toLowerCase() === String(item.name).toLowerCase())
    );
    const div = classifyProductDivision(prod, item.name, (item as any).category);
    const lineAmt = Number(item.price || 0) * Math.max(1, Number(item.qty || 1));
    if (div === 'Skincare') skincareSub += lineAmt;
    else dressSub += lineAmt;
  }

  const itemTotal = dressSub + skincareSub;
  const orderTotal = Number(order.total || itemTotal);
  if (itemTotal > 0 && orderTotal > 0) {
    const dressRatio = dressSub / itemTotal;
    const dressAmount = Math.round(orderTotal * dressRatio * 100) / 100;
    const skincareAmount = Math.max(0, Math.round((orderTotal - dressAmount) * 100) / 100);
    return {
      dressAmount,
      skincareAmount,
      beautyAmount: 0,
      primary: skincareSub > dressSub ? 'Skincare' : 'Dress',
    };
  }

  return {
    dressAmount: skincareSub > dressSub ? 0 : orderTotal,
    skincareAmount: skincareSub > dressSub ? orderTotal : 0,
    beautyAmount: 0,
    primary: skincareSub > dressSub ? 'Skincare' : 'Dress',
  };
}

export function orderMatchesCategoryScope(
  order: Partial<Order>,
  products: Product[],
  scope: BusinessCategoryScope
): boolean {
  if (scope === 'All') return true;
  const split = getOrderCategorySplit(order, products);
  if (scope === 'Beauty Parlour') return split.beautyAmount > 0;
  if (scope === 'Skincare') return split.skincareAmount > 0;
  return split.dressAmount > 0;
}

export function getOrderScopedRevenue(
  order: Partial<Order>,
  products: Product[],
  scope: BusinessCategoryScope
): number {
  if (scope === 'All') return Number(order.total || 0);
  const split = getOrderCategorySplit(order, products);
  if (scope === 'Dress') return split.dressAmount;
  if (scope === 'Skincare') return split.skincareAmount;
  return split.beautyAmount;
}

export function expenseMatchesCategoryScope(
  expense: Partial<ExpenseRecord>,
  scope: BusinessCategoryScope
): boolean {
  if (scope === 'All') return true;
  const cat = expense.businessCategory;
  if (!cat || cat === 'All') {
    const text = `${expense.category || ''} ${expense.note || ''} ${expense.paidTo || ''}`.toLowerCase();
    if (scope === 'Beauty Parlour') return /parlour|salon|beauty|makeup|bridal|facial/i.test(text);
    if (scope === 'Skincare') return /skincare|serum|cosmetic|creams/i.test(text);
    return !/parlour|salon|beauty/i.test(text);
  }
  return cat === scope;
}

export function bookingMatchesCategoryScope(
  _booking: Partial<BeautyBooking>,
  scope: BusinessCategoryScope
): boolean {
  return scope === 'All' || scope === 'Beauty Parlour';
}

export function normalizeDateOnly(value?: string): string {
  if (!value) return '';
  const trimmed = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) return trimmed.slice(0, 10);
  const parsed = new Date(trimmed);
  if (isNaN(parsed.getTime())) return '';
  return parsed.toISOString().slice(0, 10);
}

export function matchesDatePreset(
  dateStr: string | undefined,
  preset: DateFilterPreset,
  customFrom?: string,
  customTo?: string
): boolean {
  if (preset === 'all') return true;
  const norm = normalizeDateOnly(dateStr);
  if (!norm) return false;

  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayIso = toLocalDateIso(today);

  if (preset === 'today') {
    return norm === todayIso;
  }
  if (preset === 'yesterday') {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return norm === toLocalDateIso(y);
  }
  if (preset === '7d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 6);
    return norm >= toLocalDateIso(start) && norm <= todayIso;
  }
  if (preset === '30d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return norm >= toLocalDateIso(start) && norm <= todayIso;
  }
  if (preset === '365d') {
    const start = new Date(today);
    start.setDate(start.getDate() - 364);
    return norm >= toLocalDateIso(start) && norm <= todayIso;
  }
  if (preset === 'this_month') {
    return norm.slice(0, 7) === todayIso.slice(0, 7);
  }
  if (preset === 'last_month') {
    const prev = new Date(today.getFullYear(), today.getMonth() - 1, 1);
    return norm.slice(0, 7) === toLocalDateIso(prev).slice(0, 7);
  }
  if (preset === 'this_year') {
    return norm.slice(0, 4) === todayIso.slice(0, 4);
  }
  if (preset === 'custom') {
    if (customFrom && norm < customFrom) return false;
    if (customTo && norm > customTo) return false;
    return true;
  }
  return true;
}

function toLocalDateIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const escape = (val: string | number | boolean | null | undefined) => {
    const s = String(val ?? '');
    if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportRowsToExcel(
  filename: string,
  sheetName: string,
  headers: string[],
  rows: (string | number | boolean | null | undefined)[][]
): void {
  const data = [headers, ...rows.map((r) => r.map((v) => (v === null || v === undefined ? '' : v)))];
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || 'Report');
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}
