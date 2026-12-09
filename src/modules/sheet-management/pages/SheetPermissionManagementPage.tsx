import React, { useState } from 'react';
import { Check, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import type {
  SheetManagementStateBundle,
  SheetPermissionAction,
  StaffMember,
} from '../../../types';
import { sheetManagementApi } from '../../../services/api/sheetManagementApi';
import { permissionService } from '../../../services/permissions/permissionsService';

const ALL_ACTIONS: Array<{ id: SheetPermissionAction; label: string }> = [
  { id: 'view', label: 'View Sheet' },
  { id: 'add', label: 'Add Row' },
  { id: 'edit', label: 'Edit Cells & Tabs' },
  { id: 'delete', label: 'Delete Row/Tab' },
  { id: 'import', label: 'Import (.xlsx/.csv)' },
  { id: 'export', label: 'Export Sheet' },
  { id: 'manage_sync', label: 'Trigger Sync' },
  { id: 'manage_settings', label: 'Manage Sheet Settings' },
  { id: 'manage_access', label: 'Manage Access' },
];

interface Props {
  state: SheetManagementStateBundle;
  staff: StaffMember[];
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: SheetManagementStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const SheetPermissionManagementPage: React.FC<Props> = ({
  state,
  staff,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNotify,
}) => {
  const canManageAccess = permissionService.hasPermission(
    userRole,
    'sm.permissions.manage',
    staffGrantedPermissions
  );

  const [spreadsheetId, setSpreadsheetId] = useState(state.spreadsheets[0]?.id || '');
  const [staffId, setStaffId] = useState(staff[0]?.id ? String(staff[0].id) : '');
  const [selectedActions, setSelectedActions] = useState<SheetPermissionAction[]>(['view', 'add', 'edit']);
  const [saving, setSaving] = useState(false);

  const toggleAction = (action: SheetPermissionAction) => {
    setSelectedActions((prev) =>
      prev.includes(action) ? prev.filter((a) => a !== action) : [...prev, action]
    );
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!spreadsheetId || !staffId) {
      onNotify?.('warning', 'Select both a spreadsheet and a staff user.');
      return;
    }
    setSaving(true);
    try {
      const res = await sheetManagementApi.savePermission({
        spreadsheetId,
        staffId,
        actions: selectedActions,
        active: true,
      });
      onStateUpdated(res.state);
      onNotify?.('success', `Updated spreadsheet access rule for ${res.permission.staffName}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Permission update failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleRevoke = async (permId: string) => {
    try {
      const res = await sheetManagementApi.revokePermission(permId);
      onStateUpdated(res.state);
      onNotify?.('info', 'Staff spreadsheet permission revoked immediately.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to revoke permission.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0F2342] dark:text-[#60A5FA]" />
              Per-Spreadsheet Staff Access Matrix
            </h3>
            <p className="text-xs text-[var(--admin-text-muted)]">
              Grant or revoke View, Add, Edit, Delete, Import, Export, Sync, and Settings permissions per staff user per spreadsheet. Enforced server-side on every API call.
            </p>
          </div>
          {!canManageAccess && (
            <span className="px-3 py-1 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300 text-xs font-bold flex items-center gap-1">
              <Lock className="w-3.5 h-3.5" /> Read Only
            </span>
          )}
        </div>

        <form onSubmit={handleSaveRule} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Target Spreadsheet</label>
              <select
                disabled={!canManageAccess}
                value={spreadsheetId}
                onChange={(e) => setSpreadsheetId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {state.spreadsheets.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Staff Member / Role</label>
              <select
                disabled={!canManageAccess}
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                {staff.length === 0 ? (
                  <option value="">No staff accounts found in HR</option>
                ) : (
                  staff.map((m) => (
                    <option key={m.id} value={String(m.id)}>
                      {m.name} — {m.role} ({m.status})
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-2">Allowed Actions</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {ALL_ACTIONS.map((act) => {
                const checked = selectedActions.includes(act.id);
                return (
                  <button
                    key={act.id}
                    type="button"
                    disabled={!canManageAccess}
                    onClick={() => toggleAction(act.id)}
                    className={`px-3 py-2 rounded-xl border text-left font-semibold flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#0F2342] text-white keep-white border-[#0F2342]'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
                    }`}
                  >
                    <span>{act.label}</span>
                    {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!canManageAccess || saving || staff.length === 0}
              className="px-4 py-2 rounded-xl bg-[#0F2342] hover:bg-[#173461] text-white keep-white font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Save Access Rule
            </button>
          </div>
        </form>
      </div>

      {/* Active & Revoked Permission Rules Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--admin-border)] flex items-center justify-between">
          <h4 className="text-sm font-bold text-[var(--admin-text)]">
            Configured Spreadsheet Permissions ({state.permissions.length})
          </h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
              <tr>
                <th className="p-3.5">Staff Member</th>
                <th className="p-3.5">Spreadsheet</th>
                <th className="p-3.5">Granted Actions</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {state.permissions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[var(--admin-text-muted)]">
                    No explicit spreadsheet overrides set yet. Global role permissions apply until you assign per-sheet rules above.
                  </td>
                </tr>
              ) : (
                state.permissions.map((perm) => (
                  <tr key={perm.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3.5">
                      <div className="font-bold text-[var(--admin-text)]">{perm.staffName}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{perm.staffRole}</div>
                    </td>
                    <td className="p-3.5 font-semibold text-[var(--admin-text)]">{perm.spreadsheetTitle}</td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap gap-1">
                        {perm.actions.map((a) => (
                          <span
                            key={a}
                            className="px-2 py-0.5 rounded-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]"
                          >
                            {a}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="p-3.5">
                      {perm.active ? (
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold">
                          Active
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 text-[11px] font-bold">
                          Revoked {perm.revokedAt ? `(${new Date(perm.revokedAt).toLocaleDateString()})` : ''}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 text-right">
                      {perm.active && canManageAccess && (
                        <button
                          type="button"
                          onClick={() => handleRevoke(perm.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-600 text-rose-600 hover:text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
