import {
  BankMfsAccount,
  BusinessCategoryScope,
  ExpenseRecord,
  FinanceCashMovement,
  FinanceJournalEntry,
} from '../../../types';

/**
 * Expense Approval Gating:
 * Legacy pre-approval expenses without `approvalStatus` are treated as approved unless status === 'Pending'.
 * Any newly created expense with `approvalStatus: 'Pending'` or `'Rejected'` is excluded from Overview KPIs,
 * Budgets, and Final Financial Reports until explicitly approved.
 */
export const isExpenseApproved = (exp: ExpenseRecord): boolean => {
  if (exp.approvalStatus === 'Approved') return true;
  if (exp.approvalStatus === 'Pending' || exp.approvalStatus === 'Rejected') return false;
  return exp.status !== 'Pending';
};

/**
 * Masks bank / MFS account numbers in UI cards & selectors (e.g. ••••1234).
 */
export const maskAccountNumber = (acc?: string): string => {
  const clean = String(acc || '').trim();
  if (!clean) return '••••';
  if (clean.length <= 4) return `••••${clean}`;
  return `••••${clean.slice(-4)}`;
};

/**
 * Print HTML cleanly via hidden iframe (avoids window.open & main-frame window.print).
 */
export const printHtmlViaIframe = (title: string, bodyHtml: string): void => {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');

    const safeTitle = title.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${safeTitle}</title>
  <style>
    * { box-sizing: border-box; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; }
    body { margin: 24px; color: #111827; font-size: 12px; line-height: 1.5; }
    h1, h2, h3 { margin: 0 0 8px 0; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #831843; padding-bottom: 12px; margin-bottom: 16px; }
    .brand { font-size: 18px; font-weight: 800; color: #831843; letter-spacing: 0.04em; }
    .muted { color: #6b7280; font-size: 11px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    th, td { padding: 7px 8px; border-bottom: 1px solid #e5e7eb; text-align: left; font-size: 11px; }
    th { background: #f9fafb; text-transform: uppercase; font-size: 10px; color: #4b5563; }
    .right { text-align: right; }
    .summary-box { margin-top: 14px; padding: 12px; background: #fdf2f8; border: 1px solid #f9a8d4; border-radius: 8px; }
    .total-row { font-weight: 800; font-size: 13px; border-top: 2px solid #111827; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">ALVINA ERP · PAYMENTS &amp; FINANCE</div>
      <div class="muted">${safeTitle}</div>
    </div>
    <div class="muted mono">Printed: ${new Date().toLocaleString()}</div>
  </div>
  ${bodyHtml}
</body>
</html>`;

    document.body.appendChild(iframe);
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => {
          if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
        }, 1200);
      }
    };
    iframe.srcdoc = html;
  } catch {
    // Silent fallback if DOM printing is restricted
  }
};

/**
 * Safe receipt / invoice upload helper up to 2MB.
 */
export const readFileAsDataUrl = (
  file: File,
  maxBytes = 2 * 1024 * 1024
): Promise<{ name: string; dataUrl: string }> => {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error(`File exceeds ${Math.round(maxBytes / (1024 * 1024))}MB limit.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        name: file.name,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
};

/**
 * Consistent Treasury Balance Updater:
 * Adjusts Bank/MFS account if accountId matches; otherwise records a Cash Register movement when paymentMethod is Cash (or unlinked).
 */
export const adjustBankOrCashBalance = (params: {
  direction: 'in' | 'out';
  amount: number;
  accountId?: string;
  paymentMethod?: string;
  businessCategory?: BusinessCategoryScope;
  counterparty?: string;
  referenceNo?: string;
  notes?: string;
  actor: string;
  bankMfsAccounts: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  financeCashMovements?: FinanceCashMovement[];
  onSaveFinanceCashMovements?: (next: FinanceCashMovement[]) => void;
}): void => {
  const amt = Math.max(0, Number(params.amount || 0));
  if (amt <= 0) return;
  const now = new Date().toISOString();

  if (params.accountId) {
    const target = params.bankMfsAccounts.find((a) => a.id === params.accountId);
    if (target && params.onSaveBankMfsAccounts) {
      const delta = params.direction === 'in' ? amt : -amt;
      const updated = params.bankMfsAccounts.map((a) =>
        a.id === target.id
          ? { ...a, balance: Math.max(0, Number(a.balance || 0) + delta), updatedAt: now }
          : a
      );
      params.onSaveBankMfsAccounts(updated);
      return;
    }
  }

  const methodLower = String(params.paymentMethod || '').toLowerCase();
  if (
    (!params.accountId || methodLower === 'cash' || methodLower === 'cod') &&
    params.onSaveFinanceCashMovements &&
    params.financeCashMovements
  ) {
    const mv: FinanceCashMovement = {
      id: `CASH-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      date: now.slice(0, 10),
      type: params.direction === 'in' ? 'Cash In' : 'Cash Out',
      businessCategory: params.businessCategory || 'All',
      amount: amt,
      counterparty: params.counterparty,
      referenceNo: params.referenceNo,
      notes: params.notes,
      recordedBy: params.actor,
      createdAt: now,
    };
    params.onSaveFinanceCashMovements([mv, ...params.financeCashMovements]);
  }
};

/**
 * Duplicate journal prevention check against non-Reversed entries.
 */
export const hasDuplicateJournalSource = (
  entries: FinanceJournalEntry[],
  sourceType?: FinanceJournalEntry['sourceType'],
  reference?: string,
  sourceRefId?: string,
  excludeId?: string | null
): boolean => {
  const cleanRef = String(reference || '').trim().toLowerCase();
  const cleanSourceRefId = String(sourceRefId || '').trim().toLowerCase();
  return entries.some((e) => {
    if (excludeId && e.id === excludeId) return false;
    if (e.status === 'Reversed') return false;
    if (cleanSourceRefId && e.sourceRefId && e.sourceRefId.toLowerCase() === cleanSourceRefId) {
      return true;
    }
    if (
      cleanRef &&
      sourceType &&
      sourceType !== 'Manual' &&
      e.sourceType === sourceType &&
      (e.reference || '').trim().toLowerCase() === cleanRef
    ) {
      return true;
    }
    return false;
  });
};

export const computeTaxBreakdown = (
  amount: number,
  ratePercent: number,
  mode: 'Inclusive' | 'Exclusive'
): { baseAmount: number; taxAmount: number; grossAmount: number } => {
  const val = Math.max(0, Number(amount || 0));
  const rate = Math.max(0, Number(ratePercent || 0));
  if (mode === 'Inclusive') {
    const taxAmount = Math.round((val * rate) / (100 + rate));
    return { baseAmount: val - taxAmount, taxAmount, grossAmount: val };
  }
  const taxAmount = Math.round((val * rate) / 100);
  return { baseAmount: val, taxAmount, grossAmount: val + taxAmount };
};
