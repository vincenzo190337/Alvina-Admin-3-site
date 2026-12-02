import React, { useMemo, useState } from 'react';
import {
  HrOffboardingRecord,
  Language,
  PayrollRecord,
  StaffMember,
} from '../../../types';
import { auditService } from '../../../services/audit/auditService';
import {
  CheckCircle2,
  Circle,
  DollarSign,
  FileCheck,
  Plus,
  ShieldOff,
  UserMinus,
} from 'lucide-react';

interface HrOffboardingViewProps {
  offboardings: HrOffboardingRecord[];
  staff: StaffMember[];
  payrollRecords: PayrollRecord[];
  onSaveOffboardings: (next: HrOffboardingRecord[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onStaffStatusTransition?: (payload: {
    staffIds: number[];
    targetStatus: 'Active' | 'Inactive';
    reason: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userRole?: string;
  lang?: Language;
}

const DEFAULT_RETURN_ITEMS = [
  'Staff ID Card',
  'Showroom / Office Keys',
  'Company Laptop / Tablet',
  'POS / Handheld Device',
];
const EXIT_DOCUMENT_OPTIONS = [
  'Release Letter',
  'Experience Letter',
  'Final Settlement Slip',
  'NOC',
];
const DEFAULT_CLEARANCE_STEPS = [
  { id: 'clr-access', label: 'Account Access Revocation', completed: false },
  { id: 'clr-equip', label: 'Equipment Return Verification', completed: false },
  { id: 'clr-docs', label: 'Documents Clearance', completed: false },
  { id: 'clr-pay', label: 'Pending Payments Cleared', completed: false },
  { id: 'clr-payroll', label: 'Payroll Final Settlement', completed: false },
  { id: 'clr-handover', label: 'Role & Task Handover', completed: false },
  { id: 'clr-final', label: 'Final HR Approval', completed: false },
];

const isProtectedExecutive = (role: string) => role === 'Founder' || role === 'Super Admin';

export const HrOffboardingView: React.FC<HrOffboardingViewProps> = ({
  offboardings,
  staff,
  payrollRecords,
  onSaveOffboardings,
  onSaveStaff,
  onStaffStatusTransition,
  onNotify,
  userName = 'Admin',
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [tab, setTab] = useState<'active' | 'history'>('active');
  const [showForm, setShowForm] = useState(false);

  const activeStaffOptions = staff.filter((s) => s.status === 'Active' && !isProtectedExecutive(s.role));
  const [selectedStaffId, setSelectedStaffId] = useState<number>(
    activeStaffOptions[0]?.id || staff[0]?.id || 0
  );
  const [exitType, setExitType] = useState<HrOffboardingRecord['exitType']>('Resignation');
  const [noticeDate, setNoticeDate] = useState(todayStr);
  const [exitDate, setExitDate] = useState(todayStr);
  const [responsibleHr, setResponsibleHr] = useState(userName);
  const [reason, setReason] = useState('');
  const [outstandingDues, setOutstandingDues] = useState(0);
  const [advanceSettlement, setAdvanceSettlement] = useState(0);

  // Deactivation confirmation modal for executive protection + mandatory reason
  const [confirmDeactivateRec, setConfirmDeactivateRec] = useState<HrOffboardingRecord | null>(null);
  const [deactivateReason, setDeactivateReason] = useState('');

  const pendingSalaryByStaffId = useMemo(() => {
    const map = new Map<number, number>();
    payrollRecords
      .filter((p) => p.status !== 'Paid')
      .forEach((p) => {
        map.set(p.staffId, (map.get(p.staffId) || 0) + (p.netPayable || 0));
      });
    return map;
  }, [payrollRecords]);

  const handleInitiateOffboarding = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === selectedStaffId) || activeStaffOptions[0];
    if (!member || !reason.trim()) return;
    if (isProtectedExecutive(member.role)) {
      onNotify?.('error', 'Founder and Super Admin accounts cannot be offboarded/deactivated.');
      return;
    }
    if (offboardings.some((o) => o.staffId === member.id && o.status !== 'Completed')) {
      onNotify?.('info', `Active offboarding already exists for ${member.name}`);
      return;
    }

    const pendingPay = pendingSalaryByStaffId.get(member.id) ?? (member.salaryAmount || 0);
    const rec: HrOffboardingRecord = {
      id: `OFF-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      staffRole: member.customRoleName || member.role,
      department: member.department || 'Operations',
      responsibleHr: responsibleHr.trim() || userName,
      exitType,
      noticeDate,
      exitDate,
      reason: reason.trim(),
      pendingSalary: pendingPay,
      outstandingDues: Number(outstandingDues) || 0,
      advanceSettlement: Number(advanceSettlement) || 0,
      companyItems: DEFAULT_RETURN_ITEMS.map((itemName, idx) => ({
        id: `ret-${idx}`,
        itemName,
        returned: false,
      })),
      clearanceChecklist: DEFAULT_CLEARANCE_STEPS.map((s) => ({ ...s })),
      accountAccessDisabled: member.status === 'Inactive',
      exitDocumentsIssued: [],
      status: 'Initiated',
      updatedAt: new Date().toISOString(),
    };

    onSaveOffboardings([rec, ...offboardings]);
    auditService.logEvent({
      entityType: 'staff',
      entityId: String(member.id),
      action: 'CREATE',
      changedBy: { userId: userName, userName, role: userRole },
      details: `Initiated offboarding (${exitType}) for ${member.name}`,
    });
    setReason('');
    setShowForm(false);
    onNotify?.('success', `Initiated offboarding for ${member.name}`);
  };

  const handleToggleItem = (offId: string, itemId: string) => {
    const next = offboardings.map((rec) => {
      if (rec.id !== offId) return rec;
      const companyItems = rec.companyItems.map((it) =>
        it.id === itemId ? { ...it, returned: !it.returned } : it
      );
      return { ...rec, companyItems, updatedAt: new Date().toISOString() };
    });
    onSaveOffboardings(next);
  };

  const handleToggleClearance = (offId: string, stepId: string) => {
    const next = offboardings.map((rec) => {
      if (rec.id !== offId) return rec;
      const base = rec.clearanceChecklist || DEFAULT_CLEARANCE_STEPS.map((s) => ({ ...s }));
      const clearanceChecklist = base.map((st) =>
        st.id === stepId ? { ...st, completed: !st.completed } : st
      );
      return { ...rec, clearanceChecklist, updatedAt: new Date().toISOString() };
    });
    onSaveOffboardings(next);
  };

  const handleToggleDoc = (offId: string, docName: string) => {
    const next = offboardings.map((rec) => {
      if (rec.id !== offId) return rec;
      const exists = rec.exitDocumentsIssued.includes(docName);
      const exitDocumentsIssued = exists
        ? rec.exitDocumentsIssued.filter((d) => d !== docName)
        : [...rec.exitDocumentsIssued, docName];
      return { ...rec, exitDocumentsIssued, updatedAt: new Date().toISOString() };
    });
    onSaveOffboardings(next);
  };

  const handleUpdateRecord = (offId: string, patch: Partial<HrOffboardingRecord>) => {
    const next = offboardings.map((rec) =>
      rec.id === offId ? { ...rec, ...patch, updatedAt: new Date().toISOString() } : rec
    );
    onSaveOffboardings(next);
  };

  const executeDisableStaffAccess = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmDeactivateRec) return;
    const member = staff.find((s) => s.id === confirmDeactivateRec.staffId);
    if (member && isProtectedExecutive(member.role)) {
      onNotify?.('error', 'Founder and Super Admin accounts cannot be deactivated.');
      setConfirmDeactivateRec(null);
      return;
    }
    const finalReason = deactivateReason.trim() || `${confirmDeactivateRec.exitType}: ${confirmDeactivateRec.reason}`;
    if (onStaffStatusTransition) {
      const res = await onStaffStatusTransition({
        staffIds: [confirmDeactivateRec.staffId],
        targetStatus: 'Inactive',
        reason: finalReason,
      });
      if (!res.ok) {
        onNotify?.('error', res.error || 'Failed to deactivate staff account.');
        return;
      }
    } else if (member) {
      onSaveStaff({
        ...member,
        status: 'Inactive',
        isActiveStatus: false,
        deactivationReason: finalReason,
        lastInactiveAt: new Date().toISOString(),
      });
    }
    handleUpdateRecord(confirmDeactivateRec.id, { accountAccessDisabled: true });
    onNotify?.('warning', `Disabled account access for ${confirmDeactivateRec.staffName}`);
    setConfirmDeactivateRec(null);
    setDeactivateReason('');
  };

  const visibleRecords = offboardings.filter((o) =>
    tab === 'history' ? o.status === 'Completed' : o.status !== 'Completed'
  );
  const inactiveStaff = staff.filter((s) => s.status === 'Inactive');

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserMinus className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'অফবোর্ডিং ও ক্লিয়ারেন্স' : 'Employee Offboarding & 7-Step Clearance'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage resignations, 7-step clearance checklist, asset returns, final payroll settlement, and guarded account deactivation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Initiate Offboarding</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleInitiateOffboarding}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {activeStaffOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role} - {s.department || 'Operations'})
                </option>
              ))}
            </select>
            <select
              value={exitType}
              onChange={(e) => setExitType(e.target.value as HrOffboardingRecord['exitType'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Resignation">Resignation</option>
              <option value="Termination">Termination</option>
              <option value="End of Contract">End of Contract</option>
              <option value="Mutual">Mutual</option>
            </select>
            <input
              type="text"
              required
              placeholder="Exit Reason *"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Notice Date
              </label>
              <input
                type="date"
                value={noticeDate}
                onChange={(e) => setNoticeDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Last Working / Exit Date
              </label>
              <input
                type="date"
                value={exitDate}
                onChange={(e) => setExitDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Responsible HR
              </label>
              <input
                type="text"
                value={responsibleHr}
                onChange={(e) => setResponsibleHr(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Dues Deduction (৳)
              </label>
              <input
                type="number"
                min={0}
                value={outstandingDues}
                onChange={(e) => setOutstandingDues(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Advance Settlement (৳)
              </label>
              <input
                type="number"
                min={0}
                value={advanceSettlement}
                onChange={(e) => setAdvanceSettlement(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              Create Offboarding Case
            </button>
          </div>
        </form>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`px-3.5 py-2 rounded-xl cursor-pointer ${
            tab === 'active'
              ? 'keep-white bg-[#831843] text-white font-bold'
              : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
          }`}
        >
          Active Exit Cases ({offboardings.filter((o) => o.status !== 'Completed').length})
        </button>
        <button
          type="button"
          onClick={() => setTab('history')}
          className={`px-3.5 py-2 rounded-xl cursor-pointer ${
            tab === 'history'
              ? 'keep-white bg-[#831843] text-white font-bold'
              : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
          }`}
        >
          Employment History ({offboardings.filter((o) => o.status === 'Completed').length + inactiveStaff.length})
        </button>
      </div>

      {/* Cases */}
      <div className="space-y-4">
        {visibleRecords.length === 0 ? (
          <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
            {tab === 'active' ? 'No active offboarding cases.' : 'No completed offboarding cases yet.'}
          </div>
        ) : (
          visibleRecords.map((rec) => {
            const netFinal = rec.pendingSalary - rec.outstandingDues - rec.advanceSettlement;
            const clearanceSteps = rec.clearanceChecklist || DEFAULT_CLEARANCE_STEPS;
            return (
              <div
                key={rec.id}
                className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#831843] font-bold">
                        {rec.id}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-500">
                        {rec.exitType}
                      </span>
                    </div>
                    <h4 className="text-base font-bold mt-0.5">
                      {rec.staffName} ({rec.staffRole}) · {rec.department || 'Operations'}
                    </h4>
                    <div className="text-[var(--admin-text-muted)]">
                      Notice: {rec.noticeDate} • Exit Date: {rec.exitDate} • HR:{' '}
                      {rec.responsibleHr || userName} • Reason: {rec.reason}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={rec.status}
                      onChange={(e) =>
                        handleUpdateRecord(rec.id, {
                          status: e.target.value as HrOffboardingRecord['status'],
                        })
                      }
                      className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      <option value="Initiated">Initiated</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Pending Clearance">Pending Clearance</option>
                      <option value="Notice Period">Notice Period</option>
                      <option value="Exit Interview">Exit Interview</option>
                      <option value="Settlement Pending">Settlement Pending</option>
                      <option value="Completed">Completed</option>
                    </select>
                    <button
                      type="button"
                      disabled={rec.accountAccessDisabled}
                      onClick={() => {
                        setConfirmDeactivateRec(rec);
                        setDeactivateReason(`${rec.exitType}: ${rec.reason}`);
                      }}
                      className={`px-3 py-1.5 rounded-xl font-bold inline-flex items-center gap-1 ${
                        rec.accountAccessDisabled
                          ? 'bg-emerald-500/20 text-emerald-500 cursor-default'
                          : 'keep-white bg-rose-600 text-white cursor-pointer'
                      }`}
                    >
                      <ShieldOff className="w-3.5 h-3.5" />
                      <span>
                        {rec.accountAccessDisabled ? 'Access Disabled' : 'Deactivate Account'}
                      </span>
                    </button>
                  </div>
                </div>

                {/* 7-Item Clearance Checklist */}
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] space-y-2">
                  <div className="font-bold">7-Step Clearance Checklist</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {clearanceSteps.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => handleToggleClearance(rec.id, st.id)}
                        className={`p-2 rounded-lg text-left flex items-center gap-2 cursor-pointer ${
                          st.completed
                            ? 'bg-emerald-500/15 text-emerald-500 font-semibold'
                            : 'bg-[var(--admin-surface)] border border-[var(--admin-border)]'
                        }`}
                      >
                        {st.completed ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Circle className="w-3.5 h-3.5 shrink-0 text-[var(--admin-text-muted)]" />
                        )}
                        <span className="truncate">{st.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Settlement & Exit Interview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                    <div className="font-bold flex items-center gap-1.5">
                      <DollarSign className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Final Settlement Calculation</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[10px] text-[var(--admin-text-muted)]">
                          Pending Salary (৳)
                        </label>
                        <input
                          type="number"
                          value={rec.pendingSalary}
                          onChange={(e) =>
                            handleUpdateRecord(rec.id, { pendingSalary: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[var(--admin-text-muted)]">
                          Outstanding Dues (৳)
                        </label>
                        <input
                          type="number"
                          value={rec.outstandingDues}
                          onChange={(e) =>
                            handleUpdateRecord(rec.id, { outstandingDues: Number(e.target.value) })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] text-[var(--admin-text-muted)]">
                          Advance Settlement (৳)
                        </label>
                        <input
                          type="number"
                          value={rec.advanceSettlement}
                          onChange={(e) =>
                            handleUpdateRecord(rec.id, {
                              advanceSettlement: Number(e.target.value),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                        />
                      </div>
                      <div className="flex flex-col justify-end">
                        <span className="text-[10px] text-[var(--admin-text-muted)]">
                          Net Final Payable
                        </span>
                        <span
                          className={`text-base font-black font-mono tabular-nums ${
                            netFinal >= 0 ? 'text-emerald-500' : 'text-rose-500'
                          }`}
                        >
                          ৳{netFinal.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                    <div className="font-bold">Exit Interview &amp; Documents</div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="date"
                        value={rec.exitInterviewDate || ''}
                        onChange={(e) =>
                          handleUpdateRecord(rec.id, { exitInterviewDate: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                      <input
                        type="text"
                        placeholder="Interview Feedback / Notes"
                        value={rec.exitInterviewNotes || ''}
                        onChange={(e) =>
                          handleUpdateRecord(rec.id, { exitInterviewNotes: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {EXIT_DOCUMENT_OPTIONS.map((docName) => {
                        const issued = rec.exitDocumentsIssued.includes(docName);
                        return (
                          <button
                            key={docName}
                            type="button"
                            onClick={() => handleToggleDoc(rec.id, docName)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer ${
                              issued
                                ? 'bg-emerald-500/20 text-emerald-500'
                                : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                            }`}
                          >
                            <FileCheck className="w-3 h-3" />
                            <span>{docName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Company Items Return */}
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--admin-border)]">
                  {rec.companyItems.map((it) => (
                    <button
                      key={it.id}
                      type="button"
                      onClick={() => handleToggleItem(rec.id, it.id)}
                      className={`px-3 py-1.5 rounded-xl inline-flex items-center gap-1.5 cursor-pointer ${
                        it.returned
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]'
                      }`}
                    >
                      {it.returned ? (
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                      )}
                      <span>{it.itemName}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}

        {tab === 'history' && inactiveStaff.length > 0 && (
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-4 border-b border-[var(--admin-border)] font-bold">
              Inactive / Former Staff Directory
            </div>
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)]">
                <tr>
                  <th className="p-3.5">Staff</th>
                  <th className="p-3.5">Role</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Deactivated At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {inactiveStaff.map((s) => (
                  <tr key={s.id}>
                    <td className="p-3.5 font-bold">{s.name}</td>
                    <td className="p-3.5 text-[var(--admin-text-muted)]">{s.role}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-500">
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono text-[var(--admin-text-muted)]">
                      {s.lastInactiveAt?.slice(0, 10) || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Guarded Deactivation Modal */}
      {confirmDeactivateRec && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConfirmDeactivateRec(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={executeDisableStaffAccess}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4"
          >
            <h4 className="font-bold text-base">
              Deactivate Account — {confirmDeactivateRec.staffName}?
            </h4>
            <p className="text-[var(--admin-text-muted)]">
              This preserves full HR, attendance, and payroll history while permanently blocking ERP login until reactivated by Founder/Super Admin.
            </p>
            <div>
              <label className="block font-semibold mb-1">Mandatory Deactivation Reason *</label>
              <input
                type="text"
                required
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeactivateRec(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
              >
                Confirm Deactivation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
