import React, { useEffect, useState } from 'react';
import {
  ExchangePolicyConfig,
  IdSeriesConfig,
  Language,
  SystemConfig,
} from '../../../types';
import { SettingsPanelShell } from './SettingsPanelShell';
import { settingsApiService } from '../../../services/api/settingsService';
import {
  CheckCircle2,
  Eye,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShoppingCart,
  Trash2,
} from 'lucide-react';

interface OrderSettingsViewProps {
  config: SystemConfig;
  customOrderSources?: string[];
  onAddOrderSource?: (name: string) => void;
  onRemoveOrderSource?: (name: string) => void;
  onSaveConfig: (updated: SystemConfig, summary?: string) => void;
  onSaveExchangePolicy?: (policy: ExchangePolicyConfig) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang?: Language;
}

type OrderTab = 'general' | 'order_id' | 'status' | 'confirmation' | 'cancellation' | 'cod' | 'rules';

const TABS: { id: OrderTab; label: string }[] = [
  { id: 'general', label: 'General' },
  { id: 'order_id', label: 'Order ID' },
  { id: 'status', label: 'Status' },
  { id: 'confirmation', label: 'Confirmation' },
  { id: 'cancellation', label: 'Cancellation' },
  { id: 'cod', label: 'COD' },
  { id: 'rules', label: 'Rules' },
];

const DEFAULT_STATUS_FLOW = [
  { id: 'Pending', label: 'Pending', enabled: true, color: '#F59E0B', description: 'Awaiting call confirmation or advance verification', notifyCustomer: true, nextAllowed: ['Confirmed', 'RTS', 'Cancelled'] },
  { id: 'Confirmed', label: 'Confirmed', enabled: true, color: '#0EA5E9', description: 'Confirmed with customer; queued for warehouse packing', notifyCustomer: true, nextAllowed: ['Processing', 'RTS', 'Cancelled'] },
  { id: 'Processing', label: 'Processing', enabled: true, color: '#6366F1', description: 'Packing & QC in progress', notifyCustomer: false, nextAllowed: ['RTS', 'Shipped', 'Cancelled'] },
  { id: 'RTS', label: 'RTS (Ready to Ship)', enabled: true, color: '#8B5CF6', description: 'Packed & handed over for courier scan', notifyCustomer: false, nextAllowed: ['Shipped', 'Cancelled'] },
  { id: 'Shipped', label: 'Shipped', enabled: true, color: '#2563EB', description: 'In transit with Steadfast / Pathao / RedX', notifyCustomer: true, nextAllowed: ['Delivered', 'Partial', 'Pending Return', 'Returned'] },
  { id: 'Delivered', label: 'Delivered', enabled: true, color: '#10B981', description: 'Delivered to customer cleanly', notifyCustomer: true, nextAllowed: ['Pending Return', 'Exchange Requested'] },
  { id: 'On Hold', label: 'On Hold', enabled: true, color: '#64748B', description: 'Paused pending verification or restock', notifyCustomer: false, nextAllowed: ['Pending', 'Confirmed', 'Cancelled'] },
  { id: 'Cancelled', label: 'Cancelled', enabled: true, color: '#EF4444', description: 'Order cancelled and reserved stock released', notifyCustomer: true, nextAllowed: ['Pending'] },
  { id: 'Failed', label: 'Failed', enabled: true, color: '#DC2626', description: 'Delivery failed after attempts', notifyCustomer: true, nextAllowed: ['Returned', 'RTS'] },
  { id: 'Pending Return', label: 'Pending Return', enabled: true, color: '#F97316', description: 'Return parcel in transit back to hub', notifyCustomer: true, nextAllowed: ['Returned', 'Delivered'] },
  { id: 'Returned', label: 'Returned', enabled: true, color: '#B91C1C', description: 'Returned parcel received at warehouse', notifyCustomer: true, nextAllowed: [] },
  { id: 'Exchange Requested', label: 'Exchange Requested', enabled: true, color: '#EC4899', description: 'Two-way exchange initiated', notifyCustomer: true, nextAllowed: ['Exchanged', 'Cancelled'] },
  { id: 'Exchanged', label: 'Exchanged', enabled: true, color: '#059669', description: 'Replacement delivered and original verified', notifyCustomer: true, nextAllowed: [] },
  { id: 'Partial', label: 'Partial', enabled: true, color: '#14B8A6', description: 'Partial items delivered & settled', notifyCustomer: true, nextAllowed: ['Delivered', 'Returned'] },
];

const DEFAULT_ID_SERIES: IdSeriesConfig = {
  websiteOrder: { prefix: 'WEB-', nextNumber: 1001, padLength: 5 },
  manualOrder: { prefix: 'MAN-', nextNumber: 1001, padLength: 5 },
  productCode: { prefix: 'ALV-', nextNumber: 1001, padLength: 4 },
  inboxId: { prefix: 'INB-', nextNumber: 1001, padLength: 5 },
};

export const OrderSettingsView: React.FC<OrderSettingsViewProps> = ({
  config,
  customOrderSources = [],
  onAddOrderSource,
  onRemoveOrderSource,
  onSaveConfig,
  onSaveExchangePolicy,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<OrderTab>('general');
  const [ord, setOrd] = useState<NonNullable<SystemConfig['orderSettings']>>(() => ({
    ...(config.orderSettings || {}),
    customStatuses: config.orderSettings?.customStatuses?.length ? config.orderSettings.customStatuses : DEFAULT_STATUS_FLOW,
    cancellationReasons: config.orderSettings?.cancellationReasons?.length
      ? config.orderSettings.cancellationReasons
      : ['Customer Requested', 'Wrong Product', 'Duplicate Order', 'Payment Issue', 'Out of Stock', 'Invalid Order', 'Other'],
  }));
  const [orderPrefix, setOrderPrefix] = useState<string>(config.orderPrefix || 'ALV-');
  const [retentionDays, setRetentionDays] = useState<30 | 90>(config.ordersRetentionDays || 30);
  const [idSeries, setIdSeries] = useState<IdSeriesConfig>(config.idSeries || DEFAULT_ID_SERIES);
  const [newReason, setNewReason] = useState('');
  const [newSource, setNewSource] = useState('');
  const [newStatusLabel, setNewStatusLabel] = useState('');
  const [previewSample, setPreviewSample] = useState('');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setOrd({
      ...(config.orderSettings || {}),
      customStatuses: config.orderSettings?.customStatuses?.length ? config.orderSettings.customStatuses : DEFAULT_STATUS_FLOW,
      cancellationReasons: config.orderSettings?.cancellationReasons?.length
        ? config.orderSettings.cancellationReasons
        : ['Customer Requested', 'Wrong Product', 'Duplicate Order', 'Payment Issue', 'Out of Stock', 'Invalid Order', 'Other'],
    });
    setOrderPrefix(config.orderPrefix || 'ALV-');
    setRetentionDays(config.ordersRetentionDays || 30);
    setIdSeries(config.idSeries || DEFAULT_ID_SERIES);
    setDirty(false);
  }, [config]);

  const setField = <K extends keyof typeof ord>(key: K, val: (typeof ord)[K]) => {
    setOrd((prev) => ({ ...prev, [key]: val }));
    setDirty(true);
  };

  const handleSave = async (summary?: string) => {
    setSaving(true);
    try {
      const patch: Partial<SystemConfig> = {
        orderPrefix,
        ordersRetentionDays: retentionDays,
        idSeries,
        orderSettings: ord,
      };
      onSaveConfig({ ...config, ...patch }, summary || 'Updated Order Settings');
      try {
        await settingsApiService.saveSettingsSection(patch, 'Order Settings', 'settings.orders.manage', summary);
      } catch {
        // fallback handled
      }
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const formatSampleOrderId = (mode: 'dress' | 'skincare' | 'beauty') => {
    const num = String(ord.startingOrderNumber ?? 1).padStart(6, '0');
    if (mode === 'beauty') return (ord.beautyBookingFormat || 'ALV-BK-{NUM}').replace('{NUM}', '00001');
    if (ord.idMode === 'section') {
      return mode === 'dress' ? `${ord.dressOrderPrefix || 'ALV-D-'}${num}` : `${ord.skincareOrderPrefix || 'ALV-S-'}${num}`;
    }
    return (ord.orderNumberFormat || '{PREFIX}-{YEAR}-{NUM}')
      .replace('{PREFIX}', (orderPrefix || 'ALV').replace(/-+$/, ''))
      .replace('{YEAR}', String(new Date().getFullYear()))
      .replace('{NUM}', num);
  };

  void onSaveExchangePolicy;

  return (
    <SettingsPanelShell
      title={isBn ? 'অর্ডার সেটিংস' : 'Order Settings'}
      subtitle={
        isBn
          ? 'অর্ডার আইডি সিরিজ, স্ট্যাটাস পাইপলাইন, কনফার্মেশন, ক্যান্সেলেশন, COD ঝুঁকি ও প্রি-অর্ডার নিয়ম।'
          : 'Configure Order ID formats, sequential workflow rules, confirmation, cancellation, COD risk ratio & preorders.'
      }
      icon={<ShoppingCart className="w-5 h-5" />}
      lang={lang}
      hasUnsavedChanges={dirty}
      isSaving={saving}
      onSave={() => handleSave()}
      updatedAt={config.settingsUpdatedAt}
      updatedBy={config.settingsUpdatedBy}
      auditHistory={config.settingsAuditHistory}
      sectionFilterKey="orders"
    >
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
              tab === t.id ? 'keep-white bg-[#831843] text-white' : 'text-[var(--admin-text-muted)] hover:bg-[var(--admin-surface-alt)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: GENERAL */}
      {tab === 'general' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['enableWebsiteOrders', 'Enable Website Orders'],
              ['guestCheckoutEnabled', 'Allow Guest Checkout'],
              ['requireCustomerPhone', 'Require Customer Phone'],
              ['requireCustomerAddress', 'Require Customer Address'],
              ['requireCustomerName', 'Require Customer Name'],
              ['enableCustomerNotes', 'Allow Order Notes'],
              ['allowEditBeforeShip', 'Enable Order Editing'],
              ['orderSourceTracking', 'Order Source Tracking'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((ord as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Order Source</span>
              <select value={ord.defaultOrderSource || 'Website'} onChange={(e) => setField('defaultOrderSource', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="Website">Website</option>
                <option value="Facebook">Facebook</option>
                <option value="WhatsApp">WhatsApp</option>
                <option value="Instagram">Instagram</option>
                <option value="POS">Showroom POS</option>
                {customOrderSources.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Order Processing Mode</span>
              <select value={ord.orderProcessingMode || 'semi_auto'} onChange={(e) => setField('orderProcessingMode', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="manual">Manual Review Before Dispatch</option>
                <option value="semi_auto">Semi-Auto (Auto Paid, Manual COD)</option>
                <option value="auto">Auto Confirm Low-Risk Orders</option>
              </select>
            </label>
          </div>
          {onAddOrderSource && (
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold">Custom Order Sources</div>
              <div className="flex flex-wrap gap-1.5">
                {customOrderSources.map((s) => (
                  <span key={s} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                    {s}
                    {onRemoveOrderSource && (
                      <button type="button" onClick={() => onRemoveOrderSource(s)} className="text-rose-500 cursor-pointer"><Trash2 className="w-3 h-3" /></button>
                    )}
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input value={newSource} onChange={(e) => setNewSource(e.target.value)} placeholder="Add order source (e.g. TikTok Live)" className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    if (newSource.trim()) {
                      onAddOrderSource(newSource.trim());
                      setNewSource('');
                    }
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
                >
                  Add Source
                </button>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => onNotify?.('info', `Checkout readiness: Phone=${ord.requireCustomerPhone ? 'Required' : 'Optional'}, Guest=${ord.guestCheckoutEnabled ? 'Enabled' : 'Disabled'}`)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Test Checkout Settings
            </button>
            <button type="button" onClick={() => handleSave('Saved Order General settings')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: ORDER ID */}
      {tab === 'order_id' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Order ID Mode</span>
              <select value={ord.idMode || 'section'} onChange={(e) => setField('idMode', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="section">Separate Section IDs (ALV-D-000001 / ALV-S-000001)</option>
                <option value="shared">Shared Unified Order ID</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Order ID Prefix</span>
              <input value={orderPrefix} onChange={(e) => { setOrderPrefix(e.target.value); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Order ID Format</span>
              <input value={ord.orderNumberFormat || '{PREFIX}-{YEAR}-{NUM}'} onChange={(e) => setField('orderNumberFormat', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Starting Number</span>
              <input type="number" min={1} value={ord.startingOrderNumber ?? 1} onChange={(e) => setField('startingOrderNumber', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Reset Frequency</span>
              <select value={ord.resetFrequency || 'yearly'} onChange={(e) => setField('resetFrequency', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="never">Never Reset</option>
                <option value="yearly">Yearly</option>
                <option value="monthly">Monthly</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Dress Order Prefix</span>
              <input value={ord.dressOrderPrefix || 'ALV-D-'} onChange={(e) => setField('dressOrderPrefix', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Skincare Order Prefix</span>
              <input value={ord.skincareOrderPrefix || 'ALV-S-'} onChange={(e) => setField('skincareOrderPrefix', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Beauty Parlour Booking ID Format</span>
              <input value={ord.beautyBookingFormat || 'ALV-BK-{NUM}'} onChange={(e) => setField('beautyBookingFormat', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Deleted Orders Retention</span>
              <select value={retentionDays} onChange={(e) => { setRetentionDays(Number(e.target.value) as 30 | 90); setDirty(true); }} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value={30}>30 Days (Auto Purge)</option>
                <option value={90}>90 Days</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {([
              ['websiteOrder', 'Website Order ID Series'],
              ['manualOrder', 'Manual Order ID Series'],
              ['productCode', 'Product Code / SKU Series'],
              ['inboxId', 'Inbox / Message ID Series'],
            ] as const).map(([key, title]) => (
              <div key={key} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                <div className="font-bold">{title}</div>
                <input
                  value={idSeries[key].prefix}
                  onChange={(e) => { setIdSeries((p) => ({ ...p, [key]: { ...p[key], prefix: e.target.value } })); setDirty(true); }}
                  placeholder="Prefix"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={idSeries[key].nextNumber}
                    onChange={(e) => { setIdSeries((p) => ({ ...p, [key]: { ...p[key], nextNumber: Number(e.target.value) } })); setDirty(true); }}
                    className="w-1/2 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                  />
                  <input
                    type="number"
                    min={3}
                    max={8}
                    value={idSeries[key].padLength}
                    onChange={(e) => { setIdSeries((p) => ({ ...p, [key]: { ...p[key], padLength: Number(e.target.value) } })); setDirty(true); }}
                    className="w-1/2 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              </div>
            ))}
          </div>

          <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
            <span className="font-semibold">Deleted Orders Backup Before Purge</span>
            <input type="checkbox" checked={ord.backupBeforeDeletedPurge !== false} onChange={(e) => setField('backupBeforeDeletedPurge', e.target.checked)} />
          </label>

          {previewSample && <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-600 font-mono font-bold">{previewSample}</div>}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPreviewSample(`Dress: ${formatSampleOrderId('dress')} | Skincare: ${formatSampleOrderId('skincare')} | Beauty: ${formatSampleOrderId('beauty')} | Web: ${idSeries.websiteOrder.prefix}${String(idSeries.websiteOrder.nextNumber).padStart(idSeries.websiteOrder.padLength, '0')}`)}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" /> Preview Order ID
            </button>
            <button type="button" onClick={() => handleSave('Saved Order ID formats')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Format
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: STATUS */}
      {tab === 'status' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold">Core Order Status Flow: Pending -&gt; Confirmed -&gt; Processing -&gt; Shipped -&gt; Delivered</div>
              <div className="text-[var(--admin-text-muted)]">Enforces intermediate status sequence guards so orders cannot jump directly to Delivered when intermediate stages are required.</div>
            </div>
            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input type="checkbox" checked={ord.enforceSequentialTransitions !== false} onChange={(e) => setField('enforceSequentialTransitions', e.target.checked)} />
              <span>Enforce Transition Rules</span>
            </label>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-2">Enabled</th>
                  <th className="py-2 px-2">Status Label</th>
                  <th className="py-2 px-2">Color</th>
                  <th className="py-2 px-2">Description</th>
                  <th className="py-2 px-2">Notify</th>
                </tr>
              </thead>
              <tbody>
                {(ord.customStatuses || DEFAULT_STATUS_FLOW).map((st, idx) => (
                  <tr key={st.id} className="border-b border-[var(--admin-border)]/60">
                    <td className="py-2 pr-2">
                      <input
                        type="checkbox"
                        checked={st.enabled}
                        onChange={(e) => {
                          const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW)];
                          next[idx] = { ...st, enabled: e.target.checked };
                          setField('customStatuses', next);
                        }}
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        value={st.label}
                        onChange={(e) => {
                          const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW)];
                          next[idx] = { ...st, label: e.target.value };
                          setField('customStatuses', next);
                        }}
                        className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="color"
                        value={st.color}
                        onChange={(e) => {
                          const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW)];
                          next[idx] = { ...st, color: e.target.value };
                          setField('customStatuses', next);
                        }}
                        className="w-8 h-7 rounded border border-[var(--admin-border)]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        value={st.description}
                        onChange={(e) => {
                          const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW)];
                          next[idx] = { ...st, description: e.target.value };
                          setField('customStatuses', next);
                        }}
                        className="w-full px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                      />
                    </td>
                    <td className="py-2 px-2">
                      <input
                        type="checkbox"
                        checked={st.notifyCustomer}
                        onChange={(e) => {
                          const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW)];
                          next[idx] = { ...st, notifyCustomer: e.target.checked };
                          setField('customStatuses', next);
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
            <div className="flex gap-2">
              <input value={newStatusLabel} onChange={(e) => setNewStatusLabel(e.target.value)} placeholder="New custom status label" className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              <button
                type="button"
                onClick={() => {
                  if (!newStatusLabel.trim()) return;
                  const next = [...(ord.customStatuses || DEFAULT_STATUS_FLOW), {
                    id: newStatusLabel.trim(),
                    label: newStatusLabel.trim(),
                    enabled: true,
                    color: '#831843',
                    description: 'Custom workflow state',
                    notifyCustomer: true,
                    nextAllowed: ['Delivered'],
                  }];
                  setField('customStatuses', next);
                  setNewStatusLabel('');
                }}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Status
              </button>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setField('customStatuses', DEFAULT_STATUS_FLOW)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] font-semibold inline-flex items-center gap-1 cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" /> Reset Flow
              </button>
              <button type="button" onClick={() => handleSave('Saved Order Status Flow')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
                Save Status Flow
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CONFIRMATION */}
      {tab === 'confirmation' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['manualConfirmation', 'Manual Call Confirmation'],
              ['autoConfirmation', 'Auto Confirmation'],
              ['autoConfirmPaidOrders', 'Auto-Confirm Paid Online Orders'],
              ['autoConfirmVerifiedCod', 'Auto-Confirm Verified COD Orders'],
              ['confirmationRequired', 'Confirmation Required Before RTS'],
              ['confirmedOrderNotification', 'Confirmed Order Notification'],
              ['adminConfirmationAlert', 'Admin Confirmation Alert'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((ord as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Official WhatsApp Alert Number</span>
              <input value={ord.officialWhatsappAlert || '01956591199'} onChange={(e) => setField('officialWhatsappAlert', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Confirmation Deadline (Hours)</span>
              <input type="number" min={1} max={168} value={ord.confirmationDeadlineHours ?? 24} onChange={(e) => setField('confirmationDeadlineHours', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">Customer Confirmation Message</span>
              <textarea rows={2} value={ord.customerConfirmationMessage || 'Assalamu Alaikum! Your ALVINA order {order_id} (Total {total_amount}) is confirmed and will ship soon.'} onChange={(e) => setField('customerConfirmationMessage', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => onNotify?.('success', `Test confirmation preview ready for WhatsApp ${ord.officialWhatsappAlert || '01956591199'}`)} className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold cursor-pointer">
              Test Confirmation
            </button>
            <button type="button" onClick={() => handleSave('Saved Confirmation rules')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Confirmation Rules
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: CANCELLATION */}
      {tab === 'cancellation' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['cancellationAllowed', 'Cancellation Allowed'],
              ['allowCancelBeforeShip', 'Allow Cancellation Before Shipped'],
              ['adminApprovalRequired', 'Admin Approval Required'],
              ['restoreReservedStockOnCancel', 'Restore Reserved Stock on Cancel'],
              ['requireCancelReason', 'Require Cancellation Reason'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((ord as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Cancellation Deadline (Hours)</span>
              <input type="number" min={1} value={ord.cancellationDeadlineHours ?? 24} onChange={(e) => setField('cancellationDeadlineHours', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">After Processing Rule</span>
              <input value={ord.cancelAfterProcessingRule || 'Supervisor approval + restock verification'} onChange={(e) => setField('cancelAfterProcessingRule', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">After Shipment Rule</span>
              <input value={ord.cancelAfterShipmentRule || 'Mark Pending Return until courier parcel returns'} onChange={(e) => setField('cancelAfterShipmentRule', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>
          <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-bold">Cancellation Reasons</div>
            <div className="flex flex-wrap gap-1.5">
              {(ord.cancellationReasons || []).map((r, i) => (
                <span key={`${r}-${i}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                  {r}
                  <button
                    type="button"
                    onClick={() => setField('cancellationReasons', (ord.cancellationReasons || []).filter((_, idx) => idx !== i))}
                    className="text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={newReason} onChange={(e) => setNewReason(e.target.value)} placeholder="Add cancellation reason..." className="flex-1 px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]" />
              <button
                type="button"
                onClick={() => {
                  if (!newReason.trim()) return;
                  setField('cancellationReasons', [...(ord.cancellationReasons || []), newReason.trim()]);
                  setNewReason('');
                }}
                className="px-3 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white font-semibold cursor-pointer"
              >
                Add Cancellation Reason
              </button>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={() => handleSave('Saved Cancellation rules')} className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer">
              Save Cancellation Rules
            </button>
          </div>
        </div>
      )}

      {/* TAB 6: COD */}
      {tab === 'cod' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
            <div>
              <div className="font-bold text-sm">Cash on Delivery (COD) Control</div>
              <div className="text-[var(--admin-text-muted)]">High-risk orders with courier delivery success ratio below threshold require advance payment.</div>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setField('codEnabled', true)} className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white keep-white font-bold cursor-pointer">Enable COD</button>
              <button type="button" onClick={() => setField('codEnabled', false)} className="px-3 py-1.5 rounded-xl bg-rose-600 text-white keep-white font-bold cursor-pointer">Disable COD</button>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">COD Availability</span>
              <select value={ord.codAvailability || 'all_zones'} onChange={(e) => setField('codAvailability', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="all_zones">All 64 Districts</option>
                <option value="dhaka_only">Inside Dhaka Metro Only</option>
                <option value="verified_only">Verified Customers Only</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Minimum Success Ratio (%) Requiring Advance</span>
              <input type="number" min={0} max={100} value={ord.codMinSuccessRatio ?? 60} onChange={(e) => setField('codMinSuccessRatio', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">COD Order Limit (৳)</span>
              <input type="number" min={0} value={ord.codOrderLimit ?? 50000} onChange={(e) => setField('codOrderLimit', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">COD Surcharge / Fee (৳)</span>
              <input type="number" min={0} value={ord.codFee ?? 0} onChange={(e) => setField('codFee', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1 md:col-span-2">
              <span className="font-semibold text-[var(--admin-text-muted)]">COD Restrictions Note</span>
              <input value={ord.codRestrictions || ''} onChange={(e) => setField('codRestrictions', e.target.value)} placeholder="e.g. Preorders above ৳10,000 require 30% advance" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">COD Call Confirmation Required</span>
              <input type="checkbox" checked={ord.codConfirmationRequired !== false} onChange={(e) => setField('codConfirmationRequired', e.target.checked)} />
            </label>
            <label className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
              <span className="font-semibold">Require Advance Delivery Charge on COD</span>
              <input type="checkbox" checked={Boolean(ord.codAdvancePayment)} onChange={(e) => setField('codAdvancePayment', e.target.checked)} />
            </label>
          </div>
        </div>
      )}

      {/* TAB 7: RULES */}
      {tab === 'rules' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {[
              ['duplicateOrderDetection', 'Duplicate Order Detection'],
              ['samePhoneRestriction', 'Same Phone Cooldown Restriction'],
              ['stockValidation', 'Strict Checkout Stock Validation'],
              ['stockReservationEnabled', 'Stock Reservation'],
              ['reserveOnPending', 'Reserve Stock on Pending Orders'],
              ['checkoutValidation', 'Checkout Validation Guard'],
              ['preorderEnabled', 'Enable Preorder Workflow'],
              ['preorderRefundDepositOnCancel', 'Refund Preorder Deposit on Cancel'],
            ].map(([k, lbl]) => (
              <label key={k} className="flex items-center justify-between p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span className="font-semibold">{lbl}</span>
                <input type="checkbox" checked={Boolean((ord as any)[k])} onChange={(e) => setField(k as any, e.target.checked)} />
              </label>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Minimum Order Amount (৳)</span>
              <input type="number" min={0} value={ord.minOrderAmount ?? 0} onChange={(e) => setField('minOrderAmount', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Maximum Order Amount (৳)</span>
              <input type="number" min={0} value={ord.maxOrderAmount ?? 250000} onChange={(e) => setField('maxOrderAmount', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Product Quantity Limit</span>
              <input type="number" min={1} value={ord.productQuantityLimit ?? 20} onChange={(e) => setField('productQuantityLimit', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Stock Reservation Timeout (Minutes)</span>
              <input type="number" min={5} value={ord.stockReservationMinutes ?? 30} onChange={(e) => setField('stockReservationMinutes', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Unpaid Order Auto-Cancel (Minutes)</span>
              <input type="number" min={15} value={ord.unpaidAutoCancelMinutes ?? 120} onChange={(e) => setField('unpaidAutoCancelMinutes', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Default Preorder Deposit (%)</span>
              <input type="number" min={0} max={100} value={ord.preorderDepositPercent ?? 30} onChange={(e) => setField('preorderDepositPercent', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Preorder Delivery Time (Days)</span>
              <input type="number" min={1} value={ord.preorderDeliveryDays ?? 10} onChange={(e) => setField('preorderDeliveryDays', Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Preorder Balance Due Stage</span>
              <select value={ord.preorderBalanceDueStage || 'on_delivery'} onChange={(e) => setField('preorderBalanceDueStage', e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="on_delivery">Pay Balance on Delivery (COD)</option>
                <option value="before_dispatch">Pay Full Balance Before Dispatch</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--admin-text-muted)]">Order Edit Permission Role</span>
              <select value={ord.orderEditPermissionRole || 'Order Manager'} onChange={(e) => setField('orderEditPermissionRole', e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold">
                <option value="Super Admin">Super Admin Only</option>
                <option value="Admin">Admin &amp; Above</option>
                <option value="Order Manager">Order Manager &amp; Above</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </SettingsPanelShell>
  );
};
