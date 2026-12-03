import React, { useEffect, useState } from 'react';
import {
  Language,
  SystemConfig,
  WebsitePaymentConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Banknote,
  CreditCard,
  ExternalLink,
  Landmark,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

interface PaymentTaxSettingsViewProps {
  config: SystemConfig;
  paymentConfig?: WebsitePaymentConfig;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  onNavigate: (pageId: string) => void;
  lang?: Language;
}

type PaymentTab =
  | 'methods'
  | 'instructions'
  | 'verification'
  | 'advance'
  | 'refunds'
  | 'rules'
  | 'tax_currency';

const TABS: { id: PaymentTab; label: string }[] = [
  { id: 'methods', label: 'Methods' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'verification', label: 'Verification' },
  { id: 'advance', label: 'Advance' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'rules', label: 'Rules' },
  { id: 'tax_currency', label: 'Tax & Currency' },
];

type MethodItem = NonNullable<NonNullable<SystemConfig['paymentRules']>['methods']>[number];

const DEFAULT_METHODS: MethodItem[] = [
  {
    id: 'cod',
    name: 'Cash on Delivery (COD)',
    displayName: 'Cash on Delivery',
    type: 'COD',
    enabled: true,
    minAmount: 0,
    maxAmount: 50000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual'],
    sortOrder: 1,
    instructions: 'Pay in cash upon parcel arrival after checking seal & invoice.',
    trxIdRequired: false,
    referenceRequired: false,
  },
  {
    id: 'bkash',
    name: 'bKash',
    displayName: 'bKash (Personal / Merchant)',
    type: 'MFS',
    enabled: true,
    minAmount: 100,
    maxAmount: 100000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual', 'preorder'],
    sortOrder: 2,
    accountNumber: '01956591199',
    accountType: 'Personal',
    instructions: 'Send Money to 01956591199 (Personal), use Order ID as reference and enter TrxID.',
    trxIdRequired: true,
    referenceRequired: false,
  },
  {
    id: 'nagad',
    name: 'Nagad',
    displayName: 'Nagad (Personal / Merchant)',
    type: 'MFS',
    enabled: true,
    minAmount: 100,
    maxAmount: 100000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual', 'preorder'],
    sortOrder: 3,
    accountNumber: '01956591199',
    accountType: 'Personal',
    instructions: 'Send Money to 01956591199 via Nagad and submit TrxID.',
    trxIdRequired: true,
    referenceRequired: false,
  },
  {
    id: 'rocket',
    name: 'Rocket',
    displayName: 'Rocket DBBL',
    type: 'MFS',
    enabled: true,
    minAmount: 100,
    maxAmount: 100000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual', 'preorder'],
    sortOrder: 4,
    accountNumber: '01956-5911994',
    accountType: 'Personal',
    verificationNote: '01956-5911994 (নাম্বারটি যাচাই করে নিতে হবে)',
    instructions: 'Send Money to 01956-5911994 (নাম্বারটি যাচাই করে নিতে হবে) and submit TrxID.',
    trxIdRequired: true,
    referenceRequired: false,
  },
  {
    id: 'bank_transfer',
    name: 'Bank Transfer',
    displayName: 'Bank Transfer / EFTN / NPSB',
    type: 'Bank',
    enabled: false,
    minAmount: 500,
    maxAmount: 500000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual', 'preorder'],
    sortOrder: 5,
    bankName: 'BRAC Bank / Dutch-Bangla Bank',
    accountName: "ALVINA Women's Collection",
    accountNumber: 'To be configured',
    branch: 'Mohammadpur Branch, Dhaka',
    routingNumber: '060260000',
    instructions: 'Deposit/Transfer via BEFTN/NPSB and upload deposit slip or reference no.',
    trxIdRequired: false,
    referenceRequired: true,
  },
  {
    id: 'card',
    name: 'Card Payment',
    displayName: 'Visa / Mastercard / Amex',
    type: 'Card',
    enabled: false,
    minAmount: 100,
    maxAmount: 500000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'manual', 'preorder'],
    sortOrder: 6,
    instructions: 'Supports Visa, Mastercard, and UnionPay via connected payment gateway.',
    trxIdRequired: false,
    referenceRequired: false,
  },
  {
    id: 'online_gateway',
    name: 'Online Payment Gateway',
    displayName: 'SSLCommerz / aamarPay',
    type: 'Gateway',
    enabled: false,
    minAmount: 100,
    maxAmount: 500000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['website', 'preorder'],
    sortOrder: 7,
    instructions: 'API secrets & gateway credentials are managed safely inside API & Integrations -> Connections.',
    trxIdRequired: false,
    referenceRequired: false,
  },
  {
    id: 'manual_pos',
    name: 'Other / Manual Showroom Payment',
    displayName: 'Manual / Showroom Counter Payment',
    type: 'Manual',
    enabled: true,
    minAmount: 0,
    maxAmount: 200000,
    sections: ['dress', 'skincare', 'beauty_parlour'],
    orderTypes: ['manual', 'preorder'],
    sortOrder: 8,
    instructions: 'Used by POS cashiers or manual order desk with manager approval.',
    trxIdRequired: false,
    referenceRequired: true,
  },
];

const DEFAULT_REFUND_REASONS = [
  'Damaged Product',
  'Wrong Product',
  'Size Issue',
  'Quality Issue',
  'Cancelled Order',
  'Duplicate Payment',
  'Other',
];

export const PaymentTaxSettingsView: React.FC<PaymentTaxSettingsViewProps> = ({
  config,
  paymentConfig,
  onSaveConfig,
  onSavePaymentConfig,
  onNotify,
  onNavigate,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<PaymentTab>('methods');
  const [rules, setRules] = useState<NonNullable<SystemConfig['paymentRules']>>(() => ({
    ...(config.paymentRules || {}),
    methods: config.paymentRules?.methods?.length ? config.paymentRules.methods : DEFAULT_METHODS,
    refundReasons: config.paymentRules?.refundReasons?.length ? config.paymentRules.refundReasons : DEFAULT_REFUND_REASONS,
    taxRulesList: config.paymentRules?.taxRulesList?.length
      ? config.paymentRules.taxRulesList
      : [
          { id: 'tax-std', name: 'Standard Boutique VAT', rate: config.taxRate ?? 0, section: 'All Sections', active: false },
          { id: 'tax-parlour', name: 'Beauty Parlour Service VAT', rate: 0, section: 'Beauty Parlour', active: false },
        ],
  }));
  const [taxRate, setTaxRate] = useState<number>(config.taxRate ?? 0);
  const [currencyCode, setCurrencyCode] = useState<string>(config.generalSettings?.defaultCurrency || 'BDT');
  const [currencySymbol, setCurrencySymbol] = useState<string>(config.currencySymbol || '৳');
  const [currencyPos, setCurrencyPos] = useState<'before' | 'after'>(config.generalSettings?.currencyPosition || 'before');
  const [decimalPlaces, setDecimalPlaces] = useState<0 | 2>(config.generalSettings?.decimalPlaces ?? 0);
  const [numberFormat, setNumberFormat] = useState<'intl' | 'south_asian'>(config.generalSettings?.numberFormat || 'south_asian');
  const [newReason, setNewReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setRules({
      ...(config.paymentRules || {}),
      methods: config.paymentRules?.methods?.length ? config.paymentRules.methods : DEFAULT_METHODS,
      refundReasons: config.paymentRules?.refundReasons?.length ? config.paymentRules.refundReasons : DEFAULT_REFUND_REASONS,
      taxRulesList: config.paymentRules?.taxRulesList?.length
        ? config.paymentRules.taxRulesList
        : [
            { id: 'tax-std', name: 'Standard Boutique VAT', rate: config.taxRate ?? 0, section: 'All Sections', active: false },
            { id: 'tax-parlour', name: 'Beauty Parlour Service VAT', rate: 0, section: 'Beauty Parlour', active: false },
          ],
    });
    setTaxRate(config.taxRate ?? 0);
    setCurrencySymbol(config.currencySymbol || '৳');
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof rules>(key: K, val: (typeof rules)[K]) => {
    setRules((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const methodsList = [...(rules.methods || DEFAULT_METHODS)].sort((a, b) => a.sortOrder - b.sortOrder);

  const updateMethod = (id: string, patch: Partial<MethodItem>) => {
    setField(
      'methods',
      methodsList.map((m) => (m.id === id ? { ...m, ...patch } : m))
    );
  };

  const moveMethodOrder = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= methodsList.length) return;
    const copy = [...methodsList];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    setField(
      'methods',
      copy.map((m, i) => ({ ...m, sortOrder: i + 1 }))
    );
  };

  const handleSave = async (summary?: string) => {
    setSaving(true);
    try {
      const codM = methodsList.find((m) => m.id === 'cod');
      const bkashM = methodsList.find((m) => m.id === 'bkash');
      const nagadM = methodsList.find((m) => m.id === 'nagad');
      const rocketM = methodsList.find((m) => m.id === 'rocket');

      const patch: Partial<SystemConfig> = {
        taxRate,
        currencySymbol,
        generalSettings: {
          ...(config.generalSettings || {}),
          defaultCurrency: currencyCode,
          currencySymbol,
          currencyPosition: currencyPos,
          decimalPlaces,
          numberFormat,
        },
        paymentRules: {
          ...rules,
          methods: methodsList,
          methodOrder: methodsList.map((m) => m.id),
        },
      };

      const res = await settingsApiService.saveSettingsSection(
        patch,
        'payments',
        'settings.payments.manage',
        summary || 'Updated Payment & Tax Settings'
      );
      onSaveConfig(res.config, summary || 'Updated Payment & Tax Settings');

      if (onSavePaymentConfig && paymentConfig) {
        onSavePaymentConfig({
          ...paymentConfig,
          codEnabled: codM ? codM.enabled : paymentConfig.codEnabled,
          bkashEnabled: bkashM ? bkashM.enabled : paymentConfig.bkashEnabled,
          bkashNumber: bkashM?.accountNumber || paymentConfig.bkashNumber,
          nagadEnabled: nagadM ? nagadM.enabled : paymentConfig.nagadEnabled,
          nagadNumber: nagadM?.accountNumber || paymentConfig.nagadNumber,
          rocketEnabled: rocketM ? rocketM.enabled : paymentConfig.rocketEnabled,
          rocketNumber: rocketM?.accountNumber || paymentConfig.rocketNumber,
        });
      }

      setDirty(false);
      onNotify?.('success', isBn ? 'পেমেন্ট ও ট্যাক্স সেটিংস সংরক্ষিত হয়েছে' : 'Payment & Tax settings saved');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save payment settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'পেমেন্ট ও ট্যাক্স সেটিংস' : 'Payment & Tax Settings'}
      subtitle={
        isBn
          ? 'পেমেন্ট মেথড, নির্দেশনা, TrxID যাচাই, অ্যাডভান্স পেমেন্ট, রিফান্ড ও ট্যাক্স নিয়ম (গেটওয়ে API সিক্রেট এখানে রাখা হয় না)'
          : 'Configure checkout methods, instructions, verification, advance payment, refund policy, and tax rules'
      }
      icon={<CreditCard className="w-5 h-5 text-[#831843]" />}
      lang={lang}
      tabs={TABS.map((t) => ({ id: t.id, label: t.label }))}
      activeTab={tab}
      onTabChange={(id) => setTab(id as PaymentTab)}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      onCancel={() => {
        setRules({ ...(config.paymentRules || {}), methods: config.paymentRules?.methods || DEFAULT_METHODS });
        setDirty(false);
      }}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="payments"
      headerActions={
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('integration_connections')}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#831843]" />
            <span>Gateway APIs</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('financial_dashboard')}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Landmark className="w-3.5 h-3.5 text-emerald-500" />
            <span>Finance Module</span>
          </button>
        </div>
      }
    >
      {/* Boundary Disclaimer Banner */}
      <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[var(--admin-text)]">
          <b>Module Boundary:</b> Gateway API keys & webhooks live in <b>API &amp; Integrations -&gt; Connections</b>. Transaction &amp; accounting ledgers live in <b>Payments &amp; Finance</b>.
        </span>
      </div>

      {/* TAB 1: METHODS */}
      {tab === 'methods' && (
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {methodsList.map((m, idx) => (
              <div
                key={m.id}
                className={`p-4 rounded-2xl border space-y-3 ${
                  m.enabled
                    ? 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] opacity-75'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[10px] font-bold">
                        #{idx + 1} · {m.type}
                      </span>
                      <span className="font-bold text-sm text-[var(--admin-text)]">{m.name}</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      Display: {m.displayName}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveMethodOrder(idx, -1)}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === methodsList.length - 1}
                      onClick={() => moveMethodOrder(idx, 1)}
                      className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer ml-1">
                      <input
                        type="checkbox"
                        checked={m.enabled}
                        onChange={(e) => updateMethod(m.id, { enabled: e.target.checked })}
                        className="accent-[#831843]"
                      />
                      <span className="font-bold">{m.enabled ? 'On' : 'Off'}</span>
                    </label>
                  </div>
                </div>

                {m.id === 'rocket' && (
                  <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-300 text-[11px] flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>01956-5911994 (নাম্বারটি যাচাই করে নিতে হবে)</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Display Name</label>
                    <input
                      value={m.displayName}
                      onChange={(e) => updateMethod(m.id, { displayName: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                    />
                  </div>
                  {(m.type === 'MFS' || m.type === 'Bank') && (
                    <div>
                      <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Account Number</label>
                      <input
                        value={m.accountNumber || ''}
                        onChange={(e) => updateMethod(m.id, { accountNumber: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
                      />
                    </div>
                  )}
                  <div>
                    <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Order (৳)</label>
                    <input
                      type="number"
                      value={m.minAmount}
                      onChange={(e) => updateMethod(m.id, { minAmount: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Max Order (৳)</label>
                    <input
                      type="number"
                      value={m.maxAmount}
                      onChange={(e) => updateMethod(m.id, { maxAmount: Number(e.target.value) })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                    />
                  </div>
                </div>

                {m.id === 'bank_transfer' && (
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      value={m.bankName || ''}
                      onChange={(e) => updateMethod(m.id, { bankName: e.target.value })}
                      placeholder="Bank Name"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                    />
                    <input
                      value={m.routingNumber || ''}
                      onChange={(e) => updateMethod(m.id, { routingNumber: e.target.value })}
                      placeholder="Routing No"
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                    />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)] text-[11px]">
                  <div className="flex flex-wrap gap-2">
                    {(['dress', 'skincare', 'beauty_parlour'] as const).map((sec) => {
                      const active = m.sections.includes(sec);
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            updateMethod(m.id, {
                              sections: active ? m.sections.filter((s) => s !== sec) : [...m.sections, sec],
                            })
                          }
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            active
                              ? 'bg-[#831843] text-white keep-white'
                              : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                          }`}
                        >
                          {sec === 'beauty_parlour' ? 'Beauty' : sec === 'dress' ? 'Dress' : 'Skincare'}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(m.trxIdRequired)}
                        onChange={(e) => updateMethod(m.id, { trxIdRequired: e.target.checked })}
                        className="accent-[#831843]"
                      />
                      <span>TrxID</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(m.referenceRequired)}
                        onChange={(e) => updateMethod(m.id, { referenceRequired: e.target.checked })}
                        className="accent-[#831843]"
                      />
                      <span>Ref</span>
                    </label>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: INSTRUCTIONS */}
      {tab === 'instructions' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#831843]" />
              <span>Checkout MFS &amp; Bank Payment Instructions</span>
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {methodsList
                .filter((m) => m.id !== 'cod')
                .map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--admin-text)]">{m.name}</span>
                      <span className="font-mono text-[11px] text-[var(--admin-text-muted)]">{m.accountNumber || m.type}</span>
                    </div>
                    {m.id === 'rocket' && (
                      <div className="text-[11px] font-semibold text-amber-500">
                        Verification Notice: 01956-5911994 (নাম্বারটি যাচাই করে নিতে হবে)
                      </div>
                    )}
                    <textarea
                      rows={2}
                      value={m.instructions || ''}
                      onChange={(e) => updateMethod(m.id, { instructions: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] outline-none"
                    />
                  </div>
                ))}
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Global Checkout Payment Instructions</label>
              <textarea
                rows={3}
                value={rules.paymentInstructions || ''}
                onChange={(e) => setField('paymentInstructions', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Bank Transfer Instructions</label>
              <textarea
                rows={2}
                value={rules.bankTransferInstructions || ''}
                onChange={(e) => setField('bankTransferInstructions', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: VERIFICATION */}
      {tab === 'verification' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#831843]" />
            <span>Payment Verification &amp; Pending Timeout Rules</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Require TrxID Verification</span>
              <input
                type="checkbox"
                checked={rules.requireTrxIdVerification ?? true}
                onChange={(e) => setField('requireTrxIdVerification', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Require Payment Screenshot</span>
              <input
                type="checkbox"
                checked={rules.requirePaymentScreenshot ?? false}
                onChange={(e) => setField('requirePaymentScreenshot', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Auto Verification (Gateway Webhook)</span>
              <input
                type="checkbox"
                checked={rules.autoVerificationIfSupported ?? true}
                onChange={(e) => setField('autoVerificationIfSupported', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Verification Staff Role</label>
              <select
                value={rules.verificationStaffRole || 'Accountant'}
                onChange={(e) => setField('verificationStaffRole', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="Accountant">Accountant</option>
                <option value="Accounts Manager">Accounts Manager</option>
                <option value="Order Manager">Order Manager</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Pending Alert (Minutes)</label>
              <input
                type="number"
                value={rules.pendingPaymentAlertMinutes ?? 30}
                onChange={(e) => setField('pendingPaymentAlertMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Payment Timeout (Minutes)</label>
              <input
                type="number"
                value={rules.paymentTimeoutMinutes ?? 60}
                onChange={(e) => setField('paymentTimeoutMinutes', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ADVANCE */}
      {tab === 'advance' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Banknote className="w-4 h-4 text-[#831843]" />
            <span>Advance Payment Rules (Risk, Outside Dhaka &amp; Pre-Orders)</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Advance Payment Enabled</span>
              <input
                type="checkbox"
                checked={rules.advancePaymentEnabled ?? false}
                onChange={(e) => setField('advancePaymentEnabled', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Require for Risky Orders</span>
              <input
                type="checkbox"
                checked={rules.advanceForRiskyOrders ?? true}
                onChange={(e) => setField('advanceForRiskyOrders', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Require for Outside Dhaka</span>
              <input
                type="checkbox"
                checked={rules.advanceForOutsideDhaka ?? false}
                onChange={(e) => setField('advanceForOutsideDhaka', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Require for Special / Bridal</span>
              <input
                type="checkbox"
                checked={rules.advanceForSpecialProducts ?? true}
                onChange={(e) => setField('advanceForSpecialProducts', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Delivery Charge Advance</span>
              <input
                type="checkbox"
                checked={rules.advanceDeliveryRequired ?? false}
                onChange={(e) => setField('advanceDeliveryRequired', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Advance Mode</label>
              <select
                value={rules.advanceMode || 'percentage'}
                onChange={(e) => setField('advanceMode', e.target.value as 'fixed' | 'percentage')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (৳)</option>
              </select>
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Advance Percent (%)</label>
              <input
                type="number"
                value={rules.advancePercent ?? 20}
                onChange={(e) => setField('advancePercent', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Fixed Advance Amount (৳)</label>
              <input
                type="number"
                value={rules.advanceAmount ?? 200}
                onChange={(e) => setField('advanceAmount', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Prepaid Mandatory Above (৳)</label>
              <input
                type="number"
                value={rules.prepaidRequiredAbove ?? 15000}
                onChange={(e) => setField('prepaidRequiredAbove', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-[var(--admin-text-muted)] mb-1">Advance Refund &amp; Cancellation Policy Note</label>
            <textarea
              rows={2}
              value={rules.advanceRefundRules || ''}
              onChange={(e) => setField('advanceRefundRules', e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
            />
          </div>
        </div>
      )}

      {/* TAB 5: REFUNDS */}
      {tab === 'refunds' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-[#831843]" />
            <span>Refund Eligibility, Approval &amp; Reason Rules</span>
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Eligibility Window (Days)</label>
              <input
                type="number"
                value={rules.refundEligibilityDays ?? 7}
                onChange={(e) => setField('refundEligibilityDays', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Processing Timeline (Days)</label>
              <input
                type="number"
                value={rules.refundProcessingDays ?? 3}
                onChange={(e) => setField('refundProcessingDays', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Default Refund Channel</label>
              <select
                value={rules.refundMethodDefault || 'bkash'}
                onChange={(e) => setField('refundMethodDefault', e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              >
                <option value="original">Original Method</option>
                <option value="bkash">bKash</option>
                <option value="nagad">Nagad</option>
                <option value="bank">Bank Transfer</option>
                <option value="store_credit">Store Credit</option>
              </select>
            </div>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Admin Approval Required</span>
              <input
                type="checkbox"
                checked={rules.refundApprovalRequired ?? true}
                onChange={(e) => setField('refundApprovalRequired', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Allow Full Refund</span>
              <input
                type="checkbox"
                checked={rules.allowFullRefund ?? true}
                onChange={(e) => setField('allowFullRefund', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Allow Partial Refund</span>
              <input
                type="checkbox"
                checked={rules.allowPartialRefund ?? true}
                onChange={(e) => setField('allowPartialRefund', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
          </div>
          <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
            <div className="font-semibold text-[var(--admin-text)]">Allowed Refund Reasons</div>
            <div className="flex flex-wrap gap-2">
              {(rules.refundReasons || DEFAULT_REFUND_REASONS).map((r) => (
                <span key={r} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  <span>{r}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        'refundReasons',
                        (rules.refundReasons || DEFAULT_REFUND_REASONS).filter((x) => x !== r)
                      )
                    }
                    className="text-rose-500 font-bold cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="Add new refund reason..."
                className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none flex-1"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newReason.trim()) return;
                  setField('refundReasons', [...(rules.refundReasons || DEFAULT_REFUND_REASONS), newReason.trim()]);
                  setNewReason('');
                }}
                className="px-3.5 py-1.5 rounded-xl bg-[#831843] text-white keep-white font-bold cursor-pointer"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: RULES */}
      {tab === 'rules' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <h3 className="text-sm font-bold text-[var(--admin-text)]">Failed Payments, Retries &amp; Combo Policies</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">COD Min Order (৳)</label>
              <input
                type="number"
                value={rules.codMinOrder ?? 0}
                onChange={(e) => setField('codMinOrder', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">COD Max Order (৳)</label>
              <input
                type="number"
                value={rules.codMaxOrder ?? 50000}
                onChange={(e) => setField('codMaxOrder', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text-muted)] mb-1">Gateway Payment Retry Limit</label>
              <input
                type="number"
                value={rules.paymentRetryLimit ?? 3}
                onChange={(e) => setField('paymentRetryLimit', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
              />
            </div>
            <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
              <span className="font-semibold">Allow COD + Advance Split</span>
              <input
                type="checkbox"
                checked={rules.codPlusAdvanceCombo ?? true}
                onChange={(e) => setField('codPlusAdvanceCombo', e.target.checked)}
                className="accent-[#831843]"
              />
            </label>
            <div className="md:col-span-2">
              <label className="block text-[var(--admin-text-muted)] mb-1">Failed Payment Handling</label>
              <input
                value={rules.failedPaymentHandling || 'Notify customer with retry link & hold inventory for 30 minutes'}
                onChange={(e) => setField('failedPaymentHandling', e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: TAX & CURRENCY */}
      {tab === 'tax_currency' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#831843]" />
              <span>VAT &amp; Tax Calculation Rules</span>
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-semibold">Tax / VAT Enabled</span>
                <input
                  type="checkbox"
                  checked={rules.taxEnabled ?? false}
                  onChange={(e) => setField('taxEnabled', e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
              <label className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between cursor-pointer">
                <span className="font-semibold">Apply VAT to Shipping</span>
                <input
                  type="checkbox"
                  checked={rules.taxAppliesToShipping ?? false}
                  onChange={(e) => setField('taxAppliesToShipping', e.target.checked)}
                  className="accent-[#831843]"
                />
              </label>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Default Tax / VAT Rate (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => {
                    setTaxRate(Number(e.target.value));
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Tax Mode</label>
                <select
                  value={rules.taxType || 'exclusive'}
                  onChange={(e) => setField('taxType', e.target.value as 'inclusive' | 'exclusive')}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="exclusive">Tax Exclusive</option>
                  <option value="inclusive">Tax Inclusive</option>
                </select>
              </div>
            </div>
            <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
              {(rules.taxRulesList || []).map((tr) => (
                <div key={tr.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div>
                    <div className="font-bold">{tr.name}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{tr.section} · {tr.rate}%</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={tr.active}
                    onChange={(e) =>
                      setField(
                        'taxRulesList',
                        (rules.taxRulesList || []).map((x) => (x.id === tr.id ? { ...x, active: e.target.checked } : x))
                      )
                    }
                    className="accent-[#831843]"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Currency &amp; Formatting</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Currency Code</label>
                <select
                  value={currencyCode}
                  onChange={(e) => {
                    setCurrencyCode(e.target.value);
                    if (e.target.value === 'BDT') setCurrencySymbol('৳');
                    if (e.target.value === 'USD') setCurrencySymbol('$');
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="BDT">BDT (Bangladeshi Taka)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Symbol</label>
                <input
                  value={currencySymbol}
                  onChange={(e) => {
                    setCurrencySymbol(e.target.value);
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono outline-none"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Position</label>
                <select
                  value={currencyPos}
                  onChange={(e) => {
                    setCurrencyPos(e.target.value as 'before' | 'after');
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="before">Before ({currencySymbol}1,850)</option>
                  <option value="after">After (1,850{currencySymbol})</option>
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Decimal Places</label>
                <select
                  value={decimalPlaces}
                  onChange={(e) => {
                    setDecimalPlaces(Number(e.target.value) as 0 | 2);
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value={0}>0 (৳1,850)</option>
                  <option value={2}>2 (৳1,850.00)</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Number Format</label>
                <select
                  value={numberFormat}
                  onChange={(e) => {
                    setNumberFormat(e.target.value as 'intl' | 'south_asian');
                    setDirty(true);
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] outline-none"
                >
                  <option value="south_asian">South Asian (1,25,000)</option>
                  <option value="intl">International (125,000)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
