import { permissionService, type GranularPermission } from '../../src/services/permissions/permissionsService.ts';
import type {
  DuplicateProductReview,
  ProductAnalysisSettings,
  ProductAuditEntry,
  ProductLocationEntry,
  ProductLocationStockRecord,
  ProductLocationType,
  StockCountSession,
  StockReconciliationRecord,
} from '../../src/types.ts';

export const DEFAULT_PRODUCT_ANALYSIS_SETTINGS: ProductAnalysisSettings = {
  abcMetric: 'salesValue',
  abcCutoffs: { a: 80, b: 95 },
  defaultMinStock: 5,
  defaultMaxStock: 120,
  defaultReorderPoint: 10,
  defaultLeadTimeDays: 7,
  fastMovingUnitsPer30d: 12,
  slowMovingDays: 45,
  nonMovingDays: 90,
  expiryWarningDays: 60,
  alertRecipients: ['Founder', 'Super Admin', 'Admin', 'Inventory Manager'],
  perProductThresholds: {},
};

const ACTIVE_RESERVATION_STATUSES = new Set([
  'Pending',
  'Confirmed',
  'Processing',
  'Packed',
  'Ready to Ship',
]);

const NON_SALE_STATUSES = new Set([
  'Cancelled',
  'Cancelled Delivery',
  'Deleted',
  'Returned',
  'Fake',
  'Draft',
]);

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function normStr(v: any): string {
  return String(v ?? '').trim().toLowerCase();
}

function tokenizeName(v: string): string[] {
  return normStr(v)
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);
}

function jaccardSimilarity(a: string, b: string): number {
  const ta = new Set(tokenizeName(a));
  const tb = new Set(tokenizeName(b));
  if (ta.size === 0 || tb.size === 0) return 0;
  let inter = 0;
  for (const t of ta) {
    if (tb.has(t)) inter += 1;
  }
  const union = ta.size + tb.size - inter;
  return union > 0 ? inter / union : 0;
}

export function getEffectiveUserPermissions(db: any, user: any): string[] {
  if (!user) return [];
  const normalizedRole = permissionService.normalizeRole(user.role);
  const overrideRole = db.rolePermissionsOverrides?.[normalizedRole];
  const roleDef = permissionService.getRoleDefinition(normalizedRole);
  const rolePerms = Array.isArray(overrideRole) ? overrideRole : roleDef.granularPermissions || [];
  const staffMatch = Array.isArray(db.staff)
    ? db.staff.find(
        (s: any) =>
          String(s.id) === String(user.id) ||
          (s.email && user.email && normStr(s.email) === normStr(user.email)) ||
          (s.name && user.name && normStr(s.name) === normStr(user.name))
      )
    : null;
  const staffPerms = Array.isArray(staffMatch?.grantedPermissions) ? staffMatch.grantedPermissions : [];
  return Array.from(new Set([...(user.grantedPermissions || []), ...rolePerms, ...staffPerms]));
}

export function hasAnalysisPermission(db: any, user: any, perm: GranularPermission): boolean {
  if (!user) return false;
  if (user.role === 'Founder' || user.role === 'Super Admin' || user.role === 'Admin') return true;
  return permissionService.hasPermission(user.role, perm, getEffectiveUserPermissions(db, user));
}

export function inferProductType(p: any): 'Dress' | 'Skincare' | 'Other' {
  if (p?.productDivision === 'Skincare') return 'Skincare';
  if (p?.productDivision === 'Dress') return 'Dress';
  const hay = `${p?.category || ''} ${p?.mainDepartment || ''} ${p?.name || ''}`.toLowerCase();
  if (/skin|serum|cleanser|sunscreen|cream|moistur|toner|beauty|personal|makeup|lotion|wash/.test(hay)) {
    return 'Skincare';
  }
  if (/dress|saree|sharee|kurti|three-piece|anarkali|abaya|gown|lehenga|kamiz|clothing|unstitched|stitched/.test(hay)) {
    return 'Dress';
  }
  return 'Other';
}

export interface NormalizedLocationDef {
  id: string;
  name: string;
  locationType: ProductLocationType;
  warehouseKey?: string;
}

export function getAllNormalizedLocations(db: any): NormalizedLocationDef[] {
  const locs: NormalizedLocationDef[] = [];
  const seen = new Set<string>();

  const pushLoc = (loc: NormalizedLocationDef) => {
    const key = loc.id.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    locs.push(loc);
  };

  pushLoc({
    id: 'office',
    name: 'Central Office Warehouse',
    locationType: 'Warehouse',
    warehouseKey: 'office',
  });
  pushLoc({
    id: 'showroom',
    name: 'Flagship Showroom',
    locationType: 'Showroom',
    warehouseKey: 'showroom',
  });

  for (const w of Array.isArray(db.warehouses) ? db.warehouses : []) {
    const wId = String(w.id || w.code || w.name || '').trim();
    if (!wId) continue;
    const lowerName = normStr(w.name);
    if (wId === 'office' || wId === 'showroom') continue;
    if (lowerName.includes('central office')) continue;
    if (lowerName.includes('flagship showroom')) continue;
    const locType: ProductLocationType =
      w.type === 'Showroom' || lowerName.includes('showroom')
        ? 'Showroom'
        : lowerName.includes('dress')
        ? 'Dress'
        : lowerName.includes('skin')
        ? 'Skincare'
        : 'Warehouse';
    pushLoc({
      id: wId,
      name: String(w.name || wId),
      locationType: locType,
      warehouseKey: wId,
    });
  }

  for (const s of Array.isArray(db.stores) ? db.stores : []) {
    const sId = String(s.id || s.name || '').trim();
    if (!sId || seen.has(sId.toLowerCase())) continue;
    const lowerName = normStr(s.name);
    if (lowerName.includes('flagship showroom') && seen.has('showroom')) continue;
    pushLoc({
      id: sId,
      name: String(s.name || sId),
      locationType: lowerName.includes('showroom') || s.isPhysicalStore ? 'Showroom' : 'Branch',
      warehouseKey: sId,
    });
  }

  return locs;
}

export function resolveLocationMatch(db: any, rawLocation: string): NormalizedLocationDef {
  const clean = normStr(rawLocation);
  const locs = getAllNormalizedLocations(db);
  const direct = locs.find((l) => normStr(l.id) === clean || normStr(l.name) === clean);
  if (direct) return direct;
  if (clean.includes('showroom') || clean.includes('outlet')) {
    return locs.find((l) => l.id === 'showroom') || locs[1] || locs[0];
  }
  if (clean.includes('office') || clean.includes('central') || clean.includes('warehouse')) {
    return locs.find((l) => l.id === 'office') || locs[0];
  }
  return locs[0];
}

export function appendProductAudit(
  db: any,
  entry: Omit<ProductAuditEntry, 'id' | 'timestamp'>
): ProductAuditEntry {
  if (!Array.isArray(db.productAuditTrail)) db.productAuditTrail = [];
  const full: ProductAuditEntry = {
    id: uid('paud'),
    ...entry,
    timestamp: nowIso(),
  };
  db.productAuditTrail.unshift(full);
  if (db.productAuditTrail.length > 1000) {
    db.productAuditTrail = db.productAuditTrail.slice(0, 1000);
  }
  return full;
}

export function ensureCentralProductIntegrity(db: any): boolean {
  let mutated = false;
  if (!Array.isArray(db.productLocationStocks)) {
    db.productLocationStocks = [];
    mutated = true;
  }
  if (!Array.isArray(db.productLocationEntries)) {
    db.productLocationEntries = [];
    mutated = true;
  }
  if (!Array.isArray(db.duplicateProductReviews)) {
    db.duplicateProductReviews = [];
    mutated = true;
  }
  if (!Array.isArray(db.stockReconciliationRecords)) {
    db.stockReconciliationRecords = [];
    mutated = true;
  }
  if (!Array.isArray(db.stockCountSessions)) {
    db.stockCountSessions = [];
    mutated = true;
  }
  if (!Array.isArray(db.productAuditTrail)) {
    db.productAuditTrail = [];
    mutated = true;
  }
  if (!db.productAnalysisSettings || typeof db.productAnalysisSettings !== 'object') {
    db.productAnalysisSettings = {
      ...DEFAULT_PRODUCT_ANALYSIS_SETTINGS,
      abcCutoffs: { ...DEFAULT_PRODUCT_ANALYSIS_SETTINGS.abcCutoffs },
      perProductThresholds: {},
    };
    mutated = true;
  } else {
    if (!db.productAnalysisSettings.abcCutoffs) {
      db.productAnalysisSettings.abcCutoffs = { a: 80, b: 95 };
      mutated = true;
    }
    if (!db.productAnalysisSettings.perProductThresholds) {
      db.productAnalysisSettings.perProductThresholds = {};
      mutated = true;
    }
  }

  const locs = getAllNormalizedLocations(db);
  const now = nowIso();

  for (const prod of Array.isArray(db.products) ? db.products : []) {
    if (!prod || typeof prod !== 'object') continue;
    if (!prod.centralProductId) {
      prod.centralProductId = `ALV-CP-${prod.id}`;
      mutated = true;
    }
    if (!prod.productCode && prod.sku) {
      prod.productCode = prod.sku;
      mutated = true;
    }
    if (!prod.warehouseStocks || typeof prod.warehouseStocks !== 'object') {
      const total = Math.max(0, num(prod.stock, 0));
      prod.warehouseStocks = { office: total, showroom: 0 };
      mutated = true;
    }

    const ws = prod.warehouseStocks || { office: num(prod.stock, 0), showroom: 0 };
    for (const loc of locs) {
      const locStockVal = num(ws[loc.id], loc.id === 'office' ? num(ws.office, num(prod.stock, 0)) : 0);
      const hasExisting = (db.productLocationStocks as ProductLocationStockRecord[]).some(
        (r) => Number(r.productId) === Number(prod.id) && normStr(r.locationId) === normStr(loc.id) && !r.variantKey
      );
      if (!hasExisting && (loc.id === 'office' || loc.id === 'showroom' || locStockVal > 0)) {
        const minStock = Math.max(1, num(prod.lowStockThreshold, db.productAnalysisSettings.defaultMinStock || 5));
        const maxStock = Math.max(minStock + 10, num(prod.maxStockThreshold, db.productAnalysisSettings.defaultMaxStock || 120));
        const reorderPoint = Math.max(minStock, num(prod.reorderPoint, db.productAnalysisSettings.defaultReorderPoint || 10));
        const rec: ProductLocationStockRecord = {
          id: `pls-${prod.id}-${loc.id}`,
          centralProductId: prod.centralProductId,
          productId: Number(prod.id),
          locationId: loc.id,
          locationName: loc.name,
          locationType: loc.locationType,
          locationSku: prod.sku ? `${prod.sku}-${loc.id.slice(0, 3).toUpperCase()}` : undefined,
          openingStock: locStockVal,
          receivedStock: 0,
          soldStock: 0,
          reservedStock: 0,
          damagedStock: loc.id === 'office' ? num(prod.damagedStock, 0) : 0,
          returnedStock: 0,
          quarantinedStock: loc.id === 'office' ? num(prod.quarantineStock, 0) : 0,
          inTransitStock: 0,
          adjustedStock: 0,
          currentStock: locStockVal,
          availableStock: Math.max(
            0,
            locStockVal - (loc.id === 'office' ? num(prod.damagedStock, 0) + num(prod.quarantineStock, 0) : 0)
          ),
          minStock,
          maxStock,
          reorderPoint,
          batchNumber: prod.batchNumber,
          expiryDate: prod.expiryDate,
          lastUpdated: prod.updatedAt || prod.createdAt || now,
        };
        db.productLocationStocks.push(rec);
        mutated = true;
      }
    }
  }

  return mutated;
}

export function syncProductLocationStockFromProduct(
  db: any,
  prod: any,
  locationId = 'office',
  locationName?: string
): void {
  ensureCentralProductIntegrity(db);
  const locs = getAllNormalizedLocations(db);
  const loc = locs.find((l) => normStr(l.id) === normStr(locationId)) || {
    id: locationId,
    name: locationName || locationId,
    locationType: 'Warehouse' as ProductLocationType,
  };
  const ws = prod.warehouseStocks || { office: num(prod.stock, 0), showroom: 0 };
  const targetQty = Math.max(0, num(ws[loc.id], num(prod.stock, 0)));
  const idx = (db.productLocationStocks as ProductLocationStockRecord[]).findIndex(
    (r) => Number(r.productId) === Number(prod.id) && normStr(r.locationId) === normStr(loc.id) && !r.variantKey
  );
  const damaged = loc.id === 'office' ? num(prod.damagedStock, 0) : idx >= 0 ? db.productLocationStocks[idx].damagedStock : 0;
  const quarantined = loc.id === 'office' ? num(prod.quarantineStock, 0) : idx >= 0 ? db.productLocationStocks[idx].quarantinedStock : 0;

  if (idx >= 0) {
    const prev = db.productLocationStocks[idx];
    db.productLocationStocks[idx] = {
      ...prev,
      centralProductId: prod.centralProductId || prev.centralProductId,
      currentStock: targetQty,
      damagedStock: damaged,
      quarantinedStock: quarantined,
      availableStock: Math.max(0, targetQty - num(prev.reservedStock, 0) - damaged - quarantined),
      batchNumber: prod.batchNumber || prev.batchNumber,
      expiryDate: prod.expiryDate || prev.expiryDate,
      lastUpdated: nowIso(),
    };
  } else {
    db.productLocationStocks.push({
      id: `pls-${prod.id}-${loc.id}`,
      centralProductId: prod.centralProductId || `ALV-CP-${prod.id}`,
      productId: Number(prod.id),
      locationId: loc.id,
      locationName: loc.name,
      locationType: loc.locationType,
      locationSku: prod.sku ? `${prod.sku}-${loc.id.slice(0, 3).toUpperCase()}` : undefined,
      openingStock: targetQty,
      receivedStock: 0,
      soldStock: 0,
      reservedStock: 0,
      damagedStock: damaged,
      returnedStock: 0,
      quarantinedStock: quarantined,
      inTransitStock: 0,
      adjustedStock: 0,
      currentStock: targetQty,
      availableStock: Math.max(0, targetQty - damaged - quarantined),
      minStock: num(prod.lowStockThreshold, 5),
      maxStock: num(prod.maxStockThreshold, 120),
      reorderPoint: num(prod.reorderPoint, 10),
      batchNumber: prod.batchNumber,
      expiryDate: prod.expiryDate,
      lastUpdated: nowIso(),
    });
  }
}

export function detectDuplicates(db: any): DuplicateProductReview[] {
  const products = (Array.isArray(db.products) ? db.products : []).filter((p: any) => !p.archivedAsMerged);
  const existingReviews: DuplicateProductReview[] = Array.isArray(db.duplicateProductReviews)
    ? db.duplicateProductReviews
    : [];

  const reviewLookup = new Map<string, DuplicateProductReview>();
  for (const r of existingReviews) {
    const a = Math.min(Number(r.primaryProductId), Number(r.candidateProductId));
    const b = Math.max(Number(r.primaryProductId), Number(r.candidateProductId));
    reviewLookup.set(`${a}::${b}`, r);
  }

  const results: DuplicateProductReview[] = [];
  for (let i = 0; i < products.length; i++) {
    const p1 = products[i];
    for (let j = i + 1; j < products.length; j++) {
      const p2 = products[j];
      const minId = Math.min(Number(p1.id), Number(p2.id));
      const maxId = Math.max(Number(p1.id), Number(p2.id));
      const pairKey = `${minId}::${maxId}`;
      const existing = reviewLookup.get(pairKey);

      if (existing && (existing.status === 'Ignored' || existing.status === 'Merged' || existing.status === 'Linked')) {
        results.push(existing);
        continue;
      }

      const reasons: string[] = [];
      let isExact = false;
      let score = 0;

      if (p1.sku && p2.sku && normStr(p1.sku) === normStr(p2.sku)) {
        isExact = true;
        score += 100;
        reasons.push(`Matching SKU (${p1.sku})`);
      }
      if (p1.barcode && p2.barcode && normStr(p1.barcode) === normStr(p2.barcode)) {
        isExact = true;
        score += 100;
        reasons.push(`Matching Barcode (${p1.barcode})`);
      }
      if (
        p1.centralProductId &&
        p2.centralProductId &&
        p1.centralProductId === p2.centralProductId &&
        Number(p1.id) !== Number(p2.id)
      ) {
        // Shared centralProductId explicitly means intentionally linked multi-product entries unless same SKU
        continue;
      }

      const sim = jaccardSimilarity(p1.name || '', p2.name || '');
      if (normStr(p1.name) === normStr(p2.name)) {
        score += 80;
        reasons.push('Identical product name');
      } else if (sim >= 0.72) {
        score += Math.round(sim * 60);
        reasons.push(`Similar product name (${Math.round(sim * 100)}% token match)`);
      }

      if (p1.brand && p2.brand && normStr(p1.brand) === normStr(p2.brand) && sim >= 0.5) {
        score += 20;
        reasons.push(`Same brand (${p1.brand})`);
      }
      if (p1.image && p2.image && p1.image === p2.image && sim >= 0.4) {
        score += 25;
        reasons.push('Same primary image');
      }
      if (p1.productCode && p2.productCode && normStr(p1.productCode) === normStr(p2.productCode)) {
        isExact = true;
        score += 90;
        reasons.push(`Matching Product Code (${p1.productCode})`);
      }

      if (isExact || score >= 60) {
        results.push(
          existing || {
            id: `dup-${minId}-${maxId}`,
            matchType: isExact ? 'Exact' : 'Possible',
            confidenceScore: Math.min(100, score),
            matchReasons: reasons,
            primaryProductId: Number(p1.id),
            candidateProductId: Number(p2.id),
            status: 'Pending',
            createdAt: nowIso(),
          }
        );
      }
    }
  }

  // Also check unlinked location entries
  for (const entry of (Array.isArray(db.productLocationEntries) ? db.productLocationEntries : []) as ProductLocationEntry[]) {
    if (entry.status === 'Unlinked') {
      results.push({
        id: `unlinked-${entry.id}`,
        matchType: 'Unlinked',
        confidenceScore: 75,
        matchReasons: [`Unlinked location entry at ${entry.locationName}`],
        primaryProductId: Number(entry.productId),
        candidateProductId: Number(entry.productId),
        candidateLocationId: entry.locationId,
        status: 'Pending',
        createdAt: entry.createdAt,
      });
    }
  }

  return results;
}

export interface ProductAnalysisFilterParams {
  productType?: string; // 'All' | 'Dress' | 'Skincare' | 'Other'
  locationId?: string;
  category?: string;
  brand?: string;
  healthStatus?: string;
  datePreset?: string; // 'today' | 'yesterday' | '7d' | '30d' | 'this_month' | 'last_month' | 'custom' | 'all'
  startDate?: string;
  endDate?: string;
  q?: string;
  abcMetric?: 'salesValue' | 'costValue' | 'profit' | 'units';
  abcA?: number;
  abcB?: number;
}

function resolveDateRange(filters: ProductAnalysisFilterParams): { startMs: number; endMs: number; label: string } {
  const now = new Date();
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).getTime();

  const preset = filters.datePreset || '30d';
  if (preset === 'today') {
    return { startMs: startOfToday, endMs: endOfToday, label: 'Today' };
  }
  if (preset === 'yesterday') {
    const yStart = startOfToday - 86400000;
    const yEnd = startOfToday - 1;
    return { startMs: yStart, endMs: yEnd, label: 'Yesterday' };
  }
  if (preset === '7d') {
    return { startMs: endOfToday - 7 * 86400000, endMs: endOfToday, label: 'Last 7 Days' };
  }
  if (preset === '30d') {
    return { startMs: endOfToday - 30 * 86400000, endMs: endOfToday, label: 'Last 30 Days' };
  }
  if (preset === 'this_month') {
    const mStart = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return { startMs: mStart, endMs: endOfToday, label: 'This Month' };
  }
  if (preset === 'last_month') {
    const lmStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999).getTime();
    return { startMs: lmStart, endMs: lmEnd, label: 'Last Month' };
  }
  if (preset === 'custom' && (filters.startDate || filters.endDate)) {
    const s = filters.startDate ? new Date(`${filters.startDate}T00:00:00`).getTime() : 0;
    const e = filters.endDate ? new Date(`${filters.endDate}T23:59:59`).getTime() : endOfToday;
    return {
      startMs: Number.isFinite(s) ? s : 0,
      endMs: Number.isFinite(e) ? e : endOfToday,
      label: `${filters.startDate || '...'} → ${filters.endDate || '...'}`,
    };
  }
  return { startMs: 0, endMs: endOfToday, label: 'All Time' };
}

export function buildProductAnalysisSnapshot(
  db: any,
  user: any,
  filters: ProductAnalysisFilterParams = {}
) {
  ensureCentralProductIntegrity(db);
  const canViewCost = hasAnalysisPermission(db, user, 'all_product_analysis.view_cost');
  const canViewProfit = hasAnalysisPermission(db, user, 'all_product_analysis.view_profit');
  const canExport = hasAnalysisPermission(db, user, 'all_product_analysis.export');
  const canViewAudit = hasAnalysisPermission(db, user, 'all_product_analysis.view_audit');

  const settings: ProductAnalysisSettings = db.productAnalysisSettings || DEFAULT_PRODUCT_ANALYSIS_SETTINGS;
  const abcMetric = filters.abcMetric || settings.abcMetric || 'salesValue';
  const abcCutoffs = {
    a: Math.min(95, Math.max(40, num(filters.abcA, settings.abcCutoffs?.a || 80))),
    b: Math.min(99, Math.max(50, num(filters.abcB, settings.abcCutoffs?.b || 95))),
  };
  if (abcCutoffs.b <= abcCutoffs.a) abcCutoffs.b = Math.min(99, abcCutoffs.a + 10);

  const dateWindow = resolveDateRange(filters);
  const locations = getAllNormalizedLocations(db);
  const rawProducts: any[] = (Array.isArray(db.products) ? db.products : []).filter((p: any) => !p.archivedAsMerged);
  const orders: any[] = (Array.isArray(db.orders) ? db.orders : []).filter((o: any) => !o.deletedAt);
  const stockMovements: any[] = Array.isArray(db.stockMovements) ? db.stockMovements : [];
  const stockTransfers: any[] = Array.isArray(db.stockTransfers) ? db.stockTransfers : [];
  const purchases: any[] = Array.isArray(db.purchases) ? db.purchases : [];
  const returnsList: any[] = Array.isArray(db.returns) ? db.returns : [];
  const exchangesList: any[] = Array.isArray(db.exchanges) ? db.exchanges : [];
  const inspectionsList: any[] = Array.isArray(db.inspections) ? db.inspections : [];
  const returnInvHistory: any[] = Array.isArray(db.returnInventoryHistory) ? db.returnInventoryHistory : [];

  // Map in-transit per (productId, locationId)
  const inTransitByProdLoc = new Map<string, number>();
  const inTransitByProd = new Map<number, number>();
  for (const tr of stockTransfers) {
    const st = String(tr.status || '');
    if (st === 'Pending' || st === 'In Transit' || st === 'Dispatched') {
      const toLoc = resolveLocationMatch(db, tr.toLocation || 'showroom');
      for (const it of Array.isArray(tr.items) ? tr.items : []) {
        const pid = Number(it.productId || 0);
        const qty = Math.max(0, num(it.qty, 0));
        if (!pid || !qty) continue;
        inTransitByProd.set(pid, (inTransitByProd.get(pid) || 0) + qty);
        const k = `${pid}::${toLoc.id}`;
        inTransitByProdLoc.set(k, (inTransitByProdLoc.get(k) || 0) + qty);
      }
    }
  }

  // Map active reservations & pending PO qty & sales history
  const reservedByProd = new Map<number, number>();
  const reservedByProdLoc = new Map<string, number>();
  const pendingPoQtyByProd = new Map<number, number>();

  for (const po of purchases) {
    const poSt = String(po.status || '');
    if (poSt === 'Pending' || poSt === 'Ordered' || poSt === 'Partially Received') {
      for (const it of Array.isArray(po.items) ? po.items : []) {
        const pid = Number(it.productId || 0);
        if (!pid) continue;
        const ordered = num(it.qty || it.quantity, 0);
        const received = num(it.receivedQty, 0);
        const remaining = Math.max(0, ordered - received);
        pendingPoQtyByProd.set(pid, (pendingPoQtyByProd.get(pid) || 0) + remaining);
      }
    }
  }

  const salesAggByProd = new Map<
    number,
    {
      unitsSoldWindow: number;
      unitsSold30d: number;
      unitsSold90d: number;
      grossRevenueWindow: number;
      discountImpactWindow: number;
      netSalesWindow: number;
      orderLineDates: number[];
      channelBreakdown: Record<string, { units: number; revenue: number }>;
      locationSales: Record<string, { units: number; revenue: number }>;
      lastSoldAt: number;
    }
  >();

  const nowMs = Date.now();
  const ms30dAgo = nowMs - 30 * 86400000;
  const ms90dAgo = nowMs - 90 * 86400000;

  for (const o of orders) {
    const status = String(o.status || 'Pending');
    if (NON_SALE_STATUSES.has(status)) continue;

    const orderLocId =
      o.source === 'Showroom POS' || o.source === 'POS' ? 'showroom' : o.storeId || 'office';

    const orderDateStr = o.createdAt || o.date;
    const orderMs = orderDateStr ? new Date(orderDateStr).getTime() : 0;
    const isReserved = ACTIVE_RESERVATION_STATUSES.has(status);
    const isFinalizedSale = !isReserved || status === 'Delivered' || o.source === 'Showroom POS';

    const orderSubtotal = Math.max(0, num(o.subtotal, 0));
    const orderDiscount = Math.max(0, num(o.discount, 0));

    for (const item of Array.isArray(o.items) ? o.items : []) {
      const pid = Number(item.productId || 0);
      if (!pid) continue;
      const qty = Math.max(1, num(item.qty, 1));
      const lineGross = Math.max(0, num(item.price, 0) * qty);
      const lineDiscount =
        orderSubtotal > 0 ? (lineGross / orderSubtotal) * orderDiscount : 0;
      const lineNet = Math.max(0, lineGross - lineDiscount);

      if (isReserved && o.source !== 'Showroom POS') {
        reservedByProd.set(pid, (reservedByProd.get(pid) || 0) + qty);
        const lk = `${pid}::${orderLocId}`;
        reservedByProdLoc.set(lk, (reservedByProdLoc.get(lk) || 0) + qty);
      }

      if (isFinalizedSale || status === 'Confirmed' || status === 'Delivered' || status === 'Shipped') {
        let agg = salesAggByProd.get(pid);
        if (!agg) {
          agg = {
            unitsSoldWindow: 0,
            unitsSold30d: 0,
            unitsSold90d: 0,
            grossRevenueWindow: 0,
            discountImpactWindow: 0,
            netSalesWindow: 0,
            orderLineDates: [],
            channelBreakdown: {},
            locationSales: {},
            lastSoldAt: 0,
          };
          salesAggByProd.set(pid, agg);
        }
        if (orderMs > agg.lastSoldAt) agg.lastSoldAt = orderMs;
        if (orderMs >= ms30dAgo) agg.unitsSold30d += qty;
        if (orderMs >= ms90dAgo) agg.unitsSold90d += qty;
        if (orderMs > 0) agg.orderLineDates.push(orderMs);

        if (orderMs >= dateWindow.startMs && orderMs <= dateWindow.endMs) {
          agg.unitsSoldWindow += qty;
          agg.grossRevenueWindow += lineGross;
          agg.discountImpactWindow += lineDiscount;
          agg.netSalesWindow += lineNet;

          const ch = String(o.source || 'Manual');
          if (!agg.channelBreakdown[ch]) agg.channelBreakdown[ch] = { units: 0, revenue: 0 };
          agg.channelBreakdown[ch].units += qty;
          agg.channelBreakdown[ch].revenue += lineNet;

          if (!agg.locationSales[orderLocId]) agg.locationSales[orderLocId] = { units: 0, revenue: 0 };
          agg.locationSales[orderLocId].units += qty;
          agg.locationSales[orderLocId].revenue += lineNet;
        }
      }
    }
  }

  // Latest receiving date per product from real stockMovements or purchases
  const latestReceiveByProd = new Map<number, { dateMs: number; source: string }>();
  for (const mv of stockMovements) {
    const pid = Number(mv.productId || 0);
    if (!pid) continue;
    const t = String(mv.type || '').toLowerCase();
    if (t.includes('purchase') || t.includes('receive') || t.includes('grn') || t.includes('opening')) {
      const ms = mv.date ? new Date(mv.date).getTime() : 0;
      const prev = latestReceiveByProd.get(pid);
      if (ms > 0 && (!prev || ms > prev.dateMs)) {
        latestReceiveByProd.set(pid, { dateMs: ms, source: mv.type || 'Receiving' });
      }
    }
  }

  // Return & exchange aggregation per product
  const returnAggByProd = new Map<
    number,
    { returnQty: number; damagedReturnQty: number; refundAmount: number; exchangeQty: number; exchangeCost: number; reasons: Record<string, number> }
  >();
  const ensureRetAgg = (pid: number) => {
    let a = returnAggByProd.get(pid);
    if (!a) {
      a = { returnQty: 0, damagedReturnQty: 0, refundAmount: 0, exchangeQty: 0, exchangeCost: 0, reasons: {} };
      returnAggByProd.set(pid, a);
    }
    return a;
  };
  for (const r of returnsList) {
    const items = Array.isArray(r.items) && r.items.length > 0 ? r.items : [{ productId: r.productId, productName: r.productName, returnQty: r.quantity || 1, condition: r.productCondition, refundSubtotal: r.refundAmount }];
    for (const it of items) {
      const pid = Number(it.productId || 0) || Number(rawProducts.find((p) => normStr(p.name) === normStr(it.productName))?.id || 0);
      if (!pid) continue;
      const a = ensureRetAgg(pid);
      const q = Math.max(1, num(it.returnQty, 1));
      a.returnQty += q;
      if (String(it.condition || '').toLowerCase().includes('damag')) a.damagedReturnQty += q;
      a.refundAmount += num(it.refundSubtotal, 0);
      const reason = String(r.reason || 'Customer Return').trim() || 'Customer Return';
      a.reasons[reason] = (a.reasons[reason] || 0) + q;
    }
  }
  for (const ex of exchangesList) {
    const origItems = Array.isArray(ex.originalItems) ? ex.originalItems : [];
    for (const it of origItems) {
      const pid = Number(it.productId || 0) || Number(rawProducts.find((p) => normStr(p.name) === normStr(it.name))?.id || 0);
      if (!pid) continue;
      const a = ensureRetAgg(pid);
      const q = Math.max(1, num(it.qty, 1));
      a.exchangeQty += q;
      a.exchangeCost += Math.abs(num(ex.differenceAmount, 0));
      const reason = String(ex.reason || 'Exchange').trim() || 'Exchange';
      a.reasons[reason] = (a.reasons[reason] || 0) + q;
    }
  }

  // Group Central Products cleanly so multi-location products are NEVER double counted as multiple unique products
  const allDuplicates = detectDuplicates(db);
  const dupProductIds = new Set<number>();
  for (const d of allDuplicates) {
    if (d.status === 'Pending' && d.matchType !== 'Unlinked') {
      dupProductIds.add(d.primaryProductId);
      dupProductIds.add(d.candidateProductId);
    }
  }

  // Enriched per-product analysis records
  const qNorm = normStr(filters.q);
  const typeFilter = filters.productType && filters.productType !== 'All' ? filters.productType : null;
  const catFilter = filters.category && filters.category !== 'All' ? filters.category : null;
  const brandFilter = filters.brand && filters.brand !== 'All' ? filters.brand : null;
  const locFilter = filters.locationId && filters.locationId !== 'All' ? filters.locationId : null;
  const healthFilter = filters.healthStatus && filters.healthStatus !== 'All' ? filters.healthStatus : null;

  const locationEntries: ProductLocationEntry[] = Array.isArray(db.productLocationEntries) ? db.productLocationEntries : [];
  const locationStocksAll: ProductLocationStockRecord[] = Array.isArray(db.productLocationStocks) ? db.productLocationStocks : [];

  const productRows: any[] = [];
  const centralGroups = new Map<string, any[]>();

  for (const p of rawProducts) {
    const pType = inferProductType(p);
    if (typeFilter && pType !== typeFilter) continue;
    if (catFilter && p.category !== catFilter) continue;
    if (brandFilter && (p.brand || 'Unbranded') !== brandFilter) continue;

    if (qNorm) {
      const hay = `${p.name || ''} ${p.sku || ''} ${p.centralProductId || ''} ${p.productCode || ''} ${p.barcode || ''} ${p.brand || ''} ${p.category || ''}`.toLowerCase();
      if (!hay.includes(qNorm)) continue;
    }

    const prodLocStocks = locationStocksAll
      .filter((ls) => Number(ls.productId) === Number(p.id))
      .map((ls) => {
        const threshKey = `${p.id}::${ls.locationId}`;
        const override = settings.perProductThresholds?.[threshKey];
        const minStock = override ? override.minStock : num(ls.minStock, num(p.lowStockThreshold, settings.defaultMinStock));
        const maxStock = override ? override.maxStock : num(ls.maxStock, num(p.maxStockThreshold, settings.defaultMaxStock));
        const reorderPoint = override ? override.reorderPoint : num(ls.reorderPoint, num(p.reorderPoint, settings.defaultReorderPoint));
        const leadTimeDays = override ? override.leadTimeDays : num(p.supplierLeadTimeDays, settings.defaultLeadTimeDays);

        const reserved = num(reservedByProdLoc.get(`${p.id}::${ls.locationId}`), 0);
        const inTransit = num(inTransitByProdLoc.get(`${p.id}::${ls.locationId}`), 0);
        const onHand = num(ls.currentStock, 0);
        const damaged = num(ls.damagedStock, 0);
        const quarantined = num(ls.quarantinedStock, 0);
        const available = Math.max(0, onHand - reserved - damaged - quarantined);

        return {
          ...ls,
          currentStock: onHand,
          reservedStock: reserved,
          inTransitStock: inTransit,
          availableStock: available,
          minStock,
          maxStock,
          reorderPoint,
          leadTimeDays,
        };
      });

    // If location filter applied, restrict location stock visibility while preserving central metadata
    const activeLocStocks = locFilter
      ? prodLocStocks.filter((ls) => normStr(ls.locationId) === normStr(locFilter) || normStr(ls.locationName) === normStr(locFilter))
      : prodLocStocks;

    if (locFilter && activeLocStocks.length === 0 && !locationEntries.some((le) => Number(le.productId) === Number(p.id) && normStr(le.locationId) === normStr(locFilter))) {
      continue;
    }

    const totalOnHand = activeLocStocks.reduce((s, r) => s + r.currentStock, 0);
    const totalReserved = activeLocStocks.reduce((s, r) => s + r.reservedStock, 0);
    const totalDamaged = activeLocStocks.reduce((s, r) => s + r.damagedStock, 0);
    const totalQuarantined = activeLocStocks.reduce((s, r) => s + r.quarantinedStock, 0);
    const totalInTransit = activeLocStocks.reduce((s, r) => s + r.inTransitStock, 0);
    const totalAvailable = Math.max(0, totalOnHand - totalReserved - totalDamaged - totalQuarantined);
    const totalMin = activeLocStocks.reduce((s, r) => Math.max(s, r.minStock), num(p.lowStockThreshold, settings.defaultMinStock));
    const totalMax = activeLocStocks.reduce((s, r) => Math.max(s, r.maxStock), num(p.maxStockThreshold, settings.defaultMaxStock));
    const reorderPt = activeLocStocks.reduce((s, r) => Math.max(s, r.reorderPoint), num(p.reorderPoint, settings.defaultReorderPoint));
    const leadTimeDays = num(p.supplierLeadTimeDays, settings.defaultLeadTimeDays);

    // Check mismatch between Product.stock and sum of location stocks (when no location filter)
    const fullSumOnHand = prodLocStocks.reduce((s, r) => s + r.currentStock, 0);
    const hasStockMismatch = Math.abs(num(p.stock, 0) - fullSumOnHand) > 0;
    const hasNegativeStock = num(p.stock, 0) < 0 || prodLocStocks.some((r) => r.currentStock < 0);

    // Sales + Return + Cost + Profit
    const salesAgg = salesAggByProd.get(Number(p.id)) || {
      unitsSoldWindow: 0,
      unitsSold30d: 0,
      unitsSold90d: 0,
      grossRevenueWindow: 0,
      discountImpactWindow: 0,
      netSalesWindow: 0,
      orderLineDates: [],
      channelBreakdown: {},
      locationSales: {},
      lastSoldAt: 0,
    };
    const retAgg = returnAggByProd.get(Number(p.id)) || {
      returnQty: 0,
      damagedReturnQty: 0,
      refundAmount: 0,
      exchangeQty: 0,
      exchangeCost: 0,
      reasons: {},
    };

    const sellingUnitPrice = num(p.offer, 0) > 0 && num(p.offer, 0) < num(p.price, 0) ? num(p.offer, 0) : num(p.price, 0);
    const rawCost = p.costPrice !== undefined && p.costPrice !== null && Number(p.costPrice) > 0
      ? Number(p.costPrice)
      : p.buyingPrice !== undefined && p.buyingPrice !== null && Number(p.buyingPrice) > 0
      ? Number(p.buyingPrice)
      : null;

    const currentCostValue = rawCost !== null ? totalOnHand * rawCost : null;
    const potentialSalesValue = totalAvailable * sellingUnitPrice;
    const damagedValue = rawCost !== null ? totalDamaged * rawCost : null;

    const netSalesAfterReturns = Math.max(0, salesAgg.netSalesWindow - retAgg.refundAmount);
    const cogsWindow = rawCost !== null ? salesAgg.unitsSoldWindow * rawCost : null;
    const grossProfitWindow = cogsWindow !== null ? netSalesAfterReturns - cogsWindow : null;
    const grossMarginPct =
      grossProfitWindow !== null && netSalesAfterReturns > 0
        ? Number(((grossProfitWindow / netSalesAfterReturns) * 100).toFixed(1))
        : null;

    // Product Aging (never invent fake date; use GRN/Receive first, then createdAt fallback tagged clearly)
    const recvInfo = latestReceiveByProd.get(Number(p.id));
    const dateRefMs = recvInfo?.dateMs || (p.createdAt ? new Date(p.createdAt).getTime() : 0);
    const agingDays = dateRefMs > 0 ? Math.max(0, Math.floor((nowMs - dateRefMs) / 86400000)) : 0;
    const agingBucket =
      agingDays <= 30
        ? '0-30'
        : agingDays <= 60
        ? '31-60'
        : agingDays <= 90
        ? '61-90'
        : agingDays <= 180
        ? '91-180'
        : '180+';

    // Expiry check for skincare batches
    let expiryDaysRemaining: number | null = null;
    if (p.expiryDate) {
      const expMs = new Date(p.expiryDate).getTime();
      if (Number.isFinite(expMs)) {
        expiryDaysRemaining = Math.ceil((expMs - nowMs) / 86400000);
      }
    }

    // Demand Forecasting (data sufficiency checked explicitly!)
    const distinctOrderDays = new Set(salesAgg.orderLineDates.map((d) => new Date(d).toISOString().slice(0, 10))).size;
    const hasEnoughData = salesAgg.orderLineDates.length >= 3 || salesAgg.unitsSold90d >= 5 || distinctOrderDays >= 3;
    const avgDailySales30d = Number((salesAgg.unitsSold30d / 30).toFixed(2));
    const avgDailySales90d = Number((salesAgg.unitsSold90d / 90).toFixed(2));
    const blendedDailyRate = avgDailySales30d > 0 ? avgDailySales30d : avgDailySales90d;

    const pendingPoQty = num(pendingPoQtyByProd.get(Number(p.id)), 0);
    const estDaysToStockout =
      blendedDailyRate > 0 ? Math.max(0, Math.round(totalAvailable / blendedDailyRate)) : null;

    const needsReorder = totalAvailable + pendingPoQty <= reorderPt;
    const suggestedReorderQty = needsReorder
      ? Math.max(0, Math.ceil(totalMax - (totalAvailable + pendingPoQty)))
      : 0;

    // Velocity & Health Flags
    const daysSinceLastSale = salesAgg.lastSoldAt > 0 ? Math.floor((nowMs - salesAgg.lastSoldAt) / 86400000) : agingDays;
    const isFastMoving = salesAgg.unitsSold30d >= (settings.fastMovingUnitsPer30d || 12);
    const isNonMoving = salesAgg.unitsSold90d === 0 && agingDays >= (settings.nonMovingDays || 90);
    const isSlowMoving = !isFastMoving && !isNonMoving && (daysSinceLastSale >= (settings.slowMovingDays || 45) && totalAvailable > 0);
    const isOverstock = totalOnHand > totalMax;
    const isOutOfStock = totalAvailable <= 0;
    const isLowStock = totalAvailable > 0 && totalAvailable <= totalMin;
    const isExpiringSoon = expiryDaysRemaining !== null && expiryDaysRemaining <= (settings.expiryWarningDays || 60);

    const healthFlags: string[] = [];
    if (isOutOfStock) healthFlags.push('Out of Stock');
    else if (isLowStock) healthFlags.push('Low Stock');
    if (isOverstock) healthFlags.push('Overstock');
    if (isFastMoving) healthFlags.push('Fast Moving');
    else if (isNonMoving) healthFlags.push('Non-Moving');
    else if (isSlowMoving) healthFlags.push('Slow Moving');
    if (totalDamaged > 0) healthFlags.push('Damaged');
    if (retAgg.returnQty > 0) healthFlags.push('Returned');
    if (hasNegativeStock) healthFlags.push('Negative Stock');
    if (hasStockMismatch) healthFlags.push('Stock Mismatch');
    if (isExpiringSoon) healthFlags.push('Expiring Soon');
    if (totalInTransit > 0) healthFlags.push('In-Transit');
    if (dupProductIds.has(Number(p.id))) healthFlags.push('Possible Duplicate');
    const activeLocCount = prodLocStocks.filter((ls) => ls.currentStock > 0 || ls.inTransitStock > 0).length;
    if (activeLocCount > 1) healthFlags.push('Same Product');

    if (healthFilter && !healthFlags.includes(healthFilter)) continue;

    const variantCount =
      Array.isArray(p.sizes) && p.sizes.length > 0
        ? p.sizes.length
        : Array.isArray(p.colorVariants) && p.colorVariants.length > 0
        ? p.colorVariants.length
        : 1;

    const row: any = {
      productId: Number(p.id),
      centralProductId: p.centralProductId || `ALV-CP-${p.id}`,
      name: p.name,
      sku: p.sku || '',
      barcode: p.barcode || p.sku || '',
      qrCode: p.qrCode || p.centralProductId || p.sku || '',
      productCode: p.productCode || p.sku || '',
      category: p.category || 'Uncategorized',
      brand: p.brand || 'ALVINA',
      productType: pType,
      status: p.status || 'Active',
      image: p.image || '',
      supplier: p.supplier || 'N/A',
      batchNumber: p.batchNumber || null,
      expiryDate: p.expiryDate || null,
      expiryDaysRemaining,
      variantCount,
      sizes: p.sizes || [],
      colorVariants: p.colorVariants || [],
      sellingPrice: sellingUnitPrice,
      regularPrice: num(p.price, 0),
      offerPrice: num(p.offer, 0),
      totalOnHand,
      totalAvailable,
      totalReserved,
      totalDamaged,
      totalQuarantined,
      totalInTransit,
      minStock: totalMin,
      maxStock: totalMax,
      reorderPoint: reorderPt,
      leadTimeDays,
      pendingPoQty,
      needsReorder,
      suggestedReorderQty,
      estDaysToStockout,
      locationBreakdown: activeLocStocks,
      activeLocationCount: activeLocCount,
      isSameProductMultiLocation: activeLocCount > 1,
      hasPossibleDuplicate: dupProductIds.has(Number(p.id)),
      hasStockMismatch,
      hasNegativeStock,
      healthFlags,
      agingDays,
      agingBucket,
      agingDateSource: recvInfo ? recvInfo.source : 'Created Date Fallback',
      unitsSoldWindow: salesAgg.unitsSoldWindow,
      unitsSold30d: salesAgg.unitsSold30d,
      unitsSold90d: salesAgg.unitsSold90d,
      grossRevenueWindow: Math.round(salesAgg.grossRevenueWindow),
      discountImpactWindow: Math.round(salesAgg.discountImpactWindow),
      netSalesWindow: Math.round(netSalesAfterReturns),
      channelBreakdown: salesAgg.channelBreakdown,
      locationSales: salesAgg.locationSales,
      returnQty: retAgg.returnQty,
      damagedReturnQty: retAgg.damagedReturnQty,
      refundAmount: Math.round(retAgg.refundAmount),
      exchangeQty: retAgg.exchangeQty,
      exchangeCost: Math.round(retAgg.exchangeCost),
      returnRatePct:
        salesAgg.unitsSoldWindow + retAgg.returnQty > 0
          ? Number(((retAgg.returnQty / (salesAgg.unitsSoldWindow + retAgg.returnQty)) * 100).toFixed(1))
          : 0,
      returnReasons: retAgg.reasons,
      forecast: hasEnoughData
        ? {
            dataSufficiency: 'Sufficient',
            confidence: salesAgg.orderLineDates.length >= 10 ? 'High' : 'Moderate',
            avgDailyVelocity: blendedDailyRate,
            estDemand7d: Math.round(blendedDailyRate * 7),
            estDemand30d: Math.round(blendedDailyRate * 30),
            stockoutRisk:
              estDaysToStockout !== null && estDaysToStockout <= leadTimeDays
                ? 'High'
                : estDaysToStockout !== null && estDaysToStockout <= leadTimeDays * 2
                ? 'Medium'
                : 'Low',
          }
        : {
            dataSufficiency: 'Insufficient Data',
            confidence: 'None',
            avgDailyVelocity: null,
            estDemand7d: null,
            estDemand30d: null,
            stockoutRisk: 'Insufficient Data',
          },
      potentialSalesValue: Math.round(potentialSalesValue),
      costConfigured: rawCost !== null,
    };

    if (canViewCost) {
      row.costPrice = rawCost;
      row.currentCostValue = currentCostValue !== null ? Math.round(currentCostValue) : null;
      row.damagedValue = damagedValue !== null ? Math.round(damagedValue) : null;
      row.cogsWindow = cogsWindow !== null ? Math.round(cogsWindow) : null;
    }
    if (canViewProfit) {
      row.grossProfitWindow = grossProfitWindow !== null ? Math.round(grossProfitWindow) : null;
      row.grossMarginPct = grossMarginPct;
    }

    productRows.push(row);

    const cKey = row.centralProductId;
    if (!centralGroups.has(cKey)) centralGroups.set(cKey, []);
    centralGroups.get(cKey)!.push(row);
  }

  // ABC Classification (always computed transparently with configurable metric & cutoffs)
  const abcSortable = [...productRows].map((r) => {
    let metricVal = 0;
    if (abcMetric === 'units') metricVal = r.unitsSoldWindow;
    else if (abcMetric === 'costValue' && canViewCost) metricVal = r.currentCostValue || 0;
    else if (abcMetric === 'profit' && canViewProfit) metricVal = Math.max(0, r.grossProfitWindow || 0);
    else metricVal = r.netSalesWindow;
    return { productId: r.productId, metricVal };
  });
  abcSortable.sort((a, b) => b.metricVal - a.metricVal);
  const totalAbcMetric = abcSortable.reduce((s, x) => s + Math.max(0, x.metricVal), 0);
  let cumulative = 0;
  const abcMap = new Map<number, { abcClass: 'A' | 'B' | 'C'; sharePct: number; cumulativePct: number }>();
  for (const item of abcSortable) {
    const sharePct = totalAbcMetric > 0 ? (Math.max(0, item.metricVal) / totalAbcMetric) * 100 : 0;
    cumulative += sharePct;
    const abcClass: 'A' | 'B' | 'C' =
      totalAbcMetric <= 0
        ? 'C'
        : cumulative <= abcCutoffs.a
        ? 'A'
        : cumulative <= abcCutoffs.b
        ? 'B'
        : 'C';
    abcMap.set(item.productId, {
      abcClass,
      sharePct: Number(sharePct.toFixed(1)),
      cumulativePct: Number(Math.min(100, cumulative).toFixed(1)),
    });
  }
  for (const r of productRows) {
    const abc = abcMap.get(r.productId) || { abcClass: 'C', sharePct: 0, cumulativePct: 100 };
    r.abcClass = abc.abcClass;
    r.abcSharePct = abc.sharePct;
    r.abcCumulativePct = abc.cumulativePct;
  }

  // Unique central products summary (never double counting!)
  const uniqueCentralCount = centralGroups.size;
  const totalVariantsCount = productRows.reduce((s, r) => s + r.variantCount, 0);
  const totalSkuCount = new Set(productRows.map((r) => r.sku).filter(Boolean)).size;
  const multiLocationCount = productRows.filter((r) => r.isSameProductMultiLocation).length;

  const overviewStats = {
    uniqueCentralProducts: uniqueCentralCount,
    catalogProductRecords: productRows.length,
    totalVariants: totalVariantsCount,
    uniqueSkus: totalSkuCount,
    activeCount: productRows.filter((r) => r.status === 'Active').length,
    inactiveCount: productRows.filter((r) => r.status !== 'Active').length,
    totalOnHandStock: productRows.reduce((s, r) => s + r.totalOnHand, 0),
    totalAvailableStock: productRows.reduce((s, r) => s + r.totalAvailable, 0),
    totalReservedStock: productRows.reduce((s, r) => s + r.totalReserved, 0),
    totalInTransitStock: productRows.reduce((s, r) => s + r.totalInTransit, 0),
    totalDamagedStock: productRows.reduce((s, r) => s + r.totalDamaged, 0),
    totalQuarantinedStock: productRows.reduce((s, r) => s + r.totalQuarantined, 0),
    multiLocationProducts: multiLocationCount,
    possibleDuplicateCount: allDuplicates.filter((d) => d.status === 'Pending' && d.matchType !== 'Unlinked').length,
    unlinkedEntryCount: allDuplicates.filter((d) => d.status === 'Pending' && d.matchType === 'Unlinked').length,
    lowStockCount: productRows.filter((r) => r.healthFlags.includes('Low Stock')).length,
    outOfStockCount: productRows.filter((r) => r.healthFlags.includes('Out of Stock')).length,
    overstockCount: productRows.filter((r) => r.healthFlags.includes('Overstock')).length,
    expiringSoonCount: productRows.filter((r) => r.healthFlags.includes('Expiring Soon')).length,
    reorderRequiredCount: productRows.filter((r) => r.needsReorder).length,
    potentialSalesValue: productRows.reduce((s, r) => s + r.potentialSalesValue, 0),
    netSalesWindow: productRows.reduce((s, r) => s + r.netSalesWindow, 0),
    unitsSoldWindow: productRows.reduce((s, r) => s + r.unitsSoldWindow, 0),
    missingCostCount: productRows.filter((r) => !r.costConfigured).length,
    dateWindowLabel: dateWindow.label,
    totalCostValue: canViewCost
      ? productRows.reduce((s, r) => s + num(r.currentCostValue, 0), 0)
      : undefined,
    totalDamagedValue: canViewCost
      ? productRows.reduce((s, r) => s + num(r.damagedValue, 0), 0)
      : undefined,
    totalPurchaseValueWindow: canViewCost
      ? purchases
          .filter((po) => {
            const ms = po.createdAt || po.date ? new Date(po.createdAt || po.date).getTime() : 0;
            return ms >= dateWindow.startMs && ms <= dateWindow.endMs;
          })
          .reduce((s, po) => s + num(po.totalCost, 0), 0)
      : undefined,
    grossProfitWindow: canViewProfit
      ? productRows.reduce((s, r) => s + num(r.grossProfitWindow, 0), 0)
      : undefined,
  };

  // Location summary matrix (Dress / Skincare / Showroom / Warehouse / Branch)
  const locationSummary = locations.map((loc) => {
    let onHand = 0;
    let available = 0;
    let reserved = 0;
    let inTransit = 0;
    let damaged = 0;
    let quarantined = 0;
    let costVal = 0;
    let retailVal = 0;
    let salesUnits = 0;
    let salesRevenue = 0;
    const productIdsAtLoc = new Set<number>();

    for (const r of productRows) {
      const lRec = (r.locationBreakdown || []).find((lb: any) => normStr(lb.locationId) === normStr(loc.id));
      if (lRec && (lRec.currentStock > 0 || lRec.reservedStock > 0 || lRec.inTransitStock > 0 || lRec.damagedStock > 0)) {
        productIdsAtLoc.add(r.productId);
        onHand += lRec.currentStock;
        available += lRec.availableStock;
        reserved += lRec.reservedStock;
        inTransit += lRec.inTransitStock;
        damaged += lRec.damagedStock;
        quarantined += lRec.quarantinedStock;
        retailVal += lRec.availableStock * r.sellingPrice;
        if (canViewCost && r.costPrice) costVal += lRec.currentStock * r.costPrice;
      }
      const lSale = r.locationSales?.[loc.id];
      if (lSale) {
        salesUnits += lSale.units;
        salesRevenue += lSale.revenue;
      }
    }

    return {
      locationId: loc.id,
      locationName: loc.name,
      locationType: loc.locationType,
      productCount: productIdsAtLoc.size,
      onHand,
      available,
      reserved,
      inTransit,
      damaged,
      quarantined,
      retailVal: Math.round(retailVal),
      salesUnits,
      salesRevenue: Math.round(salesRevenue),
      ...(canViewCost ? { costVal: Math.round(costVal) } : {}),
    };
  });

  // Category & Product Type summaries
  const categoryBreakdownMap = new Map<string, any>();
  for (const r of productRows) {
    const key = r.category;
    const prev = categoryBreakdownMap.get(key) || {
      category: key,
      productCount: 0,
      onHand: 0,
      available: 0,
      reserved: 0,
      damaged: 0,
      netSales: 0,
      unitsSold: 0,
      retailVal: 0,
      costVal: 0,
      grossProfit: 0,
    };
    prev.productCount += 1;
    prev.onHand += r.totalOnHand;
    prev.available += r.totalAvailable;
    prev.reserved += r.totalReserved;
    prev.damaged += r.totalDamaged;
    prev.netSales += r.netSalesWindow;
    prev.unitsSold += r.unitsSoldWindow;
    prev.retailVal += r.potentialSalesValue;
    if (canViewCost && r.currentCostValue) prev.costVal += r.currentCostValue;
    if (canViewProfit && r.grossProfitWindow) prev.grossProfit += r.grossProfitWindow;
    categoryBreakdownMap.set(key, prev);
  }
  const categoryBreakdown = Array.from(categoryBreakdownMap.values()).map((c) => ({
    ...c,
    costVal: canViewCost ? c.costVal : undefined,
    grossProfit: canViewProfit ? c.grossProfit : undefined,
  }));

  // Same Product Tracking groups
  const sameProductMatrix = productRows.map((r) => {
    const byLoc: Record<string, { onHand: number; available: number; reserved: number; inTransit: number }> = {};
    for (const lb of r.locationBreakdown) {
      byLoc[lb.locationId] = {
        onHand: lb.currentStock,
        available: lb.availableStock,
        reserved: lb.reservedStock,
        inTransit: lb.inTransitStock,
      };
    }
    return {
      productId: r.productId,
      centralProductId: r.centralProductId,
      name: r.name,
      sku: r.sku,
      barcode: r.barcode,
      category: r.category,
      productType: r.productType,
      activeLocationCount: r.activeLocationCount,
      byLoc,
      totalOnHand: r.totalOnHand,
      totalAvailable: r.totalAvailable,
      totalReserved: r.totalReserved,
      totalInTransit: r.totalInTransit,
    };
  });

  // Enrich duplicate review items with full product metadata
  const prodById = new Map<number, any>(rawProducts.map((p: any) => [Number(p.id), p]));
  const enrichedDuplicates = allDuplicates.map((d) => {
    const p1 = prodById.get(Number(d.primaryProductId));
    const p2 = prodById.get(Number(d.candidateProductId));
    return {
      ...d,
      primaryProduct: p1
        ? { id: p1.id, centralProductId: p1.centralProductId, name: p1.name, sku: p1.sku, stock: p1.stock, price: p1.price, category: p1.category, image: p1.image }
        : null,
      candidateProduct: p2
        ? { id: p2.id, centralProductId: p2.centralProductId, name: p2.name, sku: p2.sku, stock: p2.stock, price: p2.price, category: p2.category, image: p2.image }
        : null,
    };
  });

  // Movements & Transfers filtered by window
  const recentMovements = stockMovements.slice(0, 200);
  const transferSummary = stockTransfers.slice(0, 100);

  // Reconciliations & Stock Counts & Audit Trail
  const reconciliations: StockReconciliationRecord[] = Array.isArray(db.stockReconciliationRecords)
    ? db.stockReconciliationRecords
    : [];
  const stockCounts: StockCountSession[] = Array.isArray(db.stockCountSessions) ? db.stockCountSessions : [];
  const auditTrail: ProductAuditEntry[] = canViewAudit && Array.isArray(db.productAuditTrail) ? db.productAuditTrail.slice(0, 300) : [];

  // Brands & Categories lists for global filters
  const availableCategories = Array.from(new Set(rawProducts.map((p) => p.category).filter(Boolean))).sort();
  const availableBrands = Array.from(new Set(rawProducts.map((p) => p.brand || 'ALVINA').filter(Boolean))).sort();

  return {
    permissions: {
      canViewCost,
      canViewProfit,
      canExport,
      canViewAudit,
      canManageLinks: hasAnalysisPermission(db, user, 'all_product_analysis.manage_product_links'),
      canReviewDuplicates: hasAnalysisPermission(db, user, 'all_product_analysis.review_duplicates'),
      canApproveMerge: hasAnalysisPermission(db, user, 'all_product_analysis.approve_merge'),
      canManageReconciliation: hasAnalysisPermission(db, user, 'all_product_analysis.manage_reconciliation'),
      canManageStockCount: hasAnalysisPermission(db, user, 'all_product_analysis.manage_stock_count'),
    },
    filtersApplied: {
      productType: filters.productType || 'All',
      locationId: filters.locationId || 'All',
      category: filters.category || 'All',
      brand: filters.brand || 'All',
      healthStatus: filters.healthStatus || 'All',
      datePreset: filters.datePreset || '30d',
      abcMetric,
      abcCutoffs,
    },
    locations,
    availableCategories,
    availableBrands,
    overviewStats,
    locationSummary,
    categoryBreakdown,
    products: productRows,
    sameProductMatrix,
    duplicates: enrichedDuplicates,
    recentMovements,
    transfers: transferSummary,
    returnSummary: {
      totalReturnQty: productRows.reduce((s, r) => s + r.returnQty, 0),
      totalDamagedReturnQty: productRows.reduce((s, r) => s + r.damagedReturnQty, 0),
      totalRefundAmount: productRows.reduce((s, r) => s + r.refundAmount, 0),
      totalExchangeQty: productRows.reduce((s, r) => s + r.exchangeQty, 0),
      totalExchangeCost: productRows.reduce((s, r) => s + r.exchangeCost, 0),
      inspectionsPending: inspectionsList.filter((i: any) => !i.inspectedAt && !i.stockReentered).length,
      recentReturnInventoryHistory: returnInvHistory.slice(0, 60),
    },
    reconciliations,
    stockCounts,
    auditTrail,
    settings,
  };
}

export function syncProductAnalysisAlerts(
  db: any,
  snapshot: ReturnType<typeof buildProductAnalysisSnapshot>,
  pushServerNotification: (db: any, note: any) => void
): void {
  const existingTitles = new Set(
    (Array.isArray(db.adminNotifications) ? db.adminNotifications : [])
      .slice(0, 40)
      .map((n: any) => `${n.title}::${n.message}`)
  );

  const emitOnce = (type: string, title: string, message: string) => {
    const key = `${title}::${message}`;
    if (existingTitles.has(key)) return;
    existingTitles.add(key);
    pushServerNotification(db, {
      type,
      title,
      message,
      linkPage: 'all_product_analysis',
    });
  };

  if (snapshot.overviewStats.outOfStockCount > 0) {
    emitOnce(
      'stock',
      'Out of Stock Products',
      `${snapshot.overviewStats.outOfStockCount} product(s) have 0 available units across active locations.`
    );
  }
  if (snapshot.overviewStats.possibleDuplicateCount > 0) {
    emitOnce(
      'system',
      'Possible Duplicate Products Detected',
      `${snapshot.overviewStats.possibleDuplicateCount} duplicate candidate pair(s) pending admin review in All Product Analysis.`
    );
  }
  if (snapshot.overviewStats.expiringSoonCount > 0) {
    emitOnce(
      'stock',
      'Expiring Skincare Batch Alert',
      `${snapshot.overviewStats.expiringSoonCount} skincare batch(es) expiring within ${snapshot.settings.expiryWarningDays || 60} days.`
    );
  }
}
