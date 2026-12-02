import React, { useMemo, useState } from 'react';
import {
  ExpenseRecord,
  FinanceTaxRecord,
  FinanceTaxRule,
  Order,
  PurchaseOrder,
  SystemConfig,
} from '../../../types';
import { computeTaxBreakdown, isExpenseApproved, printHtmlViaIframe } from '../utils/financeHelpers';
import {
  ReceiptText,
  Plus,
  Edit3,
  Trash2,
  Download,
  CheckCircle2,
  Calculator,
  Printer,
  X,
} from 'lucide-react';

interface FinanceTaxViewProps {
  config: SystemConfig;
  onSaveConfig?: (cfg: SystemConfig) => void;
  taxRules: FinanceTaxRule[];
  onSaveTaxRules: (next: FinanceTaxRule[]) => void;
  taxRecords: FinanceTaxRecord[];
  onSaveTaxRecords: (next: FinanceTaxRecord[]) => void;
  orders: Order[];
  expenses: ExpenseRecord[];
  purchases?: PurchaseOrder[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

type TaxTab = 'rules' | 'filings' | 'reports';

const ACTIVE_BTN = 'bg-[#831843] border-[#831843] text-white keep-white font-bold';
const INACTIVE_BTN = 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]';

export const FinanceTaxView: React.FC<FinanceTaxViewProps> = ({
  config,
  onSaveConfig,
  taxRules,
  onSaveTaxRules,
  taxRecords,
  onSaveTaxRecords,
  orders,
  expenses,
  purchases = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<TaxTab>('rules');
  const [defaultTaxRateInput, setDefaultTaxRateInput] = useState<string>(String(config.taxRate ?? 0));
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => new Date().toISOString().slice(0, 7));

  // Live Inclusive vs Exclusive Calculator Widget
  const [calcAmount, setCalcAmount] = useState<string>('1000');
  const [calcRate, setCalcRate] = useState<string>(String(config.taxRate ?? 7.5));
  const [calcMode, setCalcMode] = useState<'Inclusive' | 'Exclusive'>('Exclusive');

  // Rule modal
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [taxCode, setTaxCode] = useState('');
  const [ratePercent, setRatePercent] = useState('0');
  const [appliesTo, setAppliesTo] = useState<FinanceTaxRule['appliesTo']>('All Sales');
  const [mode, setMode] = useState<FinanceTaxRule['mode']>('Exclusive');
  const [registrationBin, setRegistrationBin] = useState('');
  const [ruleStatus, setRuleStatus] = useState<'Active' | 'Inactive'>('Active');

  // Tax Period Calculation Inputs
  const [selectedRuleId, setSelectedRuleId] = useState<string>('');
  const [inputTaxCredit, setInputTaxCredit] = useState<string>('0');
  const [challanRef, setChallanRef] = useState<string>('');

  const calcResult = useMemo(
    () => computeTaxBreakdown(Number(calcAmount) || 0, Number(calcRate) || 0, calcMode),
    [calcAmount, calcRate, calcMode]
  );

  const periodMetrics = useMemo(() => {
    const periodOrders = orders.filter((o) => {
      if (o.deletedAt) return false;
      if (o.status === 'Cancelled' || o.status === 'Delivery Cancel' || o.status === 'Return' || o.status === 'Returned') return false;
      return !selectedPeriod || (o.date || '').startsWith(selectedPeriod);
    });
    const deliveredOrders = periodOrders.filter((o) => o.status === 'Delivered');
    const taxableSales = deliveredOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const activeSales = periodOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const websiteSales = deliveredOrders.filter((o) => o.source !== 'Showroom POS').reduce((s, o) => s + Number(o.total || 0), 0);
    const posSales = deliveredOrders.filter((o) => o.source === 'Showroom POS').reduce((s, o) => s + Number(o.total || 0), 0);
    const periodExpenses = expenses
      .filter((e) => isExpenseApproved(e) && (!selectedPeriod || (e.date || '').startsWith(selectedPeriod)))
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    const periodPurchases = purchases
      .filter((p) => !selectedPeriod || (p.date || '').startsWith(selectedPeriod))
      .reduce((s, p) => s + Number(p.totalCost || 0), 0);

    return { taxableSales, activeSales, websiteSales, posSales, periodExpenses, periodPurchases, orderCount: deliveredOrders.length };
  }, [orders, expenses, purchases, selectedPeriod]);

  const effectiveRule = useMemo(() => {
    if (selectedRuleId) return taxRules.find((r) => r.id === selectedRuleId);
    return taxRules.find((r) => r.status === 'Active');
  }, [taxRules, selectedRuleId]);

  const effectiveRate = effectiveRule ? effectiveRule.ratePercent : Number(config.taxRate || 0);
  const estimatedTaxCollected = useMemo(() => {
    const breakdown = computeTaxBreakdown(
      periodMetrics.taxableSales,
      effectiveRate,
      effectiveRule?.mode === 'Inclusive' ? 'Inclusive' : 'Exclusive'
    );
    return breakdown.taxAmount;
  }, [periodMetrics.taxableSales, effectiveRate, effectiveRule?.mode]);

  const handleSaveDefaultRate = (e: React.FormEvent) => {
    e.preventDefault();
    const rate = Math.max(0, Math.min(100, Number(defaultTaxRateInput) || 0));
    onSaveConfig?.({ ...config, taxRate: rate });
    onNotify?.('success', isBn ? `ডিফল্ট অর্ডার ট্যাক্স হার ${rate}% আপডেট হয়েছে।` : `Default order tax rate updated to ${rate}% (synced with Settings).`);
  };

  const openAddRule = () => {
    setEditingRuleId(null);
    setRuleName('');
    setTaxCode('');
    setRatePercent(String(config.taxRate ?? 0));
    setAppliesTo('All Sales');
    setMode('Exclusive');
    setRegistrationBin('');
    setRuleStatus('Active');
    setIsRuleModalOpen(true);
  };

  const openEditRule = (rule: FinanceTaxRule) => {
    setEditingRuleId(rule.id);
    setRuleName(rule.name);
    setTaxCode(rule.taxCode);
    setRatePercent(String(rule.ratePercent));
    setAppliesTo(rule.appliesTo);
    setMode(rule.mode);
    setRegistrationBin(rule.registrationBin || '');
    setRuleStatus(rule.status);
    setIsRuleModalOpen(true);
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !taxCode.trim()) return;
    const now = new Date().toISOString();
    const existing = editingRuleId ? taxRules.find((r) => r.id === editingRuleId) : undefined;
    const record: FinanceTaxRule = {
      id: editingRuleId || `tax-rule-${Date.now()}`,
      name: ruleName.trim(),
      taxCode: taxCode.trim().toUpperCase(),
      ratePercent: Math.max(0, Math.min(100, Number(ratePercent) || 0)),
      appliesTo,
      mode,
      registrationBin: registrationBin.trim() || undefined,
      status: ruleStatus,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const next = editingRuleId
      ? taxRules.map((r) => (r.id === editingRuleId ? record : r))
      : [record, ...taxRules];
    onSaveTaxRules(next);
    setIsRuleModalOpen(false);
    onNotify?.('success', isBn ? 'ট্যাক্স নিয়ম সংরক্ষিত হয়েছে।' : `Tax rule ${record.name} saved.`);
  };

  const handleGeneratePeriodRecord = () => {
    const credit = Math.max(0, Number(inputTaxCredit) || 0);
    const netPayable = Math.max(0, estimatedTaxCollected - credit);
    const rec: FinanceTaxRecord = {
      id: `tax-rec-${selectedPeriod}-${Date.now()}`,
      period: selectedPeriod,
      ruleId: effectiveRule?.id,
      ruleName: effectiveRule?.name || `Default Order Tax (${effectiveRate}%)`,
      ratePercent: effectiveRate,
      taxableSales: periodMetrics.taxableSales,
      taxCollected: estimatedTaxCollected,
      inputTaxCredit: credit,
      netPayable,
      challanRef: challanRef.trim() || undefined,
      status: 'Calculated',
      updatedAt: new Date().toISOString(),
    };
    onSaveTaxRecords([rec, ...taxRecords]);
    setChallanRef('');
    setActiveTab('filings');
    onNotify?.('success', isBn ? `${selectedPeriod} মেয়াদের ট্যাক্স স্টেটমেন্ট রেকর্ড তৈরি হয়েছে।` : `Tax period summary recorded for ${selectedPeriod}.`);
  };

  const handleUpdateRecordStatus = (id: string, status: FinanceTaxRecord['status']) => {
    const now = new Date().toISOString();
    onSaveTaxRecords(
      taxRecords.map((r) =>
        r.id === id
          ? {
              ...r,
              status,
              filedAt: status === 'Filed' || status === 'Paid' ? r.filedAt || now.slice(0, 10) : r.filedAt,
              updatedAt: now,
            }
          : r
      )
    );
    onNotify?.('success', isBn ? `ট্যাক্স রেকর্ড ${status} হিসেবে আপডেট হয়েছে।` : `Tax record marked ${status}.`);
  };

  const printTaxChallan = (rec: FinanceTaxRecord) => {
    printHtmlViaIframe(
      `Tax Challan - ${rec.period}`,
      `<h2>VAT / Tax Filing Challan</h2>
      <table>
        <tr><th>Tax Period</th><td>${rec.period}</td><th>Status</th><td>${rec.status}</td></tr>
        <tr><th>Tax Rule</th><td>${rec.ruleName} (${rec.ratePercent}%)</td><th>Challan Ref</th><td>${rec.challanRef || 'Pending'}</td></tr>
        <tr><th>Filed Date</th><td>${rec.filedAt || 'Not Filed Yet'}</td><th>Taxable Sales</th><td>৳${rec.taxableSales.toLocaleString()}</td></tr>
      </table>
      <table>
        <tr><th>Output Tax Collected</th><td class="right">৳${rec.taxCollected.toLocaleString()}</td></tr>
        <tr><th>Input Tax Credit (Purchases/Expenses)</th><td class="right">-৳${rec.inputTaxCredit.toLocaleString()}</td></tr>
        <tr class="total-row"><th>Net Tax Payable</th><td class="right">৳${rec.netPayable.toLocaleString()}</td></tr>
      </table>`
    );
  };

  const handleExportCsv = () => {
    const header = ['Period', 'Rule', 'Rate %', 'Taxable Sales', 'Tax Collected', 'Input Credit', 'Net Payable', 'Challan Ref', 'Status'];
    const rows = taxRecords.map((r) => [
      r.period,
      `"${r.ruleName.replace(/"/g, '""')}"`,
      r.ratePercent,
      r.taxableSales,
      r.taxCollected,
      r.inputTaxCredit,
      r.netPayable,
      r.challanRef || '',
      r.status,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina-tax-records-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Tax Reports summary across purchase/expense vs sales
  const purchaseEstimatedInputTax = Math.round((periodMetrics.periodPurchases * effectiveRate) / (100 + effectiveRate));
  const expenseEstimatedInputTax = Math.round((periodMetrics.periodExpenses * effectiveRate) / (100 + effectiveRate));

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ReceiptText className="w-5 h-5 text-[#60A5FA]" />
              <span>{isBn ? 'ট্যাক্স ও ভ্যাট ম্যানেজমেন্ট' : 'Tax & VAT Management'}</span>
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)] mt-1">
              {isBn
                ? 'সিস্টেম ট্যাক্স হার, কাস্টম ভ্যাট নিয়ম, ইনক্লুসিভ/এক্সক্লুসিভ ক্যালকুলেটর এবং মাসিক চালান'
                : 'Manage storefront/POS tax rate, custom VAT rules, inclusive/exclusive calculator, and tax liability filings'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isBn ? 'CSV এক্সপোর্ট' : 'Export CSV'}</span>
            </button>
            <button
              type="button"
              onClick={openAddRule}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs cursor-pointer ${ACTIVE_BTN}`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'নতুন ট্যাক্স নিয়ম' : 'Add Tax Rule'}</span>
            </button>
          </div>
        </div>

        {/* 3 Internal View Tabs */}
        <div className="flex flex-wrap gap-2 pt-3 border-t border-[var(--admin-border)] text-xs">
          {(
            [
              ['rules', 'Tax Rules & Config'],
              ['filings', 'Filing History & Liability'],
              ['reports', 'Tax Reports'],
            ] as [TaxTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`px-3.5 py-1.5 rounded-xl border cursor-pointer ${activeTab === id ? ACTIVE_BTN : INACTIVE_BTN}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: TAX RULES & CONFIG */}
      {activeTab === 'rules' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <form
              onSubmit={handleSaveDefaultRate}
              className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs"
            >
              <div className="font-bold text-sm text-[var(--admin-text)]">
                {isBn ? 'গ্লোবাল অর্ডার ট্যাক্স / ভ্যাট হার (সেটিংস সিঙ্কড)' : 'Default Order Tax / VAT Rate (Synced with System Settings)'}
              </div>
              <p className="text-[var(--admin-text-muted)]">
                Updates config.taxRate directly across Orders, POS, and Settings without duplicating settings.
              </p>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={defaultTaxRateInput}
                  onChange={(e) => setDefaultTaxRateInput(e.target.value)}
                  className="w-32 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono font-bold"
                />
                <span className="text-[var(--admin-text-muted)] font-bold">%</span>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_BTN}`}
                >
                  {isBn ? 'হার সেভ করুন' : 'Update Rate'}
                </button>
              </div>
            </form>

            {/* Live Inclusive vs Exclusive Calculator */}
            <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-[#EC4899]" />
                <span>Inclusive vs Exclusive Price Calculator</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={0}
                  value={calcAmount}
                  onChange={(e) => setCalcAmount(e.target.value)}
                  placeholder="Amount (৳)"
                  className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={calcRate}
                  onChange={(e) => setCalcRate(e.target.value)}
                  placeholder="Rate (%)"
                  className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
                <select
                  value={calcMode}
                  onChange={(e) => setCalcMode(e.target.value as 'Inclusive' | 'Exclusive')}
                  className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                >
                  <option value="Exclusive">Exclusive (+ Tax)</option>
                  <option value="Inclusive">Inclusive (Tax inside)</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Base Price</div>
                  <div className="font-mono font-bold mt-0.5">৳{calcResult.baseAmount.toLocaleString()}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Tax ({calcRate || 0}%)</div>
                  <div className="font-mono font-bold text-amber-400 mt-0.5">৳{calcResult.taxAmount.toLocaleString()}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Gross Total</div>
                  <div className="font-mono font-bold text-emerald-400 mt-0.5">৳{calcResult.grossAmount.toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm text-[var(--admin-text)]">
              {isBn ? 'কনফিগারকৃত ট্যাক্স ও ভ্যাট নিয়মাবলী' : 'Configured Tax Rules'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3.5">{isBn ? 'কোড' : 'Code'}</th>
                    <th className="p-3.5">{isBn ? 'নিয়মের নাম' : 'Rule Name'}</th>
                    <th className="p-3.5">{isBn ? 'প্রযোজ্য খাত' : 'Applies To'}</th>
                    <th className="p-3.5">{isBn ? 'ধরন' : 'Mode'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'হার (%)' : 'Rate %'}</th>
                    <th className="p-3.5">{isBn ? 'BIN / রেজিস্ট্রেশন' : 'BIN / Reg Ref'}</th>
                    <th className="p-3.5">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {taxRules.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো কাস্টম ট্যাক্স নিয়ম যোগ করা হয়নি।' : 'No custom tax rules defined yet. Click "Add Tax Rule" to add VAT/Tax schedules.'}
                      </td>
                    </tr>
                  ) : (
                    taxRules.map((rule) => (
                      <tr key={rule.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{rule.taxCode}</td>
                        <td className="p-3.5 font-bold text-[var(--admin-text)]">{rule.name}</td>
                        <td className="p-3.5">{rule.appliesTo}</td>
                        <td className="p-3.5">{rule.mode}</td>
                        <td className="p-3.5 text-right font-mono font-bold tabular-nums">{rule.ratePercent}%</td>
                        <td className="p-3.5 font-mono text-[11px]">{rule.registrationBin || '—'}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              rule.status === 'Active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-zinc-500/20 text-[var(--admin-text-muted)]'
                            }`}
                          >
                            {rule.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditRule(rule)}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] hover:text-[#60A5FA] cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onSaveTaxRules(taxRules.filter((r) => r.id !== rule.id))}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FILING HISTORY & LIABILITY */}
      {activeTab === 'filings' && (
        <div className="space-y-6">
          <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--admin-text)] flex items-center gap-1.5">
                <Calculator className="w-4 h-4 text-emerald-400" />
                <span>{isBn ? 'মাসিক ট্যাক্স দায় হিসাব (লাইভ অর্ডার)' : 'Generate Tax Period Filing (From Delivered Orders)'}</span>
              </div>
              <input
                type="month"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Taxable Sales</div>
                <div className="font-mono font-bold text-[var(--admin-text)] mt-0.5 tabular-nums">
                  ৳{periodMetrics.taxableSales.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Est. Tax ({effectiveRate}%)</div>
                <div className="font-mono font-bold text-amber-400 mt-0.5 tabular-nums">
                  ৳{estimatedTaxCollected.toLocaleString()}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Delivered Orders</div>
                <div className="font-mono font-bold text-emerald-400 mt-0.5 tabular-nums">
                  {periodMetrics.orderCount}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-1">
              <select
                value={selectedRuleId}
                onChange={(e) => setSelectedRuleId(e.target.value)}
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              >
                <option value="">Default Rate ({config.taxRate ?? 0}%)</option>
                {taxRules
                  .filter((r) => r.status === 'Active')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.ratePercent}%)
                    </option>
                  ))}
              </select>
              <input
                type="number"
                min={0}
                value={inputTaxCredit}
                onChange={(e) => setInputTaxCredit(e.target.value)}
                placeholder="Input Tax Credit (৳)"
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <input
                value={challanRef}
                onChange={(e) => setChallanRef(e.target.value)}
                placeholder="Challan Ref (Optional)"
                className="px-2.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <button
                type="button"
                onClick={handleGeneratePeriodRecord}
                className={`px-3 py-2 rounded-xl border cursor-pointer ${ACTIVE_BTN}`}
              >
                Record Filing
              </button>
            </div>
          </div>

          <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold text-sm text-[var(--admin-text)]">
              {isBn ? 'ট্যাক্স ফাইলিং ও পরিশোধের ইতিহাস' : 'Tax Liability & Filing Ledger'}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3.5">Period</th>
                    <th className="p-3.5">Rule</th>
                    <th className="p-3.5 text-right">Taxable Sales</th>
                    <th className="p-3.5 text-right">Tax Collected</th>
                    <th className="p-3.5 text-right">Input Credit</th>
                    <th className="p-3.5 text-right">Net Payable</th>
                    <th className="p-3.5">Challan</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {taxRecords.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No tax filings recorded yet. Use "Record Filing" above for any month.
                      </td>
                    </tr>
                  ) : (
                    taxRecords.map((rec) => (
                      <tr key={rec.id} className="hover:bg-[var(--admin-soft-bg)]">
                        <td className="p-3.5 font-mono font-bold text-[var(--admin-text)]">{rec.period}</td>
                        <td className="p-3.5">{rec.ruleName} ({rec.ratePercent}%)</td>
                        <td className="p-3.5 text-right font-mono tabular-nums">৳{rec.taxableSales.toLocaleString()}</td>
                        <td className="p-3.5 text-right font-mono tabular-nums">৳{rec.taxCollected.toLocaleString()}</td>
                        <td className="p-3.5 text-right font-mono tabular-nums">৳{rec.inputTaxCredit.toLocaleString()}</td>
                        <td className="p-3.5 text-right font-mono font-bold text-amber-400 tabular-nums">৳{rec.netPayable.toLocaleString()}</td>
                        <td className="p-3.5 font-mono text-[11px]">{rec.challanRef || '—'}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              rec.status === 'Paid'
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : rec.status === 'Filed'
                                ? 'bg-sky-500/15 text-sky-400'
                                : 'bg-amber-500/15 text-amber-400'
                            }`}
                          >
                            {rec.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => printTaxChallan(rec)}
                              title="Print Challan"
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {rec.status === 'Calculated' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateRecordStatus(rec.id, 'Filed')}
                                className="px-2.5 py-1 rounded-lg bg-sky-500/15 text-sky-400 font-semibold cursor-pointer"
                              >
                                Mark Filed
                              </button>
                            )}
                            {rec.status !== 'Paid' && (
                              <button
                                type="button"
                                onClick={() => handleUpdateRecordStatus(rec.id, 'Paid')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-400 font-semibold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Mark Paid</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onSaveTaxRecords(taxRecords.filter((x) => x.id !== rec.id))}
                              className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: SALES TAX VS PURCHASE/EXPENSE TAX REPORT */}
      {activeTab === 'reports' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="font-bold text-sm text-[var(--admin-text)]">
                Sales Tax vs Purchase &amp; Approved Expense Tax Breakdown ({selectedPeriod})
              </h4>
              <p className="text-[var(--admin-text-muted)]">Real-data comparison using effective tax rate ({effectiveRate}%)</p>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="month"
                value={selectedPeriod}
                onChange={(e) => setSelectedPeriod(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
              />
              <button
                type="button"
                onClick={() =>
                  printHtmlViaIframe(
                    `Tax Breakdown Report - ${selectedPeriod}`,
                    `<h3>Sales vs Input Tax Report (${selectedPeriod} · Rate ${effectiveRate}%)</h3>
                    <table>
                      <thead><tr><th>Category</th><th class="right">Gross Base</th><th class="right">Estimated VAT/Tax</th></tr></thead>
                      <tbody>
                        <tr><td>Website &amp; Online Sales (Delivered)</td><td class="right">৳${periodMetrics.websiteSales.toLocaleString()}</td><td class="right">৳${computeTaxBreakdown(periodMetrics.websiteSales, effectiveRate, effectiveRule?.mode || 'Exclusive').taxAmount.toLocaleString()}</td></tr>
                        <tr><td>Showroom POS Sales (Delivered)</td><td class="right">৳${periodMetrics.posSales.toLocaleString()}</td><td class="right">৳${computeTaxBreakdown(periodMetrics.posSales, effectiveRate, effectiveRule?.mode || 'Exclusive').taxAmount.toLocaleString()}</td></tr>
                        <tr><td>Supplier Purchases (Input Credit Eligible)</td><td class="right">৳${periodMetrics.periodPurchases.toLocaleString()}</td><td class="right">-৳${purchaseEstimatedInputTax.toLocaleString()}</td></tr>
                        <tr><td>Approved Operating Expenses</td><td class="right">৳${periodMetrics.periodExpenses.toLocaleString()}</td><td class="right">-৳${expenseEstimatedInputTax.toLocaleString()}</td></tr>
                      </tbody>
                    </table>`
                  )
                }
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Report
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3">Tax Stream</th>
                  <th className="p-3">Classification</th>
                  <th className="p-3 text-right">Taxable Volume</th>
                  <th className="p-3 text-right">Tax Amount ({effectiveRate}%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                <tr>
                  <td className="p-3 font-semibold">Website &amp; Online Delivered Orders</td>
                  <td className="p-3 text-amber-400">Output Tax (Payable)</td>
                  <td className="p-3 text-right font-mono">৳{periodMetrics.websiteSales.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono font-bold text-amber-400">
                    ৳{computeTaxBreakdown(periodMetrics.websiteSales, effectiveRate, effectiveRule?.mode || 'Exclusive').taxAmount.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Showroom POS Delivered Orders</td>
                  <td className="p-3 text-amber-400">Output Tax (Payable)</td>
                  <td className="p-3 text-right font-mono">৳{periodMetrics.posSales.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono font-bold text-amber-400">
                    ৳{computeTaxBreakdown(periodMetrics.posSales, effectiveRate, effectiveRule?.mode || 'Exclusive').taxAmount.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Supplier Purchases</td>
                  <td className="p-3 text-emerald-400">Input Tax Credit</td>
                  <td className="p-3 text-right font-mono">৳{periodMetrics.periodPurchases.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-400">-৳{purchaseEstimatedInputTax.toLocaleString()}</td>
                </tr>
                <tr>
                  <td className="p-3 font-semibold">Approved Operating Expenses</td>
                  <td className="p-3 text-emerald-400">Input Tax Credit</td>
                  <td className="p-3 text-right font-mono">৳{periodMetrics.periodExpenses.toLocaleString()}</td>
                  <td className="p-3 text-right font-mono font-bold text-emerald-400">-৳{expenseEstimatedInputTax.toLocaleString()}</td>
                </tr>
              </tbody>
              <tfoot className="bg-[var(--admin-surface)] font-bold">
                <tr>
                  <td colSpan={3} className="p-3 text-right">Estimated Net VAT Liability (Output − Input)</td>
                  <td className="p-3 text-right font-mono text-[#EC4899]">
                    ৳{Math.max(0, estimatedTaxCollected - purchaseEstimatedInputTax - expenseEstimatedInputTax).toLocaleString()}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Tax Rule Modal */}
      {isRuleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[var(--admin-text)]">
                {editingRuleId ? (isBn ? 'ট্যাক্স নিয়ম এডিট' : 'Edit Tax Rule') : (isBn ? 'নতুন ট্যাক্স নিয়ম' : 'Add Tax Rule')}
              </h4>
              <button type="button" onClick={() => setIsRuleModalOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveRule} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Tax Code *</label>
                  <input
                    required
                    value={taxCode}
                    onChange={(e) => setTaxCode(e.target.value)}
                    placeholder="e.g. VAT-7.5"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Rate (%) *</label>
                  <input
                    required
                    type="number"
                    min={0}
                    max={100}
                    step="0.1"
                    value={ratePercent}
                    onChange={(e) => setRatePercent(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Rule Name *</label>
                <input
                  required
                  value={ruleName}
                  onChange={(e) => setRuleName(e.target.value)}
                  placeholder="e.g. Apparel Retail VAT"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Applies To</label>
                  <select
                    value={appliesTo}
                    onChange={(e) => setAppliesTo(e.target.value as FinanceTaxRule['appliesTo'])}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="All Sales">All Sales</option>
                    <option value="Website Orders">Website Orders</option>
                    <option value="Showroom POS">Showroom POS</option>
                    <option value="Expenses">Expenses</option>
                    <option value="Purchases">Purchases</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Calculation Mode</label>
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as FinanceTaxRule['mode'])}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Exclusive">Exclusive (Add on top)</option>
                    <option value="Inclusive">Inclusive (Included in price)</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">BIN / VAT Reg No.</label>
                  <input
                    value={registrationBin}
                    onChange={(e) => setRegistrationBin(e.target.value)}
                    placeholder="Optional"
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Status</label>
                  <select
                    value={ruleStatus}
                    onChange={(e) => setRuleStatus(e.target.value as 'Active' | 'Inactive')}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsRuleModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl border cursor-pointer ${ACTIVE_BTN}`}
                >
                  {editingRuleId ? 'Update' : 'Save Rule'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
