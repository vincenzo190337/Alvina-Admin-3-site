import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Check,
  DollarSign,
  Link2,
  Save,
  Share2,
  Users,
} from 'lucide-react';
import {
  AffiliateCommissionRecord,
  AffiliateConfig,
  AffiliatePartner,
  AffiliatePayoutRecord,
  DynamicCategory,
  Language,
  Product,
} from '../../types';
import { INITIAL_AFFILIATE_CONFIG } from '../../data/initialData';

interface WebsiteAffiliateManagerViewProps {
  affiliateConfig?: AffiliateConfig;
  onSaveAffiliateConfig?: (next: AffiliateConfig) => void;
  affiliates?: AffiliatePartner[];
  affiliateCommissions?: AffiliateCommissionRecord[];
  affiliatePayouts?: AffiliatePayoutRecord[];
  onProcessAffiliatePayout?: (payload: {
    action: 'approve' | 'payout';
    commissionIds?: string[];
    affiliatePhone?: string;
    affiliateName?: string;
    method?: 'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit';
    referenceId?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  products?: Product[];
  dynamicCategories?: DynamicCategory[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const WebsiteAffiliateManagerView: React.FC<WebsiteAffiliateManagerViewProps> = ({
  affiliateConfig = INITIAL_AFFILIATE_CONFIG,
  onSaveAffiliateConfig,
  affiliates = [],
  affiliateCommissions = [],
  affiliatePayouts = [],
  onProcessAffiliatePayout,
  products = [],
  dynamicCategories = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [cfgDraft, setCfgDraft] = useState<AffiliateConfig>(affiliateConfig);
  const [statusFilter, setStatusFilter] = useState<'All' | AffiliateCommissionRecord['status']>('All');
  const [payoutMethod, setPayoutMethod] = useState<'bKash' | 'Nagad' | 'Bank Transfer' | 'Store Credit'>('bKash');
  const [payoutRef, setPayoutRef] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const categoryChoices = useMemo(() => {
    const s = new Set<string>();
    dynamicCategories.forEach((c) => s.add(c.name));
    products.forEach((p) => p.category && s.add(p.category));
    return Array.from(s).sort();
  }, [dynamicCategories, products]);

  const metrics = useMemo(() => {
    const pending = affiliateCommissions.filter((c) => c.status === 'Pending');
    const approved = affiliateCommissions.filter((c) => c.status === 'Approved');
    const paid = affiliateCommissions.filter((c) => c.status === 'Paid');
    const cancelled = affiliateCommissions.filter((c) => c.status === 'Cancelled');
    return {
      pendingAmount: pending.reduce((s, c) => s + Number(c.commissionAmount || 0), 0),
      approvedAmount: approved.reduce((s, c) => s + Number(c.commissionAmount || 0), 0),
      paidAmount: paid.reduce((s, c) => s + Number(c.commissionAmount || 0), 0),
      cancelledCount: cancelled.length,
      validSales: [...pending, ...approved, ...paid].reduce((s, c) => s + Number(c.orderAmount || 0), 0),
    };
  }, [affiliateCommissions]);

  const filteredCommissions = useMemo(
    () =>
      affiliateCommissions.filter(
        (c) => statusFilter === 'All' || c.status === statusFilter
      ),
    [affiliateCommissions, statusFilter]
  );

  const handleAction = async (
    action: 'approve' | 'payout',
    rec: AffiliateCommissionRecord
  ) => {
    if (!onProcessAffiliatePayout || rec.status === 'Cancelled') return;
    setBusyId(rec.id);
    const res = await onProcessAffiliatePayout({
      action,
      commissionIds: [rec.id],
      affiliatePhone: rec.affiliatePhone,
      affiliateName: rec.affiliateName,
      method: action === 'payout' ? payoutMethod : undefined,
      referenceId: action === 'payout' ? payoutRef.trim() || `PAY-${Date.now()}` : undefined,
    });
    setBusyId(null);
    if (res.ok) {
      setPayoutRef('');
      onNotify?.(
        'success',
        action === 'approve'
          ? `Commission for Order #${rec.orderNumber || rec.orderId} approved.`
          : `Payout recorded for ${rec.affiliateName}.`
      );
    } else {
      onNotify?.('error', res.error || 'Commission action failed.');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Share2 className="w-5 h-5 text-rose-400" />
            <span>
              {isBn
                ? 'শেয়ার অ্যান্ড আর্ন — অ্যাফিলিয়েট'
                : 'Share & Earn / Affiliates'}
            </span>
          </h2>
        </div>

        <label className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center gap-2 cursor-pointer">
          <span className="font-bold text-[var(--admin-text)]">Enable Share & Earn</span>
          <input
            type="checkbox"
            checked={cfgDraft.enabled}
            onChange={(e) => {
              const next = { ...cfgDraft, enabled: e.target.checked };
              setCfgDraft(next);
              onSaveAffiliateConfig?.(next);
            }}
            className="accent-[#0F2342]"
          />
        </label>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Referral Sales (Valid)</div>
          <div className="text-xl font-bold font-mono text-emerald-400 mt-1">
            ৳{metrics.validSales.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Pending Commissions</div>
          <div className="text-xl font-bold font-mono text-amber-400 mt-1">
            ৳{metrics.pendingAmount.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Approved (Unpaid)</div>
          <div className="text-xl font-bold font-mono text-[#60A5FA] mt-1">
            ৳{metrics.approvedAmount.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Paid Out Total</div>
          <div className="text-xl font-bold font-mono text-emerald-300 mt-1">
            ৳{metrics.paidAmount.toLocaleString()}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Cancelled / Voided</div>
          <div className="text-xl font-bold font-mono text-rose-400 mt-1">
            {metrics.cancelledCount} orders
          </div>
        </div>
      </div>

      {/* Config + Active Creators */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveAffiliateConfig?.(cfgDraft);
            onNotify?.('success', 'Affiliate & Share & Earn configuration saved.');
          }}
          className="xl:col-span-5 p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
        >
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#60A5FA]" />
            <span>Commission Rules & Product Eligibility</span>
          </h3>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Commission Type</label>
              <select
                value={cfgDraft.commissionType}
                onChange={(e) => setCfgDraft((p) => ({ ...p, commissionType: e.target.value as any }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                {cfgDraft.commissionType === 'percentage' ? 'Commission %' : 'Fixed Amount (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={cfgDraft.commissionValue}
                onChange={(e) => setCfgDraft((p) => ({ ...p, commissionValue: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Order Amount (৳)</label>
              <input
                type="number"
                min={0}
                value={cfgDraft.minOrderAmount}
                onChange={(e) => setCfgDraft((p) => ({ ...p, minOrderAmount: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Eligible Division</label>
              <select
                value={cfgDraft.eligibleDivision}
                onChange={(e) => setCfgDraft((p) => ({ ...p, eligibleDivision: e.target.value as any }))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">All (Dress + Skincare)</option>
                <option value="Dress">Dress Only</option>
                <option value="Skincare">Skincare Only</option>
              </select>
            </div>
          </div>

          <label className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
            <span className="text-[var(--admin-text)] font-semibold">Require Admin Approval Before Payout</span>
            <input
              type="checkbox"
              checked={cfgDraft.requireApproval}
              onChange={(e) => setCfgDraft((p) => ({ ...p, requireApproval: e.target.checked }))}
              className="accent-[#0F2342]"
            />
          </label>

          <div>
            <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
              Eligible Categories (empty = all in division)
            </label>
            <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap gap-1">
              {categoryChoices.map((cat) => {
                const active = (cfgDraft.eligibleCategories || []).includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() =>
                      setCfgDraft((p) => ({
                        ...p,
                        eligibleCategories: active
                          ? p.eligibleCategories.filter((c) => c !== cat)
                          : [...p.eligibleCategories, cat],
                      }))
                    }
                    className={`px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                      active ? 'bg-[#0F2342] text-white' : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Save Affiliate Settings</span>
          </button>
        </form>

        <div className="xl:col-span-7 bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)] flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#60A5FA]" />
              <span>Registered Creators / Affiliates ({affiliates.length})</span>
            </h3>
            <span className="text-[11px] text-[var(--admin-text-muted)]">
              Requires signed-in customer account
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Creator</th>
                  <th className="p-3">Ref Code & Link</th>
                  <th className="p-3 text-right">Orders</th>
                  <th className="p-3 text-right">Sales</th>
                  <th className="p-3 text-right">Balance</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {affiliates.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                      No customers have joined Share & Earn yet.
                    </td>
                  </tr>
                ) : (
                  affiliates.map((af) => (
                    <tr key={af.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="font-bold text-[var(--admin-text)]">{af.name}</div>
                        <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">{af.phone}</div>
                      </td>
                      <td className="p-3">
                        <div className="font-mono font-bold text-[#60A5FA]">{af.affiliateCode}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)] flex items-center gap-1">
                          <Link2 className="w-3 h-3" /> /shop?ref={af.affiliateCode}
                        </div>
                      </td>
                      <td className="p-3 text-right font-mono">{af.referredOrdersCount}</td>
                      <td className="p-3 text-right font-mono">৳{af.totalSalesGenerated.toLocaleString()}</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-400">
                        ৳{af.earningsBalance.toLocaleString()}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            af.status === 'Active'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {af.status}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Commission Queue */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Affiliate Commissions Queue</h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={payoutMethod}
              onChange={(e) => setPayoutMethod(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="bKash">Payout: bKash</option>
              <option value="Nagad">Payout: Nagad</option>
              <option value="Bank Transfer">Payout: Bank Transfer</option>
              <option value="Store Credit">Payout: Store Credit</option>
            </select>
            <input
              value={payoutRef}
              onChange={(e) => setPayoutRef(e.target.value)}
              placeholder="Payout TrxID / Reference"
              className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
            {(['All', 'Pending', 'Approved', 'Paid', 'Cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-bold cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#0F2342] text-white'
                    : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Affiliate</th>
                <th className="p-3">Order</th>
                <th className="p-3 text-right">Order Total</th>
                <th className="p-3 text-right">Commission</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredCommissions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">
                    No affiliate commission records matching filter.
                  </td>
                </tr>
              ) : (
                filteredCommissions.map((rec) => {
                  const isCancelled = rec.status === 'Cancelled';
                  return (
                    <tr key={rec.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3">
                        <div className="font-bold text-[var(--admin-text)]">{rec.affiliateName}</div>
                        <div className="font-mono text-[11px] text-[#60A5FA]">
                          {rec.affiliateCode} · {rec.affiliatePhone}
                        </div>
                      </td>
                      <td className="p-3 font-mono text-[var(--admin-text)]">
                        #{rec.orderNumber || rec.orderId}
                        {rec.cancellationReason && (
                          <div className="text-[10px] text-rose-400 font-sans">{rec.cancellationReason}</div>
                        )}
                      </td>
                      <td className="p-3 text-right font-mono">৳{rec.orderAmount.toLocaleString()}</td>
                      <td className="p-3 text-right font-mono font-bold text-emerald-400">
                        {isCancelled ? (
                          <span className="line-through text-rose-400">৳{rec.commissionAmount.toLocaleString()}</span>
                        ) : (
                          `৳${rec.commissionAmount.toLocaleString()}`
                        )}
                      </td>
                      <td className="p-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rec.status === 'Paid'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : rec.status === 'Approved'
                              ? 'bg-sky-500/20 text-sky-300'
                              : rec.status === 'Cancelled'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-amber-500/20 text-amber-300'
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                      <td className="p-3 text-right space-x-1.5">
                        {isCancelled ? (
                          <span className="inline-flex items-center gap-1 text-[11px] text-rose-400 font-semibold">
                            <Ban className="w-3.5 h-3.5" /> Voided
                          </span>
                        ) : rec.status === 'Pending' ? (
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() => void handleAction('approve', rec)}
                            className="px-2.5 py-1 rounded-lg bg-[#0F2342] hover:bg-[#173563] text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Check className="w-3 h-3" /> Approve
                          </button>
                        ) : rec.status === 'Approved' ? (
                          <button
                            type="button"
                            disabled={busyId === rec.id}
                            onClick={() => void handleAction('payout', rec)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <DollarSign className="w-3 h-3" /> Pay Out
                          </button>
                        ) : (
                          <span className="text-[11px] text-emerald-300 font-semibold">Paid</span>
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

      {/* Payout History */}
      {affiliatePayouts.length > 0 && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="p-4 border-b border-[var(--admin-border)]">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Affiliate Payout History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Creator</th>
                  <th className="p-3">Method</th>
                  <th className="p-3">Reference</th>
                  <th className="p-3 text-right">Amount</th>
                  <th className="p-3">Paid By</th>
                  <th className="p-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {affiliatePayouts.map((p) => (
                  <tr key={p.id}>
                    <td className="p-3 font-bold text-[var(--admin-text)]">
                      {p.affiliateName} <span className="font-mono text-[var(--admin-text-muted)]">({p.affiliatePhone})</span>
                    </td>
                    <td className="p-3">{p.method}</td>
                    <td className="p-3 font-mono text-[#60A5FA]">{p.referenceId}</td>
                    <td className="p-3 text-right font-mono font-bold text-emerald-400">
                      ৳{p.amount.toLocaleString()}
                    </td>
                    <td className="p-3">{p.paidBy}</td>
                    <td className="p-3 font-mono text-[var(--admin-text-muted)]">
                      {p.paidAt.slice(0, 16).replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
