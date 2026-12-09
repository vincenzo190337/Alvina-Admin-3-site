import { getSecureJson, postSecureJson } from './backendSyncService';
import type {
  ProductAnalysisSettings,
  ProductAuditEntry,
  StockCountSession,
  StockReconciliationRecord,
} from '../../types';

export interface ProductAnalysisQueryFilters {
  productType?: string;
  locationId?: string;
  category?: string;
  brand?: string;
  healthStatus?: string;
  datePreset?: string;
  startDate?: string;
  endDate?: string;
  q?: string;
  abcMetric?: 'salesValue' | 'costValue' | 'profit' | 'units';
  abcA?: number;
  abcB?: number;
  syncAlerts?: boolean;
}

export interface ProductAnalysisOverviewSnapshot {
  ok: boolean;
  permissions: {
    canViewCost: boolean;
    canViewProfit: boolean;
    canExport: boolean;
    canViewAudit: boolean;
    canManageLinks: boolean;
    canReviewDuplicates: boolean;
    canApproveMerge: boolean;
    canManageReconciliation: boolean;
    canManageStockCount: boolean;
  };
  filtersApplied: {
    productType: string;
    locationId: string;
    category: string;
    brand: string;
    healthStatus: string;
    datePreset: string;
    abcMetric: 'salesValue' | 'costValue' | 'profit' | 'units';
    abcCutoffs: { a: number; b: number };
  };
  locations: Array<{ id: string; name: string; locationType: string; warehouseKey?: string }>;
  availableCategories: string[];
  availableBrands: string[];
  overviewStats: {
    uniqueCentralProducts: number;
    catalogProductRecords: number;
    totalVariants: number;
    uniqueSkus: number;
    activeCount: number;
    inactiveCount: number;
    totalOnHandStock: number;
    totalAvailableStock: number;
    totalReservedStock: number;
    totalInTransitStock: number;
    totalDamagedStock: number;
    totalQuarantinedStock: number;
    multiLocationProducts: number;
    possibleDuplicateCount: number;
    unlinkedEntryCount: number;
    lowStockCount: number;
    outOfStockCount: number;
    overstockCount: number;
    expiringSoonCount: number;
    reorderRequiredCount: number;
    potentialSalesValue: number;
    netSalesWindow: number;
    unitsSoldWindow: number;
    missingCostCount: number;
    dateWindowLabel: string;
    totalCostValue?: number;
    totalDamagedValue?: number;
    totalPurchaseValueWindow?: number;
    grossProfitWindow?: number;
  };
  locationSummary: Array<{
    locationId: string;
    locationName: string;
    locationType: string;
    productCount: number;
    onHand: number;
    available: number;
    reserved: number;
    inTransit: number;
    damaged: number;
    quarantined: number;
    retailVal: number;
    salesUnits: number;
    salesRevenue: number;
    costVal?: number;
  }>;
  categoryBreakdown: Array<{
    category: string;
    productCount: number;
    onHand: number;
    available: number;
    reserved: number;
    damaged: number;
    netSales: number;
    unitsSold: number;
    retailVal: number;
    costVal?: number;
    grossProfit?: number;
  }>;
  products: any[];
  sameProductMatrix: any[];
  duplicates: any[];
  recentMovements: any[];
  transfers: any[];
  returnSummary: {
    totalReturnQty: number;
    totalDamagedReturnQty: number;
    totalRefundAmount: number;
    totalExchangeQty: number;
    totalExchangeCost: number;
    inspectionsPending: number;
    recentReturnInventoryHistory: any[];
  };
  reconciliations: StockReconciliationRecord[];
  stockCounts: StockCountSession[];
  auditTrail: ProductAuditEntry[];
  settings: ProductAnalysisSettings;
}

export async function fetchProductAnalysisOverview(
  filters: ProductAnalysisQueryFilters = {}
): Promise<{ ok: boolean; data?: ProductAnalysisOverviewSnapshot; error?: string; status?: number }> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return;
    if (k === 'syncAlerts') {
      if (v) params.set('syncAlerts', '1');
      return;
    }
    params.set(k, String(v));
  });
  const qs = params.toString();
  return getSecureJson<ProductAnalysisOverviewSnapshot>(
    `/api/v1/product-analysis/overview${qs ? `?${qs}` : ''}`
  );
}

export async function searchCentralProducts(query: string) {
  const qs = new URLSearchParams({ q: query || '' }).toString();
  return getSecureJson<{
    ok: boolean;
    matches: Array<{
      productId: number;
      centralProductId: string;
      name: string;
      sku: string;
      barcode: string;
      category: string;
      brand: string;
      price: number;
      offer: number;
      stock: number;
      image: string;
      locations: Array<{ locationId: string; locationName: string; currentStock: number; availableStock: number }>;
    }>;
    locations: Array<{ id: string; name: string; locationType: string }>;
  }>(`/api/v1/product-analysis/search-central?${qs}`);
}

export async function lookupBarcodeOrQr(code: string) {
  const qs = new URLSearchParams({ code: code.trim() }).toString();
  return getSecureJson<{ ok: boolean; found: boolean; match: any }>(
    `/api/v1/product-analysis/barcode-lookup?${qs}`
  );
}

export async function linkCentralLocationEntry(payload: {
  productId: number;
  locationId: string;
  locationName?: string;
  addStockQty?: number;
  locationSku?: string;
  barcode?: string;
  minStock?: number;
  maxStock?: number;
  notes?: string;
}) {
  return postSecureJson('/api/v1/product-analysis/central-link', payload);
}

export async function submitDuplicateDecision(payload: {
  action: 'ignore' | 'link_central' | 'merge';
  primaryProductId: number;
  candidateProductId: number;
  matchReasons?: string[];
  notes?: string;
}) {
  return postSecureJson('/api/v1/product-analysis/duplicates/decision', payload);
}

export async function submitStockReconciliation(payload: {
  productId: number;
  locationId: string;
  physicalCount: number;
  reason: string;
  countedBy?: string;
  notes?: string;
}) {
  return postSecureJson('/api/v1/product-analysis/reconciliation/submit', payload);
}

export async function decideStockReconciliation(payload: {
  id: string;
  decision: 'approve' | 'reject';
  note?: string;
}) {
  return postSecureJson('/api/v1/product-analysis/reconciliation/decision', payload);
}

export async function createStockCountSession(payload: {
  title?: string;
  locationId: string;
  categoryFilter?: string;
  assignedStaff?: string;
  notes?: string;
}) {
  return postSecureJson('/api/v1/product-analysis/stock-counts/create', payload);
}

export async function updateStockCountItems(payload: {
  sessionId: string;
  updates: Array<{ productId: number; countedQty: number; scanSource?: 'Barcode' | 'Manual'; notes?: string }>;
  submitForVerification?: boolean;
}) {
  return postSecureJson('/api/v1/product-analysis/stock-counts/update-items', payload);
}

export async function approveStockCountSession(payload: {
  sessionId: string;
  decision: 'approve' | 'reject';
}) {
  return postSecureJson('/api/v1/product-analysis/stock-counts/approve', payload);
}

export async function saveProductAnalysisSettings(payload: Partial<ProductAnalysisSettings>) {
  return postSecureJson('/api/v1/product-analysis/settings/save', payload);
}

export async function saveProductThresholdOverride(payload: {
  productId: number;
  locationId: string;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  leadTimeDays: number;
}) {
  return postSecureJson('/api/v1/product-analysis/thresholds/save', payload);
}

export async function requestRbacExportRows(filters: ProductAnalysisQueryFilters = {}) {
  return postSecureJson<{ ok: boolean; count: number; rows: Record<string, any>[]; permissions: any }>(
    '/api/v1/product-analysis/export',
    { filters }
  );
}
