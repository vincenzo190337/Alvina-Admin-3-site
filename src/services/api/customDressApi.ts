/**
 * ALVINA - CUSTOM DRESS PRODUCTION CLIENT API SERVICE
 * Connects the 13 flat Custom Dress Production pages to /api/custom-dress/* routes.
 */

import { getSecureJson, postSecureJson } from './backendSyncService';
import type {
  BankMfsAccount,
  CourierService,
  CrmCustomer,
  CustomDressCostRecord,
  CustomDressCustomerAddress,
  CustomDressDesign,
  CustomDressImportLog,
  CustomDressInvoice,
  CustomDressKarigor,
  CustomDressKarigorPayment,
  CustomDressOrder,
  CustomDressProductionAssignment,
  CustomDressQualityCheck,
  CustomDressSettings,
  CustomDressStateBundle,
  CustomDressTailor,
  CustomDressTailorAssignment,
  CustomDressTailorPayment,
} from '../../types';

export interface CustomDressFetchResponse {
  state: CustomDressStateBundle;
  couriers: Pick<CourierService, 'id' | 'name' | 'status' | 'courierType' | 'defaultInsideCharge' | 'defaultOutsideCharge'>[];
  config: {
    dhakaFee: number;
    subDhakaFee: number;
    outsideFee: number;
    storeName: string;
    storeAddress: string;
    whatsapp: string;
  };
  bankMfsAccounts: BankMfsAccount[];
}

export interface CustomerLookupResponse {
  ok: boolean;
  normalizedPhone: string;
  found: boolean;
  crmMatches: CrmCustomer[];
  savedAddresses: CustomDressCustomerAddress[];
  orderHistory: CustomDressOrder[];
}

function unwrap<T>(res: { ok: boolean; data?: T; error?: string }): T {
  if (!res.ok || !res.data) {
    throw new Error(res.error || 'Request failed');
  }
  return res.data;
}

export const customDressApi = {
  async fetchState(): Promise<CustomDressFetchResponse> {
    const data = unwrap(await getSecureJson<CustomDressFetchResponse & { ok: boolean }>('/api/custom-dress/state'));
    return data;
  },

  async saveDesign(payload: Partial<CustomDressDesign>): Promise<{ design: CustomDressDesign; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/designs', payload as Record<string, any>));
  },

  async updateDesignStatus(id: string, payload: { isActive?: boolean; isArchived?: boolean; duplicate?: boolean }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/designs/${encodeURIComponent(id)}/status`, payload));
  },

  async saveOrder(payload: Record<string, any>): Promise<{ order: CustomDressOrder; duplicateWarning?: boolean; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/orders', payload));
  },

  async duplicateOrder(id: string): Promise<{ order: CustomDressOrder; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/orders/${encodeURIComponent(id)}/duplicate`, {}));
  },

  async cancelOrder(id: string, reason: string): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/orders/${encodeURIComponent(id)}/cancel`, { reason }));
  },

  async importOrders(fileName: string, rows: Record<string, any>[]): Promise<{ log: CustomDressImportLog; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/orders/import', { fileName, rows }));
  },

  async saveKarigor(payload: Partial<CustomDressKarigor>): Promise<{ karigor: CustomDressKarigor; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/karigors', payload as Record<string, any>));
  },

  async assignKarigor(payload: {
    orderId: string;
    orderItemId: string;
    karigorId: string;
    assignedQuantity: number;
    agreedRatePerPiece: number;
    assignedDate?: string;
    expectedCompletionDate?: string;
    markWorkSentNow?: boolean;
    notes?: string;
  }): Promise<{ assignment: CustomDressProductionAssignment; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/production/assign', payload));
  },

  async sendKarigorWork(assignmentId: string, payload: { sentQuantity: number; sentDate?: string; notes?: string }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/production/${encodeURIComponent(assignmentId)}/send`, payload));
  },

  async receiveKarigorWork(assignmentId: string, payload: {
    acceptedQuantity: number;
    rejectedQuantity: number;
    damagedQuantity: number;
    reworkRequested?: boolean;
    receivedDate?: string;
    notes?: string;
  }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/production/${encodeURIComponent(assignmentId)}/receive`, payload));
  },

  async recordKarigorPayment(karigorId: string, payload: {
    amount: number;
    piecesCovered: number;
    paymentDate: string;
    paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card';
    accountId?: string;
    periodLabel?: string;
    referenceNo?: string;
    notes?: string;
    idempotencyKey: string;
  }): Promise<{ payment?: CustomDressKarigorPayment; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/karigors/${encodeURIComponent(karigorId)}/payments`, payload));
  },

  async saveTailor(payload: Partial<CustomDressTailor>): Promise<{ tailor: CustomDressTailor; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/tailors', payload as Record<string, any>));
  },

  async assignTailor(payload: {
    orderId: string;
    orderItemId: string;
    tailorId: string;
    assignedQuantity: number;
    agreedRatePerPiece: number;
    assignedDate?: string;
    expectedCompletionDate?: string;
    markSentNow?: boolean;
    notes?: string;
  }): Promise<{ assignment: CustomDressTailorAssignment; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/tailoring/assign', payload));
  },

  async sendTailorWork(assignmentId: string, payload: { sentQuantity: number; sentDate?: string; notes?: string }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/tailoring/${encodeURIComponent(assignmentId)}/send`, payload));
  },

  async receiveTailorWork(assignmentId: string, payload: {
    acceptedQuantity: number;
    rejectedQuantity: number;
    damagedQuantity: number;
    reworkRequested?: boolean;
    receivedDate?: string;
    notes?: string;
  }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/tailoring/${encodeURIComponent(assignmentId)}/receive`, payload));
  },

  async recordTailorPayment(tailorId: string, payload: {
    amount: number;
    piecesCovered: number;
    paymentDate: string;
    paymentMethod: 'Cash' | 'bKash' | 'Nagad' | 'Rocket' | 'Bank' | 'Card';
    accountId?: string;
    periodLabel?: string;
    referenceNo?: string;
    notes?: string;
    idempotencyKey: string;
  }): Promise<{ payment?: CustomDressTailorPayment; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson(`/api/custom-dress/tailors/${encodeURIComponent(tailorId)}/payments`, payload));
  },

  async submitQualityCheck(payload: {
    orderId: string;
    orderItemId: string;
    approvedQuantity: number;
    failedQuantity: number;
    reworkQuantity: number;
    reworkTarget?: 'None' | 'Karigor' | 'Tailor';
    checklist: CustomDressQualityCheck['checklist'];
    evidenceImageUrl?: string;
    notes?: string;
  }): Promise<{ qc: CustomDressQualityCheck; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/qc', payload));
  },

  async lookupCustomer(phone: string): Promise<CustomerLookupResponse> {
    return unwrap(await getSecureJson<CustomerLookupResponse>(`/api/custom-dress/customers/lookup?phone=${encodeURIComponent(phone)}`));
  },

  async saveCustomerAddress(payload: {
    id?: string;
    customerPhone: string;
    recipientName: string;
    recipientPhone?: string;
    label?: string;
    fullAddress: string;
    city?: string;
    area?: string;
    deliveryZone: 'dhaka' | 'sub_dhaka' | 'outside';
    postalCode?: string;
    isDefault?: boolean;
    source?: 'Manual Staff Entry' | 'Phone Lookup Reuse' | 'Order Confirmation';
    linkToOrderId?: string;
    createSeparateCustomer?: boolean;
    updateCrmPrimaryAddress?: boolean;
    notes?: string;
  }): Promise<{ address: CustomDressCustomerAddress; customer: CrmCustomer; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/customers/addresses', payload));
  },

  async createInvoice(payload: {
    orderId: string;
    items?: { orderItemId: string; billedQuantity: number; unitPrice?: number }[];
    deliveryAddress?: string;
    deliveryCity?: string;
    deliveryArea?: string;
    deliveryZone?: 'dhaka' | 'sub_dhaka' | 'outside';
    confirmAddressNow?: boolean;
    discountAmount?: number;
    deliveryCharge?: number;
    deliveryOverrideReason?: string;
    taxAmount?: number;
    advancePaid?: number;
    notes?: string;
    idempotencyKey: string;
  }): Promise<{ invoice?: CustomDressInvoice; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/billing/create', payload));
  },

  async bookCourier(payload: {
    orderId: string;
    invoiceId?: string;
    courierId?: number | string;
    courierName?: string;
    trackingNumber?: string;
    consignmentId?: string;
  }): Promise<{ invoice: CustomDressInvoice; state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/courier/book', payload));
  },

  async dispatchOrder(orderId: string, targetStatus: 'Dispatched' | 'Delivered'): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/courier/dispatch', { orderId, targetStatus }));
  },

  async updateCost(payload: Partial<CustomDressCostRecord> & {
    orderId: string;
    orderItemId: string;
    materialCostPerPiece?: number;
    accessoriesCostPerPiece?: number;
    otherCostPerPiece?: number;
  }): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/costs', payload));
  },

  async saveSettings(payload: Partial<CustomDressSettings>): Promise<{ state: CustomDressStateBundle }> {
    return unwrap(await postSecureJson('/api/custom-dress/settings', payload));
  },
};
