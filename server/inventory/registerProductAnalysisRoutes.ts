import type express from 'express';
import {
  appendProductAudit,
  buildProductAnalysisSnapshot,
  DEFAULT_PRODUCT_ANALYSIS_SETTINGS,
  ensureCentralProductIntegrity,
  getAllNormalizedLocations,
  hasAnalysisPermission,
  resolveLocationMatch,
  syncProductAnalysisAlerts,
  syncProductLocationStockFromProduct,
} from './productAnalysisEngine.ts';
import type {
  DuplicateProductReview,
  ProductLocationEntry,
  ProductLocationStockRecord,
  StockCountItem,
  StockCountSession,
  StockReconciliationRecord,
} from '../../src/types.ts';

export interface ProductAnalysisServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(fn: (db: any) => T | Promise<T>) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (value: any, allowHtml?: boolean) => any;
  pushServerNotification: (db: any, note: any) => void;
}

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function nowIso(): string {
  return new Date().toISOString();
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function norm(v: any): string {
  return String(v ?? '').trim().toLowerCase();
}

export function registerProductAnalysisRoutes(
  app: express.Express,
  deps: ProductAnalysisServerDeps
): void {
  const {
    readDb,
    withTransaction,
    requireVerifiedAdmin,
    verifyCsrf,
    sanitizeDeep,
    pushServerNotification,
  } = deps;

  // 1. Unified 20-Section Analysis Snapshot (server-side RBAC + filtering)
  app.get('/api/v1/product-analysis/overview', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.view')) {
      res.status(403).json({ error: 'Unauthorized: Missing all_product_analysis.view permission.' });
      return;
    }

    const q = req.query || {};
    const snapshot = buildProductAnalysisSnapshot(db, authUser, {
      productType: typeof q.productType === 'string' ? q.productType : 'All',
      locationId: typeof q.locationId === 'string' ? q.locationId : 'All',
      category: typeof q.category === 'string' ? q.category : 'All',
      brand: typeof q.brand === 'string' ? q.brand : 'All',
      healthStatus: typeof q.healthStatus === 'string' ? q.healthStatus : 'All',
      datePreset: typeof q.datePreset === 'string' ? q.datePreset : '30d',
      startDate: typeof q.startDate === 'string' ? q.startDate : undefined,
      endDate: typeof q.endDate === 'string' ? q.endDate : undefined,
      q: typeof q.q === 'string' ? q.q : undefined,
      abcMetric:
        q.abcMetric === 'salesValue' ||
        q.abcMetric === 'costValue' ||
        q.abcMetric === 'profit' ||
        q.abcMetric === 'units'
          ? q.abcMetric
          : undefined,
      abcA: q.abcA ? Number(q.abcA) : undefined,
      abcB: q.abcB ? Number(q.abcB) : undefined,
    });

    // Optional alert sync on transaction when triggered with ?syncAlerts=1
    if (q.syncAlerts === '1') {
      await withTransaction((txDb) => {
        ensureCentralProductIntegrity(txDb);
        syncProductAnalysisAlerts(txDb, snapshot, pushServerNotification);
      });
    }

    res.json({ ok: true, ...snapshot });
  });

  // 2. Smart Duplicate-Preventing Central Product Search
  app.get('/api/v1/product-analysis/search-central', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    if (
      !hasAnalysisPermission(db, authUser, 'all_product_analysis.view') &&
      !hasAnalysisPermission(db, authUser, 'products.manage')
    ) {
      res.status(403).json({ error: 'Unauthorized: Missing product search permission.' });
      return;
    }

    ensureCentralProductIntegrity(db);
    const query = norm(req.query?.q || '');
    const products = (Array.isArray(db.products) ? db.products : []).filter((p: any) => !p.archivedAsMerged);
    const matches = products
      .filter((p: any) => {
        if (!query) return true;
        const hay = `${p.name || ''} ${p.sku || ''} ${p.centralProductId || ''} ${p.productCode || ''} ${p.barcode || ''} ${p.brand || ''}`.toLowerCase();
        return hay.includes(query);
      })
      .slice(0, 25)
      .map((p: any) => {
        const locs = (Array.isArray(db.productLocationStocks) ? db.productLocationStocks : []).filter(
          (ls: ProductLocationStockRecord) => Number(ls.productId) === Number(p.id)
        );
        return {
          productId: Number(p.id),
          centralProductId: p.centralProductId || `ALV-CP-${p.id}`,
          name: p.name,
          sku: p.sku,
          barcode: p.barcode || p.sku,
          category: p.category,
          brand: p.brand || 'ALVINA',
          price: num(p.price, 0),
          offer: num(p.offer, 0),
          stock: num(p.stock, 0),
          image: p.image,
          warehouseStocks: p.warehouseStocks || { office: num(p.stock, 0), showroom: 0 },
          locations: locs.map((l: ProductLocationStockRecord) => ({
            locationId: l.locationId,
            locationName: l.locationName,
            currentStock: l.currentStock,
            availableStock: l.availableStock,
          })),
        };
      });

    res.json({ ok: true, matches, locations: getAllNormalizedLocations(db) });
  });

  // 3. Barcode / QR Cross-Location Lookup
  app.get('/api/v1/product-analysis/barcode-lookup', async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.view')) {
      res.status(403).json({ error: 'Unauthorized.' });
      return;
    }
    ensureCentralProductIntegrity(db);
    const code = norm(req.query?.code || '');
    if (!code) {
      res.status(400).json({ error: 'Barcode, QR code, or SKU is required.' });
      return;
    }
    const products = (Array.isArray(db.products) ? db.products : []).filter((p: any) => !p.archivedAsMerged);
    const matched = products.find(
      (p: any) =>
        norm(p.barcode) === code ||
        norm(p.qrCode) === code ||
        norm(p.sku) === code ||
        norm(p.productCode) === code ||
        norm(p.centralProductId) === code
    );
    if (!matched) {
      res.json({ ok: true, found: false, match: null });
      return;
    }
    const locs = (Array.isArray(db.productLocationStocks) ? db.productLocationStocks : []).filter(
      (ls: ProductLocationStockRecord) => Number(ls.productId) === Number(matched.id)
    );
    const recentMovements = (Array.isArray(db.stockMovements) ? db.stockMovements : [])
      .filter((m: any) => Number(m.productId) === Number(matched.id))
      .slice(0, 20);

    res.json({
      ok: true,
      found: true,
      match: {
        productId: matched.id,
        centralProductId: matched.centralProductId,
        name: matched.name,
        sku: matched.sku,
        barcode: matched.barcode || matched.sku,
        qrCode: matched.qrCode || matched.centralProductId,
        category: matched.category,
        price: matched.price,
        stock: matched.stock,
        image: matched.image,
        locations: locs,
        recentMovements,
      },
    });
  });

  // 4. Link Location / Add Location Stock / Optional Linked Location Entry ("BOTH SYSTEM")
  app.post('/api/v1/product-analysis/central-link', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_product_links') &&
        !hasAnalysisPermission(db, authUser, 'products.manage')
      ) {
        return { status: 403, error: 'Unauthorized: Missing manage_product_links permission.' };
      }

      const productId = Number(body.productId || 0);
      const prodIdx = db.products.findIndex((p: any) => Number(p.id) === productId && !p.archivedAsMerged);
      if (prodIdx < 0) return { status: 404, error: 'Central Product record not found.' };

      const loc = resolveLocationMatch(db, body.locationId || body.locationName || 'showroom');
      const prod = { ...db.products[prodIdx] };
      const now = nowIso();
      const addQty = Math.max(0, Math.round(num(body.addStockQty, 0)));
      const locationSku = String(body.locationSku || `${prod.sku}-${loc.id.slice(0, 3).toUpperCase()}`).trim();
      const minStock = Math.max(1, num(body.minStock, num(prod.lowStockThreshold, 5)));
      const maxStock = Math.max(minStock + 5, num(body.maxStock, num(prod.maxStockThreshold, 120)));

      // Create/update optional linked location entry
      const entryId = uid('ple');
      const entry: ProductLocationEntry = {
        id: entryId,
        centralProductId: prod.centralProductId || `ALV-CP-${prod.id}`,
        productId: Number(prod.id),
        locationId: loc.id,
        locationName: loc.name,
        locationType: loc.locationType,
        locationSku,
        notes: String(body.notes || '').trim() || undefined,
        status: 'Linked',
        createdBy: authUser.name,
        createdAt: now,
        updatedAt: now,
      };
      const existingEntryIdx = db.productLocationEntries.findIndex(
        (e: ProductLocationEntry) => Number(e.productId) === Number(prod.id) && norm(e.locationId) === norm(loc.id)
      );
      if (existingEntryIdx >= 0) {
        db.productLocationEntries[existingEntryIdx] = {
          ...db.productLocationEntries[existingEntryIdx],
          locationSku,
          notes: entry.notes,
          status: 'Linked',
          updatedAt: now,
        };
      } else {
        db.productLocationEntries.unshift(entry);
      }

      // Sync warehouseStocks & ProductLocationStockRecord without overwriting other locations
      const ws = { office: num(prod.stock, 0), showroom: 0, ...(prod.warehouseStocks || {}) };
      const prevLocStock = num(ws[loc.id], 0);
      const nextLocStock = prevLocStock + addQty;
      ws[loc.id] = nextLocStock;

      const prevTotalStock = num(prod.stock, 0);
      const nextTotalStock = prevTotalStock + addQty;

      prod.warehouseStocks = ws;
      if (addQty > 0) {
        prod.stock = nextTotalStock;
        if (prod.status === 'Out of stock' && nextTotalStock > 0) {
          prod.status = 'Active';
        }
      }
      if (body.barcode && String(body.barcode).trim()) {
        prod.barcode = String(body.barcode).trim();
      }
      prod.updatedAt = now;
      db.products[prodIdx] = prod;

      syncProductLocationStockFromProduct(db, prod, loc.id, loc.name);
      const plsIdx = db.productLocationStocks.findIndex(
        (r: ProductLocationStockRecord) => Number(r.productId) === Number(prod.id) && norm(r.locationId) === norm(loc.id)
      );
      if (plsIdx >= 0) {
        db.productLocationStocks[plsIdx] = {
          ...db.productLocationStocks[plsIdx],
          locationSku,
          minStock,
          maxStock,
          receivedStock: num(db.productLocationStocks[plsIdx].receivedStock, 0) + addQty,
          lastReceivedDate: addQty > 0 ? now : db.productLocationStocks[plsIdx].lastReceivedDate,
        };
      }

      if (addQty > 0) {
        if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
        db.stockMovements.unshift({
          id: uid('mv-loc'),
          date: now.slice(0, 10),
          productId: prod.id,
          productName: prod.name,
          sku: locationSku || prod.sku,
          type: 'Location Stock Linked',
          quantityChange: addQty,
          previousStock: prevTotalStock,
          newStock: nextTotalStock,
          referenceId: prod.centralProductId,
          warehouseName: loc.name,
          note: `Added +${addQty} units to ${loc.name}${body.notes ? ` · ${body.notes}` : ''}`,
          performedBy: authUser.name,
        });
      }

      appendProductAudit(db, {
        action: addQty > 0 ? 'ADD_LOCATION_ENTRY' : 'LINK_CENTRAL',
        productId: prod.id,
        centralProductId: prod.centralProductId,
        productName: prod.name,
        locationId: loc.id,
        locationName: loc.name,
        oldValue: `${prevLocStock} units`,
        newValue: `${nextLocStock} units (SKU: ${locationSku})`,
        reason: String(body.notes || 'BOTH SYSTEM Location Link'),
        performedBy: authUser.name,
        userRole: authUser.role,
      });

      return { status: 200, product: prod, products: db.products, stockMovements: db.stockMovements };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  // 5. Duplicate Detection Decisions (Ignore / Link to Central / Authorized Merge)
  app.post('/api/v1/product-analysis/duplicates/decision', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const action = String(body.action || '').trim(); // 'ignore' | 'link_central' | 'merge'
    const primaryProductId = Number(body.primaryProductId || 0);
    const candidateProductId = Number(body.candidateProductId || 0);
    const notes = String(body.notes || '').trim();

    if (!['ignore', 'link_central', 'merge'].includes(action) || !primaryProductId || !candidateProductId) {
      res.status(400).json({ error: 'Valid action (ignore | link_central | merge), primaryProductId, and candidateProductId are required.' });
      return;
    }
    if (primaryProductId === candidateProductId) {
      res.status(400).json({ error: 'Primary and candidate product IDs must differ.' });
      return;
    }

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (action === 'merge') {
        if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.approve_merge')) {
          return { status: 403, error: 'Unauthorized: Explicit all_product_analysis.approve_merge permission required to merge products.' };
        }
      } else if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.review_duplicates') &&
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_product_links')
      ) {
        return { status: 403, error: 'Unauthorized: Missing duplicate review permission.' };
      }

      const p1Idx = db.products.findIndex((p: any) => Number(p.id) === primaryProductId);
      const p2Idx = db.products.findIndex((p: any) => Number(p.id) === candidateProductId);
      if (p1Idx < 0 || p2Idx < 0) return { status: 404, error: 'Product record not found.' };

      const primary = { ...db.products[p1Idx] };
      const candidate = { ...db.products[p2Idx] };
      const now = nowIso();
      const a = Math.min(primaryProductId, candidateProductId);
      const b = Math.max(primaryProductId, candidateProductId);
      const reviewId = `dup-${a}-${b}`;

      const upsertReview = (status: DuplicateProductReview['status']) => {
        const rev: DuplicateProductReview = {
          id: reviewId,
          matchType: norm(primary.sku) === norm(candidate.sku) ? 'Exact' : 'Possible',
          confidenceScore: 95,
          matchReasons: Array.isArray(body.matchReasons) ? body.matchReasons : ['Admin Reviewed'],
          primaryProductId,
          candidateProductId,
          status,
          reviewedBy: authUser.name,
          reviewedAt: now,
          notes,
          createdAt: now,
        };
        const rIdx = db.duplicateProductReviews.findIndex((r: DuplicateProductReview) => r.id === reviewId);
        if (rIdx >= 0) db.duplicateProductReviews[rIdx] = rev;
        else db.duplicateProductReviews.unshift(rev);
      };

      if (action === 'ignore') {
        upsertReview('Ignored');
        appendProductAudit(db, {
          action: 'IGNORE_DUPLICATE',
          productId: primary.id,
          centralProductId: primary.centralProductId,
          productName: primary.name,
          oldValue: `Matched with #${candidate.id} (${candidate.name})`,
          newValue: 'Ignored',
          reason: notes || 'Confirmed distinct product by authorized reviewer',
          performedBy: authUser.name,
          userRole: authUser.role,
        });
        return { status: 200, action: 'ignore', products: db.products };
      }

      if (action === 'link_central') {
        const sharedCentralId = primary.centralProductId || `ALV-CP-${primary.id}`;
        primary.centralProductId = sharedCentralId;
        candidate.centralProductId = sharedCentralId;
        primary.updatedAt = now;
        candidate.updatedAt = now;
        db.products[p1Idx] = primary;
        db.products[p2Idx] = candidate;
        upsertReview('Linked');
        appendProductAudit(db, {
          action: 'LINK_CENTRAL',
          productId: candidate.id,
          centralProductId: sharedCentralId,
          productName: candidate.name,
          oldValue: String(candidate.centralProductId || candidate.id),
          newValue: sharedCentralId,
          reason: notes || `Linked #${candidate.id} to Central Product ${sharedCentralId}`,
          performedBy: authUser.name,
          userRole: authUser.role,
        });
        return { status: 200, action: 'link_central', products: db.products };
      }

      // AUTHORIZED MERGE (preserves all orders, stock movements, transfers, returns, purchase records!)
      const approvalRef = `MRG-${Date.now().toString().slice(-6)}`;
      const candStock = Math.max(0, num(candidate.stock, 0));
      const nextStock = num(primary.stock, 0) + candStock;
      const ws1 = { office: num(primary.stock, 0), showroom: 0, ...(primary.warehouseStocks || {}) };
      const ws2 = { office: candStock, showroom: 0, ...(candidate.warehouseStocks || {}) };
      for (const [k, v] of Object.entries(ws2)) {
        ws1[k] = num(ws1[k], 0) + num(v, 0);
      }
      primary.stock = nextStock;
      primary.warehouseStocks = ws1;
      primary.soldCount = num(primary.soldCount, 0) + num(candidate.soldCount, 0);
      primary.damagedStock = num(primary.damagedStock, 0) + num(candidate.damagedStock, 0);
      primary.quarantineStock = num(primary.quarantineStock, 0) + num(candidate.quarantineStock, 0);
      primary.updatedAt = now;
      db.products[p1Idx] = primary;

      // Soft-archive candidate while retaining audit traceability
      db.products[p2Idx] = {
        ...candidate,
        stock: 0,
        status: 'Inactive',
        showOnWebsite: false,
        archivedAsMerged: true,
        mergedIntoProductId: primary.id,
        mergedApprovalRef: approvalRef,
        updatedAt: now,
      };

      // Remap Orders, StockMovements, Transfers, Returns, Purchases to preserve history
      for (const o of Array.isArray(db.orders) ? db.orders : []) {
        if (!Array.isArray(o.items)) continue;
        for (const it of o.items) {
          if (Number(it.productId) === candidateProductId) {
            it.productId = primaryProductId;
            it.mergedFromProductId = candidateProductId;
          }
        }
      }
      for (const mv of Array.isArray(db.stockMovements) ? db.stockMovements : []) {
        if (Number(mv.productId) === candidateProductId) {
          mv.mergedFromProductId = candidateProductId;
          mv.productId = primaryProductId;
        }
      }
      for (const tr of Array.isArray(db.stockTransfers) ? db.stockTransfers : []) {
        for (const it of Array.isArray(tr.items) ? tr.items : []) {
          if (Number(it.productId) === candidateProductId) {
            it.productId = primaryProductId;
          }
        }
      }
      for (const po of Array.isArray(db.purchases) ? db.purchases : []) {
        for (const it of Array.isArray(po.items) ? po.items : []) {
          if (Number(it.productId) === candidateProductId) {
            it.productId = primaryProductId;
          }
        }
      }

      // Sync normalized location stocks after merge
      db.productLocationStocks = (db.productLocationStocks as ProductLocationStockRecord[]).filter(
        (ls) => Number(ls.productId) !== candidateProductId
      );
      syncProductLocationStockFromProduct(db, primary, 'office');
      syncProductLocationStockFromProduct(db, primary, 'showroom');

      upsertReview('Merged');
      appendProductAudit(db, {
        action: 'MERGE',
        productId: primary.id,
        centralProductId: primary.centralProductId,
        productName: primary.name,
        oldValue: `Primary #${primary.id} (${num(primary.stock) - candStock}) + Duplicate #${candidate.id} (${candStock})`,
        newValue: `Merged Stock: ${nextStock} (${approvalRef})`,
        reason: notes || `Authorized duplicate merge #${candidate.id} → #${primary.id}`,
        approvalRef,
        performedBy: authUser.name,
        userRole: authUser.role,
      });

      return { status: 200, action: 'merge', approvalRef, products: db.products };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  // 6. Stock Reconciliation Submit & Approval (never overwrites silently)
  app.post('/api/v1/product-analysis/reconciliation/submit', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_reconciliation') &&
        !hasAnalysisPermission(db, authUser, 'stock.adjust')
      ) {
        return { status: 403, error: 'Unauthorized: Missing reconciliation permission.' };
      }

      const productId = Number(body.productId || 0);
      const prod = db.products.find((p: any) => Number(p.id) === productId && !p.archivedAsMerged);
      if (!prod) return { status: 404, error: 'Product not found.' };

      const loc = resolveLocationMatch(db, body.locationId || 'office');
      const locStockRec = (db.productLocationStocks as ProductLocationStockRecord[]).find(
        (r) => Number(r.productId) === productId && norm(r.locationId) === norm(loc.id)
      );
      const systemStock = locStockRec ? locStockRec.currentStock : num(prod.warehouseStocks?.[loc.id], num(prod.stock, 0));
      const physicalCount = Math.max(0, Math.round(num(body.physicalCount, 0)));
      const difference = physicalCount - systemStock;
      const varianceType: StockReconciliationRecord['varianceType'] =
        difference < 0 ? 'Shortage' : difference > 0 ? 'Excess' : 'Balanced';
      const now = nowIso();

      const rec: StockReconciliationRecord = {
        id: uid('recon'),
        locationId: loc.id,
        locationName: loc.name,
        productId,
        centralProductId: prod.centralProductId || `ALV-CP-${prod.id}`,
        productName: prod.name,
        sku: prod.sku || '',
        variantKey: body.variantKey ? String(body.variantKey) : undefined,
        systemStock,
        physicalCount,
        difference,
        varianceType,
        reason: String(body.reason || 'Physical Stock Verification').trim(),
        countedBy: String(body.countedBy || authUser.name).trim(),
        status: 'Pending Approval',
        notes: String(body.notes || '').trim() || undefined,
        createdAt: now,
        auditHistory: [
          {
            timestamp: now,
            action: 'SUBMITTED',
            actor: authUser.name,
            note: `System ${systemStock} vs Physical ${physicalCount} (Diff ${difference >= 0 ? `+${difference}` : difference})`,
          },
        ],
      };

      db.stockReconciliationRecords.unshift(rec);
      return { status: 200, reconciliation: rec, reconciliations: db.stockReconciliationRecords };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  app.post('/api/v1/product-analysis/reconciliation/decision', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const id = String(body.id || '').trim();
    const decision = String(body.decision || '').trim(); // 'approve' | 'reject'

    if (!id || !['approve', 'reject'].includes(decision)) {
      res.status(400).json({ error: 'Valid reconciliation id and decision (approve | reject) are required.' });
      return;
    }

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_reconciliation') &&
        !hasAnalysisPermission(db, authUser, 'stock.adjust')
      ) {
        return { status: 403, error: 'Unauthorized: Missing reconciliation approval permission.' };
      }

      const idx = db.stockReconciliationRecords.findIndex((r: StockReconciliationRecord) => r.id === id);
      if (idx < 0) return { status: 404, error: 'Reconciliation record not found.' };
      const rec: StockReconciliationRecord = { ...db.stockReconciliationRecords[idx] };
      if (rec.status !== 'Pending Approval') {
        return { status: 409, error: `Reconciliation already ${rec.status}.` };
      }

      const now = nowIso();
      if (decision === 'reject') {
        rec.status = 'Rejected';
        rec.verifiedBy = authUser.name;
        rec.auditHistory = [
          ...rec.auditHistory,
          { timestamp: now, action: 'REJECTED', actor: authUser.name, note: body.note || 'Rejected by verifier' },
        ];
        db.stockReconciliationRecords[idx] = rec;
        return { status: 200, reconciliation: rec, reconciliations: db.stockReconciliationRecords };
      }

      // APPROVE: Apply Stock Adjustment transactionally
      const pIdx = db.products.findIndex((p: any) => Number(p.id) === Number(rec.productId));
      if (pIdx < 0) return { status: 404, error: 'Linked product not found.' };
      const prod = { ...db.products[pIdx] };
      const approvalRef = `ADJ-REC-${Date.now().toString().slice(-6)}`;
      const prevTotal = num(prod.stock, 0);
      const ws = { office: prevTotal, showroom: 0, ...(prod.warehouseStocks || {}) };
      const prevLoc = num(ws[rec.locationId], 0);
      const delta = rec.physicalCount - prevLoc;
      ws[rec.locationId] = rec.physicalCount;
      const nextTotal = Math.max(0, prevTotal + delta);

      prod.warehouseStocks = ws;
      prod.stock = nextTotal;
      prod.status = nextTotal <= 0 ? 'Out of stock' : prod.status === 'Out of stock' ? 'Active' : prod.status;
      prod.updatedAt = now;
      db.products[pIdx] = prod;
      syncProductLocationStockFromProduct(db, prod, rec.locationId, rec.locationName);

      if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
      db.stockMovements.unshift({
        id: uid('mv-rec'),
        date: now.slice(0, 10),
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        type: 'Reconciliation Adjustment',
        quantityChange: delta,
        previousStock: prevTotal,
        newStock: nextTotal,
        referenceId: approvalRef,
        warehouseName: rec.locationName,
        note: `Reconciliation ${rec.id}: ${rec.reason} (${rec.varianceType})`,
        performedBy: authUser.name,
      });

      rec.status = 'Approved';
      rec.verifiedBy = authUser.name;
      rec.approvedBy = authUser.name;
      rec.approvedAt = now;
      rec.adjustmentRef = approvalRef;
      rec.auditHistory = [
        ...rec.auditHistory,
        { timestamp: now, action: 'APPROVED', actor: authUser.name, note: `Stock adjusted via ${approvalRef} (Delta: ${delta >= 0 ? `+${delta}` : delta})` },
      ];
      db.stockReconciliationRecords[idx] = rec;

      appendProductAudit(db, {
        action: 'RECONCILIATION_APPROVED',
        productId: prod.id,
        centralProductId: prod.centralProductId,
        productName: prod.name,
        locationId: rec.locationId,
        locationName: rec.locationName,
        oldValue: `${prevLoc} units (${rec.locationName})`,
        newValue: `${rec.physicalCount} units (${rec.locationName})`,
        reason: rec.reason,
        approvalRef,
        performedBy: authUser.name,
        userRole: authUser.role,
      });

      return {
        status: 200,
        reconciliation: rec,
        reconciliations: db.stockReconciliationRecords,
        products: db.products,
        stockMovements: db.stockMovements,
      };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  // 7. Stock Count Sessions (Create -> Update Barcode/Manual Counts -> Approve)
  app.post('/api/v1/product-analysis/stock-counts/create', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_stock_count')) {
        return { status: 403, error: 'Unauthorized: Missing manage_stock_count permission.' };
      }

      const loc = resolveLocationMatch(db, body.locationId || 'office');
      const categoryFilter = body.categoryFilter && body.categoryFilter !== 'All' ? String(body.categoryFilter) : undefined;
      const products = (Array.isArray(db.products) ? db.products : []).filter((p: any) => {
        if (p.archivedAsMerged) return false;
        if (categoryFilter && p.category !== categoryFilter) return false;
        return true;
      });

      const items: StockCountItem[] = products.slice(0, 150).map((p: any) => {
        const ls = (db.productLocationStocks as ProductLocationStockRecord[]).find(
          (r) => Number(r.productId) === Number(p.id) && norm(r.locationId) === norm(loc.id)
        );
        const sysStock = ls ? ls.currentStock : num(p.warehouseStocks?.[loc.id], num(p.stock, 0));
        return {
          id: `sci-${p.id}`,
          productId: Number(p.id),
          centralProductId: p.centralProductId || `ALV-CP-${p.id}`,
          productName: p.name,
          sku: p.sku || '',
          barcode: p.barcode || p.sku || '',
          systemStock: sysStock,
          countedQty: null,
          difference: 0,
          scanSource: 'Manual',
        };
      });

      const now = nowIso();
      const session: StockCountSession = {
        id: uid('sc'),
        sessionCode: `CNT-${Date.now().toString().slice(-6)}`,
        title: String(body.title || `${loc.name} Stock Count (${now.slice(0, 10)})`).trim(),
        locationId: loc.id,
        locationName: loc.name,
        categoryFilter,
        assignedStaff: String(body.assignedStaff || authUser.name).trim(),
        status: 'In Progress',
        items,
        createdBy: authUser.name,
        createdAt: now,
        notes: String(body.notes || '').trim() || undefined,
      };

      db.stockCountSessions.unshift(session);
      return { status: 200, session, stockCounts: db.stockCountSessions };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  app.post('/api/v1/product-analysis/stock-counts/update-items', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const sessionId = String(body.sessionId || '').trim();
    const updates: Array<{ productId: number; countedQty: number; scanSource?: 'Barcode' | 'Manual'; notes?: string }> =
      Array.isArray(body.updates) ? body.updates : [];
    const submitForVerification = Boolean(body.submitForVerification);

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_stock_count')) {
        return { status: 403, error: 'Unauthorized.' };
      }

      const idx = db.stockCountSessions.findIndex((s: StockCountSession) => s.id === sessionId);
      if (idx < 0) return { status: 404, error: 'Stock Count session not found.' };
      const session: StockCountSession = { ...db.stockCountSessions[idx] };
      if (session.status === 'Approved' || session.status === 'Rejected') {
        return { status: 409, error: `Session already finalized (${session.status}).` };
      }

      const now = nowIso();
      const mapUpd = new Map<number, any>(updates.map((u) => [Number(u.productId), u]));
      session.items = session.items.map((it) => {
        const u = mapUpd.get(Number(it.productId));
        if (!u) return it;
        const cQty = Math.max(0, Math.round(num(u.countedQty, 0)));
        return {
          ...it,
          countedQty: cQty,
          difference: cQty - it.systemStock,
          scanSource: u.scanSource === 'Barcode' ? 'Barcode' : 'Manual',
          countedBy: authUser.name,
          countedAt: now,
          notes: u.notes ?? it.notes,
        };
      });
      if (submitForVerification) {
        session.status = 'Verification Pending';
        session.verifiedBy = authUser.name;
        session.verifiedAt = now;
      }
      db.stockCountSessions[idx] = session;
      return { status: 200, session, stockCounts: db.stockCountSessions };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  app.post('/api/v1/product-analysis/stock-counts/approve', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const sessionId = String(body.sessionId || '').trim();
    const decision = String(body.decision || 'approve').trim(); // 'approve' | 'reject'

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_stock_count') ||
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_reconciliation')
      ) {
        return { status: 403, error: 'Unauthorized: Admin stock count approval permission required.' };
      }

      const idx = db.stockCountSessions.findIndex((s: StockCountSession) => s.id === sessionId);
      if (idx < 0) return { status: 404, error: 'Stock Count session not found.' };
      const session: StockCountSession = { ...db.stockCountSessions[idx] };
      if (session.status === 'Approved' || session.status === 'Rejected') {
        return { status: 409, error: `Session already finalized (${session.status}).` };
      }

      const now = nowIso();
      if (decision === 'reject') {
        session.status = 'Rejected';
        session.approvedBy = authUser.name;
        session.approvedAt = now;
        db.stockCountSessions[idx] = session;
        return { status: 200, session, stockCounts: db.stockCountSessions };
      }

      const approvalRef = `CNT-ADJ-${session.sessionCode}`;
      for (const item of session.items) {
        if (item.countedQty === null || item.countedQty === undefined) continue;
        if (item.difference === 0) continue;
        const pIdx = db.products.findIndex((p: any) => Number(p.id) === Number(item.productId));
        if (pIdx < 0) continue;
        const prod = { ...db.products[pIdx] };
        const prevTotal = num(prod.stock, 0);
        const ws = { office: prevTotal, showroom: 0, ...(prod.warehouseStocks || {}) };
        const prevLoc = num(ws[session.locationId], 0);
        const delta = item.countedQty - prevLoc;
        ws[session.locationId] = item.countedQty;
        const nextTotal = Math.max(0, prevTotal + delta);

        prod.warehouseStocks = ws;
        prod.stock = nextTotal;
        prod.status = nextTotal <= 0 ? 'Out of stock' : prod.status === 'Out of stock' ? 'Active' : prod.status;
        prod.updatedAt = now;
        db.products[pIdx] = prod;
        syncProductLocationStockFromProduct(db, prod, session.locationId, session.locationName);

        if (!Array.isArray(db.stockMovements)) db.stockMovements = [];
        db.stockMovements.unshift({
          id: uid('mv-cnt'),
          date: now.slice(0, 10),
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          type: 'Stock Count Adjustment',
          quantityChange: delta,
          previousStock: prevTotal,
          newStock: nextTotal,
          referenceId: approvalRef,
          warehouseName: session.locationName,
          note: `Stock Count Session ${session.sessionCode}`,
          performedBy: authUser.name,
        });

        appendProductAudit(db, {
          action: 'STOCK_COUNT_APPROVED',
          productId: prod.id,
          centralProductId: prod.centralProductId,
          productName: prod.name,
          locationId: session.locationId,
          locationName: session.locationName,
          oldValue: `${prevLoc} units`,
          newValue: `${item.countedQty} units`,
          reason: `Stock Count ${session.sessionCode} Approved`,
          approvalRef,
          performedBy: authUser.name,
          userRole: authUser.role,
        });
      }

      session.status = 'Approved';
      session.adjustmentRef = approvalRef;
      session.approvedBy = authUser.name;
      session.approvedAt = now;
      db.stockCountSessions[idx] = session;

      return {
        status: 200,
        session,
        stockCounts: db.stockCountSessions,
        products: db.products,
        stockMovements: db.stockMovements,
      };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  // 8. Save Per-Product / Per-Location Thresholds & Analysis Settings
  app.post('/api/v1/product-analysis/settings/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_product_links') &&
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_reconciliation')
      ) {
        return { status: 403, error: 'Unauthorized: Missing settings configuration permission.' };
      }

      const prev = db.productAnalysisSettings || { ...DEFAULT_PRODUCT_ANALYSIS_SETTINGS };
      const nextA = Math.min(95, Math.max(40, num(body.abcCutoffs?.a, prev.abcCutoffs?.a || 80)));
      const nextB = Math.min(99, Math.max(nextA + 1, num(body.abcCutoffs?.b, prev.abcCutoffs?.b || 95)));

      db.productAnalysisSettings = {
        ...prev,
        abcMetric: ['salesValue', 'costValue', 'profit', 'units'].includes(body.abcMetric)
          ? body.abcMetric
          : prev.abcMetric,
        abcCutoffs: { a: nextA, b: nextB },
        defaultMinStock: Math.max(1, num(body.defaultMinStock, prev.defaultMinStock || 5)),
        defaultMaxStock: Math.max(5, num(body.defaultMaxStock, prev.defaultMaxStock || 120)),
        defaultReorderPoint: Math.max(1, num(body.defaultReorderPoint, prev.defaultReorderPoint || 10)),
        defaultLeadTimeDays: Math.max(1, num(body.defaultLeadTimeDays, prev.defaultLeadTimeDays || 7)),
        fastMovingUnitsPer30d: Math.max(1, num(body.fastMovingUnitsPer30d, prev.fastMovingUnitsPer30d || 12)),
        slowMovingDays: Math.max(7, num(body.slowMovingDays, prev.slowMovingDays || 45)),
        nonMovingDays: Math.max(14, num(body.nonMovingDays, prev.nonMovingDays || 90)),
        expiryWarningDays: Math.max(7, num(body.expiryWarningDays, prev.expiryWarningDays || 60)),
        alertRecipients: Array.isArray(body.alertRecipients) ? body.alertRecipients : prev.alertRecipients,
        perProductThresholds: prev.perProductThresholds || {},
        updatedBy: authUser.name,
        updatedAt: nowIso(),
      };

      return { status: 200, settings: db.productAnalysisSettings };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  app.post('/api/v1/product-analysis/thresholds/save', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const body = sanitizeDeep(req.body || {}, false);
    const productId = Number(body.productId || 0);
    const locationId = String(body.locationId || 'office').trim();

    if (!productId) {
      res.status(400).json({ error: 'productId is required.' });
      return;
    }

    const tx = await withTransaction((db) => {
      ensureCentralProductIntegrity(db);
      if (
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_product_links') &&
        !hasAnalysisPermission(db, authUser, 'all_product_analysis.manage_reconciliation')
      ) {
        return { status: 403, error: 'Unauthorized.' };
      }

      const prod = db.products.find((p: any) => Number(p.id) === productId);
      if (!prod) return { status: 404, error: 'Product not found.' };

      const minStock = Math.max(0, num(body.minStock, 5));
      const maxStock = Math.max(minStock + 1, num(body.maxStock, 120));
      const reorderPoint = Math.max(minStock, num(body.reorderPoint, 10));
      const leadTimeDays = Math.max(1, num(body.leadTimeDays, 7));
      const key = `${productId}::${locationId}`;

      if (!db.productAnalysisSettings.perProductThresholds) {
        db.productAnalysisSettings.perProductThresholds = {};
      }
      db.productAnalysisSettings.perProductThresholds[key] = {
        key,
        productId,
        locationId,
        minStock,
        maxStock,
        reorderPoint,
        leadTimeDays,
        updatedBy: authUser.name,
        updatedAt: nowIso(),
      };

      const lsIdx = db.productLocationStocks.findIndex(
        (r: ProductLocationStockRecord) => Number(r.productId) === productId && norm(r.locationId) === norm(locationId)
      );
      if (lsIdx >= 0) {
        db.productLocationStocks[lsIdx] = {
          ...db.productLocationStocks[lsIdx],
          minStock,
          maxStock,
          reorderPoint,
        };
      }

      appendProductAudit(db, {
        action: 'THRESHOLD_UPDATE',
        productId,
        centralProductId: prod.centralProductId,
        productName: prod.name,
        locationId,
        newValue: `Min ${minStock} / Reorder ${reorderPoint} / Max ${maxStock} (Lead ${leadTimeDays}d)`,
        performedBy: authUser.name,
        userRole: authUser.role,
      });

      return { status: 200, threshold: db.productAnalysisSettings.perProductThresholds[key] };
    });

    if (tx.status !== 200) {
      res.status(tx.status).json({ error: tx.error });
      return;
    }
    res.json({ ok: true, ...tx });
  });

  // 9. RBAC-Safe Export Payload (enforces all_product_analysis.export + strips cost/profit if unauthorized)
  app.post('/api/v1/product-analysis/export', verifyCsrf, async (req, res) => {
    const authUser = requireVerifiedAdmin(req, res);
    if (!authUser) return;
    const db = await readDb();
    if (!hasAnalysisPermission(db, authUser, 'all_product_analysis.export')) {
      res.status(403).json({ error: 'Unauthorized: Missing all_product_analysis.export permission.' });
      return;
    }

    const body = sanitizeDeep(req.body || {}, false);
    const snapshot = buildProductAnalysisSnapshot(db, authUser, body.filters || {});
    const canCost = snapshot.permissions.canViewCost;
    const canProfit = snapshot.permissions.canViewProfit;

    const exportRows = snapshot.products.map((r: any) => {
      const base: Record<string, any> = {
        'Central Product ID': r.centralProductId,
        'Product Name': r.name,
        SKU: r.sku,
        Barcode: r.barcode,
        Category: r.category,
        Brand: r.brand,
        Type: r.productType,
        'On Hand': r.totalOnHand,
        Available: r.totalAvailable,
        Reserved: r.totalReserved,
        'In Transit': r.totalInTransit,
        Damaged: r.totalDamaged,
        'Selling Price': r.sellingPrice,
        'Units Sold': r.unitsSoldWindow,
        'Net Sales': r.netSalesWindow,
        'Potential Retail Value': r.potentialSalesValue,
        'ABC Class': r.abcClass,
        'Aging Days': r.agingDays,
        'Return Qty': r.returnQty,
        'Health Flags': (r.healthFlags || []).join('; '),
      };
      if (canCost) {
        base['Unit Cost'] = r.costPrice ?? 'Not Set';
        base['Current Cost Value'] = r.currentCostValue ?? 'Not Set';
      }
      if (canProfit) {
        base['Gross Profit'] = r.grossProfitWindow ?? 'Not Set';
        base['Gross Margin %'] = r.grossMarginPct !== null && r.grossMarginPct !== undefined ? `${r.grossMarginPct}%` : 'Not Set';
      }
      return base;
    });

    res.json({ ok: true, count: exportRows.length, rows: exportRows, permissions: snapshot.permissions });
  });
}
