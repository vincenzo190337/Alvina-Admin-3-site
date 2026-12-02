import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BankMfsAccount,
  FinanceMethodType,
  FinanceReconciliationBatch,
  FinancialTransactionRecord,
  Order,
  PaymentMethodConfig,
  ReconciliationRecord,
  WebsitePaymentConfig,
} from '../../../types';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import { maskAccountNumber } from '../utils/financeHelpers';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  CreditCard,
  Edit3,
  KeyRound,
  Link2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

interface FinanceMethodsAndReconViewProps {
  mode: 'methods' | 'reconcile';
  orders: Order[];
  bankMfsAccounts: BankMfsAccount[];
  paymentMethods: PaymentMethodConfig[];
  onSavePaymentMethods: (next: PaymentMethodConfig[]) => void;
  financialTransactions?: FinancialTransactionRecord[];
  paymentConfig?: WebsitePaymentConfig;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onSavePaymentGatewayCredentials?: (payload: {
    methodId: string;
    storeId?: string;
    apiKey?: string;
    secretKey?: string;
    sandboxMode?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onTestPaymentGateway?: (methodId: string) => Promise<{ ok: boolean; connected?: boolean; message?: string; error?: string }>;
  onVerifyBankTransfer?: (
    orderId: number,
    decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification',
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  reconciliations: ReconciliationRecord[];
  onSaveReconciliation: (rec: ReconciliationRecord) => void;
  financeReconBatches: FinanceReconciliationBatch[];
  onSaveFinanceReconBatches: (next: FinanceReconciliationBatch[]) => void;
  userName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const METHOD_TYPES: FinanceMethodType[] = [
  'Cash',
  'Bank Transfer',
  'bKash',
  'Nagad',
  'Rocket',
  'Upay',
  'Card',
  'SSLCommerz',
  'aamarPay',
  'Other',
];

const CATEGORY_FOR_TYPE = (t: FinanceMethodType): PaymentMethodConfig['category'] => {
  if (t === 'Cash') return 'Cash';
  if (t === 'Bank Transfer') return 'Bank';
  if (['bKash', 'Nagad', 'Rocket', 'Upay'].includes(t)) return 'Mobile Banking';
  if (t === 'Card') return 'Card';
  if (['SSLCommerz', 'aamarPay'].includes(t)) return 'Online Gateway';
  return 'Other';
};

export const FinanceMethodsAndReconView: React.FC<FinanceMethodsAndReconViewProps> = ({
  mode,
  orders,
  bankMfsAccounts,
  paymentMethods,
  onSavePaymentMethods,
  financialTransactions = [],
  paymentConfig,
  onSavePaymentConfig,
  onSavePaymentGatewayCredentials,
  onTestPaymentGateway,
  onVerifyBankTransfer,
  reconciliations,
  onSaveReconciliation,
  financeReconBatches,
  onSaveFinanceReconBatches,
  userName = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  // Payment Method Form Modal
  const [methodModalOpen, setMethodModalOpen] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethodConfig | null>(null);
  const [mName, setMName] = useState('');
  const [mType, setMType] = useState<FinanceMethodType>('bKash');
  const [mLinkedAccountId, setMLinkedAccountId] = useState('');
  const [mAccountTitle, setMAccountTitle] = useState('');
  const [mAccountNumber, setMAccountNumber] = useState('');
  const [mFeePercent, setMFeePercent] = useState('0');
  const [mInstructions, setMInstructions] = useState('');
  const [mShowWeb, setMShowWeb] = useState(true);
  const [mShowPos, setMShowPos] = useState(true);
  const [mShowManual, setMShowManual] = useState(true);

  // Server-only Gateway Credentials Modal
  const [credTarget, setCredTarget] = useState<PaymentMethodConfig | null>(null);
  const [credStoreId, setCredStoreId] = useState('');
  const [credApiKey, setCredApiKey] = useState('');
  const [credSecretKey, setCredSecretKey] = useState('');
  const [credSandbox, setCredSandbox] = useState(true);
  const [credBusy, setCredBusy] = useState(false);

  // Verification filter
  const [verifSearch, setVerifSearch] = useState('');

  // Reconcile state
  const [reconScope, setReconScope] = useState<'Bank' | 'Cash' | 'Gateway' | 'COD' | 'Account'>('Gateway');
  const [reconChannel, setReconChannel] = useState('bKash');
  const [reconDate, setReconDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reconAccountId, setReconAccountId] = useState('');
  const [reconStatusFilter, setReconStatusFilter] = useState<string>('All');

  // Manual Match Modal
  const [matchModalTarget, setMatchModalTarget] = useState<{
    batchId: string;
    row: FinanceReconciliationBatch['rows'][number];
  } | null>(null);
  const [matchSearch, setMatchSearch] = useState('');

  const sortedMethods = useMemo(
    () =>
      [...paymentMethods].sort(
        (a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999)
      ),
    [paymentMethods]
  );

  const digitalOrders = useMemo(() => {
    const q = verifSearch.trim().toLowerCase();
    return orders
      .filter(
        (o) =>
          !o.deletedAt &&
          ['bKash', 'Nagad', 'Rocket', 'Upay', 'Bank Transfer', 'Card', 'SSLCommerz', 'aamarPay'].includes(o.paymentMethod)
      )
      .filter(
        (o) =>
          !q ||
          (o.orderNumber || o.invoiceNo || String(o.id)).toLowerCase().includes(q) ||
          o.customer.toLowerCase().includes(q) ||
          o.phone.includes(q)
      )
      .slice(0, 50);
  }, [orders, verifSearch]);

  const syncWebsiteCheckoutFlags = (nextMethods: PaymentMethodConfig[]) => {
    if (!paymentConfig || !onSavePaymentConfig) return;
    const isEnabled = (type: FinanceMethodType) =>
      nextMethods.some((m) => m.type === type && m.enabled && m.showOnWebsiteCheckout);
    onSavePaymentConfig({
      ...paymentConfig,
      codEnabled: isEnabled('Cash') || paymentConfig.codEnabled,
      bkashEnabled: isEnabled('bKash') || paymentConfig.bkashEnabled,
      nagadEnabled: isEnabled('Nagad') || paymentConfig.nagadEnabled,
      rocketEnabled: isEnabled('Rocket') || paymentConfig.rocketEnabled,
      bankTransferEnabled: isEnabled('Bank Transfer') || paymentConfig.bankTransferEnabled,
    });
  };

  const openAddMethod = () => {
    setEditingMethod(null);
    setMName('');
    setMType('bKash');
    setMLinkedAccountId('');
    setMAccountTitle('');
    setMAccountNumber('');
    setMFeePercent('0');
    setMInstructions('');
    setMShowWeb(true);
    setMShowPos(true);
    setMShowManual(true);
    setMethodModalOpen(true);
  };

  const openEditMethod = (m: PaymentMethodConfig) => {
    setEditingMethod(m);
    setMName(m.name);
    setMType(m.type);
    setMLinkedAccountId(m.linkedAccountId || '');
    setMAccountTitle(m.accountTitle || '');
    setMAccountNumber(m.accountNumber || '');
    setMFeePercent(String(m.feePercent ?? 0));
    setMInstructions(m.instructions || '');
    setMShowWeb(m.showOnWebsiteCheckout);
    setMShowPos(m.showOnPos);
    setMShowManual(m.showOnManualOrder);
    setMethodModalOpen(true);
  };

  const handleSaveMethod = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    const rec: PaymentMethodConfig = {
      ...(editingMethod || {}),
      id: editingMethod?.id || `pm-${Date.now()}`,
      name: mName.trim(),
      type: mType,
      category: CATEGORY_FOR_TYPE(mType),
      displayOrder: editingMethod?.displayOrder ?? paymentMethods.length + 1,
      enabled: editingMethod ? editingMethod.enabled : true,
      showOnWebsiteCheckout: mShowWeb,
      showOnPos: mShowPos,
      showOnManualOrder: mShowManual,
      linkedAccountId: mLinkedAccountId || undefined,
      accountTitle: mAccountTitle.trim() || undefined,
      accountNumber: mAccountNumber.trim() || undefined,
      feePercent: Math.max(0, Number(mFeePercent) || 0),
      instructions: mInstructions.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    const next = editingMethod
      ? paymentMethods.map((x) => (x.id === editingMethod.id ? rec : x))
      : [...paymentMethods, rec];
    onSavePaymentMethods(next);
    syncWebsiteCheckoutFlags(next);
    setMethodModalOpen(false);
    onNotify?.('success', isBn ? 'পেমেন্ট মেথড সেভ হয়েছে' : `Payment method "${rec.name}" saved.`);
  };

  const handleMoveMethod = (idx: number, dir: -1 | 1) => {
    const swapIdx = idx + dir;
    if (swapIdx < 0 || swapIdx >= sortedMethods.length) return;
    const reordered = [...sortedMethods];
    const tmp = reordered[idx];
    reordered[idx] = reordered[swapIdx];
    reordered[swapIdx] = tmp;
    const normalized = reordered.map((m, i) => ({ ...m, displayOrder: i + 1, updatedAt: new Date().toISOString() }));
    onSavePaymentMethods(normalized);
    onNotify?.('info', `Updated display order for "${tmp.name}".`);
  };

  const handleDeleteMethod = (m: PaymentMethodConfig) => {
    const next = paymentMethods.filter((x) => x.id !== m.id);
    onSavePaymentMethods(next);
    syncWebsiteCheckoutFlags(next);
    onNotify?.('warning', `Removed payment method "${m.name}".`);
  };

  const handleToggleMethodFlag = (id: string, key: 'enabled' | 'showOnWebsiteCheckout' | 'showOnPos' | 'showOnManualOrder') => {
    const next = paymentMethods.map((m) => (m.id === id ? { ...m, [key]: !m[key], updatedAt: new Date().toISOString() } : m));
    onSavePaymentMethods(next);
    syncWebsiteCheckoutFlags(next);
  };

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!credTarget || !onSavePaymentGatewayCredentials) return;
    setCredBusy(true);
    try {
      const res = await onSavePaymentGatewayCredentials({
        methodId: credTarget.id,
        storeId: credStoreId.trim() || undefined,
        apiKey: credApiKey.trim() || undefined,
        secretKey: credSecretKey.trim() || undefined,
        sandboxMode: credSandbox,
      });
      if (res.ok) {
        onNotify?.('success', isBn ? 'সার্ভারে গেটওয়ে কী সুরক্ষিতভাবে সেভ হয়েছে' : 'Gateway credentials saved securely on server.');
        setCredTarget(null);
        setCredStoreId('');
        setCredApiKey('');
        setCredSecretKey('');
      } else {
        onNotify?.('error', res.error || 'Failed to save credentials.');
      }
    } finally {
      setCredBusy(false);
    }
  };

  // Duplicate TrxID Detection across Orders & Financial Transactions
  const duplicateTrxAlerts = useMemo(() => {
    const seen = new Map<string, string[]>();
    orders
      .filter((o) => !o.deletedAt)
      .forEach((o) => {
        const trx = o.shippingNote?.match(/Trx[:\s-]*([A-Z0-9]+)/i)?.[1]?.toUpperCase();
        if (trx) {
          seen.set(trx, [...(seen.get(trx) || []), `Order #${o.orderNumber || o.id}`]);
        }
      });
    financialTransactions
      .filter((t) => t.status !== 'Reversed' && t.trxId)
      .forEach((t) => {
        const key = String(t.trxId || '').trim().toUpperCase();
        if (key) seen.set(key, [...(seen.get(key) || []), `Tx ${t.transactionCode}`]);
      });
    const out: { trxId: string; refs: string[] }[] = [];
    seen.forEach((refs, trxId) => {
      if (refs.length > 1) out.push({ trxId, refs });
    });
    return out;
  }, [orders, financialTransactions]);

  const handleStatementUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      const jsonRows = XLSX.utils.sheet_to_json<Record<string, any>>(wb.Sheets[firstSheet] || {});
      const matchedOrderMap = new Map<string, Order>();
      orders
        .filter((o) => !o.deletedAt)
        .forEach((o) => {
          const trx = o.shippingNote?.match(/Trx[:\s-]*([A-Z0-9]+)/i)?.[1]?.toUpperCase();
          if (trx) matchedOrderMap.set(trx, o);
          if (o.orderNumber) matchedOrderMap.set(o.orderNumber.toUpperCase(), o);
          if (o.invoiceNo) matchedOrderMap.set(o.invoiceNo.toUpperCase(), o);
        });

      const refCountInFile = new Map<string, number>();
      jsonRows.forEach((r) => {
        const ref = String(r.TrxID || r.Reference || r.Ref || r.trxId || r.reference || '').trim().toUpperCase();
        if (ref) refCountInFile.set(ref, (refCountInFile.get(ref) || 0) + 1);
      });

      let matchedCount = 0;
      let statementTotal = 0;
      let systemTotal = 0;

      const parsedRows: FinanceReconciliationBatch['rows'] = jsonRows.map((r, idx) => {
        const ref = String(r.TrxID || r.Reference || r.Ref || r.trxId || r.reference || '').trim();
        const date = String(r.Date || r.date || reconDate).slice(0, 10);
        const desc = String(r.Description || r.Narration || r.Notes || r.description || 'Statement Line');
        const statementAmount = Math.abs(Number(r.Amount || r.Credit || r.amount || 0)) || 0;
        statementTotal += statementAmount;

        const isDup = ref && (refCountInFile.get(ref.toUpperCase()) || 0) > 1;
        const match = ref ? matchedOrderMap.get(ref.toUpperCase()) : undefined;
        const sysAmt = match ? Number(match.advance && match.advance > 0 ? match.advance : match.total) : undefined;
        if (sysAmt !== undefined) systemTotal += sysAmt;

        const matchStatus: 'Matched' | 'Unmatched' | 'Discrepancy' = isDup
          ? 'Discrepancy'
          : !match
          ? 'Unmatched'
          : Math.abs(statementAmount - (sysAmt || 0)) < 1
          ? 'Matched'
          : 'Discrepancy';

        if (matchStatus === 'Matched') matchedCount += 1;

        return {
          id: `rline-${Date.now()}-${idx}`,
          date,
          reference: ref || `ROW-${idx + 1}`,
          description: desc,
          statementAmount,
          systemAmount: sysAmt,
          matchedTransactionId: match ? String(match.orderNumber || match.id) : undefined,
          matchStatus,
          note: isDup ? 'Duplicate TrxID detected in statement' : undefined,
        };
      });

      const unmatchedCount = parsedRows.length - matchedCount;
      const diff = statementTotal - systemTotal;
      const batch: FinanceReconciliationBatch = {
        id: `REC-${Date.now()}`,
        batchCode: `RECON-${Date.now().toString().slice(-5)}`,
        date: reconDate,
        channel: `${reconScope} · ${reconChannel}`,
        accountId: reconAccountId || undefined,
        fileName: file.name,
        statementTotal,
        systemTotal,
        difference: diff,
        matchedCount,
        unmatchedCount,
        status: unmatchedCount === 0 && Math.abs(diff) < 1 ? 'Reconciled' : matchedCount > 0 ? 'Partially Matched' : 'Discrepancy',
        rows: parsedRows,
        reconciledBy: userName,
        createdAt: new Date().toISOString(),
      };
      onSaveFinanceReconBatches([batch, ...financeReconBatches]);
      const mappedChannel: ReconciliationRecord['channel'] =
        reconChannel === 'Nagad'
          ? 'Nagad Merchant'
          : reconChannel === 'Bank' || reconChannel === 'Bank Transfer'
          ? 'Bank Deposit'
          : reconScope === 'COD'
          ? 'Courier COD Cash'
          : 'bKash Merchant';
      onSaveReconciliation({
        id: Date.now(),
        date: reconDate,
        channel: mappedChannel,
        gatewayRefTrx: batch.batchCode,
        systemOrderAmount: systemTotal,
        gatewayReceivedAmount: statementTotal,
        status: unmatchedCount === 0 ? 'Matched' : 'Discrepancy',
        verifiedBy: userName,
      });
      onNotify?.('success', `Imported ${parsedRows.length} statement lines (${matchedCount} matched).`);
    } catch (err) {
      onNotify?.('error', err instanceof Error ? err.message : 'Failed to parse CSV/XLSX statement.');
    } finally {
      e.target.value = '';
    }
  };

  const applyManualMatch = (targetRef: string, sysAmount: number) => {
    if (!matchModalTarget) return;
    const nextBatches = financeReconBatches.map((b) => {
      if (b.id !== matchModalTarget.batchId) return b;
      const updatedRows = b.rows.map((r) => {
        if (r.id !== matchModalTarget.row.id) return r;
        const diff = Math.abs(r.statementAmount - sysAmount);
        return {
          ...r,
          systemAmount: sysAmount,
          matchedTransactionId: targetRef,
          matchStatus: diff < 1 ? ('Matched' as const) : ('Discrepancy' as const),
          note: `Manually matched to ${targetRef}`,
        };
      });
      const matchedCount = updatedRows.filter((r) => r.matchStatus === 'Matched').length;
      const unmatchedCount = updatedRows.length - matchedCount;
      const systemTotal = updatedRows.reduce((s, r) => s + Number(r.systemAmount || 0), 0);
      const difference = b.statementTotal - systemTotal;
      return {
        ...b,
        rows: updatedRows,
        matchedCount,
        unmatchedCount,
        systemTotal,
        difference,
        status:
          unmatchedCount === 0 && Math.abs(difference) < 1
            ? ('Reconciled' as const)
            : matchedCount > 0
            ? ('Partially Matched' as const)
            : ('Discrepancy' as const),
      };
    });
    onSaveFinanceReconBatches(nextBatches);
    setMatchModalTarget(null);
    setMatchSearch('');
    onNotify?.('success', `Statement row manually matched to ${targetRef}.`);
  };

  const markBatchReconciled = (batchId: string) => {
    onSaveFinanceReconBatches(
      financeReconBatches.map((b) =>
        b.id === batchId ? { ...b, status: 'Reconciled' } : b
      )
    );
    onNotify?.('success', 'Reconciliation batch marked as Reconciled.');
  };

  if (mode === 'reconcile') {
    const matchCandidates = useMemo(() => {
      const q = matchSearch.trim().toLowerCase();
      const ordList = orders
        .filter((o) => !o.deletedAt)
        .filter((o) => !q || String(o.orderNumber || o.id).toLowerCase().includes(q) || o.customer.toLowerCase().includes(q))
        .slice(0, 10)
        .map((o) => ({
          id: `ord-${o.id}`,
          ref: o.invoiceNo || o.orderNumber || `#${o.id}`,
          label: `Order: ${o.customer} (${o.paymentMethod})`,
          amount: Number(o.advance && o.advance > 0 ? o.advance : o.total),
        }));
      const txList = financialTransactions
        .filter((t) => t.status !== 'Reversed')
        .filter((t) => !q || t.transactionCode.toLowerCase().includes(q) || t.partyName.toLowerCase().includes(q))
        .slice(0, 10)
        .map((t) => ({
          id: `tx-${t.id}`,
          ref: t.transactionCode,
          label: `${t.type}: ${t.partyName}`,
          amount: t.netAmount,
        }));
      return [...ordList, ...txList];
    }, [orders, financialTransactions, matchSearch]);

    const visibleBatches = financeReconBatches.filter(
      (b) => reconStatusFilter === 'All' || b.status === reconStatusFilter
    );

    const reconStats = {
      batches: financeReconBatches.length,
      reconciled: financeReconBatches.filter((b) => b.status === 'Reconciled').length,
      discrepancy: financeReconBatches.filter((b) => b.status === 'Discrepancy' || b.status === 'Partially Matched').length,
      dupAlerts: duplicateTrxAlerts.length,
    };

    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Reconciliation / Statement Matching
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <ShieldCheck className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ব্যাংক, ক্যাশ ও গেটওয়ে রিকনসিলিয়েশন' : 'Payment & Statement Reconciliation'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select value={reconScope} onChange={(e) => setReconScope(e.target.value as any)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
              <option value="Gateway">Scope: Gateway</option>
              <option value="Bank">Scope: Bank</option>
              <option value="Cash">Scope: Cash</option>
              <option value="COD">Scope: Courier COD</option>
              <option value="Account">Scope: Account</option>
            </select>
            <select value={reconChannel} onChange={(e) => setReconChannel(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              {['bKash', 'Nagad', 'Rocket', 'Upay', 'Bank Transfer', 'SSLCommerz', 'aamarPay', 'Cash'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select value={reconAccountId} onChange={(e) => setReconAccountId(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <option value="">All Accounts</option>
              {bankMfsAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.provider} · {maskAccountNumber(a.accountNumber)}</option>
              ))}
            </select>
            <input type="date" value={reconDate} onChange={(e) => setReconDate(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            <label className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Import CSV / Excel</span>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleStatementUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Reconciliation Summary KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Statement Batches</div>
            <div className="text-xl font-bold font-mono mt-1">{reconStats.batches}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Reconciled Batches</div>
            <div className="text-xl font-bold font-mono text-emerald-500 mt-1">{reconStats.reconciled}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Discrepancy / Partial</div>
            <div className="text-xl font-bold font-mono text-amber-500 mt-1">{reconStats.discrepancy}</div>
          </div>
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
            <div className="text-[11px] text-[var(--admin-text-muted)]">Duplicate TrxID Alerts</div>
            <div className={`text-xl font-bold font-mono mt-1 ${reconStats.dupAlerts > 0 ? 'text-rose-500' : 'text-emerald-500'}`}>{reconStats.dupAlerts}</div>
          </div>
        </div>

        {/* Duplicate TrxID Alert Box */}
        {duplicateTrxAlerts.length > 0 && (
          <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs space-y-1.5">
            <div className="font-bold text-rose-500 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Duplicate Transaction IDs Detected ({duplicateTrxAlerts.length})
            </div>
            {duplicateTrxAlerts.map((d) => (
              <div key={d.trxId} className="font-mono text-[11px]">
                <strong>{d.trxId}</strong> appears across: {d.refs.join(', ')}
              </div>
            ))}
          </div>
        )}

        {/* Batch Status Filter */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          {['All', 'Pending', 'Partially Matched', 'Discrepancy', 'Reconciled'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setReconStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl border font-semibold cursor-pointer ${
                reconStatusFilter === st
                  ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Reconciliation Batches */}
        <div className="space-y-4">
          {visibleBatches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              Upload a CSV or Excel merchant/bank statement with columns <span className="font-mono">Date, TrxID/Reference, Amount, Description</span> to auto-match orders &amp; ledger transactions.
            </div>
          ) : (
            visibleBatches.map((b) => (
              <div key={b.id} className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
                <div className="p-4 bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">
                      {b.batchCode} · {b.channel} ({b.fileName || 'Statement'})
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {b.date} · Matched {b.matchedCount} · Unmatched {b.unmatchedCount} · By {b.reconciledBy}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 font-mono">
                    <span>Statement: <strong>৳{b.statementTotal.toLocaleString()}</strong></span>
                    <span>System: <strong>৳{b.systemTotal.toLocaleString()}</strong></span>
                    <span className={b.difference === 0 ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                      Diff: ৳{b.difference.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF2F8] text-[#831843] font-bold">{b.status}</span>
                    {b.status !== 'Reconciled' && (
                      <button
                        type="button"
                        onClick={() => markBatchReconciled(b.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white keep-white font-bold cursor-pointer"
                      >
                        Resolve &amp; Reconcile
                      </button>
                    )}
                  </div>
                </div>
                <div className="overflow-x-auto max-h-72 overflow-y-auto">
                  <table className="w-full text-left">
                    <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                      <tr>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Reference / TrxID</th>
                        <th className="p-2.5">Description</th>
                        <th className="p-2.5 text-right">Statement</th>
                        <th className="p-2.5 text-right">System Match</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {b.rows.map((r) => (
                        <tr key={r.id}>
                          <td className="p-2.5 font-mono">{r.date}</td>
                          <td className="p-2.5 font-mono font-bold">{r.reference}</td>
                          <td className="p-2.5">
                            <div>{r.description}</div>
                            {r.note && <div className="text-[10px] text-amber-500">{r.note}</div>}
                          </td>
                          <td className="p-2.5 text-right font-mono">৳{r.statementAmount.toLocaleString()}</td>
                          <td className="p-2.5 text-right font-mono">
                            {r.systemAmount !== undefined ? `৳${r.systemAmount.toLocaleString()} (${r.matchedTransactionId})` : '—'}
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.matchStatus === 'Matched' ? 'bg-emerald-500/15 text-emerald-500' : r.matchStatus === 'Discrepancy' ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                              {r.matchStatus}
                            </span>
                          </td>
                          <td className="p-2.5 text-right">
                            {r.matchStatus !== 'Matched' && (
                              <button
                                type="button"
                                onClick={() => setMatchModalTarget({ batchId: b.id, row: r })}
                                className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Link2 className="w-3 h-3" /> Manual Match
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Manual Reconciliations Table */}
        {reconciliations.length > 0 && (
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] font-bold">Saved Reconciliation Summary Log</div>
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Date</th>
                  <th className="p-3">Channel</th>
                  <th className="p-3 text-right">System</th>
                  <th className="p-3 text-right">Statement</th>
                  <th className="p-3 text-right">Discrepancy</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {reconciliations.map((rec) => {
                  const discrepancy = Number(rec.gatewayReceivedAmount || 0) - Number(rec.systemOrderAmount || 0);
                  return (
                    <tr key={rec.id}>
                      <td className="p-3 font-mono">{rec.date}</td>
                      <td className="p-3 font-semibold">{rec.channel}</td>
                      <td className="p-3 text-right font-mono">৳{Number(rec.systemOrderAmount || 0).toLocaleString()}</td>
                      <td className="p-3 text-right font-mono">৳{Number(rec.gatewayReceivedAmount || 0).toLocaleString()}</td>
                      <td className="p-3 text-right font-mono font-bold text-rose-500">৳{discrepancy.toLocaleString()}</td>
                      <td className="p-3">{rec.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Manual Match Modal */}
        {matchModalTarget && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setMatchModalTarget(null)}>
            <div onClick={(e) => e.stopPropagation()} className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
                <h3 className="font-bold text-sm">Manual Match — {matchModalTarget.row.reference} (৳{matchModalTarget.row.statementAmount.toLocaleString()})</h3>
                <button type="button" onClick={() => setMatchModalTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
              </div>
              <input
                value={matchSearch}
                onChange={(e) => setMatchSearch(e.target.value)}
                placeholder="Search order #, customer, or transaction code..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
              <div className="max-h-64 overflow-y-auto divide-y divide-[var(--admin-border)]">
                {matchCandidates.length === 0 ? (
                  <div className="p-6 text-center text-[var(--admin-text-muted)]">No matching orders or transactions found.</div>
                ) : (
                  matchCandidates.map((cand) => (
                    <div key={cand.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-mono font-bold text-[#831843]">{cand.ref}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{cand.label}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold">৳{cand.amount.toLocaleString()}</span>
                        <button
                          type="button"
                          onClick={() => applyManualMatch(cand.ref, cand.amount)}
                          className="px-2.5 py-1 rounded-lg bg-[#831843] text-white keep-white font-bold cursor-pointer"
                        >
                          Pair
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Payment Methods Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Reconciliation / Methods &amp; Gateways
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <CreditCard className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'পেমেন্ট মেথড ও গেটওয়ে কনফিগারেশন' : 'Payment Methods & Gateway Setup'}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={openAddMethod}
          className="px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {isBn ? 'নতুন মেথড' : 'Add Payment Method'}
        </button>
      </div>

      {/* Configured Payment Methods */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {sortedMethods.map((m, idx) => (
          <div key={m.id} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PaymentBrandIcon provider={m.type} size="md" />
                <div>
                  <div className="font-bold text-sm text-[var(--admin-text)]">{m.name}</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    #{m.displayOrder ?? idx + 1} · {m.type} · Fee {m.feePercent ?? 0}%
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggleMethodFlag(m.id, 'enabled')}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer ${
                  m.enabled ? 'bg-emerald-500/15 text-emerald-500' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                }`}
              >
                {m.enabled ? 'Active' : 'Inactive'}
              </button>
            </div>

            {m.accountNumber && (
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[11px]">
                {m.accountTitle || m.type}: {maskAccountNumber(m.accountNumber)}
              </div>
            )}

            {m.hasGatewayCredentials && (
              <div className="p-2 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-[11px] flex items-center justify-between">
                <span>Store: {m.maskedStoreId || '****'}</span>
                <span className="font-bold text-emerald-500">{m.lastTestStatus || 'Configured'}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 text-[10px]">
              {[
                { key: 'showOnWebsiteCheckout' as const, label: 'Website' },
                { key: 'showOnPos' as const, label: 'POS' },
                { key: 'showOnManualOrder' as const, label: 'Manual Order' },
              ].map((flag) => (
                <button
                  key={flag.key}
                  type="button"
                  onClick={() => handleToggleMethodFlag(m.id, flag.key)}
                  className={`px-2 py-1 rounded-lg border cursor-pointer font-semibold ${
                    m[flag.key]
                      ? 'bg-[#831843] border-[#831843] text-white keep-white'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {flag.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
              <div className="flex items-center gap-1">
                <button type="button" disabled={idx === 0} onClick={() => handleMoveMethod(idx, -1)} title="Move Up" className="p-1.5 rounded-lg border border-[var(--admin-border)] disabled:opacity-30 cursor-pointer">
                  <ArrowUp className="w-3 h-3" />
                </button>
                <button type="button" disabled={idx === sortedMethods.length - 1} onClick={() => handleMoveMethod(idx, 1)} title="Move Down" className="p-1.5 rounded-lg border border-[var(--admin-border)] disabled:opacity-30 cursor-pointer">
                  <ArrowDown className="w-3 h-3" />
                </button>
                <button type="button" onClick={() => openEditMethod(m)} className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer">
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                {onSavePaymentGatewayCredentials && (
                  <button
                    type="button"
                    onClick={() => { setCredTarget(m); setCredSandbox(m.sandboxMode ?? true); }}
                    className="px-2 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" /> Keys
                  </button>
                )}
              </div>
              <div className="flex items-center gap-1">
                {onTestPaymentGateway && m.hasGatewayCredentials && (
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await onTestPaymentGateway(m.id);
                      onNotify?.(res.connected ? 'success' : 'error', res.message || res.error || 'Test completed');
                    }}
                    className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" /> Test
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDeleteMethod(m)}
                  title="Remove Method"
                  className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* TrxID Verification Queue */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>{isBn ? 'ডিজিটাল পেমেন্ট TrxID যাচাই' : 'Digital Payment TrxID Verification'}</span>
          </div>
          <input
            value={verifSearch}
            onChange={(e) => setVerifSearch(e.target.value)}
            placeholder="Search order ref, customer, phone..."
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] w-60"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                <th className="p-3">Order</th>
                <th className="p-3">Customer</th>
                <th className="p-3">Method</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Verify</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {digitalOrders.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">No digital payment orders yet.</td></tr>
              ) : (
                digitalOrders.map((o) => {
                  const amt = Number(o.advance && o.advance > 0 ? o.advance : o.total);
                  const bankStatus = o.paymentVerificationStatus || (o.status === 'Delivered' ? 'Verified' : 'Awaiting Verification');
                  return (
                    <tr key={o.id}>
                      <td className="p-3 font-mono font-bold text-[#831843]">{o.invoiceNo || o.orderNumber || `#${o.id}`}</td>
                      <td className="p-3">{o.customer} · <span className="font-mono text-[var(--admin-text-muted)]">{o.phone}</span></td>
                      <td className="p-3">{o.paymentMethod}</td>
                      <td className="p-3 text-right font-mono font-bold">৳{amt.toLocaleString()}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${bankStatus === 'Verified' ? 'bg-emerald-500/15 text-emerald-500' : bankStatus === 'Rejected' ? 'bg-rose-500/15 text-rose-500' : 'bg-amber-500/15 text-amber-500'}`}>
                          {bankStatus}
                        </span>
                      </td>
                      <td className="p-3 text-right">
                        {onVerifyBankTransfer && bankStatus === 'Awaiting Verification' && (
                          <div className="inline-flex gap-1.5">
                            <button type="button" onClick={() => onVerifyBankTransfer(o.id, 'Verified')} className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer">
                              Verify
                            </button>
                            <button type="button" onClick={() => onVerifyBankTransfer(o.id, 'Rejected')} className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold cursor-pointer">
                              Reject
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Method Modal */}
      {methodModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setMethodModalOpen(false)}>
          <form onSubmit={handleSaveMethod} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">{editingMethod ? 'Edit Payment Method' : 'Add Payment Method'}</h3>
              <button type="button" onClick={() => setMethodModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Method Name *</label>
                <input required value={mName} onChange={(e) => setMName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Channel Type</label>
                <select value={mType} onChange={(e) => setMType(e.target.value as FinanceMethodType)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  {METHOD_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Linked Bank / MFS</label>
                <select value={mLinkedAccountId} onChange={(e) => setMLinkedAccountId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                  <option value="">None</option>
                  {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle} ({maskAccountNumber(a.accountNumber)})</option>)}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Gateway Fee (%)</label>
                <input type="number" step="0.01" min={0} value={mFeePercent} onChange={(e) => setMFeePercent(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Account Title</label>
                <input value={mAccountTitle} onChange={(e) => setMAccountTitle(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Account / Merchant No</label>
                <input value={mAccountNumber} onChange={(e) => setMAccountNumber(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
              </div>
              <div className="sm:col-span-2">
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Checkout Instructions</label>
                <input value={mInstructions} onChange={(e) => setMInstructions(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div className="sm:col-span-2 flex flex-wrap gap-3 pt-1">
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={mShowWeb} onChange={(e) => setMShowWeb(e.target.checked)} className="accent-[#EC4899]" /> Website Checkout</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={mShowPos} onChange={(e) => setMShowPos(e.target.checked)} className="accent-[#EC4899]" /> Showroom POS</label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={mShowManual} onChange={(e) => setMShowManual(e.target.checked)} className="accent-[#EC4899]" /> Manual Order</label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setMethodModalOpen(false)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer">Save Method</button>
            </div>
          </form>
        </div>
      )}

      {/* Server-Only Gateway Credentials Modal */}
      {credTarget && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setCredTarget(null)}>
          <form onSubmit={handleSaveCredentials} onClick={(e) => e.stopPropagation()} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">Server-Side Gateway Keys — {credTarget.name}</h3>
              <button type="button" onClick={() => setCredTarget(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Secrets are encrypted/stored server-side only and never exposed in browser state. Leave blank to keep existing key.
            </p>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Store / Merchant ID</label>
              <input value={credStoreId} onChange={(e) => setCredStoreId(e.target.value)} placeholder={credTarget.maskedStoreId || 'Enter Store ID'} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">API / App Key</label>
              <input type="password" value={credApiKey} onChange={(e) => setCredApiKey(e.target.value)} placeholder={credTarget.maskedApiKey || 'Enter API Key'} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">Secret / Signature Key</label>
              <input type="password" value={credSecretKey} onChange={(e) => setCredSecretKey(e.target.value)} placeholder="••••••••••••" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={credSandbox} onChange={(e) => setCredSandbox(e.target.checked)} className="accent-[#EC4899]" />
              <span>Sandbox / Test Environment</span>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setCredTarget(null)} className="px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button type="submit" disabled={credBusy} className="px-4 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer disabled:opacity-50">
                {credBusy ? 'Saving...' : 'Save Securely'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
