import React, { useMemo, useState } from 'react';
import {
  HrActivityLog,
  HrCustomRoleRecord,
  Language,
  StaffMember,
} from '../../../types';
import {
  ERP_GRANULAR_PERMISSION_KEYS,
  EXCHANGE_PERMISSION_KEYS,
  GRANULAR_PERMISSION_LABELS,
  GranularPermission,
  SYSTEM_ROLES,
  UserRole,
  permissionService,
} from '../../../services/permissions/permissionsService';
import { MAIN_MENUS } from '../../../app/navigation';
import {
  Check,
  Edit3,
  History,
  Lock,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

interface HrAccessControlViewProps {
  initialTab?: 'roles' | 'permissions';
  staff: StaffMember[];
  hrCustomRoles: HrCustomRoleRecord[];
  hrActivityLogs: HrActivityLog[];
  onSaveStaff: (member: StaffMember) => void;
  onSaveHrCustomRoles?: (next: HrCustomRoleRecord[]) => void;
  onRecordActivity?: (entry: Omit<HrActivityLog, 'id' | 'timestamp'>) => void;
  userName?: string;
  userRole?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const MATRIX_MODULES = [
  'Dashboard',
  'Orders',
  'Products',
  'Inventory',
  'Customers',
  'Courier',
  'Payments & Finance',
  'Staff & HR',
  'Reports',
  'Website Settings',
  'Landing Pages',
  'Marketing',
  'Beauty Parlour',
  'API & Integrations',
  'Settings',
] as const;

const MATRIX_ACTIONS = ['View', 'Create', 'Edit', 'Delete', 'Approve', 'Export', 'Manage'] as const;
type MatrixAction = (typeof MATRIX_ACTIONS)[number];
type ModuleMatrixState = Record<string, Record<MatrixAction, boolean>>;

const ROLE_MODULE_MATRIX_KEY = 'alvina_role_module_matrix_v1';

const defaultMatrixForRole = (roleName: string): ModuleMatrixState => {
  const isExec = roleName === 'Founder' || roleName === 'Super Admin' || roleName === 'Admin';
  const def = SYSTEM_ROLES[roleName as UserRole];
  const state: ModuleMatrixState = {};
  MATRIX_MODULES.forEach((mod) => {
    const actions: Record<MatrixAction, boolean> = {
      View: isExec || (def?.allowedActions.includes('view') ?? true),
      Create: isExec || (def?.allowedActions.includes('create') ?? false),
      Edit: isExec || (def?.allowedActions.includes('edit') ?? false),
      Delete: isExec || (def?.allowedActions.includes('delete') ?? false),
      Approve: isExec || (def?.allowedActions.includes('approve') ?? false),
      Export: isExec || (def?.allowedActions.includes('export') ?? false),
      Manage: isExec || (def?.allowedActions.includes('manage_settings') ?? false),
    };
    state[mod] = actions;
  });
  return state;
};

export const HrAccessControlView: React.FC<HrAccessControlViewProps> = ({
  initialTab = 'roles',
  staff,
  hrCustomRoles,
  hrActivityLogs,
  onSaveStaff,
  onSaveHrCustomRoles,
  onRecordActivity,
  userName = 'Admin',
  userRole = 'Admin',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'roles' | 'permissions'>(initialTab);
  const [selectedRoleForOverride, setSelectedRoleForOverride] =
    useState<UserRole>('Order Manager');
  const [roleOverrideVersion, setRoleOverrideVersion] = useState(0);

  // Module x Action Matrix Overrides
  const [moduleMatrices, setModuleMatrices] = useState<Record<string, ModuleMatrixState>>(() => {
    try {
      const saved = localStorage.getItem(ROLE_MODULE_MATRIX_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Custom Role Modal
  const [customRoleModalOpen, setCustomRoleModalOpen] = useState(false);
  const [editingCustomRole, setEditingCustomRole] = useState<HrCustomRoleRecord | null>(null);
  const [crName, setCrName] = useState('');
  const [crDesc, setCrDesc] = useState('');
  const [crBaseRole, setCrBaseRole] = useState('Staff');
  const [crPerms, setCrPerms] = useState<string[]>([]);

  // Assign Role to Staff Modal
  const [assignModalRole, setAssignModalRole] = useState<{
    roleName: StaffMember['role'];
    customRoleName?: string;
    granularPermissions?: string[];
  } | null>(null);
  const [assignStaffId, setAssignStaffId] = useState<number>(staff[0]?.id || 0);

  // Role Staff Preview Modal
  const [previewRoleName, setPreviewRoleName] = useState<string | null>(null);

  // Delete Guard Confirmation
  const [deleteConfirmRole, setDeleteConfirmRole] = useState<HrCustomRoleRecord | null>(null);

  // User-specific override selector inside Permissions tab
  const [selectedStaffForOverride, setSelectedStaffForOverride] = useState<number>(0);

  const systemRoleList = useMemo(
    () => Object.values(SYSTEM_ROLES).filter((r) => r.name !== 'Custom Role'),
    []
  );

  const isLockedRole = (r: string) => r === 'Founder' || r === 'Super Admin';

  const getStaffCountForRole = (roleName: string, isCustom = false) =>
    staff.filter((s) =>
      isCustom ? s.role === 'Custom Role' && s.customRoleName === roleName : s.role === roleName
    ).length;

  const getMatrixForRole = (roleName: string): ModuleMatrixState => {
    return moduleMatrices[roleName] || defaultMatrixForRole(roleName);
  };

  const handleToggleMatrixCell = (mod: string, act: MatrixAction) => {
    if (isLockedRole(selectedRoleForOverride)) {
      onNotify?.('warning', 'Founder & Super Admin permissions are permanently unlocked.');
      return;
    }
    const current = getMatrixForRole(selectedRoleForOverride);
    const updatedRoleMatrix: ModuleMatrixState = {
      ...current,
      [mod]: {
        ...current[mod],
        [act]: !current[mod]?.[act],
      },
    };
    const next = { ...moduleMatrices, [selectedRoleForOverride]: updatedRoleMatrix };
    setModuleMatrices(next);
    try {
      localStorage.setItem(ROLE_MODULE_MATRIX_KEY, JSON.stringify(next));
    } catch {
      // ignore storage limit
    }
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Permission Updated',
      details: `Toggled ${mod} -> ${act} for role ${selectedRoleForOverride}`,
    });
  };

  const currentOverrides = permissionService.getRolePageOverridesFor(selectedRoleForOverride);
  const currentGranular = permissionService.getGranularPermissions(selectedRoleForOverride);
  void roleOverrideVersion;

  const handleToggleRolePage = (targetPageId: string) => {
    if (isLockedRole(selectedRoleForOverride)) {
      onNotify?.('warning', 'Founder & Super Admin pages are permanently unlocked.');
      return;
    }
    const next = currentOverrides.includes(targetPageId)
      ? currentOverrides.filter((id) => id !== targetPageId)
      : [...currentOverrides, targetPageId];
    permissionService.saveRolePageOverrides(selectedRoleForOverride, next);
    setRoleOverrideVersion((v) => v + 1);
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Permission Updated',
      details: `Updated page override (${targetPageId}) for ${selectedRoleForOverride}`,
    });
    onNotify?.('success', `Updated page permissions for ${selectedRoleForOverride}`);
  };

  const handleToggleGranularPerm = (perm: GranularPermission) => {
    if (isLockedRole(selectedRoleForOverride)) return;
    permissionService.toggleRoleGranularPermission(selectedRoleForOverride, perm);
    setRoleOverrideVersion((v) => v + 1);
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Permission Updated',
      details: `Toggled ${perm} for role ${selectedRoleForOverride}`,
    });
    onNotify?.('success', `Updated ${perm} for ${selectedRoleForOverride}`);
  };

  const handleResetRolePermissions = () => {
    if (isLockedRole(selectedRoleForOverride)) return;
    permissionService.saveRolePageOverrides(selectedRoleForOverride, []);
    permissionService.resetRoleGranularPermissions(selectedRoleForOverride);
    const nextMatrices = { ...moduleMatrices };
    delete nextMatrices[selectedRoleForOverride];
    setModuleMatrices(nextMatrices);
    try {
      localStorage.setItem(ROLE_MODULE_MATRIX_KEY, JSON.stringify(nextMatrices));
    } catch {
      // ignore
    }
    setRoleOverrideVersion((v) => v + 1);
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Permission Updated',
      details: `Reset permissions to default for ${selectedRoleForOverride}`,
    });
    onNotify?.('info', `Reset permissions to defaults for ${selectedRoleForOverride}`);
  };

  const openCreateCustomRole = () => {
    setEditingCustomRole(null);
    setCrName('');
    setCrDesc('');
    setCrBaseRole('Staff');
    setCrPerms([]);
    setCustomRoleModalOpen(true);
  };

  const handleSaveCustomRole = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveHrCustomRoles || !crName.trim()) return;
    const nowIso = new Date().toISOString();
    const record: HrCustomRoleRecord = {
      id: editingCustomRole?.id || `ROLE-${Date.now().toString().slice(-5)}`,
      name: crName.trim(),
      description: crDesc.trim() || `Custom role based on ${crBaseRole}`,
      baseRole: crBaseRole,
      allowedModules: SYSTEM_ROLES[crBaseRole as UserRole]?.allowedModules || ['orders'],
      allowedActions: SYSTEM_ROLES[crBaseRole as UserRole]?.allowedActions || ['view'],
      granularPermissions: crPerms,
      createdBy: editingCustomRole?.createdBy || userName,
      createdAt: editingCustomRole?.createdAt || nowIso,
      updatedAt: nowIso,
    };
    const next = editingCustomRole
      ? hrCustomRoles.map((r) => (r.id === editingCustomRole.id ? record : r))
      : [record, ...hrCustomRoles];
    onSaveHrCustomRoles(next);
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Role Changed',
      details: `${editingCustomRole ? 'Updated' : 'Created'} custom role "${record.name}"`,
    });
    setCustomRoleModalOpen(false);
    onNotify?.('success', `Custom role "${record.name}" saved.`);
  };

  const handleDeleteCustomRole = (cr: HrCustomRoleRecord) => {
    const assignedCount = getStaffCountForRole(cr.name, true);
    if (assignedCount > 0) {
      onNotify?.(
        'error',
        `Cannot delete "${cr.name}" while ${assignedCount} staff member(s) are assigned to it.`
      );
      return;
    }
    setDeleteConfirmRole(cr);
  };

  const confirmDeleteCustomRole = () => {
    if (!deleteConfirmRole || !onSaveHrCustomRoles) return;
    onSaveHrCustomRoles(hrCustomRoles.filter((r) => r.id !== deleteConfirmRole.id));
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      actionType: 'Role Changed',
      details: `Deleted unused custom role "${deleteConfirmRole.name}"`,
    });
    onNotify?.('info', `Custom role "${deleteConfirmRole.name}" deleted.`);
    setDeleteConfirmRole(null);
  };

  const handleAssignRoleToStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalRole) return;
    const target = staff.find((s) => s.id === assignStaffId);
    if (!target) return;
    if (isLockedRole(target.role) && userRole !== 'Founder' && userRole !== 'Super Admin') {
      onNotify?.('error', 'Only Founder or Super Admin can change executive accounts.');
      return;
    }
    onSaveStaff({
      ...target,
      role: assignModalRole.roleName,
      customRoleName: assignModalRole.customRoleName,
      grantedPermissions: assignModalRole.granularPermissions ?? target.grantedPermissions,
      updatedAt: new Date().toISOString(),
    });
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      targetStaffId: target.id,
      targetStaffName: target.name,
      actionType: 'Role Changed',
      details: `Assigned role "${assignModalRole.customRoleName || assignModalRole.roleName}" to ${target.name}`,
    });
    onNotify?.(
      'success',
      `Assigned ${assignModalRole.customRoleName || assignModalRole.roleName} to ${target.name}`
    );
    setAssignModalRole(null);
  };

  const selectedOverrideMember = staff.find((s) => s.id === selectedStaffForOverride) || null;
  const toggleUserGranularOverride = (perm: string) => {
    if (!selectedOverrideMember) return;
    if (isLockedRole(selectedOverrideMember.role)) {
      onNotify?.('warning', 'Founder & Super Admin accounts have full permanent access.');
      return;
    }
    const existing = selectedOverrideMember.grantedPermissions || [];
    const next = existing.includes(perm)
      ? existing.filter((k) => k !== perm)
      : [...existing, perm];
    onSaveStaff({
      ...selectedOverrideMember,
      grantedPermissions: next,
      updatedAt: new Date().toISOString(),
    });
    onRecordActivity?.({
      actorName: userName,
      actorRole: userRole,
      targetStaffId: selectedOverrideMember.id,
      targetStaffName: selectedOverrideMember.name,
      actionType: 'Permission Updated',
      details: `Updated user permission override (${perm}) for ${selectedOverrideMember.name}`,
    });
  };

  const permissionHistoryLogs = useMemo(
    () =>
      hrActivityLogs
        .filter((l) => l.actionType === 'Role Changed' || l.actionType === 'Permission Updated')
        .slice(0, 12),
    [hrActivityLogs]
  );

  const previewMembers = useMemo(() => {
    if (!previewRoleName) return [];
    return staff.filter(
      (s) => s.role === previewRoleName || s.customRoleName === previewRoleName
    );
  }, [previewRoleName, staff]);

  return (
    <div className="space-y-6">
      {/* Header + 2-Tab Bar */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'অ্যাক্সেস কন্ট্রোল (রোল ও পারমিশন)' : 'Access Control — Roles & Permissions'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage system &amp; custom roles, module-by-action matrix, per-page overrides, and user-level access.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('roles')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-colors ${
              activeTab === 'roles'
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            Roles ({systemRoleList.length + hrCustomRoles.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`px-4 py-2 rounded-xl cursor-pointer transition-colors ${
              activeTab === 'permissions'
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            Permissions Matrix
          </button>
          {onSaveHrCustomRoles && (
            <button
              type="button"
              onClick={openCreateCustomRole}
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create Role
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: ROLES */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          {/* Custom Roles */}
          {hrCustomRoles.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase text-[var(--admin-text-muted)]">
                Custom Roles ({hrCustomRoles.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                {hrCustomRoles.map((cr) => {
                  const assignedCount = getStaffCountForRole(cr.name, true);
                  return (
                    <div
                      key={cr.id}
                      className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[#831843]/40 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm">{cr.name}</div>
                          <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                            Active · Custom ({cr.baseRole})
                          </span>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] font-mono font-bold">
                          {assignedCount} Staff
                        </span>
                      </div>
                      <p className="text-[var(--admin-text-muted)]">{cr.description}</p>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        Permissions: <b>{cr.granularPermissions.length}</b> granular keys · Modules:{' '}
                        <b>{cr.allowedModules.length}</b>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--admin-border)]">
                        <button
                          type="button"
                          onClick={() => setPreviewRoleName(cr.name)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Users className="w-3 h-3" /> Staff List
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAssignModalRole({
                              roleName: 'Custom Role',
                              customRoleName: cr.name,
                              granularPermissions: cr.granularPermissions,
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" /> Assign
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCustomRole(cr);
                            setCrName(cr.name);
                            setCrDesc(cr.description);
                            setCrBaseRole(cr.baseRole);
                            setCrPerms([...cr.granularPermissions]);
                            setCustomRoleModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCustomRole(cr)}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-500 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Delete
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* System Roles */}
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase text-[var(--admin-text-muted)]">
              System Roles ({systemRoleList.length})
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              {systemRoleList.map((roleDef) => {
                const count = getStaffCountForRole(roleDef.name, false);
                const locked = isLockedRole(roleDef.name);
                return (
                  <div
                    key={roleDef.name}
                    className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-sm flex items-center gap-1.5">
                          <span>{roleDef.name}</span>
                          {locked && <Lock className="w-3.5 h-3.5 text-amber-500" />}
                        </div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500 text-[10px] font-bold">
                          Active · System Role
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] font-mono font-bold">
                        {count} Staff
                      </span>
                    </div>
                    <p className="text-[var(--admin-text-muted)]">{roleDef.description}</p>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      Modules: <b>{roleDef.allowedModules.length}</b> · Actions:{' '}
                      <b>{roleDef.allowedActions.join(', ')}</b>
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[var(--admin-border)]">
                      <button
                        type="button"
                        onClick={() => setPreviewRoleName(roleDef.name)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Users className="w-3 h-3" /> Staff ({count})
                      </button>
                      {!locked && (
                        <button
                          type="button"
                          onClick={() =>
                            setAssignModalRole({
                              roleName: roleDef.name as StaffMember['role'],
                            })
                          }
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" /> Assign
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedRoleForOverride(roleDef.name);
                          setActiveTab('permissions');
                        }}
                        className="keep-white px-2.5 py-1 rounded-lg bg-[#831843] text-white font-bold cursor-pointer"
                      >
                        Permissions →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PERMISSIONS MATRIX */}
      {activeTab === 'permissions' && (
        <div className="space-y-6 text-xs">
          {/* Role Selector + Actions */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="font-bold">Target Role:</label>
              <select
                value={selectedRoleForOverride}
                onChange={(e) => setSelectedRoleForOverride(e.target.value as UserRole)}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold"
              >
                {systemRoleList.map((r) => (
                  <option key={r.name} value={r.name}>
                    {r.name} ({getStaffCountForRole(r.name)} staff)
                  </option>
                ))}
              </select>
              {isLockedRole(selectedRoleForOverride) && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-500 font-bold flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Protected Executive Role
                </span>
              )}
            </div>
            {!isLockedRole(selectedRoleForOverride) && (
              <button
                type="button"
                onClick={handleResetRolePermissions}
                className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset to Role Defaults
              </button>
            )}
          </div>

          {/* 12 Modules x 7 Actions Matrix */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="font-bold text-sm">
              Module Capability Matrix — {selectedRoleForOverride}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-4">Module</th>
                    {MATRIX_ACTIONS.map((act) => (
                      <th key={act} className="py-2 px-3 text-center">
                        {act}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {MATRIX_MODULES.map((mod) => {
                    const rowState = getMatrixForRole(selectedRoleForOverride)[mod];
                    return (
                      <tr key={mod} className="border-b border-[var(--admin-border)]/60">
                        <td className="py-2 pr-4 font-semibold">{mod}</td>
                        {MATRIX_ACTIONS.map((act) => {
                          const enabled = Boolean(rowState?.[act]);
                          return (
                            <td key={act} className="py-2 px-3 text-center">
                              <button
                                type="button"
                                disabled={isLockedRole(selectedRoleForOverride)}
                                onClick={() => handleToggleMatrixCell(mod, act)}
                                className={`w-7 h-7 rounded-lg inline-flex items-center justify-center cursor-pointer transition-colors ${
                                  enabled
                                    ? 'keep-white bg-[#831843] text-white'
                                    : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-transparent'
                                }`}
                                aria-label={`${mod} ${act}`}
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Granular ERP & Page Overrides */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm">
                Granular RBAC Keys ({currentGranular.length} enabled)
              </div>
              <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                {[...ERP_GRANULAR_PERMISSION_KEYS, ...EXCHANGE_PERMISSION_KEYS].map((k) => {
                  const active = currentGranular.includes(k);
                  const lbl = GRANULAR_PERMISSION_LABELS[k];
                  return (
                    <label
                      key={k}
                      className="flex items-center justify-between gap-2 p-2 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer"
                    >
                      <span>{lbl ? lbl.en : k}</span>
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={isLockedRole(selectedRoleForOverride)}
                        onChange={() => handleToggleGranularPerm(k)}
                      />
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm">
                Explicit Sidebar Page Overrides ({currentOverrides.length} selected)
              </div>
              <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                {MAIN_MENUS.map((menu) => (
                  <div key={menu.id} className="space-y-1">
                    <div className="text-[10px] font-bold uppercase text-[var(--admin-text-muted)]">
                      {menu.titleEn}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {menu.pages.map((pg) => {
                        const checked = currentOverrides.includes(pg.id);
                        return (
                          <button
                            key={pg.id}
                            type="button"
                            disabled={isLockedRole(selectedRoleForOverride)}
                            onClick={() => handleToggleRolePage(pg.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] cursor-pointer ${
                              checked
                                ? 'keep-white bg-[#831843] text-white font-bold'
                                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]'
                            }`}
                          >
                            {pg.titleEn}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Per-User Permission Override */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="font-bold text-sm">User-Specific Permission Overrides</div>
              <select
                value={selectedStaffForOverride}
                onChange={(e) => setSelectedStaffForOverride(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value={0}>Select Staff Member to Customize...</option>
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.customRoleName || s.role})
                  </option>
                ))}
              </select>
            </div>
            {selectedOverrideMember && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-60 overflow-y-auto">
                {ERP_GRANULAR_PERMISSION_KEYS.slice(0, 24).map((perm) => {
                  const has = (selectedOverrideMember.grantedPermissions || []).includes(perm);
                  return (
                    <label
                      key={perm}
                      className="flex items-center justify-between p-2 rounded-xl bg-[var(--admin-surface-alt)] cursor-pointer"
                    >
                      <span className="truncate">{GRANULAR_PERMISSION_LABELS[perm]?.en || perm}</span>
                      <input
                        type="checkbox"
                        checked={has}
                        disabled={isLockedRole(selectedOverrideMember.role)}
                        onChange={() => toggleUserGranularOverride(perm)}
                      />
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Permission Change History */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-2.5">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <History className="w-4 h-4 text-[#831843]" />
              <span>Permission &amp; Role Change History</span>
            </div>
            {permissionHistoryLogs.length === 0 ? (
              <div className="p-3 text-[var(--admin-text-muted)]">
                No permission or role changes recorded yet.
              </div>
            ) : (
              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {permissionHistoryLogs.map((l) => (
                  <div
                    key={l.id}
                    className="p-2 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between gap-2"
                  >
                    <span>
                      <b>{l.actorName}</b> — {l.details}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                      {l.timestamp.slice(0, 16).replace('T', ' ')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom Role Builder Modal */}
      {customRoleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setCustomRoleModalOpen(false)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCustomRole}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h4 className="font-bold text-base">
                {editingCustomRole ? `Edit Custom Role: ${editingCustomRole.name}` : 'Create Custom Role'}
              </h4>
              <button type="button" onClick={() => setCustomRoleModalOpen(false)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Role Name *</label>
                <input
                  type="text"
                  required
                  value={crName}
                  onChange={(e) => setCrName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Base Role Template</label>
                <select
                  value={crBaseRole}
                  onChange={(e) => setCrBaseRole(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {systemRoleList
                    .filter((r) => !isLockedRole(r.name))
                    .map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={crDesc}
                  onChange={(e) => setCrDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div>
              <div className="font-bold mb-2">Select Granular Permissions ({crPerms.length})</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto">
                {ERP_GRANULAR_PERMISSION_KEYS.map((k) => {
                  const checked = crPerms.includes(k);
                  return (
                    <label
                      key={k}
                      className="flex items-center justify-between p-2 rounded-lg bg-[var(--admin-surface-alt)] cursor-pointer"
                    >
                      <span className="truncate">{GRANULAR_PERMISSION_LABELS[k]?.en || k}</span>
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setCrPerms((prev) =>
                            prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]
                          )
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomRoleModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Role
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign Role Modal */}
      {assignModalRole && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setAssignModalRole(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleAssignRoleToStaff}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
          >
            <h4 className="font-bold text-base">
              Assign Role: {assignModalRole.customRoleName || assignModalRole.roleName}
            </h4>
            <select
              value={assignStaffId}
              onChange={(e) => setAssignStaffId(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} (Current: {s.customRoleName || s.role})
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalRole(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Assign Role
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Role-wise Staff List Modal */}
      {previewRoleName && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewRoleName(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base">Staff in Role: {previewRoleName}</h4>
              <button type="button" onClick={() => setPreviewRoleName(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {previewMembers.length === 0 ? (
              <div className="p-4 text-center text-[var(--admin-text-muted)]">
                No staff assigned to this role.
              </div>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {previewMembers.map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between"
                  >
                    <div>
                      <div className="font-bold">{m.name}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{m.email}</div>
                    </div>
                    <span className="font-bold">{m.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete Guard Confirmation Modal */}
      {deleteConfirmRole && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setDeleteConfirmRole(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
          >
            <h4 className="font-bold text-base">Delete Custom Role "{deleteConfirmRole.name}"?</h4>
            <p className="text-[var(--admin-text-muted)]">
              This custom role currently has 0 assigned staff members and can be removed safely.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmRole(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteCustomRole}
                className="keep-white px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
