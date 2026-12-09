import type express from 'express';
import { permissionService, type GranularPermission } from '../../src/services/permissions/permissionsService.ts';

export interface CustomDressServerDeps {
  readDb: () => Promise<any>;
  withTransaction: <T>(fn: (db: any) => Promise<T> | T) => Promise<T>;
  requireVerifiedAdmin: (req: express.Request, res: express.Response) => any;
  verifyCsrf: express.RequestHandler;
  sanitizeDeep: (obj: any, allowDeveloperTags?: boolean) => any;
  extractClientIp: (req: express.Request) => string;
  pushServerNotification: (
    db: any,
    entry: {
      type: 'order' | 'exchange' | 'stock' | 'pos' | 'website' | 'payment' | 'courier' | 'system';
      title: string;
      message: string;
      linkPage?: string;
    }
  ) => void;
}

export function normalizeBdPhone(raw?: string): string {
  const digits = String(raw || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('8801') && digits.length === 13) return `0${digits.slice(3)}`;
  if (digits.startsWith('01') && digits.length === 11) return digits;
  if (digits.startsWith('1') && digits.length === 10) return `0${digits}`;
  return digits;
}

function nowIso(): string {
  return new Date().toISOString();
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function num(v: any, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

const DEFAULT_SETTINGS = {
  orderPrefix: 'ALV-ORD-',
  nextOrderNumber: 10001,
  invoicePrefix: 'INV-CDP-',
  nextInvoiceNumber: 5001,
  defaultKarigorRate: 450,
  defaultTailorRate: 350,
  defaultProductionDays: 7,
  allowPartialProductionReceiving: true,
  allowPartialTailorReceiving: true,
  allowPartialPayment: true,
  allowDuplicatePhoneWarningOnly: true,
  requireQcPassBeforeBilling: true,
  requireManualAddressBeforeBilling: true,
};

const SEED_DESIGNS = [
  {
    id: 'cdp-des-a01',
    designCode: 'A01 SBDN',
    designName: 'Denim koti A01 SBDN',
    category: 'Koti & Denim Set',
    fabricType: 'Premium Soft Denim',
    workType: 'Handwork & Stitch Detailing',
    availableSizes: ['36', '38', '40', '42', '44', 'Custom'],
    pantOptions: ['Straight Pant', 'Palazzo', 'Cigarette Pant', 'No Pant'],
    defaultSellingPrice: 4200,
    defaultMaterialCost: 1350,
    defaultKarigorRate: 550,
    defaultTailorRate: 420,
    estimatedProductionDays: 7,
    notes: 'Signature Denim Koti embroidered artisan edition.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-des-vs-seagreen',
    designCode: 'VS-SEA-GREEN',
    designName: 'Velvet set Sea Green',
    category: 'Velvet Couture Set',
    fabricType: 'Micro Velvet 9000',
    workType: 'Karchupi & Zardosi',
    availableSizes: ['36', '38', '40', '42', '44', 'Custom'],
    pantOptions: ['Salwar', 'Palazzo', 'Sharara', 'Straight Pant'],
    defaultSellingPrice: 5400,
    defaultMaterialCost: 1850,
    defaultKarigorRate: 750,
    defaultTailorRate: 480,
    estimatedProductionDays: 9,
    notes: 'Sea green winter bridal-tone velvet 2pc/3pc.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-des-a03-magenta',
    designCode: 'A03 SBDN-MG',
    designName: 'Velvet set Magenta A03 SBDN',
    category: 'Velvet Couture Set',
    fabricType: 'Micro Velvet 9000',
    workType: 'Heavy Karchupi',
    availableSizes: ['36', '38', '40', '42', '44', '46', 'Custom'],
    pantOptions: ['Palazzo', 'Straight Pant', 'Salwar'],
    defaultSellingPrice: 5600,
    defaultMaterialCost: 1900,
    defaultKarigorRate: 800,
    defaultTailorRate: 500,
    estimatedProductionDays: 10,
    notes: 'Magenta festive velvet set A03 SBDN.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-des-a03-black',
    designCode: 'A03 SBDN-BK',
    designName: 'Velvet set Black A03 SBDN',
    category: 'Velvet Couture Set',
    fabricType: 'Micro Velvet 9000',
    workType: 'Heavy Karchupi & Sequins',
    availableSizes: ['36', '38', '40', '42', '44', 'Custom'],
    pantOptions: ['Straight Pant', 'Palazzo', 'Salwar'],
    defaultSellingPrice: 5600,
    defaultMaterialCost: 1900,
    defaultKarigorRate: 800,
    defaultTailorRate: 500,
    estimatedProductionDays: 10,
    notes: 'Jet black evening velvet set A03 SBDN.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-des-a40',
    designCode: 'A40 SBDN',
    designName: 'A40 SBDN',
    category: 'Custom Two-Piece',
    fabricType: 'Cotton Linen Slub',
    workType: 'Resham & Aari Embroidery',
    availableSizes: ['36', '38', '40', '42', '44', 'Custom'],
    pantOptions: ['Straight Pant', 'Culotte', 'Palazzo'],
    defaultSellingPrice: 3650,
    defaultMaterialCost: 1100,
    defaultKarigorRate: 450,
    defaultTailorRate: 360,
    estimatedProductionDays: 6,
    notes: 'Popular everyday custom atelier silhouette.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-des-a55',
    designCode: 'A55',
    designName: 'A55',
    category: 'Artisan Kaftan & Gown',
    fabricType: 'Silk Organza Blend',
    workType: 'Handwork & Stonework',
    availableSizes: ['38', '40', '42', '44', 'Free Size', 'Custom'],
    pantOptions: ['Silk Inner Pant', 'Palazzo', 'No Pant'],
    defaultSellingPrice: 4850,
    defaultMaterialCost: 1550,
    defaultKarigorRate: 620,
    defaultTailorRate: 440,
    estimatedProductionDays: 8,
    notes: 'Festive gown-cut custom order piece A55.',
    isActive: true,
    isArchived: false,
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
];

const SEED_KARIGORS = [
  {
    id: 'cdp-kar-101',
    karigorCode: 'KAR-101',
    name: 'Master Karigor Rahim',
    phone: '01711000101',
    address: 'Mirpur-11 Benaroshi Palli, Dhaka',
    specialty: 'Karchupi',
    paymentType: 'Per Piece',
    defaultRatePerPiece: 650,
    bkashNumber: '01711000101',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-kar-102',
    karigorCode: 'KAR-102',
    name: 'Karigor Salma Begum',
    phone: '01811000102',
    address: 'Mohammadpur Geneva Camp Block-C, Dhaka',
    specialty: 'Handwork',
    paymentType: 'Per Piece',
    defaultRatePerPiece: 500,
    nagadNumber: '01811000102',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
];

const SEED_TAILORS = [
  {
    id: 'cdp-tail-201',
    tailorCode: 'TAI-201',
    name: 'Master Tailor Faruk Ahmed',
    phone: '01911000201',
    shopOrLocation: 'Dhanmondi Atelier Unit-2',
    specialty: 'Velvet, Denim Koti & Custom Fit',
    paymentType: 'Per Piece',
    defaultSewingRatePerPiece: 450,
    bkashNumber: '01911000201',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 'cdp-tail-202',
    tailorCode: 'TAI-202',
    name: 'Tailor Nasreen Akter',
    phone: '01611000202',
    shopOrLocation: 'Uttara Sector-7 Cutting House',
    specialty: 'Pants, Organza & Finishing',
    paymentType: 'Per Piece',
    defaultSewingRatePerPiece: 380,
    nagadNumber: '01611000202',
    status: 'Active',
    createdAt: '2026-01-10T09:00:00.000Z',
    updatedAt: '2026-01-10T09:00:00.000Z',
  },
];

function ensureCustomDressDbShape(db: any): boolean {
  let mutated = false;
  if (!Array.isArray(db.customDressDesigns)) {
    db.customDressDesigns = [...SEED_DESIGNS];
    mutated = true;
  } else if (db.customDressDesigns.length === 0 && !db.customDressSeedInitialized) {
    db.customDressDesigns = [...SEED_DESIGNS];
    mutated = true;
  }
  if (!Array.isArray(db.customDressOrders)) {
    db.customDressOrders = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressKarigors)) {
    db.customDressKarigors = [...SEED_KARIGORS];
    mutated = true;
  } else if (db.customDressKarigors.length === 0 && !db.customDressSeedInitialized) {
    db.customDressKarigors = [...SEED_KARIGORS];
    mutated = true;
  }
  if (!Array.isArray(db.customDressProductionAssignments)) {
    db.customDressProductionAssignments = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressProductionReceivings)) {
    db.customDressProductionReceivings = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressKarigorPayments)) {
    db.customDressKarigorPayments = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressTailors)) {
    db.customDressTailors = [...SEED_TAILORS];
    mutated = true;
  } else if (db.customDressTailors.length === 0 && !db.customDressSeedInitialized) {
    db.customDressTailors = [...SEED_TAILORS];
    mutated = true;
  }
  if (!Array.isArray(db.customDressTailorAssignments)) {
    db.customDressTailorAssignments = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressTailorReceivings)) {
    db.customDressTailorReceivings = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressTailorPayments)) {
    db.customDressTailorPayments = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressQualityChecks)) {
    db.customDressQualityChecks = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressCustomerAddresses)) {
    db.customDressCustomerAddresses = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressInvoices)) {
    db.customDressInvoices = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressCostRecords)) {
    db.customDressCostRecords = [];
    mutated = true;
  }
  if (!Array.isArray(db.customDressImportLogs)) {
    db.customDressImportLogs = [];
    mutated = true;
  }
  if (!db.customDressSettings || typeof db.customDressSettings !== 'object') {
    db.customDressSettings = { ...DEFAULT_SETTINGS };
    mutated = true;
  }
  if (!db.customDressSeedInitialized) {
    db.customDressSeedInitialized = true;
    mutated = true;
  }
  return mutated;
}

function buildStateBundle(db: any) {
  return {
    designs: db.customDressDesigns || [],
    orders: db.customDressOrders || [],
    karigors: db.customDressKarigors || [],
    productionAssignments: db.customDressProductionAssignments || [],
    productionReceivings: db.customDressProductionReceivings || [],
    karigorPayments: db.customDressKarigorPayments || [],
    tailors: db.customDressTailors || [],
    tailorAssignments: db.customDressTailorAssignments || [],
    tailorReceivings: db.customDressTailorReceivings || [],
    tailorPayments: db.customDressTailorPayments || [],
    qualityChecks: db.customDressQualityChecks || [],
    customerAddresses: db.customDressCustomerAddresses || [],
    invoices: db.customDressInvoices || [],
    costRecords: db.customDressCostRecords || [],
    importLogs: db.customDressImportLogs || [],
    settings: db.customDressSettings || { ...DEFAULT_SETTINGS },
  };
}

function appendAudit(db: any, actor: any, action: string, entityType: string, details: string, entityId?: string) {
  if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
  db.auditLogs.unshift({
    id: uid('aud-cdp'),
    timestamp: nowIso(),
    user: actor?.name || 'Admin Desk',
    role: actor?.role || 'Admin',
    action,
    entityType,
    entityId,
    details,
  });
  db.auditLogs = db.auditLogs.slice(0, 2000);
}

function recomputeOrderAggregates(db: any, order: any) {
  const items = Array.isArray(order.items) ? order.items : [];
  let totalQuantity = 0;
  let subtotalAmount = 0;
  let totalApproved = 0;
  let totalInvoiced = 0;
  let anyInProgress = false;
  let anyTailoring = false;
  let allKarigorDone = items.length > 0;
  let allTailorDone = items.length > 0;
  let anyQcRework = false;
  let anyQcFailed = false;

  for (const item of items) {
    const q = Math.max(0, num(item.quantity));
    const unitPrice = Math.max(0, num(item.unitPrice));
    item.lineTotal = q * unitPrice;
    totalQuantity += q;
    subtotalAmount += item.lineTotal;
    totalApproved += Math.max(0, num(item.qcApprovedQty));
    totalInvoiced += Math.max(0, num(item.invoicedQty));

    if (num(item.karigorReceivedQty) < q) allKarigorDone = false;
    if (num(item.tailorReceivedQty) < q) allTailorDone = false;
    if (num(item.karigorAssignedQty) > 0 || num(item.karigorSentQty) > 0) anyInProgress = true;
    if (num(item.tailorAssignedQty) > 0 || num(item.tailorSentQty) > 0) anyTailoring = true;
    if (num(item.qcReworkQty) > 0 || item.status === 'Rework Required') anyQcRework = true;
    if (num(item.qcFailedQty) > 0 && num(item.qcApprovedQty) === 0) anyQcFailed = true;

    // Derive item status cleanly if not cancelled
    if (order.status !== 'Cancelled' && item.status !== 'Cancelled') {
      if (num(item.invoicedQty) >= q && q > 0) {
        if (order.courierStatus === 'Delivered') item.status = 'Delivered';
        else if (order.courierStatus === 'Dispatched') item.status = 'Dispatched';
        else if (order.courierStatus === 'Courier Booked') item.status = 'Courier Booked';
        else item.status = 'Billed';
      } else if (num(item.qcApprovedQty) > 0 && num(item.qcApprovedQty) < q) {
        item.status = 'Ready for Billing';
      } else if (num(item.qcApprovedQty) >= q && q > 0) {
        item.status = 'Ready for Billing';
      } else if (anyQcRework || num(item.qcReworkQty) > 0) {
        item.status = 'Rework Required';
      } else if (num(item.qcFailedQty) > 0) {
        item.status = 'QC Failed';
      } else if (num(item.tailorReceivedQty) >= q && q > 0) {
        item.status = 'Ready for QC';
      } else if (num(item.tailorReceivedQty) > 0) {
        item.status = 'Tailoring Partially Received';
      } else if (num(item.tailorSentQty) > 0) {
        item.status = 'Tailoring In Progress';
      } else if (num(item.tailorAssignedQty) > 0) {
        item.status = 'Assigned to Tailor';
      } else if (num(item.karigorReceivedQty) >= q && q > 0) {
        item.status = 'Karigor Completed';
      } else if (num(item.karigorReceivedQty) > 0) {
        item.status = 'Karigor Partially Received';
      } else if (num(item.karigorSentQty) > 0) {
        item.status = 'Karigor In Progress';
      } else if (num(item.karigorAssignedQty) > 0) {
        item.status = 'Assigned to Karigor';
      } else if (item.status === 'Draft') {
        item.status = 'Draft';
      } else {
        item.status = 'Pending Production';
      }
    }

    // Sync/recompute Direct Production Cost snapshot
    upsertCostRecordForItem(db, order, item);
  }

  order.totalQuantity = totalQuantity;
  order.subtotalAmount = subtotalAmount;
  const discount = Math.max(0, num(order.discountAmount));
  const delivery = Math.max(0, num(order.deliveryCharge));
  const tax = Math.max(0, num(order.taxAmount));
  const advance = Math.max(0, num(order.advanceAmount));
  order.grandTotal = Math.max(0, subtotalAmount - discount + delivery + tax);
  order.dueAmount = Math.max(0, order.grandTotal - advance);

  if (order.status === 'Cancelled') {
    order.billingStatus = 'Pending Production';
    return;
  }

  if (totalInvoiced >= totalQuantity && totalQuantity > 0) {
    order.billingStatus = 'Billed';
  } else if (totalInvoiced > 0) {
    order.billingStatus = 'Partially Billed';
  } else if (totalApproved > 0) {
    order.billingStatus = 'Ready for Billing';
  } else {
    order.billingStatus = 'Pending Production';
  }

  if (order.courierStatus === 'Delivered') {
    order.status = 'Delivered';
  } else if (order.courierStatus === 'Dispatched') {
    order.status = 'Dispatched';
  } else if (order.courierStatus === 'Courier Booked') {
    order.status = 'Courier Booked';
  } else if (totalInvoiced >= totalQuantity && totalQuantity > 0 && order.addressConfirmed) {
    order.status = 'Ready to Ship';
  } else if (totalInvoiced > 0) {
    order.status = 'Billed';
  } else if (totalApproved > 0 && totalApproved < totalQuantity) {
    order.status = 'QC Partial Pass';
  } else if (totalApproved >= totalQuantity && totalQuantity > 0) {
    order.status = 'Ready for Billing';
  } else if (anyQcRework) {
    order.status = 'Rework Required';
  } else if (anyQcFailed) {
    order.status = 'QC Failed';
  } else if (allTailorDone) {
    order.status = 'Ready for QC';
  } else if (anyTailoring) {
    order.status = 'Tailoring In Progress';
  } else if (allKarigorDone) {
    order.status = 'Karigor Completed';
  } else if (anyInProgress) {
    order.status = 'Karigor In Progress';
  } else if (order.status !== 'Draft') {
    order.status = 'Pending Production';
  }
  order.updatedAt = nowIso();
}

function upsertCostRecordForItem(db: any, order: any, item: any) {
  if (!Array.isArray(db.customDressCostRecords)) db.customDressCostRecords = [];
  const qty = Math.max(0, num(item.quantity));
  const karigorAcceptedQty = Math.max(0, num(item.karigorReceivedQty));
  const tailorAcceptedQty = Math.max(0, num(item.tailorReceivedQty));
  const karigorRate = Math.max(0, num(item.karigorRateSnapshot));
  const tailorRate = Math.max(0, num(item.tailorRateSnapshot));

  // Real accrued karigor & tailor costs from assignments if present, otherwise qty * snapshot for planned or 0
  const kAssignments = (db.customDressProductionAssignments || []).filter((a: any) => a.orderItemId === item.id);
  const tAssignments = (db.customDressTailorAssignments || []).filter((a: any) => a.orderItemId === item.id);
  const karigorCost =
    kAssignments.length > 0
      ? kAssignments.reduce((s: number, a: any) => s + num(a.payableEarned), 0)
      : karigorAcceptedQty * karigorRate;
  const tailorCost =
    tAssignments.length > 0
      ? tAssignments.reduce((s: number, a: any) => s + num(a.payableEarned), 0)
      : tailorAcceptedQty * tailorRate;

  const materialCost = Math.max(0, num(item.materialCostPerPiece)) * qty;
  const accessoriesCost = Math.max(0, num(item.accessoriesCostPerPiece)) * qty;
  const otherDirectCost = Math.max(0, num(item.otherCostPerPiece)) * qty;
  const totalDirectCost = materialCost + karigorCost + tailorCost + accessoriesCost + otherDirectCost;
  const sellingRevenue = Math.max(0, num(item.unitPrice)) * qty;
  const grossMargin = sellingRevenue - totalDirectCost;

  const existingIdx = db.customDressCostRecords.findIndex((c: any) => c.orderItemId === item.id);
  const rec = {
    id: existingIdx >= 0 ? db.customDressCostRecords[existingIdx].id : uid('cdp-cost'),
    orderId: order.id,
    orderCode: order.orderCode,
    orderItemId: item.id,
    designCode: item.designCode,
    materialCost,
    karigorCost,
    tailorCost,
    accessoriesCost,
    otherDirectCost,
    totalDirectCost,
    sellingRevenue,
    grossMargin,
    notes: existingIdx >= 0 ? db.customDressCostRecords[existingIdx].notes : undefined,
    updatedBy: 'System',
    updatedAt: nowIso(),
  };
  if (existingIdx >= 0) {
    db.customDressCostRecords[existingIdx] = rec;
  } else {
    db.customDressCostRecords.unshift(rec);
  }
}

function checkPermission(db: any, user: any, perm: GranularPermission): boolean {
  if (!user) return false;
  if (user.role === 'Founder' || user.role === 'Super Admin' || user.role === 'Admin') return true;
  if (db?.rolePermissionsOverrides) {
    permissionService.hydrateOverridesFromServer(db.rolePermissionsOverrides);
  }
  const staffMatch = (db?.staff || []).find((s: any) => String(s.id) === String(user.id));
  const staffPerms: string[] | undefined = staffMatch?.grantedPermissions;
  return permissionService.hasPermission(user.role, perm, staffPerms);
}

function requireCdpPerm(req: express.Request, res: express.Response, deps: CustomDressServerDeps, perm: GranularPermission) {
  const user = deps.requireVerifiedAdmin(req, res);
  if (!user) return null;
  // Async check handled inside transaction/handler if needed; return user
  return user;
}

export function registerCustomDressRoutes(app: express.Application, deps: CustomDressServerDeps) {
  const { readDb, withTransaction, verifyCsrf, sanitizeDeep, pushServerNotification } = deps;

  // 1. State Loader
  app.get('/api/custom-dress/state', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const currentDb = await readDb();
    if (!checkPermission(currentDb, user, 'cdp.orders.view') && !checkPermission(currentDb, user, 'cdp.reports.view')) {
      res.status(403).json({ error: 'Permission denied for Custom Dress Production.' });
      return;
    }

    const bundle = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      return {
        state: buildStateBundle(db),
        couriers: (db.couriers || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          status: c.status,
          courierType: c.courierType,
          defaultInsideCharge: c.defaultInsideCharge,
          defaultOutsideCharge: c.defaultOutsideCharge,
        })),
        config: {
          dhakaFee: db.config?.dhakaFee ?? 80,
          subDhakaFee: db.config?.subDhakaFee ?? 100,
          outsideFee: db.config?.outsideFee ?? 150,
          storeName: db.config?.storeName || 'ALVINA',
          storeAddress: db.config?.storeAddress || 'Dhaka, Bangladesh',
          whatsapp: db.config?.whatsapp || '',
        },
        bankMfsAccounts: db.bankMfsAccounts || [],
      };
    });

    res.json({ ok: true, ...bundle });
  });

  // 2. Design Catalog Create / Update
  app.post('/api/custom-dress/designs', verifyCsrf, async (req, res) => {
    const user = requireCdpPerm(req, res, deps, 'cdp.designs.manage');
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.designName || !body.designCode) {
      res.status(400).json({ error: 'Design Code and Design Name are required.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.designs.manage')) {
        return { status: 403, error: 'Missing permission: cdp.designs.manage' };
      }

      const now = nowIso();
      const idx = body.id ? db.customDressDesigns.findIndex((d: any) => d.id === body.id) : -1;
      const codeUpper = String(body.designCode).trim();
      const duplicateCode = db.customDressDesigns.find(
        (d: any, i: number) => i !== idx && String(d.designCode).trim().toLowerCase() === codeUpper.toLowerCase()
      );
      if (duplicateCode) {
        return { status: 400, error: `Design Code "${codeUpper}" already exists in Design Catalog.` };
      }

      const record = {
        id: idx >= 0 ? db.customDressDesigns[idx].id : uid('cdp-des'),
        designCode: codeUpper,
        designName: String(body.designName).trim(),
        category: String(body.category || 'Custom Dress').trim(),
        fabricType: String(body.fabricType || '').trim(),
        workType: String(body.workType || '').trim(),
        imageUrl: body.imageUrl || undefined,
        thumbnailUrl: body.thumbnailUrl || body.imageUrl || undefined,
        availableSizes: Array.isArray(body.availableSizes) && body.availableSizes.length > 0 ? body.availableSizes : ['36', '38', '40', '42', '44', 'Custom'],
        pantOptions: Array.isArray(body.pantOptions) && body.pantOptions.length > 0 ? body.pantOptions : ['Straight Pant', 'Palazzo', 'No Pant'],
        defaultSellingPrice: Math.max(0, num(body.defaultSellingPrice)),
        defaultMaterialCost: Math.max(0, num(body.defaultMaterialCost)),
        defaultKarigorRate: Math.max(0, num(body.defaultKarigorRate, db.customDressSettings.defaultKarigorRate)),
        defaultTailorRate: Math.max(0, num(body.defaultTailorRate, db.customDressSettings.defaultTailorRate)),
        estimatedProductionDays: Math.max(1, num(body.estimatedProductionDays, db.customDressSettings.defaultProductionDays)),
        notes: String(body.notes || ''),
        isActive: body.isActive !== false,
        isArchived: Boolean(body.isArchived),
        createdAt: idx >= 0 ? db.customDressDesigns[idx].createdAt : now,
        updatedAt: now,
      };

      if (idx >= 0) db.customDressDesigns[idx] = record;
      else db.customDressDesigns.unshift(record);

      appendAudit(db, user, idx >= 0 ? 'UPDATE' : 'CREATE', 'custom_dress_design', `Saved Design ${record.designCode} (${record.designName})`, record.id);
      return { status: 200, design: record, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, design: result.design, state: result.state });
  });

  app.post('/api/custom-dress/designs/:id/status', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { isActive, isArchived, duplicate } = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.designs.manage')) return { status: 403, error: 'Permission denied.' };
      const idx = db.customDressDesigns.findIndex((d: any) => d.id === req.params.id);
      if (idx < 0) return { status: 404, error: 'Design not found.' };

      if (duplicate) {
        const src = db.customDressDesigns[idx];
        const copy = {
          ...src,
          id: uid('cdp-des'),
          designCode: `${src.designCode}-COPY-${Math.floor(Math.random() * 90 + 10)}`,
          designName: `${src.designName} (Copy)`,
          createdAt: nowIso(),
          updatedAt: nowIso(),
        };
        db.customDressDesigns.unshift(copy);
        appendAudit(db, user, 'CREATE', 'custom_dress_design', `Duplicated design ${src.designCode} -> ${copy.designCode}`, copy.id);
        return { status: 200, state: buildStateBundle(db) };
      }

      if (typeof isActive === 'boolean') db.customDressDesigns[idx].isActive = isActive;
      if (typeof isArchived === 'boolean') db.customDressDesigns[idx].isArchived = isArchived;
      db.customDressDesigns[idx].updatedAt = nowIso();
      appendAudit(db, user, 'UPDATE', 'custom_dress_design', `Updated design status for ${db.customDressDesigns[idx].designCode}`, req.params.id);
      return { status: 200, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // 3. Order Book Create / Edit (Multi-Design Supported + Snapshot Pricing)
  app.post('/api/custom-dress/orders', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const isEdit = Boolean(body.id);

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const normalizedPhone = normalizeBdPhone(customerPhone);
    const itemsInput = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !normalizedPhone) {
      res.status(400).json({ error: 'Customer Name and valid Phone Number are required.' });
      return;
    }
    if (itemsInput.length === 0) {
      res.status(400).json({ error: 'At least one design item is required in the order.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      const reqPerm: GranularPermission = isEdit ? 'cdp.orders.edit' : 'cdp.orders.create';
      if (!checkPermission(db, user, reqPerm)) return { status: 403, error: `Permission denied: ${reqPerm}` };

      const existingIdx = isEdit ? db.customDressOrders.findIndex((o: any) => o.id === body.id) : -1;
      if (isEdit && existingIdx < 0) return { status: 404, error: 'Order not found.' };

      const existingOrder = existingIdx >= 0 ? db.customDressOrders[existingIdx] : null;
      const settings = db.customDressSettings;
      const now = nowIso();
      const orderId = existingOrder ? existingOrder.id : uid('cdp-ord');

      let orderCode = existingOrder?.orderCode;
      let serialNo = existingOrder?.serialNo;
      if (!orderCode) {
        const nextNum = num(settings.nextOrderNumber, 10001);
        orderCode = `${settings.orderPrefix || 'ALV-ORD-'}${nextNum}`;
        settings.nextOrderNumber = nextNum + 1;
        serialNo = db.customDressOrders.reduce((m: number, o: any) => Math.max(m, num(o.serialNo)), 0) + 1;
      }

      // Check existing CRM customer / duplicate phone warning (never auto-merge different names)
      const matchingCustomers = (db.customers || []).filter((c: any) => normalizeBdPhone(c.phone) === normalizedPhone);
      const existingOrderWithPhone = db.customDressOrders.find((o: any) => o.id !== orderId && o.normalizedPhone === normalizedPhone);
      const duplicateWarning = matchingCustomers.length > 0 || Boolean(existingOrderWithPhone);

      const items = itemsInput.map((rawItem: any) => {
        const prevItem = existingOrder?.items?.find((pi: any) => pi.id === rawItem.id);
        const catalogMatch = db.customDressDesigns.find(
          (d: any) => d.id === rawItem.designId || String(d.designCode).toLowerCase() === String(rawItem.designCode || '').toLowerCase()
        );
        const quantity = Math.max(1, num(rawItem.quantity, 1));
        const unitPrice = Math.max(0, num(rawItem.unitPrice, catalogMatch?.defaultSellingPrice ?? 0));
        return {
          id: prevItem?.id || uid('cdp-item'),
          customDressOrderId: orderId,
          designId: rawItem.designId || catalogMatch?.id || undefined,
          designCode: String(rawItem.designCode || catalogMatch?.designCode || 'CUSTOM').trim(),
          designName: String(rawItem.designName || catalogMatch?.designName || 'Custom Dress').trim(),
          imageUrl: rawItem.imageUrl || catalogMatch?.imageUrl || undefined,
          quantity,
          dressSize: String(rawItem.dressSize || '38').trim(),
          pantSize: String(rawItem.pantSize || '').trim(),
          pantLength: String(rawItem.pantLength || '').trim(),
          customMeasurements: String(rawItem.customMeasurements || '').trim(),
          unitPrice,
          lineTotal: quantity * unitPrice,
          // Preserve snapshot pricing on edit unless explicitly overridden before production
          materialCostPerPiece: prevItem
            ? num(rawItem.materialCostPerPiece, prevItem.materialCostPerPiece)
            : Math.max(0, num(rawItem.materialCostPerPiece, catalogMatch?.defaultMaterialCost ?? 0)),
          karigorRateSnapshot: prevItem
            ? num(prevItem.karigorRateSnapshot)
            : Math.max(0, num(rawItem.karigorRateSnapshot, catalogMatch?.defaultKarigorRate ?? settings.defaultKarigorRate)),
          tailorRateSnapshot: prevItem
            ? num(prevItem.tailorRateSnapshot)
            : Math.max(0, num(rawItem.tailorRateSnapshot, catalogMatch?.defaultTailorRate ?? settings.defaultTailorRate)),
          accessoriesCostPerPiece: Math.max(0, num(rawItem.accessoriesCostPerPiece, prevItem?.accessoriesCostPerPiece ?? 0)),
          otherCostPerPiece: Math.max(0, num(rawItem.otherCostPerPiece, prevItem?.otherCostPerPiece ?? 0)),
          karigorAssignedQty: prevItem?.karigorAssignedQty || 0,
          karigorSentQty: prevItem?.karigorSentQty || 0,
          karigorReceivedQty: prevItem?.karigorReceivedQty || 0,
          karigorRejectedQty: prevItem?.karigorRejectedQty || 0,
          karigorDamagedQty: prevItem?.karigorDamagedQty || 0,
          tailorAssignedQty: prevItem?.tailorAssignedQty || 0,
          tailorSentQty: prevItem?.tailorSentQty || 0,
          tailorReceivedQty: prevItem?.tailorReceivedQty || 0,
          tailorRejectedQty: prevItem?.tailorRejectedQty || 0,
          tailorDamagedQty: prevItem?.tailorDamagedQty || 0,
          qcApprovedQty: prevItem?.qcApprovedQty || 0,
          qcFailedQty: prevItem?.qcFailedQty || 0,
          qcReworkQty: prevItem?.qcReworkQty || 0,
          invoicedQty: prevItem?.invoicedQty || 0,
          status: prevItem?.status || (body.isDraft ? 'Draft' : 'Pending Production'),
          karigorId: prevItem?.karigorId,
          karigorName: prevItem?.karigorName,
          tailorId: prevItem?.tailorId,
          tailorName: prevItem?.tailorName,
          notes: String(rawItem.notes || '').trim(),
          createdAt: prevItem?.createdAt || now,
          updatedAt: now,
        };
      });

      const manualAddress = String(body.deliveryAddress || '').trim();
      const deliveryZone = body.deliveryZone || existingOrder?.deliveryZone || 'dhaka';
      const defaultFee =
        deliveryZone === 'dhaka'
          ? num(db.config?.dhakaFee, 80)
          : deliveryZone === 'sub_dhaka'
          ? num(db.config?.subDhakaFee, 100)
          : num(db.config?.outsideFee, 150);

      const orderRecord: any = {
        ...(existingOrder || {}),
        id: orderId,
        orderCode,
        serialNo: existingOrder?.serialNo || serialNo,
        orderDate: String(body.orderDate || existingOrder?.orderDate || todayStr()),
        orderSource: body.orderSource || existingOrder?.orderSource || 'Manual',
        customerId: body.customerId || existingOrder?.customerId || (matchingCustomers[0]?.id ? String(matchingCustomers[0].id) : undefined),
        customerName,
        customerPhone,
        normalizedPhone,
        customerAltPhone: String(body.customerAltPhone || '').trim() || undefined,
        deliveryAddressId: body.deliveryAddressId || existingOrder?.deliveryAddressId,
        deliveryAddress: manualAddress || existingOrder?.deliveryAddress || '',
        deliveryCity: String(body.deliveryCity || existingOrder?.deliveryCity || '').trim() || undefined,
        deliveryArea: String(body.deliveryArea || existingOrder?.deliveryArea || '').trim() || undefined,
        deliveryZone,
        addressConfirmed: Boolean(manualAddress || existingOrder?.addressConfirmed),
        totalQuantity: 0,
        subtotalAmount: 0,
        discountAmount: Math.max(0, num(body.discountAmount, existingOrder?.discountAmount ?? 0)),
        advanceAmount: Math.max(0, num(body.advanceAmount, existingOrder?.advanceAmount ?? 0)),
        deliveryCharge: body.deliveryCharge !== undefined ? Math.max(0, num(body.deliveryCharge)) : existingOrder?.deliveryCharge ?? defaultFee,
        taxAmount: Math.max(0, num(body.taxAmount, existingOrder?.taxAmount ?? 0)),
        grandTotal: 0,
        dueAmount: 0,
        status: existingOrder?.status || (body.isDraft ? 'Draft' : 'Pending Production'),
        billingStatus: existingOrder?.billingStatus || 'Pending Production',
        courierStatus: existingOrder?.courierStatus || 'Not Booked',
        expectedDeliveryDate: body.expectedDeliveryDate || existingOrder?.expectedDeliveryDate,
        specialNote: String(body.specialNote || '').trim(),
        createdBy: existingOrder?.createdBy || user.name || 'Admin Desk',
        createdAt: existingOrder?.createdAt || now,
        updatedAt: now,
        items,
      };

      // If manual address provided & not yet in reusable address list, save as manual entry
      if (manualAddress) {
        const hasExactAddr = db.customDressCustomerAddresses.some(
          (a: any) => a.normalizedPhone === normalizedPhone && a.fullAddress.trim().toLowerCase() === manualAddress.toLowerCase()
        );
        if (!hasExactAddr) {
          const addrRec = {
            id: uid('cdp-addr'),
            customerId: orderRecord.customerId,
            customerPhone,
            normalizedPhone,
            label: 'Primary Delivery',
            recipientName: customerName,
            recipientPhone: customerPhone,
            fullAddress: manualAddress,
            city: orderRecord.deliveryCity,
            area: orderRecord.deliveryArea,
            deliveryZone,
            isDefault: !db.customDressCustomerAddresses.some((a: any) => a.normalizedPhone === normalizedPhone),
            source: 'Manual Staff Entry',
            createdBy: user.name || 'Admin Desk',
            createdAt: now,
            updatedAt: now,
          };
          db.customDressCustomerAddresses.unshift(addrRec);
          orderRecord.deliveryAddressId = addrRec.id;
        }
      }

      recomputeOrderAggregates(db, orderRecord);

      if (existingIdx >= 0) db.customDressOrders[existingIdx] = orderRecord;
      else db.customDressOrders.unshift(orderRecord);

      appendAudit(db, user, isEdit ? 'UPDATE' : 'CREATE', 'custom_dress_order', `${isEdit ? 'Updated' : 'Created'} Custom Dress Order ${orderRecord.orderCode} (${orderRecord.customerName})`, orderRecord.id);
      if (!isEdit) {
        pushServerNotification(db, {
          type: 'order',
          title: `New Custom Dress Order ${orderRecord.orderCode}`,
          message: `${orderRecord.customerName} (${orderRecord.totalQuantity} pcs) via ${orderRecord.orderSource}`,
          linkPage: 'cdp_order_book',
        });
      }

      return { status: 200, order: orderRecord, duplicateWarning, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, order: result.order, duplicateWarning: result.duplicateWarning, state: result.state });
  });

  app.post('/api/custom-dress/orders/:id/duplicate', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.orders.create')) return { status: 403, error: 'Permission denied.' };
      const src = db.customDressOrders.find((o: any) => o.id === req.params.id);
      if (!src) return { status: 404, error: 'Source order not found.' };

      const now = nowIso();
      const orderId = uid('cdp-ord');
      const nextNum = num(db.customDressSettings.nextOrderNumber, 10001);
      const orderCode = `${db.customDressSettings.orderPrefix || 'ALV-ORD-'}${nextNum}`;
      db.customDressSettings.nextOrderNumber = nextNum + 1;
      const serialNo = db.customDressOrders.reduce((m: number, o: any) => Math.max(m, num(o.serialNo)), 0) + 1;

      const copy: any = {
        ...src,
        id: orderId,
        orderCode,
        serialNo,
        orderDate: todayStr(),
        status: 'Pending Production',
        billingStatus: 'Pending Production',
        courierStatus: 'Not Booked',
        latestInvoiceId: undefined,
        latestInvoiceNumber: undefined,
        linkedMainOrderId: undefined,
        linkedMainOrderNumber: undefined,
        courierName: undefined,
        courierTrackingNumber: undefined,
        courierConsignmentId: undefined,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
        items: (src.items || []).map((it: any) => ({
          ...it,
          id: uid('cdp-item'),
          customDressOrderId: orderId,
          karigorAssignedQty: 0,
          karigorSentQty: 0,
          karigorReceivedQty: 0,
          karigorRejectedQty: 0,
          karigorDamagedQty: 0,
          tailorAssignedQty: 0,
          tailorSentQty: 0,
          tailorReceivedQty: 0,
          tailorRejectedQty: 0,
          tailorDamagedQty: 0,
          qcApprovedQty: 0,
          qcFailedQty: 0,
          qcReworkQty: 0,
          invoicedQty: 0,
          karigorId: undefined,
          karigorName: undefined,
          tailorId: undefined,
          tailorName: undefined,
          status: 'Pending Production',
          createdAt: now,
          updatedAt: now,
        })),
      };
      recomputeOrderAggregates(db, copy);
      db.customDressOrders.unshift(copy);
      appendAudit(db, user, 'CREATE', 'custom_dress_order', `Duplicated order ${src.orderCode} -> ${copy.orderCode}`, copy.id);
      return { status: 200, order: copy, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, order: result.order, state: result.state });
  });

  app.post('/api/custom-dress/orders/:id/cancel', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { reason } = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.orders.cancel')) return { status: 403, error: 'Missing permission: cdp.orders.cancel' };
      const order = db.customDressOrders.find((o: any) => o.id === req.params.id);
      if (!order) return { status: 404, error: 'Order not found.' };
      if (order.billingStatus === 'Billed' && order.courierStatus === 'Delivered') {
        return { status: 400, error: 'Delivered orders cannot be cancelled here.' };
      }
      order.status = 'Cancelled';
      order.cancelledAt = nowIso();
      order.cancelledReason = String(reason || 'Cancelled by staff').trim();
      order.items = (order.items || []).map((it: any) => ({ ...it, status: 'Cancelled', updatedAt: nowIso() }));
      order.updatedAt = nowIso();
      appendAudit(db, user, 'CANCEL', 'custom_dress_order', `Cancelled ${order.orderCode}: ${order.cancelledReason}`, order.id);
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // 4. Google Sheet CSV / TSV Batch Importer
  app.post('/api/custom-dress/orders/import', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { fileName, rows } = sanitizeDeep(req.body || {}, false);
    if (!Array.isArray(rows) || rows.length === 0) {
      res.status(400).json({ error: 'Import requires at least one valid row.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.import.run')) return { status: 403, error: 'Missing permission: cdp.import.run' };

      const batchCode = `IMP-${Date.now().toString().slice(-6)}`;
      const errors: string[] = [];
      let importedCount = 0;
      let skippedCount = 0;
      let duplicateWarningsCount = 0;

      rows.forEach((r: any, idx: number) => {
        const rowNum = idx + 1;
        const customerName = String(r.customerName || r.name || '').trim();
        const customerPhone = String(r.customerPhone || r.phone || '').trim();
        const normalizedPhone = normalizeBdPhone(customerPhone);
        const designName = String(r.designName || r.design || r.designCode || '').trim();

        if (!customerName || !normalizedPhone || !designName) {
          skippedCount++;
          errors.push(`Row ${rowNum}: Missing Customer Name, Phone, or Design.`);
          return;
        }

        const hasPhoneInDb =
          (db.customers || []).some((c: any) => normalizeBdPhone(c.phone) === normalizedPhone) ||
          db.customDressOrders.some((o: any) => o.normalizedPhone === normalizedPhone);
        if (hasPhoneInDb) duplicateWarningsCount++;

        const matchedDesign = db.customDressDesigns.find(
          (d: any) =>
            String(d.designCode).toLowerCase() === String(r.designCode || designName).toLowerCase() ||
            String(d.designName).toLowerCase() === designName.toLowerCase()
        );

        const orderId = uid('cdp-ord');
        const nextNum = num(db.customDressSettings.nextOrderNumber, 10001);
        const orderCode = `${db.customDressSettings.orderPrefix || 'ALV-ORD-'}${nextNum}`;
        db.customDressSettings.nextOrderNumber = nextNum + 1;
        const serialNo = db.customDressOrders.reduce((m: number, o: any) => Math.max(m, num(o.serialNo)), 0) + 1;
        const qty = Math.max(1, num(r.quantity, 1));
        const unitPrice = Math.max(0, num(r.unitPrice ?? r.totalPrice, matchedDesign?.defaultSellingPrice ?? 0));
        const now = nowIso();
        const addrText = String(r.deliveryAddress || r.address || '').trim();

        const item = {
          id: uid('cdp-item'),
          customDressOrderId: orderId,
          designId: matchedDesign?.id,
          designCode: String(r.designCode || matchedDesign?.designCode || designName.slice(0, 12).toUpperCase()),
          designName: matchedDesign?.designName || designName,
          imageUrl: matchedDesign?.imageUrl,
          quantity: qty,
          dressSize: String(r.dressSize || '38'),
          pantSize: String(r.pantSize || ''),
          unitPrice,
          lineTotal: qty * unitPrice,
          materialCostPerPiece: matchedDesign?.defaultMaterialCost ?? 0,
          karigorRateSnapshot: matchedDesign?.defaultKarigorRate ?? db.customDressSettings.defaultKarigorRate,
          tailorRateSnapshot: matchedDesign?.defaultTailorRate ?? db.customDressSettings.defaultTailorRate,
          accessoriesCostPerPiece: 0,
          otherCostPerPiece: 0,
          karigorAssignedQty: 0,
          karigorSentQty: 0,
          karigorReceivedQty: 0,
          karigorRejectedQty: 0,
          karigorDamagedQty: 0,
          tailorAssignedQty: 0,
          tailorSentQty: 0,
          tailorReceivedQty: 0,
          tailorRejectedQty: 0,
          tailorDamagedQty: 0,
          qcApprovedQty: 0,
          qcFailedQty: 0,
          qcReworkQty: 0,
          invoicedQty: 0,
          status: 'Pending Production',
          createdAt: now,
          updatedAt: now,
        };

        const orderRecord: any = {
          id: orderId,
          orderCode,
          serialNo,
          orderDate: String(r.orderDate || r.date || todayStr()),
          orderSource: ['Facebook Page', 'Website', 'WhatsApp', 'Manual'].includes(r.orderSource) ? r.orderSource : 'Manual',
          customerName,
          customerPhone,
          normalizedPhone,
          deliveryAddress: addrText,
          deliveryZone: 'dhaka',
          addressConfirmed: Boolean(addrText),
          totalQuantity: qty,
          subtotalAmount: qty * unitPrice,
          discountAmount: Math.max(0, num(r.discountAmount, 0)),
          advanceAmount: Math.max(0, num(r.advanceAmount, 0)),
          deliveryCharge: Math.max(0, num(r.deliveryCharge, db.config?.dhakaFee ?? 80)),
          taxAmount: 0,
          grandTotal: 0,
          dueAmount: 0,
          status: 'Pending Production',
          billingStatus: 'Pending Production',
          courierStatus: 'Not Booked',
          specialNote: String(r.specialNote || r.note || ''),
          importedFromSheet: true,
          importBatchId: batchCode,
          createdBy: user.name || 'Admin Desk',
          createdAt: now,
          updatedAt: now,
          items: [item],
        };

        recomputeOrderAggregates(db, orderRecord);
        db.customDressOrders.unshift(orderRecord);
        importedCount++;
      });

      const log = {
        id: uid('cdp-imp'),
        batchCode,
        fileName: String(fileName || 'sheet_import.csv'),
        totalRows: rows.length,
        importedCount,
        skippedCount,
        duplicateWarningsCount,
        errors,
        importedBy: user.name || 'Admin Desk',
        createdAt: nowIso(),
      };
      db.customDressImportLogs.unshift(log);
      appendAudit(db, user, 'IMPORT', 'custom_dress_order', `Imported ${importedCount}/${rows.length} rows (${batchCode})`, log.id);
      return { status: 200, log, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, log: result.log, state: result.state });
  });

  // 5. Karigors & Production Assignments / Partial Receiving / Per-Piece Finance Payment
  app.post('/api/custom-dress/karigors', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.name || !body.phone) {
      res.status(400).json({ error: 'Karigor Name and Phone are required.' });
      return;
    }
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.production.assign_karigor') && !checkPermission(db, user, 'cdp.karigor.payments.record')) {
        return { status: 403, error: 'Permission denied.' };
      }
      const now = nowIso();
      const idx = body.id ? db.customDressKarigors.findIndex((k: any) => k.id === body.id) : -1;
      const rec = {
        id: idx >= 0 ? db.customDressKarigors[idx].id : uid('cdp-kar'),
        karigorCode: idx >= 0 ? db.customDressKarigors[idx].karigorCode : `KAR-${101 + db.customDressKarigors.length}`,
        name: String(body.name).trim(),
        phone: String(body.phone).trim(),
        address: String(body.address || '').trim(),
        specialty: body.specialty || 'Handwork',
        paymentType: 'Per Piece',
        defaultRatePerPiece: Math.max(0, num(body.defaultRatePerPiece, db.customDressSettings.defaultKarigorRate)),
        bkashNumber: String(body.bkashNumber || '').trim() || undefined,
        nagadNumber: String(body.nagadNumber || '').trim() || undefined,
        bankDetails: String(body.bankDetails || '').trim() || undefined,
        status: body.status === 'Inactive' ? 'Inactive' : 'Active',
        notes: String(body.notes || '').trim(),
        createdAt: idx >= 0 ? db.customDressKarigors[idx].createdAt : now,
        updatedAt: now,
      };
      if (idx >= 0) db.customDressKarigors[idx] = rec;
      else db.customDressKarigors.unshift(rec);
      appendAudit(db, user, idx >= 0 ? 'UPDATE' : 'CREATE', 'custom_dress_karigor', `Saved Karigor ${rec.name} (${rec.karigorCode})`, rec.id);
      return { status: 200, karigor: rec, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, karigor: result.karigor, state: result.state });
  });

  app.post('/api/custom-dress/production/assign', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.production.assign_karigor')) return { status: 403, error: 'Missing permission: cdp.production.assign_karigor' };

      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order || order.status === 'Cancelled') return { status: 404, error: 'Active order not found.' };
      const item = (order.items || []).find((i: any) => i.id === body.orderItemId);
      if (!item) return { status: 404, error: 'Order item not found.' };
      const karigor = db.customDressKarigors.find((k: any) => k.id === body.karigorId);
      if (!karigor || karigor.status !== 'Active') return { status: 400, error: 'Active Karigor must be selected.' };

      const alreadyActiveAssigned = (db.customDressProductionAssignments || [])
        .filter((a: any) => a.orderItemId === item.id && a.status !== 'Cancelled')
        .reduce((s: number, a: any) => s + num(a.assignedQuantity), 0);
      const remainingToAssign = Math.max(0, num(item.quantity) - alreadyActiveAssigned);
      const assignQty = Math.max(1, num(body.assignedQuantity, remainingToAssign));
      if (assignQty > remainingToAssign) {
        return { status: 400, error: `Cannot assign ${assignQty} pcs. Only ${remainingToAssign} unassigned pcs remain on ${item.designCode}.` };
      }

      const agreedRate = Math.max(0, num(body.agreedRatePerPiece, item.karigorRateSnapshot || karigor.defaultRatePerPiece));
      const now = nowIso();
      const sendImmediately = Boolean(body.markWorkSentNow);
      const assignment = {
        id: uid('cdp-pa'),
        assignmentCode: `PA-${Date.now().toString().slice(-6)}`,
        orderId: order.id,
        orderCode: order.orderCode,
        orderItemId: item.id,
        designCode: item.designCode,
        designName: item.designName,
        customerName: order.customerName,
        karigorId: karigor.id,
        karigorName: karigor.name,
        assignedQuantity: assignQty,
        sentQuantity: sendImmediately ? assignQty : 0,
        receivedQuantity: 0,
        acceptedQuantity: 0,
        rejectedQuantity: 0,
        damagedQuantity: 0,
        pendingQuantity: assignQty,
        agreedRatePerPiece: agreedRate,
        payableEarned: 0,
        assignedDate: String(body.assignedDate || todayStr()),
        sentDate: sendImmediately ? todayStr() : undefined,
        expectedCompletionDate: body.expectedCompletionDate || undefined,
        status: sendImmediately ? 'Work Sent' : 'Assigned',
        notes: String(body.notes || '').trim(),
        assignedBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
      };
      db.customDressProductionAssignments.unshift(assignment);

      item.karigorAssignedQty = alreadyActiveAssigned + assignQty;
      if (sendImmediately) item.karigorSentQty = num(item.karigorSentQty) + assignQty;
      item.karigorId = karigor.id;
      item.karigorName = karigor.name;
      item.karigorRateSnapshot = agreedRate;
      recomputeOrderAggregates(db, order);

      appendAudit(db, user, 'ASSIGN', 'custom_dress_production', `Assigned ${assignQty} pcs of ${item.designCode} (${order.orderCode}) to Karigor ${karigor.name} @ ৳${agreedRate}/pc`, assignment.id);
      return { status: 200, assignment, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, assignment: result.assignment, state: result.state });
  });

  app.post('/api/custom-dress/production/:assignmentId/send', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { sentQuantity, sentDate, notes } = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.production.send_work')) return { status: 403, error: 'Missing permission: cdp.production.send_work' };
      const pa = db.customDressProductionAssignments.find((a: any) => a.id === req.params.assignmentId);
      if (!pa) return { status: 404, error: 'Assignment not found.' };
      const qtyToSend = Math.max(1, num(sentQuantity, pa.assignedQuantity - pa.sentQuantity));
      if (pa.sentQuantity + qtyToSend > pa.assignedQuantity) {
        return { status: 400, error: 'Sent quantity cannot exceed assigned quantity.' };
      }
      pa.sentQuantity += qtyToSend;
      pa.sentDate = sentDate || todayStr();
      pa.status = 'Work Sent';
      if (notes) pa.notes = String(notes);
      pa.updatedAt = nowIso();

      const order = db.customDressOrders.find((o: any) => o.id === pa.orderId);
      const item = order?.items?.find((i: any) => i.id === pa.orderItemId);
      if (item) {
        item.karigorSentQty = num(item.karigorSentQty) + qtyToSend;
        recomputeOrderAggregates(db, order);
      }
      appendAudit(db, user, 'UPDATE', 'custom_dress_production', `Sent ${qtyToSend} pcs to Karigor ${pa.karigorName} (${pa.assignmentCode})`, pa.id);
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  app.post('/api/custom-dress/production/:assignmentId/receive', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.production.receive_work')) return { status: 403, error: 'Missing permission: cdp.production.receive_work' };
      const pa = db.customDressProductionAssignments.find((a: any) => a.id === req.params.assignmentId);
      if (!pa) return { status: 404, error: 'Production assignment not found.' };
      if (pa.status === 'Cancelled') return { status: 400, error: 'Cancelled assignment cannot be received.' };

      const accepted = Math.max(0, num(body.acceptedQuantity));
      const rejected = Math.max(0, num(body.rejectedQuantity));
      const damaged = Math.max(0, num(body.damagedQuantity));
      const receivedNow = accepted + rejected + damaged;
      if (receivedNow <= 0) return { status: 400, error: 'Enter at least 1 accepted, rejected, or damaged piece.' };

      const remainingPending = Math.max(0, pa.assignedQuantity - pa.receivedQuantity);
      if (receivedNow > remainingPending) {
        return { status: 400, error: `Received quantity (${receivedNow}) exceeds pending quantity (${remainingPending}).` };
      }
      if (!db.customDressSettings.allowPartialProductionReceiving && receivedNow < remainingPending) {
        return { status: 400, error: 'Partial production receiving is disabled in settings.' };
      }

      const payableAmount = accepted * num(pa.agreedRatePerPiece);
      const now = nowIso();
      const receivingRow = {
        id: uid('cdp-prec'),
        assignmentId: pa.id,
        orderId: pa.orderId,
        orderCode: pa.orderCode,
        orderItemId: pa.orderItemId,
        karigorId: pa.karigorId,
        karigorName: pa.karigorName,
        designCode: pa.designCode,
        receivedDate: String(body.receivedDate || todayStr()),
        receivedQuantity: receivedNow,
        acceptedQuantity: accepted,
        rejectedQuantity: rejected,
        damagedQuantity: damaged,
        reworkRequested: Boolean(body.reworkRequested || rejected > 0),
        ratePerPiece: pa.agreedRatePerPiece,
        payableAmount,
        notes: String(body.notes || '').trim(),
        receivedBy: user.name || 'Admin Desk',
        createdAt: now,
      };
      // Append-only history row
      db.customDressProductionReceivings.unshift(receivingRow);

      pa.receivedQuantity += receivedNow;
      pa.acceptedQuantity += accepted;
      pa.rejectedQuantity += rejected;
      pa.damagedQuantity += damaged;
      pa.pendingQuantity = Math.max(0, pa.assignedQuantity - pa.receivedQuantity);
      // ONLY accepted pieces qualify for Karigor payable
      pa.payableEarned = pa.acceptedQuantity * num(pa.agreedRatePerPiece);
      pa.status = pa.pendingQuantity === 0 ? (rejected > 0 && accepted === 0 ? 'Rework' : 'Completed') : 'Partially Received';
      pa.updatedAt = now;

      const order = db.customDressOrders.find((o: any) => o.id === pa.orderId);
      const item = order?.items?.find((i: any) => i.id === pa.orderItemId);
      if (item && order) {
        item.karigorReceivedQty = num(item.karigorReceivedQty) + accepted;
        item.karigorRejectedQty = num(item.karigorRejectedQty) + rejected;
        item.karigorDamagedQty = num(item.karigorDamagedQty) + damaged;
        recomputeOrderAggregates(db, order);
      }

      appendAudit(db, user, 'RECEIVE', 'custom_dress_production', `Received ${accepted} accepted (${rejected} rejected, ${damaged} damaged) from ${pa.karigorName} on ${pa.orderCode}. Payable +৳${payableAmount}`, receivingRow.id);
      return { status: 200, receiving: receivingRow, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, receiving: result.receiving, state: result.state });
  });

  app.post('/api/custom-dress/karigors/:karigorId/payments', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const amount = num(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.karigor.payments.record')) return { status: 403, error: 'Missing permission: cdp.karigor.payments.record' };
      const karigor = db.customDressKarigors.find((k: any) => k.id === req.params.karigorId);
      if (!karigor) return { status: 404, error: 'Karigor not found.' };

      if (body.idempotencyKey && db.customDressKarigorPayments.some((p: any) => p.idempotencyKey === body.idempotencyKey)) {
        return { status: 200, duplicatePrevented: true, state: buildStateBundle(db) };
      }

      const assignments = db.customDressProductionAssignments.filter((a: any) => a.karigorId === karigor.id && a.status !== 'Cancelled');
      const totalEarned = assignments.reduce((s: number, a: any) => s + num(a.payableEarned), 0);
      const totalPaid = db.customDressKarigorPayments.filter((p: any) => p.karigorId === karigor.id).reduce((s: number, p: any) => s + num(p.amount), 0);
      const remainingDue = Math.max(0, totalEarned - totalPaid);
      if (amount > remainingDue + 0.01) {
        return { status: 400, error: `Payment ৳${amount} exceeds verified Karigor due balance (৳${remainingDue}).` };
      }

      const now = nowIso();
      const paymentDate = String(body.paymentDate || todayStr());
      const paymentMethod = body.paymentMethod || 'Cash';
      const paymentCode = `KPAY-${Date.now().toString().slice(-6)}`;

      // Sync to existing ALVINA Finance: Expenses + Financial Transactions
      const expenseId = Date.now() + Math.floor(Math.random() * 900);
      const finTxId = uid('fin-tx-kar');
      const expenseRecord = {
        id: expenseId,
        date: paymentDate,
        category: 'Karigor Production Labor',
        businessCategory: 'Dress',
        accountId: body.accountId || undefined,
        amount,
        paidTo: `${karigor.name} (${karigor.karigorCode})`,
        method: paymentMethod,
        receiptNo: paymentCode,
        status: 'Paid',
        approvalStatus: 'Approved',
        approvedBy: user.name || 'Admin Desk',
        approvalDate: paymentDate,
        note: `Custom Dress Karigor Per-Piece Payment${body.periodLabel ? ` (${body.periodLabel})` : ''}${body.notes ? ` — ${body.notes}` : ''}`,
        createdBy: user.name || 'Admin Desk',
      };
      if (!Array.isArray(db.expenses)) db.expenses = [];
      db.expenses.unshift(expenseRecord);

      if (!Array.isArray(db.financialTransactions)) db.financialTransactions = [];
      db.financialTransactions.unshift({
        id: finTxId,
        transactionCode: paymentCode,
        date: paymentDate,
        type: 'Expense',
        businessCategory: 'Dress',
        partyName: karigor.name,
        partyPhone: karigor.phone,
        referenceType: 'Expense',
        referenceId: String(expenseId),
        referenceNumber: paymentCode,
        paymentMethod,
        accountId: body.accountId || undefined,
        amount,
        fee: 0,
        netAmount: amount,
        status: 'Completed',
        trxId: body.referenceNo || undefined,
        notes: expenseRecord.note,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
      });

      if (body.accountId && Array.isArray(db.bankMfsAccounts)) {
        const acc = db.bankMfsAccounts.find((a: any) => a.id === body.accountId);
        if (acc) acc.balance = num(acc.balance) - amount;
      }

      const payment = {
        id: uid('cdp-kpay'),
        paymentCode,
        karigorId: karigor.id,
        karigorName: karigor.name,
        paymentDate,
        periodLabel: String(body.periodLabel || '').trim() || undefined,
        piecesCovered: Math.max(0, num(body.piecesCovered)),
        amount,
        paymentMethod,
        accountId: body.accountId || undefined,
        referenceNo: String(body.referenceNo || '').trim() || undefined,
        notes: String(body.notes || '').trim(),
        financeExpenseId: expenseId,
        financeTransactionId: finTxId,
        idempotencyKey: body.idempotencyKey || undefined,
        recordedBy: user.name || 'Admin Desk',
        createdAt: now,
      };
      db.customDressKarigorPayments.unshift(payment);

      appendAudit(db, user, 'PAYMENT', 'custom_dress_karigor', `Recorded Karigor payment ৳${amount} to ${karigor.name} (${paymentCode})`, payment.id);
      pushServerNotification(db, {
        type: 'payment',
        title: `Karigor Payment ${paymentCode}`,
        message: `Paid ৳${amount} to ${karigor.name} via ${paymentMethod}`,
        linkPage: 'cdp_karigors',
      });
      return { status: 200, payment, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, payment: result.payment, state: result.state });
  });

  // 6. Tailors & Tailoring Assignments / Partial Receiving / Per-Piece Finance Payment
  app.post('/api/custom-dress/tailors', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    if (!body.name || !body.phone) {
      res.status(400).json({ error: 'Tailor Name and Phone are required.' });
      return;
    }
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.tailoring.assign') && !checkPermission(db, user, 'cdp.tailor.payments.record')) {
        return { status: 403, error: 'Permission denied.' };
      }
      const now = nowIso();
      const idx = body.id ? db.customDressTailors.findIndex((t: any) => t.id === body.id) : -1;
      const rec = {
        id: idx >= 0 ? db.customDressTailors[idx].id : uid('cdp-tail'),
        tailorCode: idx >= 0 ? db.customDressTailors[idx].tailorCode : `TAI-${201 + db.customDressTailors.length}`,
        name: String(body.name).trim(),
        phone: String(body.phone).trim(),
        shopOrLocation: String(body.shopOrLocation || '').trim(),
        specialty: String(body.specialty || 'Custom Dress & Finishing').trim(),
        paymentType: 'Per Piece',
        defaultSewingRatePerPiece: Math.max(0, num(body.defaultSewingRatePerPiece, db.customDressSettings.defaultTailorRate)),
        bkashNumber: String(body.bkashNumber || '').trim() || undefined,
        nagadNumber: String(body.nagadNumber || '').trim() || undefined,
        bankDetails: String(body.bankDetails || '').trim() || undefined,
        status: body.status === 'Inactive' ? 'Inactive' : 'Active',
        notes: String(body.notes || '').trim(),
        createdAt: idx >= 0 ? db.customDressTailors[idx].createdAt : now,
        updatedAt: now,
      };
      if (idx >= 0) db.customDressTailors[idx] = rec;
      else db.customDressTailors.unshift(rec);
      appendAudit(db, user, idx >= 0 ? 'UPDATE' : 'CREATE', 'custom_dress_tailor', `Saved Tailor ${rec.name} (${rec.tailorCode})`, rec.id);
      return { status: 200, tailor: rec, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, tailor: result.tailor, state: result.state });
  });

  app.post('/api/custom-dress/tailoring/assign', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.tailoring.assign')) return { status: 403, error: 'Missing permission: cdp.tailoring.assign' };
      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order || order.status === 'Cancelled') return { status: 404, error: 'Active order not found.' };
      const item = (order.items || []).find((i: any) => i.id === body.orderItemId);
      if (!item) return { status: 404, error: 'Order item not found.' };
      const tailor = db.customDressTailors.find((t: any) => t.id === body.tailorId);
      if (!tailor || tailor.status !== 'Active') return { status: 400, error: 'Active Tailor must be selected.' };

      const alreadyTailorAssigned = (db.customDressTailorAssignments || [])
        .filter((a: any) => a.orderItemId === item.id && a.status !== 'Cancelled')
        .reduce((s: number, a: any) => s + num(a.assignedQuantity), 0);
      // Critical guard: Tailor cannot receive more pieces than accepted from Karigor
      const availableForTailor = Math.max(0, num(item.karigorReceivedQty) - alreadyTailorAssigned);
      if (availableForTailor <= 0) {
        return { status: 400, error: 'No Karigor-received pieces are ready for Tailoring yet.' };
      }
      const assignQty = Math.max(1, num(body.assignedQuantity, availableForTailor));
      if (assignQty > availableForTailor) {
        return { status: 400, error: `Cannot assign ${assignQty} pcs. Only ${availableForTailor} Karigor-completed pcs are available for Tailoring.` };
      }

      const agreedRate = Math.max(0, num(body.agreedRatePerPiece, item.tailorRateSnapshot || tailor.defaultSewingRatePerPiece));
      const now = nowIso();
      const sendImmediately = Boolean(body.markSentNow);
      const ta = {
        id: uid('cdp-ta'),
        assignmentCode: `TA-${Date.now().toString().slice(-6)}`,
        orderId: order.id,
        orderCode: order.orderCode,
        orderItemId: item.id,
        designCode: item.designCode,
        designName: item.designName,
        customerName: order.customerName,
        tailorId: tailor.id,
        tailorName: tailor.name,
        assignedQuantity: assignQty,
        sentQuantity: sendImmediately ? assignQty : 0,
        receivedQuantity: 0,
        acceptedQuantity: 0,
        rejectedQuantity: 0,
        damagedQuantity: 0,
        pendingQuantity: assignQty,
        agreedRatePerPiece: agreedRate,
        payableEarned: 0,
        assignedDate: String(body.assignedDate || todayStr()),
        sentDate: sendImmediately ? todayStr() : undefined,
        expectedCompletionDate: body.expectedCompletionDate || undefined,
        status: sendImmediately ? 'Sent for Sewing' : 'Assigned',
        notes: String(body.notes || '').trim(),
        assignedBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
      };
      db.customDressTailorAssignments.unshift(ta);

      item.tailorAssignedQty = alreadyTailorAssigned + assignQty;
      if (sendImmediately) item.tailorSentQty = num(item.tailorSentQty) + assignQty;
      item.tailorId = tailor.id;
      item.tailorName = tailor.name;
      item.tailorRateSnapshot = agreedRate;
      recomputeOrderAggregates(db, order);

      appendAudit(db, user, 'ASSIGN', 'custom_dress_tailoring', `Assigned ${assignQty} pcs of ${item.designCode} (${order.orderCode}) to Tailor ${tailor.name} @ ৳${agreedRate}/pc`, ta.id);
      return { status: 200, assignment: ta, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, assignment: result.assignment, state: result.state });
  });

  app.post('/api/custom-dress/tailoring/:assignmentId/send', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { sentQuantity, sentDate, notes } = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.tailoring.send')) return { status: 403, error: 'Missing permission: cdp.tailoring.send' };
      const ta = db.customDressTailorAssignments.find((a: any) => a.id === req.params.assignmentId);
      if (!ta) return { status: 404, error: 'Tailor assignment not found.' };
      const qtyToSend = Math.max(1, num(sentQuantity, ta.assignedQuantity - ta.sentQuantity));
      if (ta.sentQuantity + qtyToSend > ta.assignedQuantity) {
        return { status: 400, error: 'Sent quantity cannot exceed assigned quantity.' };
      }
      ta.sentQuantity += qtyToSend;
      ta.sentDate = sentDate || todayStr();
      ta.status = 'Sent for Sewing';
      if (notes) ta.notes = String(notes);
      ta.updatedAt = nowIso();

      const order = db.customDressOrders.find((o: any) => o.id === ta.orderId);
      const item = order?.items?.find((i: any) => i.id === ta.orderItemId);
      if (item && order) {
        item.tailorSentQty = num(item.tailorSentQty) + qtyToSend;
        recomputeOrderAggregates(db, order);
      }
      appendAudit(db, user, 'UPDATE', 'custom_dress_tailoring', `Sent ${qtyToSend} pcs to Tailor ${ta.tailorName} (${ta.assignmentCode})`, ta.id);
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  app.post('/api/custom-dress/tailoring/:assignmentId/receive', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.tailoring.receive')) return { status: 403, error: 'Missing permission: cdp.tailoring.receive' };
      const ta = db.customDressTailorAssignments.find((a: any) => a.id === req.params.assignmentId);
      if (!ta) return { status: 404, error: 'Tailor assignment not found.' };
      if (ta.status === 'Cancelled') return { status: 400, error: 'Cancelled assignment cannot be received.' };

      const accepted = Math.max(0, num(body.acceptedQuantity));
      const rejected = Math.max(0, num(body.rejectedQuantity));
      const damaged = Math.max(0, num(body.damagedQuantity));
      const receivedNow = accepted + rejected + damaged;
      if (receivedNow <= 0) return { status: 400, error: 'Enter at least 1 accepted, rejected, or damaged piece.' };

      const remainingPending = Math.max(0, ta.assignedQuantity - ta.receivedQuantity);
      if (receivedNow > remainingPending) {
        return { status: 400, error: `Received quantity (${receivedNow}) exceeds pending quantity (${remainingPending}).` };
      }
      if (!db.customDressSettings.allowPartialTailorReceiving && receivedNow < remainingPending) {
        return { status: 400, error: 'Partial tailor receiving is disabled in settings.' };
      }

      const payableAmount = accepted * num(ta.agreedRatePerPiece);
      const now = nowIso();
      const rec = {
        id: uid('cdp-trec'),
        assignmentId: ta.id,
        orderId: ta.orderId,
        orderCode: ta.orderCode,
        orderItemId: ta.orderItemId,
        tailorId: ta.tailorId,
        tailorName: ta.tailorName,
        designCode: ta.designCode,
        receivedDate: String(body.receivedDate || todayStr()),
        receivedQuantity: receivedNow,
        acceptedQuantity: accepted,
        rejectedQuantity: rejected,
        damagedQuantity: damaged,
        reworkRequested: Boolean(body.reworkRequested || rejected > 0),
        ratePerPiece: ta.agreedRatePerPiece,
        payableAmount,
        notes: String(body.notes || '').trim(),
        receivedBy: user.name || 'Admin Desk',
        createdAt: now,
      };
      db.customDressTailorReceivings.unshift(rec);

      ta.receivedQuantity += receivedNow;
      ta.acceptedQuantity += accepted;
      ta.rejectedQuantity += rejected;
      ta.damagedQuantity += damaged;
      ta.pendingQuantity = Math.max(0, ta.assignedQuantity - ta.receivedQuantity);
      // ONLY accepted pieces count toward Tailor payable
      ta.payableEarned = ta.acceptedQuantity * num(ta.agreedRatePerPiece);
      ta.status = ta.pendingQuantity === 0 ? (rejected > 0 && accepted === 0 ? 'Rework' : 'Completed') : 'Partially Received';
      ta.updatedAt = now;

      const order = db.customDressOrders.find((o: any) => o.id === ta.orderId);
      const item = order?.items?.find((i: any) => i.id === ta.orderItemId);
      if (item && order) {
        item.tailorReceivedQty = num(item.tailorReceivedQty) + accepted;
        item.tailorRejectedQty = num(item.tailorRejectedQty) + rejected;
        item.tailorDamagedQty = num(item.tailorDamagedQty) + damaged;
        recomputeOrderAggregates(db, order);
      }

      appendAudit(db, user, 'RECEIVE', 'custom_dress_tailoring', `Received ${accepted} sewn (${rejected} rejected, ${damaged} damaged) from Tailor ${ta.tailorName} on ${ta.orderCode}. Payable +৳${payableAmount}`, rec.id);
      return { status: 200, receiving: rec, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, receiving: result.receiving, state: result.state });
  });

  app.post('/api/custom-dress/tailors/:tailorId/payments', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const amount = num(body.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      res.status(400).json({ error: 'Payment amount must be greater than zero.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.tailor.payments.record')) return { status: 403, error: 'Missing permission: cdp.tailor.payments.record' };
      const tailor = db.customDressTailors.find((t: any) => t.id === req.params.tailorId);
      if (!tailor) return { status: 404, error: 'Tailor not found.' };

      if (body.idempotencyKey && db.customDressTailorPayments.some((p: any) => p.idempotencyKey === body.idempotencyKey)) {
        return { status: 200, duplicatePrevented: true, state: buildStateBundle(db) };
      }

      const assignments = db.customDressTailorAssignments.filter((a: any) => a.tailorId === tailor.id && a.status !== 'Cancelled');
      const totalEarned = assignments.reduce((s: number, a: any) => s + num(a.payableEarned), 0);
      const totalPaid = db.customDressTailorPayments.filter((p: any) => p.tailorId === tailor.id).reduce((s: number, p: any) => s + num(p.amount), 0);
      const remainingDue = Math.max(0, totalEarned - totalPaid);
      if (amount > remainingDue + 0.01) {
        return { status: 400, error: `Payment ৳${amount} exceeds verified Tailor due balance (৳${remainingDue}).` };
      }

      const now = nowIso();
      const paymentDate = String(body.paymentDate || todayStr());
      const paymentMethod = body.paymentMethod || 'Cash';
      const paymentCode = `TPAY-${Date.now().toString().slice(-6)}`;

      const expenseId = Date.now() + Math.floor(Math.random() * 900);
      const finTxId = uid('fin-tx-tai');
      const expenseRecord = {
        id: expenseId,
        date: paymentDate,
        category: 'Tailoring & Sewing Labor',
        businessCategory: 'Dress',
        accountId: body.accountId || undefined,
        amount,
        paidTo: `${tailor.name} (${tailor.tailorCode})`,
        method: paymentMethod,
        receiptNo: paymentCode,
        status: 'Paid',
        approvalStatus: 'Approved',
        approvedBy: user.name || 'Admin Desk',
        approvalDate: paymentDate,
        note: `Custom Dress Tailor Per-Piece Payment${body.periodLabel ? ` (${body.periodLabel})` : ''}${body.notes ? ` — ${body.notes}` : ''}`,
        createdBy: user.name || 'Admin Desk',
      };
      if (!Array.isArray(db.expenses)) db.expenses = [];
      db.expenses.unshift(expenseRecord);

      if (!Array.isArray(db.financialTransactions)) db.financialTransactions = [];
      db.financialTransactions.unshift({
        id: finTxId,
        transactionCode: paymentCode,
        date: paymentDate,
        type: 'Expense',
        businessCategory: 'Dress',
        partyName: tailor.name,
        partyPhone: tailor.phone,
        referenceType: 'Expense',
        referenceId: String(expenseId),
        referenceNumber: paymentCode,
        paymentMethod,
        accountId: body.accountId || undefined,
        amount,
        fee: 0,
        netAmount: amount,
        status: 'Completed',
        trxId: body.referenceNo || undefined,
        notes: expenseRecord.note,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
      });

      if (body.accountId && Array.isArray(db.bankMfsAccounts)) {
        const acc = db.bankMfsAccounts.find((a: any) => a.id === body.accountId);
        if (acc) acc.balance = num(acc.balance) - amount;
      }

      const payment = {
        id: uid('cdp-tpay'),
        paymentCode,
        tailorId: tailor.id,
        tailorName: tailor.name,
        paymentDate,
        periodLabel: String(body.periodLabel || '').trim() || undefined,
        piecesCovered: Math.max(0, num(body.piecesCovered)),
        amount,
        paymentMethod,
        accountId: body.accountId || undefined,
        referenceNo: String(body.referenceNo || '').trim() || undefined,
        notes: String(body.notes || '').trim(),
        financeExpenseId: expenseId,
        financeTransactionId: finTxId,
        idempotencyKey: body.idempotencyKey || undefined,
        recordedBy: user.name || 'Admin Desk',
        createdAt: now,
      };
      db.customDressTailorPayments.unshift(payment);

      appendAudit(db, user, 'PAYMENT', 'custom_dress_tailor', `Recorded Tailor payment ৳${amount} to ${tailor.name} (${paymentCode})`, payment.id);
      pushServerNotification(db, {
        type: 'payment',
        title: `Tailor Payment ${paymentCode}`,
        message: `Paid ৳${amount} to ${tailor.name} via ${paymentMethod}`,
        linkPage: 'cdp_tailors',
      });
      return { status: 200, payment, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, payment: result.payment, state: result.state });
  });

  // 7. Quality Check (11-point Inspection + Billing Gate)
  app.post('/api/custom-dress/qc', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.qc.perform') && !checkPermission(db, user, 'cdp.qc.approve')) {
        return { status: 403, error: 'Missing permission: cdp.qc.perform / cdp.qc.approve' };
      }
      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order) return { status: 404, error: 'Order not found.' };
      const item = (order.items || []).find((i: any) => i.id === body.orderItemId);
      if (!item) return { status: 404, error: 'Order item not found.' };

      const tailorReceived = num(item.tailorReceivedQty);
      const alreadyApproved = num(item.qcApprovedQty);
      const remainingForQc = Math.max(0, tailorReceived - alreadyApproved);
      if (remainingForQc <= 0) {
        return { status: 400, error: 'No unapproved sewn pieces available from Tailoring for QC.' };
      }

      const approvedQty = Math.max(0, num(body.approvedQuantity));
      const failedQty = Math.max(0, num(body.failedQuantity));
      const reworkQty = Math.max(0, num(body.reworkQuantity));
      const totalInspected = approvedQty + failedQty + reworkQty;

      if (totalInspected <= 0) return { status: 400, error: 'Inspected quantity must be greater than zero.' };
      if (totalInspected > remainingForQc) {
        return { status: 400, error: `QC total (${totalInspected}) exceeds Tailoring completed unapproved pieces (${remainingForQc}).` };
      }
      if (approvedQty > 0 && !checkPermission(db, user, 'cdp.qc.approve')) {
        return { status: 403, error: 'Missing permission: cdp.qc.approve' };
      }

      const qcResult: string =
        approvedQty > 0 && failedQty === 0 && reworkQty === 0
          ? 'Pass'
          : approvedQty > 0
          ? 'Partial Pass'
          : reworkQty > 0
          ? 'Send for Rework'
          : 'Fail';

      const now = nowIso();
      const qcRecord = {
        id: uid('cdp-qc'),
        qcCode: `QC-${Date.now().toString().slice(-6)}`,
        orderId: order.id,
        orderCode: order.orderCode,
        orderItemId: item.id,
        designCode: item.designCode,
        designName: item.designName,
        inspectedQuantity: totalInspected,
        approvedQuantity: approvedQty,
        failedQuantity: failedQty,
        reworkQuantity: reworkQty,
        result: qcResult,
        reworkTarget: body.reworkTarget || (reworkQty > 0 ? 'Tailor' : 'None'),
        checklist: body.checklist || {
          correctDesign: true,
          correctDressSize: true,
          correctPant: true,
          correctQuantity: true,
          sewingQuality: true,
          stitchingQuality: true,
          finishing: true,
          fabricCondition: true,
          colorDesignMatch: true,
          accessories: true,
          overallCondition: approvedQty > 0,
        },
        evidenceImageUrl: body.evidenceImageUrl || undefined,
        notes: String(body.notes || '').trim(),
        checkedBy: user.name || 'Admin Desk',
        checkedAt: now,
        approvedBy: approvedQty > 0 ? user.name || 'Admin Desk' : undefined,
        approvedAt: approvedQty > 0 ? now : undefined,
      };
      db.customDressQualityChecks.unshift(qcRecord);

      item.qcApprovedQty = alreadyApproved + approvedQty;
      item.qcFailedQty = failedQty;
      item.qcReworkQty = reworkQty;
      recomputeOrderAggregates(db, order);

      appendAudit(db, user, 'QC', 'custom_dress_qc', `QC ${qcRecord.qcCode} on ${order.orderCode} (${item.designCode}): ${approvedQty} approved, ${failedQty} failed, ${reworkQty} rework`, qcRecord.id);
      if (qcResult === 'Fail' || qcResult === 'Send for Rework') {
        pushServerNotification(db, {
          type: 'order',
          title: `QC ${qcResult}: ${order.orderCode}`,
          message: `${item.designCode} — ${failedQty} failed / ${reworkQty} sent for rework`,
          linkPage: 'cdp_quality_check',
        });
      }
      return { status: 200, qc: qcRecord, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, qc: result.qc, state: result.state });
  });

  // 8. Customer Lookup & Manual Address Confirmation (Never Auto-Merge Different Customers, Never Auto-Invent Address)
  app.get('/api/custom-dress/customers/lookup', async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const phone = String(req.query.phone || '').trim();
    const normalized = normalizeBdPhone(phone);
    if (!normalized) {
      res.status(400).json({ error: 'Phone number is required for lookup.' });
      return;
    }

    const db = await readDb();
    ensureCustomDressDbShape(db);
    if (!checkPermission(db, user, 'cdp.customer.address.manage') && !checkPermission(db, user, 'cdp.orders.view')) {
      res.status(403).json({ error: 'Permission denied.' });
      return;
    }

    const crmMatches = (db.customers || []).filter((c: any) => normalizeBdPhone(c.phone) === normalized || normalizeBdPhone(c.altPhone) === normalized);
    const savedAddresses = (db.customDressCustomerAddresses || []).filter((a: any) => a.normalizedPhone === normalized);
    const orderHistory = (db.customDressOrders || []).filter((o: any) => o.normalizedPhone === normalized);

    res.json({
      ok: true,
      normalizedPhone: normalized,
      found: crmMatches.length > 0 || savedAddresses.length > 0 || orderHistory.length > 0,
      crmMatches,
      savedAddresses,
      orderHistory,
    });
  });

  app.post('/api/custom-dress/customers/addresses', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const recipientName = String(body.recipientName || body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || body.recipientPhone || '').trim();
    const normalizedPhone = normalizeBdPhone(customerPhone);
    const fullAddress = String(body.fullAddress || '').trim();

    if (!recipientName || !normalizedPhone || !fullAddress) {
      res.status(400).json({ error: 'Customer Name, Phone Number, and Full Manual Address are required.' });
      return;
    }

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.customer.address.manage')) return { status: 403, error: 'Missing permission: cdp.customer.address.manage' };

      const now = nowIso();
      let crmCustomer = (db.customers || []).find((c: any) => normalizeBdPhone(c.phone) === normalizedPhone);
      const forceSeparateCustomer = Boolean(body.createSeparateCustomer);

      if (!crmCustomer || forceSeparateCustomer) {
        // Create CRM customer without auto-merging different names unless explicitly matched
        const newCust = {
          id: Date.now() + Math.floor(Math.random() * 900),
          customerCode: `CUS-${Date.now().toString().slice(-6)}`,
          name: recipientName,
          phone: customerPhone,
          address: fullAddress,
          city: String(body.city || '').trim(),
          area: String(body.area || '').trim(),
          customerType: 'Regular',
          preferredCategory: 'Dress',
          totalOrders: 0,
          deliveredCount: 0,
          cancelledCount: 0,
          totalSpent: 0,
          fraudRiskScore: 'Safe',
          tags: ['Custom Dress'],
          status: 'Active',
          source: 'Manual',
          isBlacklisted: false,
          createdAt: now,
          updatedAt: now,
        };
        if (!Array.isArray(db.customers)) db.customers = [];
        db.customers.unshift(newCust);
        crmCustomer = newCust;
      } else if (body.updateCrmPrimaryAddress) {
        crmCustomer.address = fullAddress;
        if (body.city) crmCustomer.city = String(body.city).trim();
        if (body.area) crmCustomer.area = String(body.area).trim();
        crmCustomer.updatedAt = now;
      }

      if (body.isDefault) {
        db.customDressCustomerAddresses.forEach((a: any) => {
          if (a.normalizedPhone === normalizedPhone) a.isDefault = false;
        });
      }

      const idx = body.id ? db.customDressCustomerAddresses.findIndex((a: any) => a.id === body.id) : -1;
      const addrRec = {
        id: idx >= 0 ? db.customDressCustomerAddresses[idx].id : uid('cdp-addr'),
        customerId: String(crmCustomer.id),
        customerPhone,
        normalizedPhone,
        label: String(body.label || 'Home / Delivery').trim(),
        recipientName,
        recipientPhone: String(body.recipientPhone || customerPhone).trim(),
        fullAddress,
        city: String(body.city || '').trim() || undefined,
        area: String(body.area || '').trim() || undefined,
        deliveryZone: body.deliveryZone || 'dhaka',
        postalCode: String(body.postalCode || '').trim() || undefined,
        isDefault: Boolean(body.isDefault || !db.customDressCustomerAddresses.some((a: any) => a.normalizedPhone === normalizedPhone)),
        source: body.source || 'Manual Staff Entry',
        notes: String(body.notes || '').trim(),
        createdBy: idx >= 0 ? db.customDressCustomerAddresses[idx].createdBy : (user.name || 'Admin Desk'),
        createdAt: idx >= 0 ? db.customDressCustomerAddresses[idx].createdAt : now,
        updatedAt: now,
      };
      if (idx >= 0) db.customDressCustomerAddresses[idx] = addrRec;
      else db.customDressCustomerAddresses.unshift(addrRec);

      // Link to specific order if orderId supplied
      if (body.linkToOrderId) {
        const ord = db.customDressOrders.find((o: any) => o.id === body.linkToOrderId);
        if (ord) {
          ord.customerId = String(crmCustomer.id);
          ord.deliveryAddressId = addrRec.id;
          ord.deliveryAddress = addrRec.fullAddress;
          ord.deliveryCity = addrRec.city;
          ord.deliveryArea = addrRec.area;
          ord.deliveryZone = addrRec.deliveryZone;
          ord.addressConfirmed = true;
          const zoneFee =
            addrRec.deliveryZone === 'dhaka'
              ? num(db.config?.dhakaFee, 80)
              : addrRec.deliveryZone === 'sub_dhaka'
              ? num(db.config?.subDhakaFee, 100)
              : num(db.config?.outsideFee, 150);
          ord.deliveryCharge = zoneFee;
          recomputeOrderAggregates(db, ord);
        }
      }

      appendAudit(db, user, idx >= 0 ? 'UPDATE' : 'CREATE', 'custom_dress_address', `Saved manual delivery address for ${recipientName} (${normalizedPhone})`, addrRec.id);
      return { status: 200, address: addrRec, customer: crmCustomer, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, address: result.address, customer: result.customer, state: result.state });
  });

  // 9. Automatic Billing (Strict QC-Approved & Manual Address Gate + ALVINA Orders Sync + Duplicate Invoice Guard)
  app.post('/api/custom-dress/billing/create', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.billing.generate')) return { status: 403, error: 'Missing permission: cdp.billing.generate' };

      if (body.idempotencyKey && db.customDressInvoices.some((inv: any) => inv.idempotencyKey === body.idempotencyKey)) {
        return { status: 200, duplicatePrevented: true, state: buildStateBundle(db) };
      }

      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order) return { status: 404, error: 'Custom dress order not found.' };
      if (order.status === 'Cancelled') return { status: 400, error: 'Cancelled order cannot be billed.' };

      const settings = db.customDressSettings;
      const addressToUse = String(body.deliveryAddress || order.deliveryAddress || '').trim();
      if (settings.requireManualAddressBeforeBilling && (!addressToUse || (!order.addressConfirmed && !body.confirmAddressNow))) {
        return { status: 400, error: 'Confirmed manual delivery address is required before generating Final Invoice.' };
      }

      const requestedItems = Array.isArray(body.items) && body.items.length > 0
        ? body.items
        : (order.items || []).map((it: any) => ({
            orderItemId: it.id,
            billedQuantity: Math.max(0, num(it.qcApprovedQty) - num(it.invoicedQty)),
          }));

      const invoiceItems: any[] = [];
      let totalBilledQty = 0;
      let subtotal = 0;

      for (const reqIt of requestedItems) {
        const orderItem = (order.items || []).find((it: any) => it.id === reqIt.orderItemId);
        if (!orderItem) continue;
        const billQty = Math.max(0, num(reqIt.billedQuantity));
        if (billQty === 0) continue;

        const maxEligible = settings.requireQcPassBeforeBilling
          ? Math.max(0, num(orderItem.qcApprovedQty) - num(orderItem.invoicedQty))
          : Math.max(0, num(orderItem.quantity) - num(orderItem.invoicedQty));

        if (billQty > maxEligible) {
          return {
            status: 400,
            error: `Cannot invoice ${billQty} pcs for ${orderItem.designCode}. Only ${maxEligible} QC-approved un-invoiced pcs are eligible.`,
          };
        }

        const unitPrice = Math.max(0, num(reqIt.unitPrice, orderItem.unitPrice));
        const lineTotal = billQty * unitPrice;
        totalBilledQty += billQty;
        subtotal += lineTotal;
        invoiceItems.push({
          orderItemId: orderItem.id,
          designCode: orderItem.designCode,
          designName: orderItem.designName,
          dressSize: orderItem.dressSize,
          pantSize: orderItem.pantSize || undefined,
          billedQuantity: billQty,
          unitPrice,
          lineTotal,
        });
      }

      if (totalBilledQty <= 0) {
        return {
          status: 400,
          error: 'No QC-approved un-invoiced items are eligible for Automatic Billing. Complete Production, Tailoring, and Quality Check first.',
        };
      }

      const zone = body.deliveryZone || order.deliveryZone || 'dhaka';
      const standardDeliveryCharge =
        zone === 'dhaka'
          ? num(db.config?.dhakaFee, 80)
          : zone === 'sub_dhaka'
          ? num(db.config?.subDhakaFee, 100)
          : num(db.config?.outsideFee, 150);

      const requestedDeliveryCharge = body.deliveryCharge !== undefined ? Math.max(0, num(body.deliveryCharge)) : standardDeliveryCharge;
      const isOverridden = requestedDeliveryCharge !== standardDeliveryCharge;
      if (isOverridden) {
        if (!checkPermission(db, user, 'cdp.billing.edit_draft')) {
          return { status: 403, error: 'Authorized cdp.billing.edit_draft permission is required to override delivery charge.' };
        }
        if (!String(body.deliveryOverrideReason || '').trim()) {
          return { status: 400, error: 'A delivery charge override reason is required.' };
        }
      }

      const discountAmount = Math.max(0, num(body.discountAmount, order.discountAmount));
      const taxAmount = Math.max(0, num(body.taxAmount, order.taxAmount));
      const advancePaid = Math.max(0, num(body.advancePaid, order.advanceAmount));
      const grandTotal = Math.max(0, subtotal - discountAmount + requestedDeliveryCharge + taxAmount);
      const dueAmount = Math.max(0, grandTotal - advancePaid);

      const nextInvNum = num(settings.nextInvoiceNumber, 5001);
      const invoiceNumber = `${settings.invoicePrefix || 'INV-CDP-'}${nextInvNum}`;
      settings.nextInvoiceNumber = nextInvNum + 1;
      const now = nowIso();

      // Apply invoicedQty increment on order items
      for (const invItem of invoiceItems) {
        const target = (order.items || []).find((it: any) => it.id === invItem.orderItemId);
        if (target) target.invoicedQty = num(target.invoicedQty) + invItem.billedQuantity;
      }

      if (body.confirmAddressNow && addressToUse) {
        order.deliveryAddress = addressToUse;
        order.deliveryCity = body.deliveryCity || order.deliveryCity;
        order.deliveryArea = body.deliveryArea || order.deliveryArea;
        order.deliveryZone = zone;
        order.addressConfirmed = true;
      }

      // Sync to existing ALVINA Orders (`db.orders`)
      const mainOrderId = Date.now() + Math.floor(Math.random() * 900);
      const mappedSource = order.orderSource === 'Facebook Page' ? 'Facebook' : order.orderSource;
      const mappedArea = zone === 'dhaka' ? 'dhaka' : zone === 'sub_dhaka' ? 'sub_dhaka' : 'outside';
      const mainOrderRecord = {
        id: mainOrderId,
        orderNumber: invoiceNumber,
        channelType: 'Manual',
        date: todayStr(),
        customer: order.customerName,
        customerId: order.customerId,
        phone: order.customerPhone,
        address: addressToUse,
        district: order.deliveryCity || '',
        deliveryZone: zone,
        deliveryMethod: 'Courier',
        paymentMethod: dueAmount === 0 ? 'Paid' : 'Cash on Delivery',
        source: mappedSource,
        area: mappedArea,
        items: invoiceItems.map((ii) => ({
          productId: null,
          name: `${ii.designName} (${ii.designCode})`,
          sku: ii.designCode,
          size: ii.dressSize,
          price: ii.unitPrice,
          qty: ii.billedQuantity,
          stitching: 'Stitched',
        })),
        subtotal,
        charge: requestedDeliveryCharge,
        discount: discountAmount,
        advance: advancePaid,
        total: grandTotal,
        due: dueAmount,
        status: 'RTS',
        invoiceNo: invoiceNumber,
        enteredBy: user.name || 'Admin Desk',
        orderType: 'manual',
        note: `Custom Dress Invoice for ${order.orderCode}${body.notes ? ` — ${body.notes}` : ''}`,
        createdAt: now,
        updatedAt: now,
      };
      if (!Array.isArray(db.orders)) db.orders = [];
      db.orders.unshift(mainOrderRecord);

      const invoiceRecord = {
        id: uid('cdp-inv'),
        invoiceNumber,
        customDressOrderId: order.id,
        orderCode: order.orderCode,
        linkedMainOrderId: mainOrderId,
        linkedMainOrderNumber: invoiceNumber,
        customerId: order.customerId,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        deliveryAddress: addressToUse,
        deliveryCity: order.deliveryCity,
        deliveryArea: order.deliveryArea,
        deliveryZone: zone,
        items: invoiceItems,
        totalBilledQuantity: totalBilledQty,
        subtotal,
        discountAmount,
        deliveryCharge: requestedDeliveryCharge,
        deliveryChargeOverridden: isOverridden,
        deliveryOverrideReason: isOverridden ? String(body.deliveryOverrideReason || '').trim() : undefined,
        taxAmount,
        advancePaid,
        grandTotal,
        dueAmount,
        status: 'Confirmed',
        notes: String(body.notes || '').trim(),
        idempotencyKey: body.idempotencyKey || undefined,
        createdBy: user.name || 'Admin Desk',
        createdAt: now,
        updatedAt: now,
      };
      db.customDressInvoices.unshift(invoiceRecord);

      order.latestInvoiceId = invoiceRecord.id;
      order.latestInvoiceNumber = invoiceNumber;
      order.linkedMainOrderId = mainOrderId;
      order.linkedMainOrderNumber = invoiceNumber;
      order.deliveryCharge = requestedDeliveryCharge;
      recomputeOrderAggregates(db, order);

      appendAudit(db, user, 'CREATE', 'custom_dress_invoice', `Generated Final Invoice ${invoiceNumber} for ${order.orderCode} (${totalBilledQty} pcs, Total ৳${grandTotal})`, invoiceRecord.id);
      pushServerNotification(db, {
        type: 'order',
        title: `Final Invoice ${invoiceNumber} Ready`,
        message: `${order.customerName} (${order.orderCode}) — ৳${grandTotal} synced to Orders`,
        linkPage: 'cdp_ready_to_ship',
      });
      return { status: 200, invoice: invoiceRecord, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, invoice: result.invoice, state: result.state });
  });

  // 10. Ready to Ship -> Courier Booking & Dispatch (Strict Invoice + Address + QC Gate)
  app.post('/api/custom-dress/courier/book', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);

    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.courier.book')) return { status: 403, error: 'Missing permission: cdp.courier.book' };

      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order) return { status: 404, error: 'Order not found.' };

      const invoice = body.invoiceId
        ? db.customDressInvoices.find((i: any) => i.id === body.invoiceId)
        : db.customDressInvoices.find((i: any) => i.customDressOrderId === order.id && i.status !== 'Cancelled');

      if (!invoice) {
        return { status: 400, error: 'Valid Final Invoice is required before booking a courier.' };
      }
      if (!order.addressConfirmed || !String(order.deliveryAddress || '').trim()) {
        return { status: 400, error: 'Confirmed full manual delivery address is required before booking courier.' };
      }
      const totalApproved = (order.items || []).reduce((s: number, it: any) => s + num(it.qcApprovedQty), 0);
      if (totalApproved <= 0) {
        return { status: 400, error: 'QC-approved items are required before courier booking.' };
      }

      const activeCouriers = (db.couriers || []).filter((c: any) => c.status === 'Active');
      const courierMatch = activeCouriers.find(
        (c: any) => String(c.id) === String(body.courierId) || String(c.name).toLowerCase() === String(body.courierName || '').toLowerCase()
      );
      const courierName = courierMatch?.name || String(body.courierName || '').trim();
      if (!courierName) {
        return { status: 400, error: 'Please select an active courier service.' };
      }

      const now = nowIso();
      const trackingNo = String(body.trackingNumber || `ALV-TRK-${Date.now().toString().slice(-7)}`).trim();
      const consignmentId = String(body.consignmentId || `CN-${Date.now().toString().slice(-6)}`).trim();

      invoice.courierName = courierName;
      invoice.trackingNumber = trackingNo;
      invoice.consignmentId = consignmentId;
      invoice.status = 'Courier Booked';
      invoice.updatedAt = now;

      order.courierName = courierName;
      order.courierTrackingNumber = trackingNo;
      order.courierConsignmentId = consignmentId;
      order.courierStatus = 'Courier Booked';
      recomputeOrderAggregates(db, order);

      if (invoice.linkedMainOrderId && Array.isArray(db.orders)) {
        const mainOrd = db.orders.find((mo: any) => mo.id === invoice.linkedMainOrderId);
        if (mainOrd) {
          mainOrd.courierService = courierName;
          mainOrd.courierTrackingCode = trackingNo;
          mainOrd.courierConsignmentId = consignmentId;
          mainOrd.courierStatus = 'Sent to Courier';
          mainOrd.courierSentAt = now;
          mainOrd.isUploadedToCourier = true;
          mainOrd.updatedAt = now;
        }
      }

      appendAudit(db, user, 'COURIER_BOOK', 'custom_dress_courier', `Booked ${courierName} (${trackingNo}) for ${order.orderCode} / ${invoice.invoiceNumber}`, invoice.id);
      pushServerNotification(db, {
        type: 'courier',
        title: `Courier Booked: ${order.orderCode}`,
        message: `${courierName} tracking ${trackingNo} assigned to ${invoice.invoiceNumber}`,
        linkPage: 'cdp_ready_to_ship',
      });
      return { status: 200, invoice, state: buildStateBundle(db) };
    });

    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, invoice: result.invoice, state: result.state });
  });

  app.post('/api/custom-dress/courier/dispatch', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const { orderId, targetStatus } = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.courier.book')) return { status: 403, error: 'Permission denied.' };
      const order = db.customDressOrders.find((o: any) => o.id === orderId);
      if (!order) return { status: 404, error: 'Order not found.' };
      if (order.courierStatus === 'Not Booked') return { status: 400, error: 'Courier must be booked before marking dispatched.' };

      const nextCourierStatus = targetStatus === 'Delivered' ? 'Delivered' : 'Dispatched';
      order.courierStatus = nextCourierStatus;
      db.customDressInvoices
        .filter((i: any) => i.customDressOrderId === order.id && i.status !== 'Cancelled')
        .forEach((i: any) => {
          i.status = nextCourierStatus;
          i.updatedAt = nowIso();
        });
      if (order.linkedMainOrderId && Array.isArray(db.orders)) {
        const mainOrd = db.orders.find((mo: any) => mo.id === order.linkedMainOrderId);
        if (mainOrd) {
          mainOrd.status = nextCourierStatus === 'Delivered' ? 'Delivered' : 'Shipped';
          mainOrd.courierStatus = nextCourierStatus === 'Delivered' ? 'Delivered' : 'In Transit';
          mainOrd.updatedAt = nowIso();
        }
      }
      recomputeOrderAggregates(db, order);
      appendAudit(db, user, 'UPDATE', 'custom_dress_courier', `Marked ${order.orderCode} as ${nextCourierStatus}`, order.id);
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // 11. Production Costs Update
  app.post('/api/custom-dress/costs', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.costs.view')) return { status: 403, error: 'Permission denied.' };
      const order = db.customDressOrders.find((o: any) => o.id === body.orderId);
      if (!order) return { status: 404, error: 'Order not found.' };
      const item = (order.items || []).find((i: any) => i.id === body.orderItemId);
      if (!item) return { status: 404, error: 'Order item not found.' };

      if (body.materialCostPerPiece !== undefined) item.materialCostPerPiece = Math.max(0, num(body.materialCostPerPiece));
      if (body.accessoriesCostPerPiece !== undefined) item.accessoriesCostPerPiece = Math.max(0, num(body.accessoriesCostPerPiece));
      if (body.otherCostPerPiece !== undefined) item.otherCostPerPiece = Math.max(0, num(body.otherCostPerPiece));
      upsertCostRecordForItem(db, order, item);
      const costRec = db.customDressCostRecords.find((c: any) => c.orderItemId === item.id);
      if (costRec) {
        if (body.notes !== undefined) costRec.notes = String(body.notes);
        costRec.updatedBy = user.name || 'Admin Desk';
      }
      appendAudit(db, user, 'UPDATE', 'custom_dress_cost', `Updated direct cost sheet for ${order.orderCode} (${item.designCode})`, item.id);
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });

  // 12. Settings Save
  app.post('/api/custom-dress/settings', verifyCsrf, async (req, res) => {
    const user = deps.requireVerifiedAdmin(req, res);
    if (!user) return;
    const body = sanitizeDeep(req.body || {}, false);
    const result = await withTransaction((db) => {
      ensureCustomDressDbShape(db);
      if (!checkPermission(db, user, 'cdp.settings.manage')) return { status: 403, error: 'Missing permission: cdp.settings.manage' };
      const prev = db.customDressSettings || { ...DEFAULT_SETTINGS };
      db.customDressSettings = {
        ...prev,
        orderPrefix: String(body.orderPrefix || prev.orderPrefix).trim(),
        nextOrderNumber: Math.max(1, num(body.nextOrderNumber, prev.nextOrderNumber)),
        invoicePrefix: String(body.invoicePrefix || prev.invoicePrefix).trim(),
        nextInvoiceNumber: Math.max(1, num(body.nextInvoiceNumber, prev.nextInvoiceNumber)),
        defaultKarigorRate: Math.max(0, num(body.defaultKarigorRate, prev.defaultKarigorRate)),
        defaultTailorRate: Math.max(0, num(body.defaultTailorRate, prev.defaultTailorRate)),
        defaultProductionDays: Math.max(1, num(body.defaultProductionDays, prev.defaultProductionDays)),
        allowPartialProductionReceiving: typeof body.allowPartialProductionReceiving === 'boolean' ? body.allowPartialProductionReceiving : prev.allowPartialProductionReceiving,
        allowPartialTailorReceiving: typeof body.allowPartialTailorReceiving === 'boolean' ? body.allowPartialTailorReceiving : prev.allowPartialTailorReceiving,
        allowPartialPayment: typeof body.allowPartialPayment === 'boolean' ? body.allowPartialPayment : prev.allowPartialPayment,
        allowDuplicatePhoneWarningOnly: typeof body.allowDuplicatePhoneWarningOnly === 'boolean' ? body.allowDuplicatePhoneWarningOnly : prev.allowDuplicatePhoneWarningOnly,
        requireQcPassBeforeBilling: typeof body.requireQcPassBeforeBilling === 'boolean' ? body.requireQcPassBeforeBilling : prev.requireQcPassBeforeBilling,
        requireManualAddressBeforeBilling: typeof body.requireManualAddressBeforeBilling === 'boolean' ? body.requireManualAddressBeforeBilling : prev.requireManualAddressBeforeBilling,
        updatedBy: user.name || 'Admin Desk',
        updatedAt: nowIso(),
      };
      appendAudit(db, user, 'UPDATE', 'custom_dress_settings', 'Updated Custom Dress Production Settings');
      return { status: 200, state: buildStateBundle(db) };
    });
    res.status(result.status).json(result.error ? { error: result.error } : { ok: true, state: result.state });
  });
}
