import React, { useState } from 'react';
import { Save, Settings2 } from 'lucide-react';
import type { SheetManagementSettings, SheetManagementStateBundle } from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';

interface Props {
  state: SheetManagementStateBundle;
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const SheetSettingsPage: React.FC<Props> = ({ state, onStateUpdated, onNotify }) => {
  const [form, setForm] = useState<SheetManagementSettings>(state.settings);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await sheetManagementApi.saveSettings(form);
      onStateUpdated(res.state);
      onNotify?.('success', 'Sheet Management settings saved.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-6 space-y-5 text-xs">
      <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-4">
        <div className="flex items-center gap-2">
          <Settings2 className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
          <div>
            <h3 className="text-base font-bold text-[var(--admin-text)]">Sheet Management Policy Settings</h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Configure sync cadence, conflict resolution rules, backup safety, duplicate checks, and formatting.
            </p>
          </div>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className="block font-semibold mb-1">Default Google Account</label>
          <select
            value={form.defaultGoogleAccountId || ''}
            onChange={(e) => setForm({ ...form, defaultGoogleAccountId: e.target.value || undefined })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="">None Selected</option>
            {state.googleAccounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.displayName} ({a.email})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Default Sync Mode</label>
          <select
            value={form.defaultSyncMode}
            onChange={(e) => setForm({ ...form, defaultSyncMode: e.target.value as any })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="two_way">Two-Way Live Sync</option>
            <option value="sheet_to_dashboard">Google Sheet → Dashboard</option>
            <option value="dashboard_to_sheet">Dashboard → Google Sheet</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Auto-Sync Interval</label>
          <select
            value={form.syncIntervalMinutes}
            onChange={(e) => setForm({ ...form, syncIntervalMinutes: Number(e.target.value) as any })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value={5}>Every 5 minutes</option>
            <option value={15}>Every 15 minutes</option>
            <option value={30}>Every 30 minutes</option>
            <option value={60}>Every 60 minutes</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Conflict Resolution Policy</label>
          <select
            value={form.conflictPolicy}
            onChange={(e) => setForm({ ...form, conflictPolicy: e.target.value as any })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="flag_for_review">Flag for Side-by-Side Review (Recommended)</option>
            <option value="sheet_wins">Google Sheet Always Wins</option>
            <option value="dashboard_wins">ALVINA Dashboard Always Wins</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Import Image Handling</label>
          <select
            value={form.importImageHandling}
            onChange={(e) => setForm({ ...form, importImageHandling: e.target.value as any })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="preserve_url">Preserve Remote / Data URL</option>
            <option value="upload_data_url">Convert to Data URL</option>
            <option value="skip_invalid">Skip Invalid Image URLs</option>
          </select>
        </div>

        <div>
          <label className="block font-semibold mb-1">Date Format</label>
          <select
            value={form.dateFormat}
            onChange={(e) => setForm({ ...form, dateFormat: e.target.value as any })}
            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            <option value="DD/MM/YYYY">DD/MM/YYYY</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        {[
          { key: 'autoSyncEnabled', label: 'Enable scheduled background auto-sync' },
          { key: 'duplicatePhoneDetection', label: 'Detect duplicate customer phone numbers on import' },
          { key: 'backupBeforeOverwrite', label: 'Create automatic pre-sync backup snapshot before writes' },
          { key: 'notifyOnSyncFailure', label: 'Show admin alerts when sync fails or OAuth token expires' },
        ].map((item) => (
          <label
            key={item.key}
            className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center gap-2.5 font-semibold text-[var(--admin-text)] cursor-pointer"
          >
            <input
              type="checkbox"
              checked={Boolean((form as any)[item.key])}
              onChange={(e) => setForm({ ...form, [item.key]: e.target.checked })}
            />
            <span>{item.label}</span>
          </label>
        ))}
      </div>
    </form>
  );
};
