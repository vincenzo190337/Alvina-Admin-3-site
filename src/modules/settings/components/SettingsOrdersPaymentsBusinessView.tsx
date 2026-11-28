import React, { useEffect, useState } from 'react';
import {
  SystemConfig,
  IdSeriesConfig,
  ExchangePolicyConfig,
  WebsitePaymentConfig,
  Store,
  ApprovalRequest,
  AuditLogEntry,
  ApiWebhook,
  DocumentFile,
  Language,
} from '../../../types';
import { INITIAL_CONFIG } from '../../../data/initialData';
import { permissionService } from '../../../services/permissions/permissionsService';
import { SecuritySystemView } from '../../../views/SecuritySystemView';
import { SettingsPanelShell } from './SettingsPanelShell';
import {
  ShoppingCart,
  CreditCard,
  Building2,
  Plus,
  Trash2,
  Star,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Sliders,
  ShieldCheck,
  Receipt,
} from 'lucide-react';

interface OrderSettingsViewProps {
  config: SystemConfig;
  customOrderSources?: string[];
  userRole?: string;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSaveExchangePolicy?: (policy: ExchangePolicyConfig) => Promise<{ ok: boolean; error?: string }>;
  onAddOrderSource?: (src: string) => void;
  onRemoveOrderSource?: (src: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DEFAULT_ORDER_RULES: NonNullable<SystemConfig['orderSettings']> = {
  orderNumberFormat: '{PREFIX}-{YEAR}-{NUM}',
  autoConfirmPaidOrders: true,
  autoConfirmVerifiedCod: false,
  allowCancelBeforeShip: true,
  allowEditBeforeShip: true,
  stockReservationEnabled: true,
  stockReservationMinutes: 30,
  preorderEnabled: true,
  preorderDepositPercent: 30,
  enableCustomerNotes: true,
  enableInternalNotes: true,
  requireCancelReason: true,
};

export const OrderSettingsView: React.FC<OrderSettingsViewProps> = ({
  config,
  customOrderSources = [],
  userRole = 'Admin',
  lang,
  onSaveConfig,
  onSaveExchangePolicy,
  onAddOrderSource,
  onRemoveOrderSource,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'workflow' | 'rules' | 'exchange' | 'sources'>('workflow');
  const canManagePolicy = permissionService.hasExchangePermission(userRole, 'exchange.manage_policy');
  const [orderPrefix, setOrderPrefix] = useState(config.orderPrefix || 'ALV');
  const [retentionDays, setRetentionDays] = useState<30 | 90>(config.ordersRetentionDays === 90 ? 90 : 30);
  const [whatsapp, setWhatsapp] = useState(config.whatsapp || '01956591199');
  const [idSeriesDraft, setIdSeriesDraft] = useState<IdSeriesConfig>(
    () =>
      config.idSeries ||
      INITIAL_CONFIG.idSeries || {
        websiteOrder: { prefix: 'WEB-', nextNumber: 1001, padLength: 5 },
        manualOrder: { prefix: 'MAN-', nextNumber: 1001, padLength: 5 },
        productCode: { prefix: 'ALV-', nextNumber: 1001, padLength: 4 },
        inboxId: { prefix: 'INB-', nextNumber: 1001, padLength: 5 },
      }
  );
  const [orderRules, setOrderRules] = useState<NonNullable<SystemConfig['orderSettings']>>(() => ({
    ...DEFAULT_ORDER_RULES,
    ...(config.orderSettings || {}),
  }));
  const [policyDraft, setPolicyDraft] = useState<ExchangePolicyConfig>(
    () => config.exchangePolicy || INITIAL_CONFIG.exchangePolicy!
  );
  const [policySaving, setPolicySaving] = useState(false);
  const [newSource, setNewSource] = useState('');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setOrderPrefix(config.orderPrefix || 'ALV');
    setRetentionDays(config.ordersRetentionDays === 90 ? 90 : 30);
    setWhatsapp(config.whatsapp || '01956591199');
    if (config.idSeries) setIdSeriesDraft(config.idSeries);
    setOrderRules({ ...DEFAULT_ORDER_RULES, ...(config.orderSettings || {}) });
    if (config.exchangePolicy) setPolicyDraft(config.exchangePolicy);
    setDirty(false);
  }, [config]);

  const handleSave = () => {
    onSaveConfig(
      {
        ...config,
        orderPrefix: orderPrefix.trim() || 'ALV',
        ordersRetentionDays: retentionDays,
        whatsapp: whatsapp.trim() || '01956591199',
        idSeries: idSeriesDraft,
        orderSettings: orderRules,
      },
      'Updated Order Configuration Settings'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setOrderPrefix(config.orderPrefix || 'ALV');
    setRetentionDays(config.ordersRetentionDays === 90 ? 90 : 30);
    setWhatsapp(config.whatsapp || '01956591199');
    if (config.idSeries) setIdSeriesDraft(config.idSeries);
    setOrderRules({ ...DEFAULT_ORDER_RULES, ...(config.orderSettings || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setOrderPrefix('ALV');
    setRetentionDays(30);
    setOrderRules(DEFAULT_ORDER_RULES);
    onSaveConfig(
      {
        ...config,
        orderPrefix: 'ALV',
        ordersRetentionDays: 30,
        orderSettings: DEFAULT_ORDER_RULES,
      },
      'Reset Order Configuration to defaults'
    );
    setDirty(false);
  };

  const handleSavePolicySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManagePolicy) {
      onNotify?.('error', isBn ? 'এক্সচেঞ্জ পলিসি পরিবর্তনের অনুমতি নেই।' : 'Permission denied: exchange.manage_policy required');
      return;
    }
    setPolicySaving(true);
    if (onSaveExchangePolicy) {
      const res = await onSaveExchangePolicy(policyDraft);
      if (!res.ok) onNotify?.('error', res.error || 'Failed to update exchange policy');
    } else {
      onSaveConfig({ ...config, exchangePolicy: policyDraft }, 'Updated Exchange Policy');
    }
    setPolicySaving(false);
  };

  const seriesMeta: { key: keyof IdSeriesConfig; label: string }[] = [
    { key: 'websiteOrder', label: isBn ? 'ওয়েবসাইট অর্ডার সিরিজ' : 'Website Order ID Series' },
    { key: 'manualOrder', label: isBn ? 'ম্যানুয়াল অর্ডার সিরিজ' : 'Manual Order ID Series' },
    { key: 'productCode', label: isBn ? 'প্রোডাক্ট SKU সিরিজ' : 'Product Code / SKU Series' },
    { key: 'inboxId', label: isBn ? 'ইনবক্স / সাপোর্ট আইডি' : 'Inbox / Message ID Series' },
  ];

  const policyAudits = config.exchangePolicyAudits || [];

  return (
    <SettingsPanelShell
      title={isBn ? 'অর্ডার কনফিগারেশন ও ওয়ার্কফ্লো' : 'Order Configuration & Workflow Rules'}
      subtitle={
        isBn
          ? 'অর্ডার নাম্বারিং, সিকুয়েন্সিয়াল আইডি সিরিজ, অটো-কনফার্ম, স্টক রিজার্ভেশন, প্রি-অর্ডার ও এক্সচেঞ্জ পলিসি নিয়ন্ত্রণ করুন'
          : 'Configure order numbering, sequential ID series, auto-confirmation, cancellation, stock reservation, preorder & exchange limits'
      }
      icon={<ShoppingCart className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'workflow', label: isBn ? 'নাম্বারিং ও ওয়ার্কফ্লো' : 'Numbering & Workflow' },
        { id: 'rules', label: isBn ? 'কনফার্ম, বাতিল ও স্টক' : 'Rules & Preorder', icon: <Sliders className="w-3.5 h-3.5" /> },
        { id: 'exchange', label: isBn ? 'এক্সচেঞ্জ পলিসি' : 'Exchange Policy', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
        { id: 'sources', label: isBn ? 'অর্ডার সোর্স ও নোট' : 'Sources & Notes' },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="orders"
    >
      {activeTab === 'workflow' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অর্ডার প্রিফিক্স' : 'Order ID Prefix'}
              </label>
              <input
                value={orderPrefix}
                onChange={(e) => {
                  setOrderPrefix(e.target.value.toUpperCase());
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অর্ডার নাম্বার ফরম্যাট' : 'Order Number Format'}
              </label>
              <input
                value={orderRules.orderNumberFormat || ''}
                onChange={(e) => {
                  setOrderRules({ ...orderRules, orderNumberFormat: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ডিলিটেড ট্র্যাশ রিটেনশন' : 'Deleted Orders Retention'}
              </label>
              <select
                value={retentionDays}
                onChange={(e) => {
                  setRetentionDays(Number(e.target.value) === 90 ? 90 : 30);
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              >
                <option value={30}>{isBn ? '৩০ দিন (অটো পার্জ)' : '30 Days (Auto Purge)'}</option>
                <option value={90}>{isBn ? '৯০ দিন (দীর্ঘমেয়াদী)' : '90 Days (Extended)'}</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'WhatsApp অ্যালার্ট নম্বর' : 'Official WhatsApp Alert'}
              </label>
              <input
                value={whatsapp}
                onChange={(e) => {
                  setWhatsapp(e.target.value);
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <h4 className="font-bold text-[var(--admin-text)] uppercase tracking-wider text-[11px]">
              {isBn ? 'সিকুয়েন্সিয়াল আইডি ও SKU ফরম্যাট' : 'Sequential Auto ID & SKU Starting Numbers'}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {seriesMeta.map((item) => {
                const entry = idSeriesDraft[item.key];
                const preview = `${entry.prefix}${String(entry.nextNumber).padStart(entry.padLength || 4, '0')}`;
                return (
                  <div key={item.key} className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[var(--admin-text)]">{item.label}</span>
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-soft-bg)] text-[#2563EB] font-mono text-[10px]">
                        {preview}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-[var(--admin-text-muted)] mb-0.5">
                          {isBn ? 'প্রিফিক্স' : 'Prefix'}
                        </label>
                        <input
                          value={entry.prefix}
                          onChange={(e) => {
                            setIdSeriesDraft({
                              ...idSeriesDraft,
                              [item.key]: { ...entry, prefix: e.target.value.toUpperCase() },
                            });
                            setDirty(true);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--admin-text-muted)] mb-0.5">
                          {isBn ? 'পরবর্তী নম্বর' : 'Starting / Next #'}
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={entry.nextNumber}
                          onChange={(e) => {
                            setIdSeriesDraft({
                              ...idSeriesDraft,
                              [item.key]: { ...entry, nextNumber: Math.max(1, Number(e.target.value)) },
                            });
                            setDirty(true);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-[var(--admin-text-muted)] mb-0.5">
                          {isBn ? 'ডিজিট' : 'Digits'}
                        </label>
                        <input
                          type="number"
                          min={2}
                          max={8}
                          value={entry.padLength}
                          onChange={(e) => {
                            setIdSeriesDraft({
                              ...idSeriesDraft,
                              [item.key]: { ...entry, padLength: Math.max(2, Math.min(8, Number(e.target.value))) },
                            });
                            setDirty(true);
                          }}
                          className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'স্ট্যান্ডার্ড অর্ডার ওয়ার্কফ্লো স্টেজ (সংরক্ষিত)' : 'Order Status Workflow Stages'}
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              {['Pending', 'RTS (Ready to Ship)', 'Shipped', 'Delivered', 'Pending Return', 'Returned', 'Partial', 'Cancelled'].map(
                (st) => (
                  <span
                    key={st}
                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)]"
                  >
                    {st}
                  </span>
                )
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                { key: 'autoConfirmPaidOrders', label: isBn ? 'অনলাইন পেইড অর্ডার অটো-কনফার্ম' : 'Auto-Confirm Paid Online Orders' },
                { key: 'autoConfirmVerifiedCod', label: isBn ? 'ভেরিফায়েড COD অর্ডার অটো-কনফার্ম' : 'Auto-Confirm Verified COD Orders' },
                { key: 'allowCancelBeforeShip', label: isBn ? 'শিপমেন্টের আগে অর্ডার বাতিলের অনুমতি' : 'Allow Cancellation Before Shipped' },
                { key: 'allowEditBeforeShip', label: isBn ? 'শিপমেন্টের আগে অর্ডার এডিটের অনুমতি' : 'Allow Order Editing Before Shipped' },
                { key: 'requireCancelReason', label: isBn ? 'বাতিলের কারণ বাধ্যতামূলক' : 'Require Cancellation Reason' },
                { key: 'stockReservationEnabled', label: isBn ? 'পেন্ডিং অর্ডারে স্টক রিজার্ভেশন' : 'Reserve Stock on Pending Orders' },
                { key: 'preorderEnabled', label: isBn ? 'প্রি-অর্ডার সিস্টেম চালু' : 'Enable Preorder Workflow' },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <span className="font-semibold text-[var(--admin-text)]">{item.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(orderRules[item.key])}
                  onChange={(e) => {
                    setOrderRules({ ...orderRules, [item.key]: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-[var(--admin-border)]">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'স্টক রিজার্ভেশন সময়সীমা (মিনিট)' : 'Stock Reservation Timeout (Minutes)'}
              </label>
              <input
                type="number"
                min={5}
                max={1440}
                value={orderRules.stockReservationMinutes ?? 30}
                onChange={(e) => {
                  setOrderRules({ ...orderRules, stockReservationMinutes: Math.max(5, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'প্রি-অর্ডার অগ্রিম ডিপোজিট (%)' : 'Default Preorder Deposit (%)'}
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={orderRules.preorderDepositPercent ?? 30}
                onChange={(e) => {
                  setOrderRules({
                    ...orderRules,
                    preorderDepositPercent: Math.max(0, Math.min(100, Number(e.target.value))),
                  });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'exchange' && (
        <form onSubmit={handleSavePolicySubmit} className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--admin-border)] pb-3">
            <div>
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'টু-ওয়ে এক্সচেঞ্জ পলিসি ও সীমা' : 'Two-Way Exchange Policy & Limit Rules'}
              </h4>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'প্রতি অর্ডার/কাস্টমার সর্বোচ্চ এক্সচেঞ্জ সংখ্যা ও ডেলিভারি লক নিয়ম নির্ধারণ করুন'
                  : 'Controls max exchanges per order & customer, validity window, and quarantine restocking'}
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#2563EB]">
              {canManagePolicy ? 'exchange.manage_policy: Enabled' : 'Read-Only'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-[var(--admin-text)] mb-1">
                {isBn ? 'সর্বোচ্চ এক্সচেঞ্জ / অর্ডার' : 'Max Exchanges / Order'}
              </label>
              <input
                type="number"
                min={1}
                max={10}
                disabled={!canManagePolicy}
                value={policyDraft.maxExchangesPerOrder}
                onChange={(e) => setPolicyDraft({ ...policyDraft, maxExchangesPerOrder: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">
                {isBn ? 'সর্বোচ্চ এক্সচেঞ্জ / কাস্টমার' : 'Max Exchanges / Customer'}
              </label>
              <input
                type="number"
                min={1}
                max={20}
                disabled={!canManagePolicy}
                value={policyDraft.maxExchangesPerCustomer}
                onChange={(e) => setPolicyDraft({ ...policyDraft, maxExchangesPerCustomer: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">
                {isBn ? 'এক্সচেঞ্জ মেয়াদ (দিন)' : 'Exchange Window (Days)'}
              </label>
              <input
                type="number"
                min={1}
                max={60}
                disabled={!canManagePolicy}
                value={policyDraft.validityDays}
                onChange={(e) => setPolicyDraft({ ...policyDraft, validityDays: Math.max(1, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block text-[var(--admin-text)] mb-1">
                {isBn ? 'ডিফল্ট এক্সচেঞ্জ চার্জ (৳)' : 'Default Exchange Fee (৳)'}
              </label>
              <input
                type="number"
                min={0}
                disabled={!canManagePolicy}
                value={policyDraft.defaultDeliveryFee}
                onChange={(e) => setPolicyDraft({ ...policyDraft, defaultDeliveryFee: Math.max(0, Number(e.target.value)) })}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {(
              [
                { key: 'requireDeliveredOrder', label: isBn ? 'ডেলিভারি সম্পন্ন অর্ডার বাধ্যতামূলক' : 'Require Delivered Original Order' },
                { key: 'allowDifferentSizeColor', label: isBn ? 'ভিন্ন সাইজ/কালার অনুমোদিত' : 'Allow Size/Color Exchange' },
                { key: 'requireOriginalPackaging', label: isBn ? 'অরিজিনাল ট্যাগ ও প্যাকেজিং আবশ্যক' : 'Require Original Tag & Packaging' },
                { key: 'allowSameDayExchange', label: isBn ? 'একই দিনে এক্সচেঞ্জ অনুমোদিত' : 'Allow Same-Day Exchange' },
                { key: 'requireInspectionBeforeRestock', label: isBn ? 'রিস্টকের আগে ইনস্পেকশন আবশ্যক' : 'Require Inspection Before Restock' },
                { key: 'autoNotifyCustomer', label: isBn ? 'কাস্টমারকে স্বয়ংক্রিয় নোটিফিকেশন' : 'Auto-Notify Customer' },
              ] as const
            ).map((opt) => (
              <label
                key={opt.key}
                className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
              >
                <input
                  type="checkbox"
                  disabled={!canManagePolicy}
                  checked={Boolean((policyDraft as any)[opt.key])}
                  onChange={(e) => setPolicyDraft({ ...policyDraft, [opt.key]: e.target.checked })}
                  className="accent-[#2563EB]"
                />
                <span className="text-[var(--admin-text)]">{opt.label}</span>
              </label>
            ))}
          </div>

          {canManagePolicy && (
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={policySaving}
                className="px-5 py-2.5 rounded-xl bg-[#2563EB] text-white keep-white font-bold cursor-pointer disabled:opacity-50"
              >
                {policySaving
                  ? isBn
                    ? 'সংরক্ষণ হচ্ছে...'
                    : 'Saving Policy...'
                  : isBn
                  ? 'এক্সচেঞ্জ পলিসি সেভ করুন'
                  : 'Save Exchange Policy'}
              </button>
            </div>
          )}

          {policyAudits.length > 0 && (
            <div className="pt-3 border-t border-[var(--admin-border)] space-y-2">
              <div className="text-[11px] font-bold text-[var(--admin-text-muted)]">
                {isBn ? 'পলিসি পরিবর্তনের ইতিহাস' : 'Policy Audit Log'}
              </div>
              {policyAudits.slice(0, 6).map((a) => (
                <div key={a.id} className="p-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex justify-between text-[11px]">
                  <span className="text-[var(--admin-text)] font-medium">{a.summary}</span>
                  <span className="font-mono text-[var(--admin-text-muted)]">{a.changedBy} · {new Date(a.timestamp).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          )}
        </form>
      )}

      {activeTab === 'sources' && (
        <div className="space-y-4 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'কাস্টমার অর্ডার নোট অনুমোদিত' : 'Enable Customer Order Notes'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(orderRules.enableCustomerNotes)}
                onChange={(e) => {
                  setOrderRules({ ...orderRules, enableCustomerNotes: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
            <label className="flex items-center justify-between p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'স্টাফ ইন্টারনাল নোট অনুমোদিত' : 'Enable Staff Internal Notes'}
              </span>
              <input
                type="checkbox"
                checked={Boolean(orderRules.enableInternalNotes)}
                onChange={(e) => {
                  setOrderRules({ ...orderRules, enableInternalNotes: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
            </label>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'কাস্টম অর্ডার সোর্স তালিকা' : 'Custom Order Sources'}
            </div>
            {onAddOrderSource && (
              <div className="flex gap-2">
                <input
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  placeholder={isBn ? 'নতুন সোর্স (যেমন: Instagram DM)' : 'New order source (e.g. Instagram DM)'}
                  className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSource.trim()) return;
                    onAddOrderSource(newSource.trim());
                    setNewSource('');
                    onNotify?.('success', isBn ? 'অর্ডার সোর্স যুক্ত হয়েছে।' : 'Order source added');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#2563EB] text-white keep-white font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isBn ? 'যোগ' : 'Add'}</span>
                </button>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {customOrderSources.map((src) => (
                <span
                  key={src}
                  className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] inline-flex items-center gap-2"
                >
                  <span>{src}</span>
                  {onRemoveOrderSource && (
                    <button
                      type="button"
                      onClick={() => onRemoveOrderSource(src)}
                      className="text-rose-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};

interface PaymentSettingsViewProps {
  config: SystemConfig;
  paymentConfig?: WebsitePaymentConfig;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSavePaymentConfig?: (next: WebsitePaymentConfig) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  onNavigate: (pageId: string) => void;
}

const DEFAULT_PAYMENT_RULES: NonNullable<SystemConfig['paymentRules']> = {
  cardPaymentEnabled: false,
  onlinePaymentEnabled: false,
  methodOrder: ['Cash on Delivery', 'bKash', 'Nagad', 'Rocket', 'Bank Transfer', 'Card', 'Online'],
  codMinOrder: 0,
  codMaxOrder: 50000,
  prepaidRequiredAbove: 20000,
  paymentInstructions: 'Please complete advance verification via bKash/Nagad merchant or select Cash on Delivery.',
  bankTransferInstructions: 'Upload deposit slip / TrxID so Accounts can verify within 2 hours.',
  requireTrxIdVerification: true,
  paymentTimeoutMinutes: 60,
  allowPartialRefund: true,
  refundProcessingDays: 5,
  taxType: 'inclusive',
  taxAppliesToShipping: false,
};

export const PaymentSettingsView: React.FC<PaymentSettingsViewProps> = ({
  config,
  paymentConfig,
  lang,
  onSaveConfig,
  onSavePaymentConfig,
  onNavigate,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'methods' | 'rules' | 'tax'>('methods');
  const [payCfg, setPayCfg] = useState<WebsitePaymentConfig>(
    () =>
      paymentConfig || {
        codEnabled: true,
        bkashEnabled: true,
        bkashNumber: '01956591199',
        nagadEnabled: true,
        nagadNumber: '01956591199',
        rocketEnabled: false,
        rocketNumber: '',
        bankTransferEnabled: true,
      }
  );
  const [rules, setRules] = useState<NonNullable<SystemConfig['paymentRules']>>(() => ({
    ...DEFAULT_PAYMENT_RULES,
    ...(config.paymentRules || {}),
  }));
  const [taxRate, setTaxRate] = useState<number>(config.taxRate ?? 0);
  const [currencySymbol, setCurrencySymbol] = useState<string>(config.currencySymbol || '৳');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (paymentConfig) setPayCfg(paymentConfig);
    setRules({ ...DEFAULT_PAYMENT_RULES, ...(config.paymentRules || {}) });
    setTaxRate(config.taxRate ?? 0);
    setCurrencySymbol(config.currencySymbol || '৳');
    setDirty(false);
  }, [paymentConfig, config]);

  const moveMethod = (idx: number, dir: -1 | 1) => {
    const arr = [...(rules.methodOrder || DEFAULT_PAYMENT_RULES.methodOrder!)];
    const target = idx + dir;
    if (target < 0 || target >= arr.length) return;
    [arr[idx], arr[target]] = [arr[target], arr[idx]];
    setRules({ ...rules, methodOrder: arr });
    setDirty(true);
  };

  const handleSave = () => {
    onSavePaymentConfig?.(payCfg);
    onSaveConfig(
      {
        ...config,
        taxRate: Math.max(0, taxRate),
        currencySymbol: currencySymbol.trim() || '৳',
        paymentRules: rules,
      },
      'Updated Payment & Tax Configuration'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    if (paymentConfig) setPayCfg(paymentConfig);
    setRules({ ...DEFAULT_PAYMENT_RULES, ...(config.paymentRules || {}) });
    setTaxRate(config.taxRate ?? 0);
    setCurrencySymbol(config.currencySymbol || '৳');
    setDirty(false);
  };

  const handleReset = () => {
    setRules(DEFAULT_PAYMENT_RULES);
    setTaxRate(0);
    onSaveConfig(
      { ...config, taxRate: 0, paymentRules: DEFAULT_PAYMENT_RULES },
      'Reset Payment & Tax Settings to defaults'
    );
    setDirty(false);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'পেমেন্ট ও ট্যাক্স সেটিংস' : 'Payment & Tax Settings'}
      subtitle={
        isBn
          ? 'COD, bKash, Nagad, Rocket, ব্যাংক ট্রান্সফার, কার্ড, প্রিপেইড লিমিট, রিফান্ড ও VAT/Tax নিয়ম সেট করুন'
          : 'Configure enabled payment options, ordering, COD/prepaid rules, verification, refunds & VAT/Tax computation'
      }
      icon={<CreditCard className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'methods', label: isBn ? 'পেমেন্ট মেথড ও অর্ডার' : 'Methods & Ordering' },
        { id: 'rules', label: isBn ? 'নিয়ম ও ভেরিফিকেশন' : 'Rules & Verification' },
        { id: 'tax', label: isBn ? 'রিফান্ড, কারেন্সি ও ট্যাক্স' : 'Refunds, Currency & Tax' },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="payments"
      headerActions={
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onNavigate('integration_connections')}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{isBn ? 'API কী' : 'Gateway APIs'}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('payments_overview')}
            className="px-3 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{isBn ? 'ফিন্যান্স মডিউল' : 'Finance Module'}</span>
          </button>
        </div>
      }
    >
      {activeTab === 'methods' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center justify-between font-bold text-[var(--admin-text)] cursor-pointer">
                <span>Cash on Delivery (COD)</span>
                <input
                  type="checkbox"
                  checked={payCfg.codEnabled}
                  onChange={(e) => {
                    setPayCfg({ ...payCfg, codEnabled: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
              <label className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(rules.advanceDeliveryRequired)}
                  onChange={(e) => {
                    setRules({ ...rules, advanceDeliveryRequired: e.target.checked });
                    setDirty(true);
                  }}
                />
                <span>{isBn ? 'ডেলিভারি চার্জ অগ্রিম প্রযোজ্য' : 'Require advance delivery charge'}</span>
              </label>
              {rules.advanceDeliveryRequired && (
                <input
                  type="number"
                  min={0}
                  value={rules.advanceAmount ?? 0}
                  onChange={(e) => {
                    setRules({ ...rules, advanceAmount: Number(e.target.value) });
                    setDirty(true);
                  }}
                  placeholder="Advance Amount (৳)"
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
                />
              )}
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center justify-between font-bold text-pink-500 cursor-pointer">
                <span>bKash Personal / Merchant</span>
                <input
                  type="checkbox"
                  checked={payCfg.bkashEnabled}
                  onChange={(e) => {
                    setPayCfg({ ...payCfg, bkashEnabled: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
              <input
                value={payCfg.bkashNumber}
                onChange={(e) => {
                  setPayCfg({ ...payCfg, bkashNumber: e.target.value });
                  setDirty(true);
                }}
                placeholder="bKash Wallet No"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center justify-between font-bold text-orange-500 cursor-pointer">
                <span>Nagad Wallet</span>
                <input
                  type="checkbox"
                  checked={payCfg.nagadEnabled}
                  onChange={(e) => {
                    setPayCfg({ ...payCfg, nagadEnabled: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
              <input
                value={payCfg.nagadNumber}
                onChange={(e) => {
                  setPayCfg({ ...payCfg, nagadNumber: e.target.value });
                  setDirty(true);
                }}
                placeholder="Nagad Wallet No"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center justify-between font-bold text-purple-500 cursor-pointer">
                <span>Rocket MFS</span>
                <input
                  type="checkbox"
                  checked={payCfg.rocketEnabled}
                  onChange={(e) => {
                    setPayCfg({ ...payCfg, rocketEnabled: e.target.checked });
                    setDirty(true);
                  }}
                  className="accent-[#2563EB]"
                />
              </label>
              <input
                value={payCfg.rocketNumber}
                onChange={(e) => {
                  setPayCfg({ ...payCfg, rocketNumber: e.target.value });
                  setDirty(true);
                }}
                placeholder="Rocket Number"
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>

            <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 sm:col-span-2">
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 font-bold text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payCfg.bankTransferEnabled}
                    onChange={(e) => {
                      setPayCfg({ ...payCfg, bankTransferEnabled: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#2563EB]"
                  />
                  <span>{isBn ? 'ব্যাংক ট্রান্সফার' : 'Bank Transfer'}</span>
                </label>
                <label className="flex items-center gap-2 font-bold text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(rules.cardPaymentEnabled)}
                    onChange={(e) => {
                      setRules({ ...rules, cardPaymentEnabled: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#2563EB]"
                  />
                  <span>{isBn ? 'কার্ড পেমেন্ট (POS / অনলাইন)' : 'Card Payment'}</span>
                </label>
                <label className="flex items-center gap-2 font-bold text-[var(--admin-text)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(rules.onlinePaymentEnabled)}
                    onChange={(e) => {
                      setRules({ ...rules, onlinePaymentEnabled: e.target.checked });
                      setDirty(true);
                    }}
                    className="accent-[#2563EB]"
                  />
                  <span>{isBn ? 'অনলাইন পেমেন্ট গেটওয়ে (SSLCommerz)' : 'Online Gateway (SSLCommerz)'}</span>
                </label>
              </div>
              <textarea
                rows={2}
                value={rules.bankTransferInstructions || ''}
                onChange={(e) => {
                  setRules({ ...rules, bankTransferInstructions: e.target.value });
                  setDirty(true);
                }}
                placeholder={isBn ? 'ব্যাংক অ্যাকাউন্ট তথ্য (নাম, অ্যাকাউন্ট নম্বর, ব্রাঞ্চ)' : 'Bank name, A/C number, branch & routing info'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
              />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-[var(--admin-text)]">
              {isBn ? 'চেকআউট মেথড প্রদর্শনের ক্রম' : 'Checkout Display Ordering'}
            </div>
            <div className="space-y-1.5">
              {(rules.methodOrder || DEFAULT_PAYMENT_RULES.methodOrder!).map((m, idx, arr) => (
                <div
                  key={m}
                  className="p-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between"
                >
                  <span className="font-semibold text-[var(--admin-text)]">
                    {idx + 1}. {m}
                  </span>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveMethod(idx, -1)}
                      className="p-1 rounded border border-[var(--admin-border)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === arr.length - 1}
                      onClick={() => moveMethod(idx, 1)}
                      className="p-1 rounded border border-[var(--admin-border)] disabled:opacity-30 cursor-pointer"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ন্যূনতম COD অর্ডার (৳)' : 'Minimum COD Order (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={rules.codMinOrder ?? 0}
                onChange={(e) => {
                  setRules({ ...rules, codMinOrder: Math.max(0, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সর্বোচ্চ COD সীমা (৳)' : 'Maximum COD Limit (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={rules.codMaxOrder ?? 50000}
                onChange={(e) => {
                  setRules({ ...rules, codMaxOrder: Math.max(0, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'প্রিপেইড বাধ্যতামূলক সীমা (৳+)' : 'Require Prepaid Above (৳)'}
              </label>
              <input
                type="number"
                min={0}
                value={rules.prepaidRequiredAbove ?? 20000}
                onChange={(e) => {
                  setRules({ ...rules, prepaidRequiredAbove: Math.max(0, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'পেমেন্ট টাইমআউট (মিনিট)' : 'Payment Verification Timeout (Min)'}
              </label>
              <input
                type="number"
                min={5}
                value={rules.paymentTimeoutMinutes ?? 60}
                onChange={(e) => {
                  setRules({ ...rules, paymentTimeoutMinutes: Math.max(5, Number(e.target.value)) });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer w-fit">
            <input
              type="checkbox"
              checked={Boolean(rules.requireTrxIdVerification)}
              onChange={(e) => {
                setRules({ ...rules, requireTrxIdVerification: e.target.checked });
                setDirty(true);
              }}
              className="accent-[#2563EB]"
            />
            <span className="font-semibold text-[var(--admin-text)]">
              {isBn ? 'MFS/ব্যাংক অর্ডারে TrxID যাচাই বাধ্যতামূলক' : 'Require TrxID Verification for MFS / Bank Orders'}
            </span>
          </label>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সাধারণ পেমেন্ট নির্দেশনা' : 'Checkout Payment Instructions'}
              </label>
              <textarea
                rows={3}
                value={rules.paymentInstructions || ''}
                onChange={(e) => {
                  setRules({ ...rules, paymentInstructions: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ব্যাংক ট্রান্সফার নির্দেশনা' : 'Bank Transfer Instructions'}
              </label>
              <textarea
                rows={3}
                value={rules.bankTransferInstructions || ''}
                onChange={(e) => {
                  setRules({ ...rules, bankTransferInstructions: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none resize-none"
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'tax' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ডিফল্ট VAT / Tax হার (%)' : 'Default VAT / Tax Rate (%)'}
            </label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={taxRate}
              onChange={(e) => {
                setTaxRate(Number(e.target.value));
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ট্যাক্স হিসাবের ধরন' : 'Tax Calculation Rule'}
            </label>
            <select
              value={rules.taxType || 'inclusive'}
              onChange={(e) => {
                setRules({ ...rules, taxType: e.target.value as 'inclusive' | 'exclusive' });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="inclusive">{isBn ? 'মূল্যে অন্তর্ভুক্ত (Inclusive)' : 'Inclusive (Included in Product Price)'}</option>
              <option value="exclusive">{isBn ? 'অতিরিক্ত যোগ হবে (Exclusive)' : 'Exclusive (Added at Checkout)'}</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'কারেন্সি সিম্বল' : 'Currency Display Symbol'}
            </label>
            <input
              value={currencySymbol}
              onChange={(e) => {
                setCurrencySymbol(e.target.value);
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'রিফান্ড প্রসেসিং সময় (দিন)' : 'Refund Processing Window (Days)'}
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={rules.refundProcessingDays ?? 5}
              onChange={(e) => {
                setRules({ ...rules, refundProcessingDays: Math.max(1, Number(e.target.value)) });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <label className="flex items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer self-end">
            <input
              type="checkbox"
              checked={Boolean(rules.allowPartialRefund)}
              onChange={(e) => {
                setRules({ ...rules, allowPartialRefund: e.target.checked });
                setDirty(true);
              }}
              className="accent-[#2563EB]"
            />
            <span className="font-semibold text-[var(--admin-text)]">
              {isBn ? 'আংশিক রিফান্ড অনুমোদিত' : 'Allow Partial Refunds'}
            </span>
          </label>
          <label className="flex items-center gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer self-end">
            <input
              type="checkbox"
              checked={Boolean(rules.taxAppliesToShipping)}
              onChange={(e) => {
                setRules({ ...rules, taxAppliesToShipping: e.target.checked });
                setDirty(true);
              }}
              className="accent-[#2563EB]"
            />
            <span className="font-semibold text-[var(--admin-text)]">
              {isBn ? 'ডেলিভারি চার্জে ট্যাক্স প্রযোজ্য' : 'Apply Tax on Delivery Fee'}
            </span>
          </label>
        </div>
      )}
    </SettingsPanelShell>
  );
};

interface BusinessProfileViewProps {
  config: SystemConfig;
  stores?: Store[];
  approvals?: ApprovalRequest[];
  auditLogs?: AuditLogEntry[];
  webhooks?: ApiWebhook[];
  documents?: DocumentFile[];
  userRole?: string;
  lang: Language;
  onSaveConfig: (cfg: SystemConfig, summary?: string) => void;
  onSaveStores?: (next: Store[]) => void;
  onUpdateApproval?: (id: number, status: 'Approved' | 'Rejected') => void;
  onDeleteDocument?: (id: number) => void;
  onUpdateDocument?: (doc: DocumentFile) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DEFAULT_BUSINESS_PROFILE: NonNullable<SystemConfig['businessProfile']> = {
  legalBusinessName: "ALVINA Women's Collection",
  businessLogoUrl: '',
  businessAddress: 'Mohammadpur, Adabor, Dhaka-1207',
  businessPhone: '01956591199',
  businessEmail: 'info@alvinabd.com',
  businessWebsite: 'https://alvinabd.com',
  tradeLicenseNo: '',
  binVatNumber: '',
  tinNumber: '',
  ownerName: '',
  ownerPhone: '',
  authorizedContactName: '',
  authorizedContactPhone: '',
  facebookUrl: 'https://facebook.com/alvinabd',
  instagramUrl: 'https://instagram.com/alvinabd',
  tiktokUrl: '',
  youtubeUrl: '',
  workingHours: '10:00 AM - 09:00 PM',
  weeklyOffDays: ['Friday'],
  signatureText: 'Authorized Signatory — ALVINA',
  stampText: 'ALVINA BOUTIQUE DHAKA',
  showOnInvoice: true,
  showOnDocuments: true,
};

export const BusinessProfileView: React.FC<BusinessProfileViewProps> = ({
  config,
  stores = [],
  approvals = [],
  auditLogs = [],
  webhooks = [],
  documents = [],
  userRole = 'Admin',
  lang,
  onSaveConfig,
  onSaveStores,
  onUpdateApproval = () => {},
  onDeleteDocument = () => {},
  onUpdateDocument,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'legal' | 'social' | 'branches' | 'documents'>('legal');
  const [profile, setProfile] = useState<NonNullable<SystemConfig['businessProfile']>>(() => ({
    ...DEFAULT_BUSINESS_PROFILE,
    ...(config.businessProfile || {}),
    legalBusinessName: config.businessProfile?.legalBusinessName || config.storeName || "ALVINA Women's Collection",
    businessAddress: config.businessProfile?.businessAddress || config.storeAddress || 'Mohammadpur, Adabor, Dhaka-1207',
    businessPhone: config.businessProfile?.businessPhone || config.whatsapp || '01956591199',
  }));
  const [dirty, setDirty] = useState(false);

  // Branch form
  const [branchName, setBranchName] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchType, setBranchType] = useState<Store['type']>('Showroom');
  const [branchAddress, setBranchAddress] = useState('');

  useEffect(() => {
    setProfile({
      ...DEFAULT_BUSINESS_PROFILE,
      ...(config.businessProfile || {}),
    });
    setDirty(false);
  }, [config.businessProfile]);

  const handleSave = () => {
    if (!profile.legalBusinessName?.trim()) {
      onNotify?.('error', isBn ? 'ব্যবসার নাম আবশ্যক।' : 'Business legal name is required.');
      return;
    }
    onSaveConfig(
      {
        ...config,
        businessProfile: profile,
      },
      'Updated Business Information & Profile'
    );
    setDirty(false);
  };

  const handleCancel = () => {
    setProfile({ ...DEFAULT_BUSINESS_PROFILE, ...(config.businessProfile || {}) });
    setDirty(false);
  };

  const handleReset = () => {
    setProfile(DEFAULT_BUSINESS_PROFILE);
    onSaveConfig(
      { ...config, businessProfile: DEFAULT_BUSINESS_PROFILE },
      'Reset Business Profile to defaults'
    );
    setDirty(false);
  };

  const toggleOffDay = (day: string) => {
    const current = profile.weeklyOffDays || [];
    const next = current.includes(day) ? current.filter((d) => d !== day) : [...current, day];
    setProfile({ ...profile, weeklyOffDays: next });
    setDirty(true);
  };

  const handleAddBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!branchName.trim()) return;
    const newStore: Store = {
      id: 'store-' + Date.now(),
      name: branchName.trim(),
      code: branchCode.trim().toUpperCase() || 'BR-' + Math.floor(10 + Math.random() * 89),
      type: branchType,
      phone: '',
      address: branchAddress.trim(),
      currency: 'BDT',
      isDefault: stores.length === 0,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    onSaveStores?.([...stores, newStore]);
    setBranchName('');
    setBranchCode('');
    setBranchAddress('');
    onNotify?.('success', isBn ? 'নতুন শাখা যোগ হয়েছে।' : `Branch "${newStore.name}" added`);
  };

  return (
    <SettingsPanelShell
      title={isBn ? 'বিজনেস প্রোফাইল ও আইনি তথ্য' : 'Business Information & Legal Profile'}
      subtitle={
        isBn
          ? 'প্রতিষ্ঠানের আইনি নাম, ট্রেড লাইসেন্স, BIN/TIN, সোশ্যাল লিংক, অফিস সময়, সিল/স্বাক্ষর ও শোরুম ব্রাঞ্চ পরিচালনা করুন'
          : 'Manage registered company info, Trade License / BIN / TIN, owner details, working hours, signature & stamp, and branches'
      }
      icon={<Building2 className="w-5 h-5 text-[#2563EB]" />}
      lang={lang}
      tabs={[
        { id: 'legal', label: isBn ? 'কোম্পানি ও আইনি তথ্য' : 'Company & Legal' },
        { id: 'social', label: isBn ? 'সোশ্যাল, সময় ও সিল' : 'Hours, Social & Stamp' },
        { id: 'branches', label: isBn ? `শাখা সমূহ (${stores.length})` : `Branches (${stores.length})` },
        { id: 'documents', label: isBn ? `ডকুমেন্ট (${documents.length})` : `Documents (${documents.length})` },
      ]}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as any)}
      hasUnsavedChanges={dirty}
      onSave={handleSave}
      onCancel={handleCancel}
      onResetDefaults={handleReset}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="business"
    >
      {activeTab === 'legal' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'আইনি প্রতিষ্ঠানের নাম *' : 'Legal Business Name *'}
            </label>
            <input
              value={profile.legalBusinessName || ''}
              onChange={(e) => {
                setProfile({ ...profile, legalBusinessName: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'অফিসিয়াল ফোন' : 'Business Phone'}
            </label>
            <input
              value={profile.businessPhone || ''}
              onChange={(e) => {
                setProfile({ ...profile, businessPhone: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'অফিসিয়াল ইমেইল' : 'Business Email'}
            </label>
            <input
              type="email"
              value={profile.businessEmail || ''}
              onChange={(e) => {
                setProfile({ ...profile, businessEmail: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ওয়েবসাইট' : 'Website URL'}
            </label>
            <input
              value={profile.businessWebsite || ''}
              onChange={(e) => {
                setProfile({ ...profile, businessWebsite: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'ট্রেড লাইসেন্স নম্বর' : 'Trade License Number'}
            </label>
            <input
              value={profile.tradeLicenseNo || ''}
              onChange={(e) => {
                setProfile({ ...profile, tradeLicenseNo: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'BIN / VAT নম্বর' : 'BIN / VAT Number'}
            </label>
            <input
              value={profile.binVatNumber || ''}
              onChange={(e) => {
                setProfile({ ...profile, binVatNumber: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'TIN নম্বর' : 'TIN Number'}
            </label>
            <input
              value={profile.tinNumber || ''}
              onChange={(e) => {
                setProfile({ ...profile, tinNumber: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'মালিকের নাম ও ফোন' : 'Owner Name'}
            </label>
            <input
              value={profile.ownerName || ''}
              onChange={(e) => {
                setProfile({ ...profile, ownerName: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'অনুমোদিত প্রতিনিধির নাম' : 'Authorized Contact Person'}
            </label>
            <input
              value={profile.authorizedContactName || ''}
              onChange={(e) => {
                setProfile({ ...profile, authorizedContactName: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="md:col-span-2 lg:col-span-3">
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'নিবন্ধিত ব্যবসায়িক ঠিকানা' : 'Registered Business Address'}
            </label>
            <input
              value={profile.businessAddress || ''}
              onChange={(e) => {
                setProfile({ ...profile, businessAddress: e.target.value });
                setDirty(true);
              }}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
        </div>
      )}

      {activeTab === 'social' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Facebook Page URL</label>
              <input
                value={profile.facebookUrl || ''}
                onChange={(e) => {
                  setProfile({ ...profile, facebookUrl: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Instagram URL</label>
              <input
                value={profile.instagramUrl || ''}
                onChange={(e) => {
                  setProfile({ ...profile, instagramUrl: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অফিস ও শোরুম সময়সূচি' : 'Working Hours'}
              </label>
              <input
                value={profile.workingHours || ''}
                onChange={(e) => {
                  setProfile({ ...profile, workingHours: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'সাপ্তাহিক বন্ধের দিন' : 'Weekly Off Days'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday'].map((d) => {
                  const active = (profile.weeklyOffDays || []).includes(d);
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => toggleOffDay(d)}
                      className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#2563EB] text-white keep-white border-[#2563EB]'
                          : 'bg-[var(--admin-surface)] text-[var(--admin-text)] border-[var(--admin-border)]'
                      }`}
                    >
                      {d.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'স্বাক্ষর টেক্সট' : 'Authorized Signature Text'}
              </label>
              <input
                value={profile.signatureText || ''}
                onChange={(e) => {
                  setProfile({ ...profile, signatureText: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অফিসিয়াল সিল / স্ট্যাম্প টেক্সট' : 'Official Stamp Text'}
              </label>
              <input
                value={profile.stampText || ''}
                onChange={(e) => {
                  setProfile({ ...profile, stampText: e.target.value });
                  setDirty(true);
                }}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--admin-border)]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.showOnInvoice)}
                onChange={(e) => {
                  setProfile({ ...profile, showOnInvoice: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'ইনভয়েসে সিল ও স্বাক্ষর প্রদর্শন করুন' : 'Include Signature & Stamp on Invoices'}
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.showOnDocuments)}
                onChange={(e) => {
                  setProfile({ ...profile, showOnDocuments: e.target.checked });
                  setDirty(true);
                }}
                className="accent-[#2563EB]"
              />
              <span className="font-semibold text-[var(--admin-text)]">
                {isBn ? 'অফিসিয়াল ডকুমেন্টে প্রদর্শন করুন' : 'Include on Printed Documents'}
              </span>
            </label>
          </div>
        </div>
      )}

      {activeTab === 'branches' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4 text-xs">
          <form onSubmit={handleAddBranch} className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            <input
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              placeholder={isBn ? 'ব্রাঞ্চের নাম *' : 'Branch Name *'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              placeholder={isBn ? 'কোড (DHK-01)' : 'Code (DHK-01)'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)] outline-none"
            />
            <select
              value={branchType}
              onChange={(e) => setBranchType(e.target.value as Store['type'])}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Showroom">Showroom</option>
              <option value="Online Boutique">Online Boutique</option>
              <option value="FB Page Store">FB Page Store</option>
              <option value="Warehouse Outlet">Warehouse Outlet</option>
            </select>
            <input
              value={branchAddress}
              onChange={(e) => setBranchAddress(e.target.value)}
              placeholder={isBn ? 'ঠিকানা / ফোন' : 'Address / Phone'}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#2563EB] text-white keep-white font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{isBn ? 'শাখা যোগ' : 'Add Branch'}</span>
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {stores.map((s) => (
              <div
                key={s.id}
                className={`p-3.5 rounded-xl border space-y-2 ${
                  s.isDefault
                    ? 'bg-[var(--admin-surface)] border-[#2563EB]'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-bold text-[var(--admin-text)]">
                      {s.name} <span className="font-mono text-[#2563EB] text-[10px]">({s.code})</span>
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {s.type} {s.address ? `· ${s.address}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onSaveStores?.(stores.map((x) => ({ ...x, isDefault: x.id === s.id })));
                        onNotify?.('info', isBn ? 'ডিফল্ট শাখা পরিবর্তন হয়েছে।' : 'Default branch updated');
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                        s.isDefault
                          ? 'bg-emerald-500/20 text-emerald-500'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)]'
                      }`}
                    >
                      <Star className="w-3 h-3" />
                      <span>{s.isDefault ? (isBn ? 'ডিফল্ট' : 'Default') : isBn ? 'সেট' : 'Set'}</span>
                    </button>
                    {!s.isDefault && stores.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onSaveStores?.(stores.filter((x) => x.id !== s.id))}
                        className="p-1 text-rose-500 hover:bg-rose-500/15 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <SecuritySystemView
          approvals={approvals}
          auditLogs={auditLogs}
          webhooks={webhooks}
          documents={documents}
          config={config}
          userRole={userRole}
          onUpdateApproval={onUpdateApproval}
          onDeleteDocument={onDeleteDocument}
          onUpdateDocument={onUpdateDocument}
          initialTab="documents"
          lang={lang}
        />
      )}
    </SettingsPanelShell>
  );
};
