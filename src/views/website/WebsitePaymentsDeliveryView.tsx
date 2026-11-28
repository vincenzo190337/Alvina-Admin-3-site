import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CreditCard,
  Eye,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import {
  BankMfsAccount,
  DeliveryAreaRule,
  Language,
  Order,
  WebsiteDeliveryConfig,
  WebsitePaymentConfig,
} from '../../types';
import { INITIAL_DELIVERY_CONFIG, INITIAL_PAYMENT_CONFIG } from '../../data/initialData';

interface WebsitePaymentsDeliveryViewProps {
  paymentConfig?: WebsitePaymentConfig;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  deliveryConfig?: WebsiteDeliveryConfig;
  onSaveDeliveryConfig?: (next: WebsiteDeliveryConfig) => void;
  bankMfsAccounts?: BankMfsAccount[];
  onSaveBankMfsAccounts?: (next: BankMfsAccount[]) => void;
  orders?: Order[];
  onVerifyBankTransfer?: (
    orderId: number,
    decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification',
    note?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const WebsitePaymentsDeliveryView: React.FC<WebsitePaymentsDeliveryViewProps> = ({
  paymentConfig = INITIAL_PAYMENT_CONFIG,
  onSavePaymentConfig,
  deliveryConfig = INITIAL_DELIVERY_CONFIG,
  onSaveDeliveryConfig,
  bankMfsAccounts = [],
  onSaveBankMfsAccounts,
  orders = [],
  onVerifyBankTransfer,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'payments' | 'banks' | 'verification' | 'delivery'>('verification');
  const [payDraft, setPayDraft] = useState<WebsitePaymentConfig>(paymentConfig);
  const [delivDraft, setDelivDraft] = useState<WebsiteDeliveryConfig>(deliveryConfig);

  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [bankForm, setBankForm] = useState<Omit<BankMfsAccount, 'id'>>({
    kind: 'Bank',
    provider: '',
    accountTitle: 'ALVINA Boutique',
    accountNumber: '',
    branchOrType: '',
    branchAddress: '',
    routingNumber: '',
    swiftCode: '',
    logoUrl: '',
    instructions: 'Include your ALVINA Order # in transfer reference/remarks.',
    showOnWebsite: true,
    balance: 0,
    status: 'Active',
  });

  const [areaForm, setAreaForm] = useState<Omit<DeliveryAreaRule, 'id'>>({
    district: 'Dhaka',
    area: '',
    zone: 'Inside Dhaka',
    charge: delivDraft.insideDhakaCharge,
    estimatedTime: delivDraft.estimatedInsideDhaka,
    restricted: false,
    restrictionNote: '',
  });

  const [bankFilter, setBankFilter] = useState<'All' | 'Awaiting Verification' | 'Verified' | 'Rejected' | 'Refunded'>('All');
  const [receiptModalOrder, setReceiptModalOrder] = useState<Order | null>(null);
  const [verifyNoteByOrder, setVerifyNoteByOrder] = useState<Record<number, string>>({});
  const [verifyingId, setVerifyingId] = useState<number | null>(null);

  const bankAccounts = useMemo(
    () => bankMfsAccounts.filter((b) => b.kind === 'Bank'),
    [bankMfsAccounts]
  );

  const bankOrders = useMemo(() => {
    return orders
      .filter((o) => !o.deletedAt && o.paymentMethod === 'Bank Transfer')
      .filter((o) => {
        if (bankFilter === 'All') return true;
        const status = o.paymentVerificationStatus || o.paymentDetails?.verificationStatus || 'Awaiting Verification';
        return status === bankFilter;
      });
  }, [orders, bankFilter]);

  const awaitingCount = useMemo(
    () =>
      orders.filter(
        (o) =>
          !o.deletedAt &&
          o.paymentMethod === 'Bank Transfer' &&
          (o.paymentVerificationStatus || o.paymentDetails?.verificationStatus || 'Awaiting Verification') ===
            'Awaiting Verification'
      ).length,
    [orders]
  );

  const handleSaveBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankForm.provider.trim() || !bankForm.accountNumber.trim()) return;
    if (editingBankId) {
      onSaveBankMfsAccounts?.(
        bankMfsAccounts.map((b) =>
          b.id === editingBankId ? { ...bankForm, id: editingBankId, updatedAt: new Date().toISOString() } : b
        )
      );
      setEditingBankId(null);
      onNotify?.('success', 'Receiving bank account updated.');
    } else {
      onSaveBankMfsAccounts?.([
        { ...bankForm, id: `bank-${Date.now()}`, updatedAt: new Date().toISOString() },
        ...bankMfsAccounts,
      ]);
      onNotify?.('success', 'New receiving bank account added.');
    }
    setBankForm({
      kind: 'Bank',
      provider: '',
      accountTitle: 'ALVINA Boutique',
      accountNumber: '',
      branchOrType: '',
      branchAddress: '',
      routingNumber: '',
      swiftCode: '',
      logoUrl: '',
      instructions: 'Include your ALVINA Order # in transfer reference/remarks.',
      showOnWebsite: true,
      balance: 0,
      status: 'Active',
    });
  };

  const handleDecision = async (
    orderId: number,
    decision: 'Verified' | 'Rejected' | 'Refunded' | 'Awaiting Verification'
  ) => {
    if (!onVerifyBankTransfer) return;
    setVerifyingId(orderId);
    const res = await onVerifyBankTransfer(orderId, decision, verifyNoteByOrder[orderId]);
    setVerifyingId(null);
    if (res.ok) {
      onNotify?.('success', `Order #${orderId} bank payment marked ${decision}.`);
    } else {
      onNotify?.('error', res.error || 'Could not update bank transfer status.');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#60A5FA]" />
            <span>
              {isBn
                ? 'পেমেন্ট ও ডেলিভারি'
                : 'Payments & Delivery'}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('verification')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'verification'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Bank Verification ({awaitingCount} Pending)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('banks')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'banks'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Receiving Banks ({bankAccounts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Payment Methods
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('delivery')}
            className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
              activeTab === 'delivery'
                ? 'bg-[#0F2342] text-white'
                : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            Delivery & Areas
          </button>
        </div>
      </div>

      {/* TAB 1: BANK VERIFICATION QUEUE */}
      {activeTab === 'verification' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <span className="font-bold text-sm text-[var(--admin-text)]">
                Manual Bank Transfer Verification Queue
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(['All', 'Awaiting Verification', 'Verified', 'Rejected', 'Refunded'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setBankFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                    bankFilter === st
                      ? 'bg-[#0F2342] text-white'
                      : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[var(--admin-border)]">
            {bankOrders.length === 0 ? (
              <div className="p-8 text-center text-[var(--admin-text-muted)]">
                No bank transfer orders matching selected verification status.
              </div>
            ) : (
              bankOrders.map((ord) => {
                const proof = ord.paymentDetails;
                const status = ord.paymentVerificationStatus || proof?.verificationStatus || 'Awaiting Verification';
                return (
                  <div key={ord.id} className="p-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                    <div className="lg:col-span-4 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-[#60A5FA] text-sm">
                          #{ord.orderNumber || ord.id}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            status === 'Verified'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : status === 'Rejected' || status === 'Refunded'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {status}
                        </span>
                      </div>
                      <div className="font-bold text-[var(--admin-text)]">
                        {ord.customer} · <span className="font-mono">{ord.phone}</span>
                      </div>
                      <div className="font-mono text-[var(--admin-soft-text)]">
                        Order Total: ৳{Number(ord.total || 0).toLocaleString()}
                      </div>
                    </div>

                    <div className="lg:col-span-5 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-1 text-[11px]">
                      {proof ? (
                        <>
                          <div>
                            <span className="text-[var(--admin-text-muted)]">Receiving Bank:</span>{' '}
                            <span className="font-bold text-[var(--admin-text)]">{proof.receivingBankName}</span>
                          </div>
                          <div>
                            <span className="text-[var(--admin-text-muted)]">Sender:</span>{' '}
                            <span className="font-bold text-[var(--admin-text)]">
                              {proof.senderAccountName || '—'} · {proof.senderBankName} ({proof.senderAccountNumber})
                            </span>
                          </div>
                          <div className="font-mono flex flex-wrap gap-3">
                            <span>TrxID: <strong className="text-[#60A5FA]">{proof.trxId}</strong></span>
                            <span>Paid: <strong className="text-emerald-400">৳{Number(proof.paidAmount || 0).toLocaleString()}</strong></span>
                            <span>At: {proof.paidAt}</span>
                          </div>
                          {proof.rejectionReason && (
                            <div className="text-[var(--admin-text-muted)]">Note: {proof.rejectionReason}</div>
                          )}
                        </>
                      ) : (
                        <div className="text-amber-300">No sender proof payload attached.</div>
                      )}
                    </div>

                    <div className="lg:col-span-3 space-y-2">
                      <div className="flex flex-wrap gap-1.5 justify-end">
                        {proof?.receiptImageUrl && (
                          <button
                            type="button"
                            onClick={() => setReceiptModalOrder(ord)}
                            className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" /> Receipt
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={verifyingId === ord.id}
                          onClick={() => void handleDecision(ord.id, 'Verified')}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <Check className="w-3.5 h-3.5" /> Verify
                        </button>
                        <button
                          type="button"
                          disabled={verifyingId === ord.id}
                          onClick={() => void handleDecision(ord.id, 'Rejected')}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                        {status === 'Verified' && (
                          <button
                            type="button"
                            disabled={verifyingId === ord.id}
                            onClick={() => void handleDecision(ord.id, 'Refunded')}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer disabled:opacity-50"
                          >
                            Refund
                          </button>
                        )}
                      </div>
                      <input
                        value={verifyNoteByOrder[ord.id] || ''}
                        onChange={(e) =>
                          setVerifyNoteByOrder((p) => ({ ...p, [ord.id]: e.target.value }))
                        }
                        placeholder="Verification remark (optional)"
                        className="w-full px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] text-[11px]"
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 2: RECEIVING BANKS CRUD */}
      {activeTab === 'banks' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={handleSaveBank}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[#60A5FA]" />
                <span>{editingBankId ? 'Edit Receiving Bank Account' : 'Add Receiving Bank Account'}</span>
              </h3>
              {editingBankId && (
                <button
                  type="button"
                  onClick={() => setEditingBankId(null)}
                  className="text-[11px] text-rose-400 hover:underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                required
                value={bankForm.provider}
                onChange={(e) => setBankForm((p) => ({ ...p, provider: e.target.value }))}
                placeholder="Bank Name * (e.g. Dutch-Bangla Bank)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                required
                value={bankForm.accountTitle}
                onChange={(e) => setBankForm((p) => ({ ...p, accountTitle: e.target.value }))}
                placeholder="Account Holder Name *"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                required
                value={bankForm.accountNumber}
                onChange={(e) => setBankForm((p) => ({ ...p, accountNumber: e.target.value }))}
                placeholder="Account Number *"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                value={bankForm.branchOrType || ''}
                onChange={(e) => setBankForm((p) => ({ ...p, branchOrType: e.target.value }))}
                placeholder="Branch Name (e.g. Banani Branch)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                value={bankForm.branchAddress || ''}
                onChange={(e) => setBankForm((p) => ({ ...p, branchAddress: e.target.value }))}
                placeholder="Branch Address"
                className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                value={bankForm.routingNumber || ''}
                onChange={(e) => setBankForm((p) => ({ ...p, routingNumber: e.target.value }))}
                placeholder="Routing Number"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <input
                value={bankForm.swiftCode || ''}
                onChange={(e) => setBankForm((p) => ({ ...p, swiftCode: e.target.value }))}
                placeholder="SWIFT Code (optional)"
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>

            <textarea
              rows={2}
              value={bankForm.instructions || ''}
              onChange={(e) => setBankForm((p) => ({ ...p, instructions: e.target.value }))}
              placeholder="Customer Transfer Instructions..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />

            <div className="grid grid-cols-2 gap-2">
              <label className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-semibold text-[var(--admin-text)]">Show on Website</span>
                <input
                  type="checkbox"
                  checked={bankForm.showOnWebsite !== false}
                  onChange={(e) => setBankForm((p) => ({ ...p, showOnWebsite: e.target.checked }))}
                  className="accent-[#0F2342]"
                />
              </label>
              <select
                value={bankForm.status}
                onChange={(e) => setBankForm((p) => ({ ...p, status: e.target.value as any }))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{editingBankId ? 'Update Bank Account' : 'Add Bank Account'}</span>
            </button>
          </form>

          <div className="xl:col-span-7 space-y-3">
            {bankAccounts.map((b) => (
              <div
                key={b.id}
                className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[var(--admin-text)]">{b.provider}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        b.status === 'Active' && b.showOnWebsite !== false
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-500/20 text-slate-300'
                      }`}
                    >
                      {b.status === 'Active' && b.showOnWebsite !== false ? 'Visible at Checkout' : 'Hidden'}
                    </span>
                  </div>
                  <div className="text-[var(--admin-soft-text)]">
                    Holder: <strong className="text-[var(--admin-text)]">{b.accountTitle}</strong> · A/C:{' '}
                    <span className="font-mono text-[#60A5FA]">{b.accountNumber}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] font-mono">
                    Branch: {b.branchOrType || '—'} · Routing: {b.routingNumber || '—'} · SWIFT: {b.swiftCode || '—'}
                  </div>
                  {b.instructions && (
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{b.instructions}</div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBankId(b.id);
                      const { id: _id, ...rest } = b;
                      setBankForm(rest);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onSaveBankMfsAccounts?.(bankMfsAccounts.filter((item) => item.id !== b.id))}
                    className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PAYMENT METHODS */}
      {activeTab === 'payments' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSavePaymentConfig?.(payDraft);
            onNotify?.('success', 'Website payment configuration saved.');
          }}
          className="max-w-3xl p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4"
        >
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Checkout Payment Gateways & Switches</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { key: 'codEnabled', label: 'Cash on Delivery (COD)' },
              { key: 'bkashEnabled', label: 'bKash MFS' },
              { key: 'nagadEnabled', label: 'Nagad MFS' },
              { key: 'rocketEnabled', label: 'Rocket MFS' },
              { key: 'bankTransferEnabled', label: 'Bank Transfer (Manual Verify)' },
              { key: 'otpVerificationEnabled', label: 'Mobile OTP Option' },
            ].map((pm) => (
              <label
                key={pm.key}
                className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{pm.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((payDraft as any)[pm.key])}
                  onChange={(e) =>
                    setPayDraft((p) => ({ ...p, [pm.key]: e.target.checked }))
                  }
                  className="accent-[#0F2342]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">bKash Merchant / Personal #</label>
              <input
                value={payDraft.bkashNumber || ''}
                onChange={(e) => setPayDraft((p) => ({ ...p, bkashNumber: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Nagad Number</label>
              <input
                value={payDraft.nagadNumber || ''}
                onChange={(e) => setPayDraft((p) => ({ ...p, nagadNumber: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Rocket Number</label>
              <input
                value={payDraft.rocketNumber || ''}
                onChange={(e) => setPayDraft((p) => ({ ...p, rocketNumber: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <strong>External Gateway & SMS OTP Status:</strong>{' '}
              {payDraft.otpProviderConfigured
                ? 'SMS OTP Gateway is marked configured.'
                : 'SMS OTP & automated bKash/Nagad IPN webhooks require external API credentials. Bank Transfer always starts in Awaiting Verification until manually verified by Admin.'}
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" /> Save Payment Configuration
          </button>
        </form>
      )}

      {/* TAB 4: DELIVERY & AREAS */}
      {activeTab === 'delivery' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSaveDeliveryConfig?.(delivDraft);
              onNotify?.('success', 'Website delivery charges & zones saved.');
            }}
            className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#60A5FA]" />
              <span>Global Website Delivery Charges & Thresholds</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Inside Dhaka (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={delivDraft.insideDhakaCharge}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, insideDhakaCharge: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Sub-Dhaka (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={delivDraft.subDhakaCharge}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, subDhakaCharge: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Outside Dhaka (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={delivDraft.outsideDhakaCharge}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, outsideDhakaCharge: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Free Delivery Over (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={delivDraft.freeDeliveryThreshold}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, freeDeliveryThreshold: Number(e.target.value) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Inside Dhaka ETA</label>
                <input
                  value={delivDraft.estimatedInsideDhaka}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, estimatedInsideDhaka: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Outside Dhaka ETA</label>
                <input
                  value={delivDraft.estimatedOutsideDhaka}
                  onChange={(e) =>
                    setDelivDraft((p) => ({ ...p, estimatedOutsideDhaka: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            <label className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">Enable Member-Tier Free Delivery Perks</span>
              <input
                type="checkbox"
                checked={delivDraft.memberFreeDeliveryEnabled}
                onChange={(e) =>
                  setDelivDraft((p) => ({ ...p, memberFreeDeliveryEnabled: e.target.checked }))
                }
                className="accent-[#0F2342]"
              />
            </label>

            <textarea
              rows={2}
              value={delivDraft.deliveryInstructions}
              onChange={(e) =>
                setDelivDraft((p) => ({ ...p, deliveryInstructions: e.target.value }))
              }
              placeholder="Storefront Delivery & Inspection Instructions..."
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" /> Save Delivery Rules
            </button>
          </form>

          <div className="xl:col-span-7 space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!areaForm.area.trim()) return;
                const nextAreas = [
                  ...(delivDraft.areas || []),
                  { ...areaForm, id: `area-${Date.now()}` },
                ];
                const nextCfg = { ...delivDraft, areas: nextAreas };
                setDelivDraft(nextCfg);
                onSaveDeliveryConfig?.(nextCfg);
                setAreaForm({
                  district: 'Dhaka',
                  area: '',
                  zone: 'Inside Dhaka',
                  charge: delivDraft.insideDhakaCharge,
                  estimatedTime: delivDraft.estimatedInsideDhaka,
                  restricted: false,
                  restrictionNote: '',
                });
              }}
              className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-5 gap-2"
            >
              <input
                required
                value={areaForm.district}
                onChange={(e) => setAreaForm((p) => ({ ...p, district: e.target.value }))}
                placeholder="District"
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <input
                required
                value={areaForm.area}
                onChange={(e) => setAreaForm((p) => ({ ...p, area: e.target.value }))}
                placeholder="Area (e.g. Banani)"
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
              <select
                value={areaForm.zone}
                onChange={(e) => setAreaForm((p) => ({ ...p, zone: e.target.value as any }))}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="Inside Dhaka">Inside Dhaka</option>
                <option value="Sub-Dhaka">Sub-Dhaka</option>
                <option value="Outside Dhaka">Outside Dhaka</option>
              </select>
              <input
                type="number"
                min={0}
                value={areaForm.charge}
                onChange={(e) => setAreaForm((p) => ({ ...p, charge: Number(e.target.value) }))}
                placeholder="Charge ৳"
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-[#0F2342] text-white font-bold cursor-pointer"
              >
                + Add Area
              </button>
            </form>

            <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">District / Area</th>
                    <th className="p-3">Zone</th>
                    <th className="p-3 text-right">Charge</th>
                    <th className="p-3">ETA</th>
                    <th className="p-3">Restricted?</th>
                    <th className="p-3 text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {(delivDraft.areas || []).map((a) => (
                    <tr key={a.id}>
                      <td className="p-3 font-bold text-[var(--admin-text)]">
                        {a.area} <span className="font-normal text-[var(--admin-text-muted)]">({a.district})</span>
                      </td>
                      <td className="p-3">{a.zone}</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-400">৳{a.charge}</td>
                      <td className="p-3 text-[var(--admin-text-muted)]">{a.estimatedTime}</td>
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={Boolean(a.restricted)}
                          onChange={(e) => {
                            const nextAreas = (delivDraft.areas || []).map((item) =>
                              item.id === a.id ? { ...item, restricted: e.target.checked } : item
                            );
                            const nextCfg = { ...delivDraft, areas: nextAreas };
                            setDelivDraft(nextCfg);
                            onSaveDeliveryConfig?.(nextCfg);
                          }}
                        />
                      </td>
                      <td className="p-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            const nextAreas = (delivDraft.areas || []).filter((item) => item.id !== a.id);
                            const nextCfg = { ...delivDraft, areas: nextAreas };
                            setDelivDraft(nextCfg);
                            onSaveDeliveryConfig?.(nextCfg);
                          }}
                          className="p-1 text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Bank Receipt Lightbox */}
      {receiptModalOrder && receiptModalOrder.paymentDetails?.receiptImageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setReceiptModalOrder(null)}
        >
          <div
            className="max-w-lg w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-sm text-[var(--admin-text)]">
                Bank Transfer Receipt — #{receiptModalOrder.orderNumber || receiptModalOrder.id}
              </h4>
              <button type="button" onClick={() => setReceiptModalOrder(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={receiptModalOrder.paymentDetails.receiptImageUrl}
              alt="Bank Receipt"
              className="w-full max-h-[70vh] object-contain rounded-xl bg-black/30"
            />
          </div>
        </div>
      )}
    </div>
  );
};
