/**
 * ALVINA ERP - SIMPLIFIED 4-STAGE ORDER WORKFLOW ENGINE (§12)
 * Core Sequential Progression: Pending → Processing → Shipped → Delivered
 * Exception Statuses: Hold, Failed Delivery, Cancelled Delivery, Returned (+ Preorder, Exchange)
 * Super Admin Override & Delivered Lock protected with mandatory written reason.
 */

export type OrderWorkflowStatus =
  | 'Pending'
  | 'RTS'
  | 'Shipped'
  | 'Delivered'
  | 'Pending Return'
  | 'Returned'
  | 'Partial'
  | 'Cancelled'
  | 'Pending Cancel'
  | 'Preorder'
  | 'Lost';

export const OFFICIAL_WORKFLOW_STATUSES: OrderWorkflowStatus[] = [
  'Pending',
  'RTS',
  'Shipped',
  'Delivered',
  'Pending Return',
  'Returned',
  'Partial',
  'Cancelled',
  'Pending Cancel',
  'Preorder',
  'Lost',
];

const LEGACY_STATUS_MAP: Record<string, OrderWorkflowStatus> = {
  Pending: 'Pending',
  Confirmed: 'Pending',
  Approved: 'RTS',
  'Advance Payment': 'Pending',
  Processing: 'RTS',
  RTS: 'RTS',
  'Ready to Ship': 'RTS',
  'RTS — Ready To Ship': 'RTS',
  'Courier Booked': 'Shipped',
  'Courier Pickup': 'Shipped',
  'Picked Up': 'Shipped',
  CPT: 'Shipped',
  'In Transit': 'Shipped',
  'Delivery To Pending': 'Shipped',
  Shipped: 'Shipped',
  'Out for Delivery': 'Shipped',
  'Out For Delivery': 'Shipped',
  Partial: 'Partial',
  'Partial Delivery': 'Partial',
  Delivered: 'Delivered',
  Preorder: 'Preorder',
  'On Hold': 'Pending',
  Hold: 'Pending',
  Incomplete: 'Pending',
  'Good but No Response': 'Pending',
  'Good But No Response': 'Pending',
  'No Response': 'Pending',
  Lost: 'Lost',
  'Lost Courier Booking': 'Lost',
  'Delivery Failed': 'Lost',
  'Delivery Fail': 'Lost',
  'Failed Delivery': 'Lost',
  'Pending Cancel': 'Pending Cancel',
  Cancelled: 'Cancelled',
  'Delivery Cancel': 'Cancelled',
  'Cancelled Delivery': 'Cancelled',
  'Approved Cancel': 'Cancelled',
  'Pending Return': 'Pending Return',
  'Return Request': 'Pending Return',
  'Return Requested': 'Pending Return',
  'Return Approved': 'Pending Return',
  'Return In Transit': 'Pending Return',
  'Returned to Sender': 'Returned',
  Returned: 'Returned',
  Return: 'Returned',
  'Return RCL': 'Returned',
  'Exchange Request': 'Partial',
  'Exchange Requested': 'Partial',
  'Exchange Approved': 'Partial',
  Exchanged: 'Partial',
  Exchange: 'Partial',
};

export function normalizeOrderStatus(status: string): OrderWorkflowStatus {
  if (!status) return 'Pending';
  return (
    LEGACY_STATUS_MAP[status] ||
    (OFFICIAL_WORKFLOW_STATUSES.includes(status as OrderWorkflowStatus)
      ? (status as OrderWorkflowStatus)
      : 'Pending')
  );
}

export const STRICT_ORDER_NEXT_STATUSES: Record<OrderWorkflowStatus, OrderWorkflowStatus[]> = {
  Pending: ['RTS', 'Shipped', 'Preorder', 'Pending Cancel', 'Cancelled'],
  RTS: ['Shipped', 'Pending', 'Pending Cancel', 'Cancelled'],
  Shipped: ['Delivered', 'Partial', 'Pending Return', 'Returned', 'Pending Cancel', 'Cancelled', 'Lost'],
  Delivered: ['Pending Return', 'Returned', 'Partial'],
  'Pending Return': ['Returned', 'Partial', 'Delivered'],
  Returned: ['Pending', 'RTS'],
  Partial: ['Delivered', 'Pending Return', 'Returned', 'Cancelled'],
  Cancelled: ['Pending', 'RTS'],
  'Pending Cancel': ['Cancelled', 'Pending', 'RTS'],
  Preorder: ['Pending', 'RTS', 'Shipped', 'Pending Cancel', 'Cancelled'],
  Lost: ['Shipped', 'Pending Return', 'Returned', 'Cancelled'],
};

export function getPermittedNextStatuses(
  fromStatus: string,
  userRole: string = 'Admin',
  options?: {
    hasPersonalDeliveryMan?: boolean;
    grantedPermissions?: string[];
  }
): OrderWorkflowStatus[] {
  const normalized = normalizeOrderStatus(fromStatus);
  const perms = options?.grantedPermissions || [];
  const hasOverride =
    userRole === 'Super Admin' ||
    perms.includes('orders.override_status');
  const canEditDelivered =
    userRole === 'Super Admin' ||
    perms.includes('orders.edit_delivered') ||
    perms.includes('orders.override_status');

  if (normalized === 'Delivered' && !canEditDelivered) {
    return ['Delivered', 'Pending Return', 'Partial'];
  }

  if (hasOverride) {
    return OFFICIAL_WORKFLOW_STATUSES;
  }

  const next = STRICT_ORDER_NEXT_STATUSES[normalized] || ['Pending'];
  return Array.from(new Set([normalized, ...next]));
}

export interface WorkflowTransitionResult {
  valid: boolean;
  requiresReason?: boolean;
  message: string;
}

export const WEBSITE_WORKFLOW_STATUSES = [
  'Processing',
  'Incomplete',
  'Good But No Response',
  'No Response',
  'Advance Payment',
  'On Hold',
  'Approved Cancel',
] as const;

export function validateOrderTransition(
  fromStatus: OrderWorkflowStatus | string,
  toStatus: OrderWorkflowStatus | string,
  userRole: string = 'Admin',
  grantedPermissions: string[] = [],
  overrideReason?: string
): WorkflowTransitionResult {
  const normalizedFrom = normalizeOrderStatus(fromStatus);
  const normalizedTo = normalizeOrderStatus(toStatus);

  const isWebsiteTarget = (WEBSITE_WORKFLOW_STATUSES as readonly string[]).includes(toStatus);
  const isWebsiteSource = (WEBSITE_WORKFLOW_STATUSES as readonly string[]).includes(fromStatus);

  if (fromStatus === toStatus) {
    return { valid: true, message: 'Status unchanged.' };
  }

  const isSuperAdmin = userRole === 'Super Admin';
  const hasOverride = isSuperAdmin || grantedPermissions.includes('orders.override_status');
  const canEditDelivered = isSuperAdmin || grantedPermissions.includes('orders.edit_delivered') || hasOverride;

  if (
    normalizedFrom === 'Delivered' &&
    normalizedTo !== 'Partial' &&
    normalizedTo !== 'Pending Return' &&
    !canEditDelivered
  ) {
    return {
      valid: false,
      message: 'Delivered order is locked. Only Super Admin or authorized staff can modify a Delivered order.',
    };
  }

  if (isWebsiteTarget || isWebsiteSource) {
    return { valid: true, message: `Transition to "${toStatus}" is valid.` };
  }

  if (normalizedFrom === normalizedTo) {
    return { valid: true, message: 'Status unchanged.' };
  }

  const allowed = STRICT_ORDER_NEXT_STATUSES[normalizedFrom] || [];
  if (allowed.includes(normalizedTo)) {
    return { valid: true, message: `Transition to "${normalizedTo}" is valid.` };
  }

  if (hasOverride) {
    if (!overrideReason || !overrideReason.trim()) {
      return {
        valid: false,
        requiresReason: true,
        message: 'A written audit reason is required for Super Admin / Override status jump.',
      };
    }
    return { valid: true, message: 'Authorized workflow override permitted with audit reason.' };
  }

  return {
    valid: false,
    message: `Sequential workflow blocks moving directly from "${normalizedFrom}" to "${normalizedTo}". Next permitted: [${allowed.join(', ')}]`,
  };
}

// Purchase Workflow
export type PurchaseWorkflowStatus =
  | 'Draft'
  | 'Submitted'
  | 'Approved'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Closed';

const PURCHASE_TRANSITIONS: Record<PurchaseWorkflowStatus, PurchaseWorkflowStatus[]> = {
  Draft: ['Submitted', 'Closed'],
  Submitted: ['Approved', 'Draft', 'Closed'],
  Approved: ['Ordered', 'Closed'],
  Ordered: ['Partially Received', 'Received', 'Closed'],
  'Partially Received': ['Received', 'Closed'],
  Received: ['Closed'],
  Closed: [],
};

export function validatePurchaseTransition(
  fromStatus: PurchaseWorkflowStatus,
  toStatus: PurchaseWorkflowStatus
): WorkflowTransitionResult {
  if (fromStatus === toStatus) return { valid: true, message: 'Status unchanged.' };
  const allowed = PURCHASE_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
    return { valid: true, message: 'Valid purchase status update.' };
  }
  return {
    valid: false,
    message: `Cannot change purchase order from "${fromStatus}" to "${toStatus}".`,
  };
}

// Stock Transfer Workflow
export type StockTransferStatus =
  | 'Draft'
  | 'Requested'
  | 'Approved'
  | 'Dispatched'
  | 'In Transit'
  | 'Received'
  | 'Completed';

const TRANSFER_TRANSITIONS: Record<StockTransferStatus, StockTransferStatus[]> = {
  Draft: ['Requested'],
  Requested: ['Approved', 'Draft'],
  Approved: ['Dispatched'],
  Dispatched: ['In Transit'],
  'In Transit': ['Received'],
  Received: ['Completed'],
  Completed: [],
};

export function validateStockTransferTransition(
  fromStatus: StockTransferStatus,
  toStatus: StockTransferStatus
): WorkflowTransitionResult {
  if (fromStatus === toStatus) return { valid: true, message: 'Status unchanged.' };
  const allowed = TRANSFER_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
    return { valid: true, message: 'Valid stock transfer step.' };
  }
  return {
    valid: false,
    message: `Invalid transfer transition from "${fromStatus}" to "${toStatus}".`,
  };
}

// Refund Workflow
export type RefundWorkflowStatus =
  | 'Requested'
  | 'Under Review'
  | 'Approved'
  | 'Processing'
  | 'Refunded'
  | 'Rejected';

const REFUND_TRANSITIONS: Record<RefundWorkflowStatus, RefundWorkflowStatus[]> = {
  Requested: ['Under Review', 'Rejected'],
  'Under Review': ['Approved', 'Rejected'],
  Approved: ['Processing', 'Rejected'],
  Processing: ['Refunded', 'Rejected'],
  Refunded: [],
  Rejected: [],
};

export function validateRefundTransition(
  fromStatus: RefundWorkflowStatus,
  toStatus: RefundWorkflowStatus
): WorkflowTransitionResult {
  if (fromStatus === toStatus) return { valid: true, message: 'Status unchanged.' };
  const allowed = REFUND_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
    return { valid: true, message: 'Valid refund workflow step.' };
  }
  return {
    valid: false,
    message: `Invalid refund transition from "${fromStatus}" to "${toStatus}".`,
  };
}

// Expense Workflow
export type ExpenseWorkflowStatus = 'Draft' | 'Submitted' | 'Approved' | 'Paid' | 'Rejected';

const EXPENSE_TRANSITIONS: Record<ExpenseWorkflowStatus, ExpenseWorkflowStatus[]> = {
  Draft: ['Submitted'],
  Submitted: ['Approved', 'Rejected', 'Draft'],
  Approved: ['Paid', 'Rejected'],
  Paid: [],
  Rejected: ['Draft'],
};

export function validateExpenseTransition(
  fromStatus: ExpenseWorkflowStatus,
  toStatus: ExpenseWorkflowStatus
): WorkflowTransitionResult {
  if (fromStatus === toStatus) return { valid: true, message: 'Status unchanged.' };
  const allowed = EXPENSE_TRANSITIONS[fromStatus] || [];
  if (allowed.includes(toStatus)) {
    return { valid: true, message: 'Valid expense approval step.' };
  }
  return {
    valid: false,
    message: `Invalid expense transition from "${fromStatus}" to "${toStatus}".`,
  };
}
