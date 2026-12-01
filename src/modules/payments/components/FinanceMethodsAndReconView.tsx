import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  BankMfsAccount,
  FinanceMethodType,
  FinanceReconciliationBatch,
  Order,
  PaymentMethodConfig,
  ReconciliationRecord,
  WebsitePaymentConfig,
} from '../../../types';
import { PaymentBrandIcon } from '../../../components/ProviderBadge';
import {
  CheckCircle2,
  CreditCard,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';

interface FinanceMethodsAndReconViewProps {
  mode: 'methods' | 'reconcile';
  orders: Order[];
  bankMfsAccounts: BankMfsAccount[];
  paymentMethods: PaymentMethodConfig[];
  onSavePaymentMethods: (next: PaymentMethodConfig[]) => void;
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
  const [reconChannel, setReconChannel] = useState('bKash');
  const [reconDate, setReconDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reconAccountId, setReconAccountId] = useState('');

  const digitalOrders = useMemo(() => {
    const q = verifSearch.trim().toLowerCase();
    return orders
      .filter(
        (o) =>
          !o.deletedAt &&
          ['bKash', 'Nagad', 'Bank Transfer', 'Card', 'SSLCommerz', 'aamarPay'].includes(o.paymentMethod)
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
      : [rec, ...paymentMethods];
    onSavePaymentMethods(next);
    syncWebsiteCheckoutFlags(next);
    setMethodModalOpen(false);
    onNotify?.('success', isBn ? 'পেমেন্ট মেথড সেভ হয়েছে' : `Payment method "${rec.name}" saved.`);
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

      let matchedCount = 0;
      let statementTotal = 0;
      let systemTotal = 0;

      const parsedRows: FinanceReconciliationBatch['rows'] = jsonRows.map((r, idx) => {
        const ref = String(r.TrxID || r.Reference || r.Ref || r.trxId || r.reference || '').trim();
        const date = String(r.Date || r.date || reconDate).slice(0, 10);
        const desc = String(r.Description || r.Narration || r.Notes || r.description || 'Statement Line');
        const statementAmount = Math.abs(Number(r.Amount || r.Credit || r.amount || 0)) || 0;
        statementTotal += statementAmount;

        const match = ref ? matchedOrderMap.get(ref.toUpperCase()) : undefined;
        const sysAmt = match ? Number(match.advance && match.advance > 0 ? match.advance : match.total) : undefined;
        if (sysAmt !== undefined) systemTotal += sysAmt;

        const matchStatus: 'Matched' | 'Unmatched' | 'Discrepancy' = !match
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
        };
      });

      const unmatchedCount = parsedRows.length - matchedCount;
      const diff = statementTotal - systemTotal;
      const batch: FinanceReconciliationBatch = {
        id: `REC-${Date.now()}`,
        batchCode: `RECON-${Date.now().toString().slice(-5)}`,
        date: reconDate,
        channel: reconChannel,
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
          : reconChannel === 'Courier' || reconChannel === 'Courier COD Cash'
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

  if (mode === 'reconcile') {
    return (
      <div className="space-y-5">
        <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
              Payments &amp; Finance / Bank &amp; Wallet Reconciliation
            </div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
              <ShieldCheck className="w-5 h-5 text-[#EC4899]" />
              <span>{isBn ? 'ব্যাংক ও এমএফএস স্টেটমেন্ট রিকনসিলিয়েশন' : 'Statement & Payment Reconciliation'}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={reconChannel}
              onChange={(e) => setReconChannel(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {['bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'SSLCommerz', 'Cash'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={reconAccountId}
              onChange={(e) => setReconAccountId(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="">All Linked Accounts</option>
              {bankMfsAccounts.map((a) => (
                <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>
              ))}
            </select>
            <input
              type="date"
              value={reconDate}
              onChange={(e) => setReconDate(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <label className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Import CSV / Excel</span>
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleStatementUpload} className="hidden" />
            </label>
          </div>
        </div>

        {/* Reconciliation Batches */}
        <div className="space-y-4">
          {financeReconBatches.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
              Upload a CSV or Excel merchant/bank statement with columns <span className="font-mono">Date, TrxID/Reference, Amount, Description</span> to match system orders automatically.
            </div>
          ) : (
            financeReconBatches.map((b) => (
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
                  <div className="flex items-center gap-3 font-mono">
                    <span>Statement: <strong>৳{b.statementTotal.toLocaleString()}</strong></span>
                    <span>System: <strong>৳{b.systemTotal.toLocaleString()}</strong></span>
                    <span className={b.difference === 0 ? 'text-emerald-500 font-bold' : 'text-rose-500 font-bold'}>
                      Diff: ৳{b.difference.toLocaleString()}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-[#FDF2F8] text-[#831843] font-bold">{b.status}</span>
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
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {b.rows.map((r) => (
                        <tr key={r.id}>
                          <td className="p-2.5 font-mono">{r.date}</td>
                          <td className="p-2.5 font-mono font-bold">{r.reference}</td>
                          <td className="p-2.5">{r.description}</td>
                          <td className="p-2.5 text-right font-mono">৳{r.statementAmount.toLocaleString()}</td>
                          <td className="p-2.5 text-right font-mono">
                            {r.systemAmount !== undefined ? `৳${r.systemAmount.toLocaleString()} (${r.matchedTransactionId})` : '—'}
                          </td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${r.matchStatus === 'Matched' ? 'bg-emerald-500/15 text-emerald-500' : r.matchStatus === 'Discrepancy' ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                              {r.matchStatus}
                            </span>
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
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Payment Methods Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--admin-text-muted)]">
            Payments &amp; Finance / Methods &amp; Gateways
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <CreditCard className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'পেমেন্ট মেথড ও গেটওয়ে কনফিগারেশন' : 'Payment Methods & Gateway Setup'}</span>
          </h2>
        </div>

        <button
          type="button"
          onClick={openAddMethod}
          className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {isBn ? 'নতুন মেথড' : 'Add Payment Method'}
        </button>
      </div>

      {/* Configured Payment Methods */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        {paymentMethods.map((m) => (
          <div key={m.id} className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <PaymentBrandIcon provider={m.type} size="md" />
                <div>
                  <div className="font-bold text-sm text-[var(--admin-text)]">{m.name}</div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">
                    {m.type} · Fee {m.feePercent ?? 0}%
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
                {m.accountTitle || m.type}: {m.accountNumber}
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
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843]'
                      : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {flag.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditMethod(m)}
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3" /> Edit
                </button>
                {onSavePaymentGatewayCredentials && (
                  <button
                    type="button"
                    onClick={() => {
                      setCredTarget(m);
                      setCredSandbox(m.sandboxMode ?? true);
                    }}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] hover:text-[#831843] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <KeyRound className="w-3 h-3" /> Gateway Keys
                  </button>
                )}
              </div>
              {onTestPaymentGateway && m.hasGatewayCredentials && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await onTestPaymentGateway(m.id);
                    onNotify?.(res.connected ? 'success' : 'error', res.message || res.error || 'Test completed');
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Test
                </button>
              )}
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
                            <button
                              type="button"
                              onClick={() => onVerifyBankTransfer(o.id, 'Verified')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 font-bold cursor-pointer"
                            >
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => onVerifyBankTransfer(o.id, 'Rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-bold cursor-pointer"
                            >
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
                  {bankMfsAccounts.map((a) => <option key={a.id} value={a.id}>{a.provider} · {a.accountTitle}</option>)}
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
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer">Save Method</button>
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
              <button type="submit" disabled={credBusy} className="px-4 py-2 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer disabled:opacity-50">
                {credBusy ? 'Saving...' : 'Save Securely'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
