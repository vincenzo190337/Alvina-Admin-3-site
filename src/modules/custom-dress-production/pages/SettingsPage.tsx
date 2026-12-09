import React, { useState } from 'react';
import { Save, Settings2 } from 'lucide-react';
import type { CustomDressStateBundle } from '../../../types';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';

interface SettingsPageProps {
  state: CustomDressStateBundle;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  state,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNotify,
}) => {
  const canManage = permissionService.hasPermission(userRole, 'cdp.settings.manage', staffGrantedPermissions);
  const [form, setForm] = useState({ ...state.settings });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await customDressApi.saveSettings(form);
      onStateUpdated(res.state);
      onNotify?.('success', 'Saved Custom Dress Production workflow settings.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-4xl">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Settings2 className="w-5 h-5 text-pink-600" />
            <span>Custom Dress Production Settings</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Configure order/invoice numbering, default artisan piece rates, partial receiving rules, and QC/address billing gates.
          </p>
        </div>
        {canManage && (
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer">
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        )}
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Order Number Prefix</label>
          <input value={form.orderPrefix} onChange={(e) => setForm((f) => ({ ...f, orderPrefix: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Next Order Sequence</label>
          <input type="number" min={1} value={form.nextOrderNumber} onChange={(e) => setForm((f) => ({ ...f, nextOrderNumber: Number(e.target.value) || 1 }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Production Lead Days</label>
          <input type="number" min={1} value={form.defaultProductionDays} onChange={(e) => setForm((f) => ({ ...f, defaultProductionDays: Number(e.target.value) || 7 }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Invoice Number Prefix</label>
          <input value={form.invoicePrefix} onChange={(e) => setForm((f) => ({ ...f, invoicePrefix: e.target.value }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Next Invoice Sequence</label>
          <input type="number" min={1} value={form.nextInvoiceNumber} onChange={(e) => setForm((f) => ({ ...f, nextInvoiceNumber: Number(e.target.value) || 1 }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Karigor Rate / pc (৳)</label>
          <input type="number" min={0} value={form.defaultKarigorRate} onChange={(e) => setForm((f) => ({ ...f, defaultKarigorRate: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
        </div>
        <div>
          <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Tailor Rate / pc (৳)</label>
          <input type="number" min={0} value={form.defaultTailorRate} onChange={(e) => setForm((f) => ({ ...f, defaultTailorRate: Number(e.target.value) || 0 }))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
        </div>
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs">
        <h3 className="font-bold text-sm">Workflow & Integrity Guardrails</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowPartialProductionReceiving} onChange={(e) => setForm((f) => ({ ...f, allowPartialProductionReceiving: e.target.checked }))} />
            <span>Allow Partial Karigor Production Receiving</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowPartialTailorReceiving} onChange={(e) => setForm((f) => ({ ...f, allowPartialTailorReceiving: e.target.checked }))} />
            <span>Allow Partial Tailor Sewing Receiving</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowPartialPayment} onChange={(e) => setForm((f) => ({ ...f, allowPartialPayment: e.target.checked }))} />
            <span>Allow Partial Karigor & Tailor Payouts</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.allowDuplicatePhoneWarningOnly} onChange={(e) => setForm((f) => ({ ...f, allowDuplicatePhoneWarningOnly: e.target.checked }))} />
            <span>Warn on Duplicate Phone Without Auto-Merging Different Customers</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.requireQcPassBeforeBilling} onChange={(e) => setForm((f) => ({ ...f, requireQcPassBeforeBilling: e.target.checked }))} />
            <span>Require Quality Check Approval Before Final Invoice Generation</span>
          </label>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.requireManualAddressBeforeBilling} onChange={(e) => setForm((f) => ({ ...f, requireManualAddressBeforeBilling: e.target.checked }))} />
            <span>Require Confirmed Manual Delivery Address Before Final Invoice</span>
          </label>
        </div>
      </div>
    </form>
  );
};
