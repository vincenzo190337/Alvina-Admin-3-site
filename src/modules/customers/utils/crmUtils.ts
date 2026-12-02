import * as XLSX from 'xlsx';
import {
  CrmCustomer,
  Order,
  RegisteredWebCustomer,
  CustomerGroupRecord,
  CustomerNoteRecord,
  CustomerReview,
  GuestCartSession,
  CustomerSegmentRecord,
  SegmentCondition,
  CustomerStatus,
  CustomerSource,
  CustomerStatusRuleConfig,
  CustomerRiskConfig,
  CustomerRiskLogEntry,
  CustomerActivityEvent,
  ExchangeRecord,
  ReturnRefund,
  Product,
  WebsiteCustomerFeedback,
  WebsiteCustomerMessage,
} from '../../../types';

export function normalizeBdPhone(val?: string): string {
  const digits = String(val || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('8801') && digits.length >= 13) {
    return '0' + digits.slice(3, 13);
  }
  if (digits.startsWith('1') && digits.length === 10) {
    return '0' + digits;
  }
  return digits.slice(-11);
}

export function isValidBdPhone(val?: string): boolean {
  const norm = normalizeBdPhone(val);
  return /^01[3-9]\d{8}$/.test(norm) || (norm.length >= 10 && norm.length <= 13);
}

export const DEFAULT_RISK_CONFIG: CustomerRiskConfig = {
  minOrdersForAutoFlag: 3,
  highRiskReturnRatePercent: 50,
  mediumRiskReturnRatePercent: 30,
  criticalRiskReturnRatePercent: 75,
  flagMultipleFailedDeliveriesCount: 2,
  flagDuplicatePhoneDiffNamesCount: 3,
  flagHighCodCancellationThreshold: 2,
  autoAdvanceFeeOnHighRisk: true,
};

export const DEFAULT_STATUS_RULES: CustomerStatusRuleConfig = {
  newWithinDays: 30,
  returningMinOrders: 2,
  vipMinSpent: 15000,
  vipMinOrders: 5,
  inactiveAfterDays: 90,
  autoUpgradeVip: true,
};

export interface RiskAssessmentResult {
  level: 'Low' | 'Medium' | 'High' | 'Critical';
  score: number;
  drivers: string[];
  deliverySuccessRate: number;
  returnRate: number;
  failedDeliveries: number;
  codCancellations: number;
  duplicateNameCount: number;
  advanceFeeRecommended: boolean;
}

export interface UnifiedCustomerRecord {
  id: number;
  customerCode: string;
  name: string;
  phone: string;
  altPhone?: string;
  normalizedPhone: string;
  email?: string;
  profilePicture?: string;
  address: string;
  district?: string;
  city?: string;
  area?: string;
  postalCode?: string;
  customerType: 'Regular' | 'VIP' | 'Wholesale' | 'Online' | 'POS';
  source: CustomerSource;
  status: CustomerStatus;
  statusOverridden: boolean;
  isArchived: boolean;
  archivedAt?: string;
  archivedBy?: string;
  isBlacklisted: boolean;
  registeredAt: string;
  lastOrderDate?: string;
  birthday?: string;
  notes: string;
  tags: string[];

  // Strictly ALVINA order metrics (never polluted by external imported counts)
  alvinaTotalOrders: number;
  alvinaDeliveredOrders: number;
  alvinaCancelledOrders: number;
  alvinaReturnedOrders: number;
  alvinaPendingOrders: number;
  alvinaTotalSpent: number;
  alvinaTotalPaid: number;
  alvinaTotalDue: number;
  alvinaAverageOrderValue: number;
  deliveredRevenue: number;
  purchasedCategories: string[];
  purchasedProductNames: string[];

  // Strictly isolated Imported External History
  externalOrdersCount: number;
  externalTotalSpent: number;
  externalLastOrderDate?: string;
  externalNotes?: string;
  importBatchId?: string;

  // Groups, Web Account, Carts, Risk
  groupIds: string[];
  groupNames: string[];
  webAccount?: RegisteredWebCustomer;
  hasAbandonedCart: boolean;
  crmRecord?: CrmCustomer;
  customerOrders: Order[];
  risk: RiskAssessmentResult;
}

function resolveOrderSourceCategory(source?: string): CustomerSource {
  const s = (source || '').toLowerCase();
  if (s.includes('web') || s.includes('landing') || s.includes('storefront')) return 'Website';
  if (s.includes('pos') || s.includes('showroom')) return 'Showroom / POS';
  if (s.includes('import')) return 'Imported';
  if (s.includes('manual')) return 'Manual';
  return 'Admin Order';
}

export function computeRiskAssessment(params: {
  orders: Order[];
  duplicateNames: Set<string>;
  isBlacklisted: boolean;
  manualRiskLevel?: CrmCustomer['riskLevel'];
  riskConfig?: CustomerRiskConfig;
}): RiskAssessmentResult {
  const cfg = params.riskConfig || DEFAULT_RISK_CONFIG;
  const activeOrders = params.orders.filter((o) => !o.deletedAt);
  const delivered = activeOrders.filter((o) => o.status === 'Delivered');
  const failedDeliveries = activeOrders.filter((o) =>
    ['Delivery Failed', 'Failed Delivery'].includes(o.status)
  ).length;
  const returned = activeOrders.filter((o) =>
    ['Return', 'Returned', 'Pending Return'].includes(o.status)
  ).length;
  const cancelled = activeOrders.filter((o) =>
    ['Cancelled', 'Delivery Cancel', 'Pending Cancel', 'Lost'].includes(o.status)
  ).length;
  const codCancellations = activeOrders.filter(
    (o) =>
      (o.paymentMethod || '').toLowerCase().includes('cash') &&
      ['Cancelled', 'Delivery Cancel', 'Delivery Failed', 'Failed Delivery', 'Returned', 'Return'].includes(o.status)
  ).length;

  const finalized = delivered.length + returned + failedDeliveries + cancelled;
  const negativeCount = returned + failedDeliveries + cancelled;
  const returnRate = finalized > 0 ? Math.round((negativeCount / finalized) * 100) : 0;
  const deliverySuccessRate = finalized > 0 ? Math.round((delivered.length / finalized) * 100) : 100;

  let score = 0;
  const drivers: string[] = [];

  if (params.isBlacklisted) {
    score += 70;
    drivers.push('Manually blocked / blacklisted');
  }

  const minOrdersForAutoFlag = cfg.minOrdersForAutoFlag ?? 3;
  const criticalRate = cfg.criticalRiskReturnRatePercent ?? 75;
  const highRate = cfg.highRiskReturnRatePercent ?? cfg.highRiskFailedDeliveryRate ?? 50;
  const medRate = cfg.mediumRiskReturnRatePercent ?? cfg.mediumRiskFailedDeliveryRate ?? 30;
  const multiFailedCount = cfg.flagMultipleFailedDeliveriesCount ?? 2;
  const highCodThresh = cfg.flagHighCodCancellationThreshold ?? 2;
  const dupNamesThresh = cfg.flagDuplicatePhoneDiffNamesCount ?? 3;

  // Never auto-flag high/critical from 1 single cancellation
  const meetsMinOrders = activeOrders.length >= minOrdersForAutoFlag;

  if (meetsMinOrders && returnRate >= criticalRate) {
    score += 55;
    drivers.push(`Critical cancel/return ratio (${returnRate}% across ${finalized} finalized orders)`);
  } else if (meetsMinOrders && returnRate >= highRate) {
    score += 40;
    drivers.push(`High cancel/return ratio (${returnRate}% across ${finalized} finalized orders)`);
  } else if (meetsMinOrders && returnRate >= medRate) {
    score += 22;
    drivers.push(`Elevated cancel/return ratio (${returnRate}%)`);
  } else if (negativeCount === 1 && activeOrders.length <= 2) {
    // 1 single cancellation stays informational / Low risk
    score += 8;
    drivers.push('Single cancellation recorded (not auto-flagged)');
  }

  if (failedDeliveries >= multiFailedCount) {
    score += 25;
    drivers.push(`${failedDeliveries} failed delivery attempts`);
  }

  if (codCancellations >= highCodThresh && meetsMinOrders) {
    score += 20;
    drivers.push(`${codCancellations} COD cancellations / refusals`);
  }

  if (params.duplicateNames.size >= dupNamesThresh) {
    score += 18;
    drivers.push(`Phone used across ${params.duplicateNames.size} different customer names`);
  }

  if (delivered.length >= 3 && returnRate < 15 && !params.isBlacklisted) {
    score = Math.max(0, score - 15);
  }

  // Evaluate custom configurable rules
  const highValueCodCount = activeOrders.filter(
    (o) => (o.paymentMethod || '').toLowerCase().includes('cash') && Number(o.total || 0) >= 5000
  ).length;
  (cfg.customRules || [])
    .filter((r) => r.enabled)
    .forEach((rule) => {
      let actual = 0;
      if (rule.metric === 'cancel_return_rate') actual = meetsMinOrders ? returnRate : 0;
      else if (rule.metric === 'failed_deliveries') actual = failedDeliveries;
      else if (rule.metric === 'cod_cancellations') actual = codCancellations;
      else if (rule.metric === 'shared_phone_names') actual = params.duplicateNames.size;
      else if (rule.metric === 'high_value_cod') actual = highValueCodCount;

      const hit =
        rule.operator === 'gt'
          ? actual > rule.threshold
          : rule.operator === 'eq'
          ? actual === rule.threshold
          : actual >= rule.threshold;
      if (hit) {
        score += Number(rule.riskPoints || 15);
        drivers.push(`Rule "${rule.name}": ${actual} (${rule.operator} ${rule.threshold})`);
      }
    });

  score = Math.max(0, Math.min(100, score));

  let level: RiskAssessmentResult['level'] = 'Low';
  if (params.isBlacklisted || score >= 75) level = 'Critical';
  else if (score >= 45) level = 'High';
  else if (score >= 22) level = 'Medium';

  if (params.manualRiskLevel && !params.isBlacklisted) {
    level = params.manualRiskLevel;
  }

  return {
    level,
    score,
    drivers: drivers.length > 0 ? drivers : ['Healthy ALVINA delivery profile'],
    deliverySuccessRate,
    returnRate,
    failedDeliveries,
    codCancellations,
    duplicateNameCount: params.duplicateNames.size,
    advanceFeeRecommended: Boolean((cfg.autoAdvanceFeeOnHighRisk ?? true) && (level === 'High' || level === 'Critical')),
  };
}

export function computeUnifiedCustomerRecords(params: {
  crmCustomers: CrmCustomer[];
  registeredCustomers?: RegisteredWebCustomer[];
  orders: Order[];
  customerGroups?: CustomerGroupRecord[];
  guestCartSessions?: GuestCartSession[];
  products?: Product[];
  statusRules?: CustomerStatusRuleConfig;
  riskConfig?: CustomerRiskConfig;
}): UnifiedCustomerRecord[] {
  const {
    crmCustomers = [],
    registeredCustomers = [],
    orders = [],
    customerGroups = [],
    guestCartSessions = [],
    products = [],
    statusRules = DEFAULT_STATUS_RULES,
    riskConfig = DEFAULT_RISK_CONFIG,
  } = params;

  const activeOrders = orders.filter((o) => !o.deletedAt);
  const productCategoryMap = new Map<string, string>();
  products.forEach((p) => {
    productCategoryMap.set(String(p.id), p.category || '');
    if (p.name) productCategoryMap.set(p.name.toLowerCase(), p.category || '');
  });

  // Group all entities by normalized BD phone
  type Bucket = {
    normPhone: string;
    crm?: CrmCustomer;
    web?: RegisteredWebCustomer;
    orders: Order[];
    names: Set<string>;
  };

  const buckets = new Map<string, Bucket>();

  const ensureBucket = (rawPhone?: string, fallbackKey?: string): Bucket => {
    const norm = normalizeBdPhone(rawPhone) || fallbackKey || 'unknown';
    let b = buckets.get(norm);
    if (!b) {
      b = { normPhone: norm, orders: [], names: new Set() };
      buckets.set(norm, b);
    }
    return b;
  };

  crmCustomers.forEach((c) => {
    const b = ensureBucket(c.phone, `crm-${c.id}`);
    // Preserve richer record if duplicate CRM rows exist
    if (!b.crm || (c.notes && !b.crm.notes)) {
      b.crm = c;
    }
    if (c.name) b.names.add(c.name.trim());
  });

  registeredCustomers.forEach((r) => {
    const b = ensureBucket(r.phone, `web-${r.id}`);
    b.web = r;
    if (r.name) b.names.add(r.name.trim());
  });

  activeOrders.forEach((o) => {
    const b = ensureBucket(o.phone, `ord-${o.id}`);
    b.orders.push(o);
    if (o.customer) b.names.add(o.customer.trim());
  });

  const nowMs = Date.now();
  const abandonedCartPhones = new Set<string>();
  guestCartSessions.forEach((s) => {
    if (s.cartStatus === 'Abandoned Cart' || (!s.relatedOrderId && s.items.length > 0)) {
      const ph = normalizeBdPhone(s.customerPhone);
      if (ph) abandonedCartPhones.add(ph);
    }
  });

  const result: UnifiedCustomerRecord[] = [];
  let seq = 1001;

  buckets.forEach((b) => {
    const sortedOrders = [...b.orders].sort(
      (a, c) => (Date.parse(c.date) || 0) - (Date.parse(a.date) || 0)
    );
    const latestOrder = sortedOrders[0];
    const earliestOrder = sortedOrders[sortedOrders.length - 1];

    const phone = b.crm?.phone || b.web?.phone || latestOrder?.phone || b.normPhone;
    const name = b.crm?.name || b.web?.name || latestOrder?.customer || 'Customer';
    const email = b.crm?.email || b.web?.email || latestOrder?.email;
    const address = b.crm?.address || b.web?.address || latestOrder?.address || 'Dhaka, Bangladesh';
    const customerCode =
      b.crm?.customerCode ||
      (b.crm?.id ? `CUS-${String(b.crm.id).slice(-4).padStart(4, '0')}` : `CUS-${seq}`);
    seq++;

    // Strictly ALVINA order metrics
    const alvinaTotalOrders = sortedOrders.length > 0 ? sortedOrders.length : Number(b.crm?.totalOrders || 0);
    const alvinaDeliveredOrders =
      sortedOrders.length > 0
        ? sortedOrders.filter((o) => o.status === 'Delivered').length
        : Number(b.crm?.deliveredCount || 0);
    const alvinaCancelledOrders =
      sortedOrders.length > 0
        ? sortedOrders.filter((o) => ['Cancelled', 'Delivery Cancel', 'Pending Cancel', 'Lost'].includes(o.status)).length
        : Number(b.crm?.cancelledCount || 0);
    const alvinaReturnedOrders =
      sortedOrders.length > 0
        ? sortedOrders.filter((o) => ['Return', 'Returned', 'Pending Return'].includes(o.status)).length
        : Number(b.crm?.returnedCount || 0);
    const alvinaPendingOrders =
      sortedOrders.length > 0
        ? sortedOrders.filter((o) =>
            ['Pending', 'Confirmed', 'Packaging', 'Ready to Ship', 'Shipped', 'On the Way', 'In Transit', 'Preorder'].includes(o.status)
          ).length
        : 0;
    const validNonCancelled = sortedOrders.filter(
      (o) => !['Cancelled', 'Delivery Cancel', 'Lost'].includes(o.status)
    );
    const alvinaTotalSpent =
      sortedOrders.length > 0
        ? validNonCancelled.reduce((s, o) => s + Number(o.total || 0), 0)
        : Number(b.crm?.totalSpent || 0);
    const alvinaTotalDue = validNonCancelled.reduce((s, o) => s + Math.max(0, Number(o.due || 0)), 0);
    const alvinaTotalPaid =
      sortedOrders.length > 0
        ? validNonCancelled.reduce((s, o) => s + Math.max(0, Number(o.total || 0) - Number(o.due || 0)), 0)
        : alvinaTotalSpent;
    const deliveredRevenue = sortedOrders
      .filter((o) => o.status === 'Delivered')
      .reduce((s, o) => s + Number(o.total || 0), 0);
    const alvinaAverageOrderValue =
      alvinaTotalOrders > 0 ? Math.round(alvinaTotalSpent / alvinaTotalOrders) : 0;

    const lastOrderDate = latestOrder?.date || b.crm?.lastOrderDate;
    const registeredAt =
      b.crm?.registeredAt ||
      b.web?.createdAt ||
      earliestOrder?.date ||
      new Date().toISOString();

    // Source resolution
    let source: CustomerSource = b.crm?.source || 'Manual';
    if (!b.crm?.source) {
      if (b.web || (b.crm?.tags || []).some((t) => t.toLowerCase().includes('web'))) {
        source = 'Website';
      } else if (latestOrder) {
        source = resolveOrderSourceCategory(latestOrder.source);
      } else if ((b.crm?.tags || []).some((t) => t.toLowerCase().includes('import'))) {
        source = 'Imported';
      }
    }

    // Categories & Products purchased
    const catSet = new Set<string>();
    const prodSet = new Set<string>();
    sortedOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        if (it.name) prodSet.add(it.name);
        const cat =
          productCategoryMap.get(String(it.productId)) ||
          productCategoryMap.get((it.name || '').toLowerCase()) ||
          '';
        if (cat) catSet.add(cat);
      });
    });

    // Groups membership (union of group.memberPhones & crm.groupIds)
    const matchingGroups = customerGroups.filter(
      (g) =>
        (g.memberPhones || []).some((p) => normalizeBdPhone(p) === b.normPhone) ||
        (b.crm?.groupIds || []).includes(g.id)
    );
    const groupIds = Array.from(new Set([...(b.crm?.groupIds || []), ...matchingGroups.map((g) => g.id)]));
    const groupNames = matchingGroups.map((g) => g.name);

    // Risk computation
    const isBlacklisted = Boolean(b.crm?.isBlacklisted);
    const risk = computeRiskAssessment({
      orders: sortedOrders,
      duplicateNames: b.names,
      isBlacklisted,
      manualRiskLevel: b.crm?.riskLevel,
      riskConfig,
    });

    // Configurable Customer Status (never override manual statuses blindly)
    let status: CustomerStatus = 'Active';
    const statusOverridden = Boolean(b.crm?.statusOverridden && b.crm?.status);
    if (isBlacklisted || b.crm?.status === 'Blocked') {
      status = 'Blocked';
    } else if (statusOverridden && b.crm?.status) {
      status = b.crm.status;
    } else {
      const regMs = Date.parse(registeredAt) || nowMs;
      const lastOrdMs = lastOrderDate ? Date.parse(lastOrderDate) || 0 : 0;
      const daysSinceReg = (nowMs - regMs) / 86400000;
      const daysSinceLastOrder = lastOrdMs > 0 ? (nowMs - lastOrdMs) / 86400000 : 9999;

      const autoVip = statusRules.autoUpgradeVip ?? statusRules.autoAssignVip ?? true;
      const vipSpentThreshold = statusRules.vipMinSpent ?? statusRules.vipMinTotalSpend ?? 15000;
      const vipOrdersThreshold = statusRules.vipMinOrders ?? statusRules.vipMinDeliveredOrders ?? 5;
      const retOrdersThreshold = statusRules.returningMinOrders ?? statusRules.returningMinDeliveredOrders ?? 2;
      const newDaysThreshold = statusRules.newWithinDays ?? 30;
      const inactiveDaysThreshold = statusRules.inactiveAfterDays ?? 90;

      if (
        autoVip &&
        (alvinaTotalSpent >= vipSpentThreshold || alvinaTotalOrders >= vipOrdersThreshold)
      ) {
        status = 'VIP';
      } else if (alvinaTotalOrders >= retOrdersThreshold) {
        status = 'Returning';
      } else if (lastOrdMs > 0 && daysSinceLastOrder > inactiveDaysThreshold) {
        status = 'Inactive';
      } else if (daysSinceReg <= newDaysThreshold && alvinaTotalOrders <= 1) {
        status = 'New';
      } else {
        status = b.crm?.status || 'Active';
      }
    }

    const customerType: UnifiedCustomerRecord['customerType'] =
      b.crm?.customerType ||
      (status === 'VIP'
        ? 'VIP'
        : source === 'Showroom / POS' || source === 'Showroom'
        ? 'POS'
        : source === 'Website'
        ? 'Online'
        : 'Regular');

    result.push({
      id: b.crm?.id || Number(String(Date.now()).slice(-7)) + seq,
      customerCode,
      name,
      phone,
      altPhone: b.crm?.altPhone,
      normalizedPhone: b.normPhone,
      email,
      profilePicture: b.crm?.profilePicture || b.web?.avatarUrl,
      address,
      district: b.crm?.district,
      city: b.crm?.city,
      area: b.crm?.area,
      postalCode: b.crm?.postalCode,
      customerType,
      source,
      status,
      statusOverridden,
      isArchived: Boolean(b.crm?.archivedAt),
      archivedAt: b.crm?.archivedAt,
      archivedBy: b.crm?.archivedBy,
      isBlacklisted,
      registeredAt,
      lastOrderDate,
      birthday: b.crm?.birthday || b.web?.birthday,
      notes: b.crm?.notes || '',
      tags: Array.from(new Set([...(b.crm?.tags || []), ...groupNames])),
      alvinaTotalOrders,
      alvinaDeliveredOrders,
      alvinaCancelledOrders,
      alvinaReturnedOrders,
      alvinaPendingOrders,
      alvinaTotalSpent,
      alvinaTotalPaid,
      alvinaTotalDue,
      alvinaAverageOrderValue,
      deliveredRevenue,
      purchasedCategories: Array.from(catSet),
      purchasedProductNames: Array.from(prodSet),
      externalOrdersCount: Number(b.crm?.externalOrdersCount || 0),
      externalTotalSpent: Number(b.crm?.externalTotalSpent || 0),
      externalLastOrderDate: b.crm?.externalLastOrderDate,
      externalNotes: b.crm?.externalNotes,
      importBatchId: b.crm?.importBatchId,
      groupIds,
      groupNames,
      webAccount: b.web,
      hasAbandonedCart: abandonedCartPhones.has(b.normPhone),
      crmRecord: b.crm,
      customerOrders: sortedOrders,
      risk,
    });
  });

  return result.sort((a, b) => {
    const bTime = b.lastOrderDate ? Date.parse(b.lastOrderDate) || 0 : Date.parse(b.registeredAt) || 0;
    const aTime = a.lastOrderDate ? Date.parse(a.lastOrderDate) || 0 : Date.parse(a.registeredAt) || 0;
    return bTime - aTime;
  });
}

function matchCondition(
  c: UnifiedCustomerRecord,
  cond: SegmentCondition,
  includeImportedExternal: boolean
): boolean {
  const nowMs = Date.now();
  const ordTotal =
    c.alvinaTotalOrders + (includeImportedExternal ? c.externalOrdersCount : 0);
  const spendTotal =
    c.alvinaTotalSpent + (includeImportedExternal ? c.externalTotalSpent : 0);
  const effectiveLastOrder =
    c.lastOrderDate || (includeImportedExternal ? c.externalLastOrderDate : undefined);

  const numVal = Number(cond.value || 0);
  const strVal = String(cond.value || '').toLowerCase();

  const compareNumber = (lhs: number) => {
    switch (cond.operator) {
      case 'gt':
        return lhs > numVal;
      case 'gte':
        return lhs >= numVal;
      case 'lt':
        return lhs < numVal;
      case 'lte':
        return lhs <= numVal;
      case 'eq':
        return lhs === numVal;
      default:
        return lhs >= numVal;
    }
  };

  switch (cond.field) {
    case 'total_orders':
    case 'totalOrders':
      return compareNumber(ordTotal);
    case 'delivered_orders':
      return compareNumber(c.alvinaDeliveredOrders);
    case 'cancelled_orders':
      return compareNumber(c.alvinaCancelledOrders);
    case 'total_spend':
    case 'totalPurchaseAmount':
      return compareNumber(spendTotal);
    case 'last_order_days_ago':
    case 'lastPurchaseDays': {
      const days = effectiveLastOrder
        ? Math.floor((nowMs - (Date.parse(effectiveLastOrder) || nowMs)) / 86400000)
        : 9999;
      return compareNumber(days);
    }
    case 'registration_days_ago':
    case 'registrationDate': {
      const days = Math.floor((nowMs - (Date.parse(c.registeredAt) || nowMs)) / 86400000);
      return compareNumber(days);
    }
    case 'customer_source':
    case 'customerSource':
      return cond.operator === 'neq'
        ? c.source.toLowerCase() !== strVal
        : c.source.toLowerCase().includes(strVal);
    case 'customer_status':
      return cond.operator === 'neq'
        ? c.status.toLowerCase() !== strVal
        : c.status.toLowerCase() === strVal;
    case 'orderStatus':
      return c.customerOrders.some((o) => o.status.toLowerCase().includes(strVal));
    case 'customerGroup':
      return c.groupNames.some((g) => g.toLowerCase().includes(strVal)) || c.groupIds.some((id) => id.toLowerCase() === strVal);
    case 'deliverySuccessRate':
      return compareNumber(c.risk.deliverySuccessRate);
    case 'purchased_category':
    case 'productCategory':
      return c.purchasedCategories.some((cat) => cat.toLowerCase().includes(strVal));
    case 'has_abandoned_cart':
    case 'cartActivity': {
      if (strVal.includes('abandon') || strVal === 'true' || strVal === '1' || strVal === 'yes') {
        return c.hasAbandonedCart;
      }
      return !c.hasAbandonedCart;
    }
    default:
      return true;
  }
}

export function evaluateSegmentCustomers(
  segment: CustomerSegmentRecord,
  customers: UnifiedCustomerRecord[]
): UnifiedCustomerRecord[] {
  const activeList = customers.filter((c) => !c.isArchived);
  if (segment.segmentType === 'Manual') {
    const phoneSet = new Set((segment.manualMemberPhones || []).map((p) => normalizeBdPhone(p)));
    return activeList.filter((c) => phoneSet.has(c.normalizedPhone));
  }
  const includeImported = Boolean(segment.includeImportedExternal);
  const useOr = segment.logic === 'OR' || segment.matchMode === 'ANY';

  if (segment.conditionGroups && segment.conditionGroups.length > 0) {
    return activeList.filter((cust) => {
      const groupResults = segment.conditionGroups!.map((grp) => {
        if (!grp.conditions || grp.conditions.length === 0) return true;
        return grp.logic === 'OR'
          ? grp.conditions.some((cond) => matchCondition(cust, cond, includeImported))
          : grp.conditions.every((cond) => matchCondition(cust, cond, includeImported));
      });
      return useOr ? groupResults.some(Boolean) : groupResults.every(Boolean);
    });
  }

  if (!segment.conditions || segment.conditions.length === 0) return activeList;
  return activeList.filter((cust) => {
    if (useOr) {
      return segment.conditions.some((cond) => matchCondition(cust, cond, includeImported));
    }
    return segment.conditions.every((cond) => matchCondition(cust, cond, includeImported));
  });
}

export function buildCustomer360Timeline(params: {
  customer: UnifiedCustomerRecord;
  notes: CustomerNoteRecord[];
  reviews: CustomerReview[];
  cartSessions: GuestCartSession[];
  exchanges?: ExchangeRecord[];
  returns?: ReturnRefund[];
  riskLogs?: CustomerRiskLogEntry[];
  feedback?: WebsiteCustomerFeedback[];
  messages?: WebsiteCustomerMessage[];
}): CustomerActivityEvent[] {
  const events: CustomerActivityEvent[] = [];
  const norm = params.customer.normalizedPhone;

  params.customer.customerOrders.forEach((o) => {
    events.push({
      id: `ord-${o.id}`,
      type: 'order',
      title: `Order ${o.invoiceNo || `#${o.id}`} — ${o.status}`,
      description: `${o.source || 'Order'} · ${(o.items || []).map((i) => `${i.name} ×${i.qty}`).join(', ')} · ৳${Number(o.total || 0).toLocaleString()}`,
      timestamp: o.date || new Date().toISOString(),
      meta: { orderId: o.id, status: o.status },
    });
  });

  params.notes
    .filter((n) => normalizeBdPhone(n.phone) === norm)
    .forEach((n) => {
      events.push({
        id: `note-${n.id}`,
        type: 'note',
        title: `Note (${n.source || 'Admin'})`,
        description: n.note,
        timestamp: n.createdAt || n.date,
        actor: n.createdBy,
      });
    });

  params.reviews
    .filter((r) => normalizeBdPhone(r.customerPhone) === norm)
    .forEach((r) => {
      events.push({
        id: `rev-${r.id}`,
        type: 'review',
        title: `Product Review (${r.rating}★) — ${r.productName}`,
        description: r.comment,
        timestamp: r.createdAt,
        meta: { status: r.status },
      });
    });

  params.cartSessions
    .filter((s) => normalizeBdPhone(s.customerPhone) === norm || (params.customer.webAccount && s.customerId === params.customer.webAccount.id))
    .forEach((s) => {
      events.push({
        id: `cart-${s.id}`,
        type: 'cart',
        title: `Storefront Cart (${s.cartStatus || s.activityType})`,
        description: `${s.items.map((i) => `${i.name} ×${i.qty}`).join(', ')} · ৳${Number(s.cartTotal || 0).toLocaleString()} (${s.device})`,
        timestamp: s.updatedAt || s.timestamp,
      });
    });

  (params.exchanges || [])
    .filter((ex) => normalizeBdPhone(ex.phone) === norm)
    .forEach((ex) => {
      events.push({
        id: `ex-${ex.id}`,
        type: 'exchange',
        title: `Exchange ${ex.exchangeNumber || `#${ex.id}`} (${ex.twoWayStatus || ex.status})`,
        description: `${ex.oldDress} → ${ex.newDress}`,
        timestamp: ex.createdAt || new Date().toISOString(),
      });
    });

  (params.returns || [])
    .filter((rt) => normalizeBdPhone(rt.phone) === norm)
    .forEach((rt) => {
      events.push({
        id: `ret-${rt.id}`,
        type: 'return',
        title: `Return / Refund Request #${rt.orderId} (${rt.status})`,
        description: `${rt.reason} · ৳${rt.refundAmount}`,
        timestamp: new Date().toISOString(),
      });
    });

  (params.riskLogs || [])
    .filter((rl) => normalizeBdPhone(rl.customerPhone) === norm)
    .forEach((rl) => {
      const prevL = rl.previousLevel || rl.previousRisk || 'Low';
      const nextL = rl.newLevel || rl.newRisk || 'Low';
      events.push({
        id: `risk-${rl.id}`,
        type: 'risk',
        title: `Fraud & Risk Action: ${rl.action}`,
        description: `${prevL} → ${nextL}${rl.reason ? ` (${rl.reason})` : ''}`,
        timestamp: rl.reviewedAt || rl.timestamp || new Date().toISOString(),
        actor: rl.reviewedBy || rl.performedBy,
        source: 'Fraud Check',
      });
    });

  (params.feedback || [])
    .filter((f) => normalizeBdPhone(f.customerPhone) === norm)
    .forEach((f) => {
      events.push({
        id: `fb-${f.id}`,
        type: 'feedback',
        title: `Website ${f.subject || 'Feedback'}`,
        description: f.message,
        timestamp: f.createdAt,
      });
    });

  (params.messages || [])
    .filter((m) => normalizeBdPhone(m.customerPhone) === norm)
    .forEach((m) => {
      events.push({
        id: `msg-${m.id}`,
        type: 'feedback',
        title: `Support Thread: ${m.subject || 'Inquiry'}`,
        description: m.message || m.replies?.[0]?.text || '',
        timestamp: m.updatedAt || m.createdAt,
      });
    });

  return events.sort((a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0));
}

export function exportRowsToCsv(
  filename: string,
  columns: { key: string; label: string }[],
  rows: Record<string, string | number | boolean | undefined | null>[]
) {
  const header = columns.map((c) => `"${String(c.label).replace(/"/g, '""')}"`).join(',');
  const lines = rows.map((r) =>
    columns
      .map((c) => `"${String(r[c.key] ?? '').replace(/"/g, '""')}"`)
      .join(',')
  );
  const blob = new Blob([[header, ...lines].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToXlsx(
  filename: string,
  sheetName: string,
  columns: { key: string; label: string }[],
  rows: Record<string, string | number | boolean | undefined | null>[]
) {
  const formatted = rows.map((r) => {
    const out: Record<string, string | number> = {};
    columns.forEach((c) => {
      const val = r[c.key];
      out[c.label] = val === undefined || val === null ? '' : typeof val === 'boolean' ? (val ? 'Yes' : 'No') : val;
    });
    return out;
  });
  const ws = XLSX.utils.json_to_sheet(formatted);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31) || 'Sheet1');
  XLSX.writeFile(wb, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
}

export type CrmDatePreset =
  | 'all'
  | 'today'
  | 'yesterday'
  | 'this_week'
  | 'this_month'
  | 'this_year'
  | 'custom';

function localIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function matchesCrmDateRange(
  dateStr: string | undefined,
  preset: CrmDatePreset,
  customFrom?: string,
  customTo?: string
): boolean {
  if (preset === 'all') return true;
  if (!dateStr) return false;
  const day = String(dateStr).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    const p = new Date(dateStr);
    if (isNaN(p.getTime())) return false;
    return matchesCrmDateRange(localIso(p), preset, customFrom, customTo);
  }
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayStr = localIso(today);
  if (preset === 'today') return day === todayStr;
  if (preset === 'yesterday') {
    const y = new Date(today);
    y.setDate(y.getDate() - 1);
    return day === localIso(y);
  }
  if (preset === 'this_week') {
    const w = new Date(today);
    w.setDate(w.getDate() - 6);
    return day >= localIso(w) && day <= todayStr;
  }
  if (preset === 'this_month') return day.slice(0, 7) === todayStr.slice(0, 7);
  if (preset === 'this_year') return day.slice(0, 4) === todayStr.slice(0, 4);
  if (preset === 'custom') {
    if (customFrom && day < customFrom) return false;
    if (customTo && day > customTo) return false;
    return true;
  }
  return true;
}

