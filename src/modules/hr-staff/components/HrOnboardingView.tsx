import React, { useMemo, useState } from 'react';
import {
  HrOnboardingChecklistItem,
  HrOnboardingRecord,
  Language,
  StaffMember,
} from '../../../types';
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  Plus,
  Shield,
  UserCheck,
} from 'lucide-react';

interface HrOnboardingViewProps {
  onboardings: HrOnboardingRecord[];
  staff: StaffMember[];
  onSaveOnboardings: (next: HrOnboardingRecord[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const DEFAULT_CHECKLIST: Omit<HrOnboardingChecklistItem, 'completed'>[] = [
  { id: 'chk-1', label: '1. Employee Info Verification', category: 'Joining', assignedTo: 'HR Desk' },
  { id: 'chk-2', label: '2. ERP Account Creation & Credentials', category: 'Account Setup', assignedTo: 'Admin' },
  { id: 'chk-3', label: '3. Role, Department & Permission Assignment', category: 'Assignment', assignedTo: 'Admin' },
  { id: 'chk-4', label: '4. Signed Appointment Letter & Contract', category: 'Joining', assignedTo: 'HR Desk' },
  { id: 'chk-5', label: '5. Identity, NID & Emergency Contact Documents', category: 'Documents', assignedTo: 'HR Desk' },
  { id: 'chk-6', label: '6. Initial ERP / POS / Product Training', category: 'Training', assignedTo: 'Team Lead' },
  { id: 'chk-7', label: '7. Equipment & ID Card Issuance', category: 'Equipment', assignedTo: 'Operations' },
  { id: 'chk-8', label: '8. Showroom / HQ Orientation & Briefing', category: 'Orientation', assignedTo: 'Operations' },
  { id: 'chk-9', label: '9. Reporting Manager Assignment & Intro', category: 'Assignment', assignedTo: 'Manager' },
];

const STAFF_ROLE_OPTIONS: StaffMember['role'][] = [
  'Super Admin',
  'Admin',
  'HR Manager',
  'Manager',
  'Staff',
  'Showroom Staff',
  'Order Manager',
  'Product Manager',
  'Inventory & Stock Manager',
  'Delivery & Courier Manager',
  'Customer Support Executive',
  'Marketing & Growth',
  'Accounts Manager',
];

export const HrOnboardingView: React.FC<HrOnboardingViewProps> = ({
  onboardings,
  staff,
  onSaveOnboardings,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [selectedStaffId, setSelectedStaffId] = useState<number>(staff[0]?.id || 0);
  const [department, setDepartment] = useState('Operations');
  const [joiningDate, setJoiningDate] = useState(todayStr);
  const [mentorName, setMentorName] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | HrOnboardingRecord['status']>('ALL');
  const [customItemText, setCustomItemText] = useState<Record<string, string>>({});
  const [customAssigneeText, setCustomAssigneeText] = useState<Record<string, string>>({});

  const staffById = useMemo(() => {
    const map = new Map<number, StaffMember>();
    staff.forEach((s) => map.set(s.id, s));
    return map;
  }, [staff]);

  const handleStartOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === selectedStaffId) || staff[0];
    if (!member) {
      onNotify?.('warning', 'Please add a staff member first');
      return;
    }
    if (onboardings.some((o) => o.staffId === member.id)) {
      onNotify?.('info', `Onboarding already exists for ${member.name}`);
      return;
    }

    const docsVerified = (member.documents?.length || 0) > 0;
    const accActive = member.status === 'Active';
    const checklist: HrOnboardingChecklistItem[] = DEFAULT_CHECKLIST.map((item) => ({
      ...item,
      completed: (item.id === 'chk-5' && docsVerified) || (item.id === 'chk-2' && accActive),
    }));

    const doneCount = checklist.filter((c) => c.completed).length;
    const record: HrOnboardingRecord = {
      id: `ONB-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      department: department.trim() || member.department || 'Operations',
      assignedRole: member.role,
      joiningDate,
      mentorName: mentorName.trim() || member.reportingManager || undefined,
      accountSetupCompleted: accActive,
      documentsVerified: docsVerified,
      trainingCompleted: false,
      checklist,
      status: doneCount > 0 ? 'In Progress' : 'Pending',
      updatedAt: new Date().toISOString(),
    };

    onSaveOnboardings([record, ...onboardings]);
    onNotify?.('success', `Onboarding started for ${member.name}`);
  };

  const recalcStatus = (rec: HrOnboardingRecord): HrOnboardingRecord => {
    const done = rec.checklist.filter((c) => c.completed).length;
    const total = rec.checklist.length;
    const status: HrOnboardingRecord['status'] =
      total > 0 && done === total ? 'Completed' : done > 0 ? 'In Progress' : 'Pending';
    return { ...rec, status, updatedAt: new Date().toISOString() };
  };

  const handleToggleChecklist = (recordId: string, itemId: string) => {
    const next = onboardings.map((rec) => {
      if (rec.id !== recordId) return rec;
      const checklist = rec.checklist.map((c) =>
        c.id === itemId
          ? {
              ...c,
              completed: !c.completed,
              completedAt: !c.completed ? todayStr : undefined,
            }
          : c
      );
      const documentsVerified = checklist
        .filter((c) => c.category === 'Documents')
        .every((c) => c.completed);
      const trainingCompleted = checklist
        .filter((c) => c.category === 'Training')
        .every((c) => c.completed);
      const accountSetupCompleted = checklist
        .filter((c) => c.category === 'Account Setup')
        .every((c) => c.completed);
      return recalcStatus({
        ...rec,
        checklist,
        documentsVerified,
        trainingCompleted,
        accountSetupCompleted,
      });
    });
    onSaveOnboardings(next);
  };

  const handleCompleteAll = (recordId: string) => {
    const next = onboardings.map((rec) => {
      if (rec.id !== recordId) return rec;
      const checklist = rec.checklist.map((c) => ({
        ...c,
        completed: true,
        completedAt: c.completedAt || todayStr,
      }));
      return {
        ...rec,
        checklist,
        documentsVerified: true,
        trainingCompleted: true,
        accountSetupCompleted: true,
        status: 'Completed' as const,
        updatedAt: new Date().toISOString(),
      };
    });
    onSaveOnboardings(next);
    onNotify?.('success', 'Onboarding checklist marked Completed.');
  };

  const handleAddChecklistItem = (recordId: string) => {
    const text = (customItemText[recordId] || '').trim();
    if (!text) return;
    const owner = (customAssigneeText[recordId] || '').trim() || 'HR Desk';
    const next = onboardings.map((rec) => {
      if (rec.id !== recordId) return rec;
      const checklist: HrOnboardingChecklistItem[] = [
        ...rec.checklist,
        { id: `chk-${Date.now()}`, label: text, category: 'Joining', assignedTo: owner, completed: false },
      ];
      return recalcStatus({ ...rec, checklist });
    });
    onSaveOnboardings(next);
    setCustomItemText((prev) => ({ ...prev, [recordId]: '' }));
    setCustomAssigneeText((prev) => ({ ...prev, [recordId]: '' }));
  };

  const handleRoleUpdate = (recordId: string, assignedRole: StaffMember['role']) => {
    const next = onboardings.map((rec) =>
      rec.id === recordId ? { ...rec, assignedRole, updatedAt: new Date().toISOString() } : rec
    );
    onSaveOnboardings(next);
  };

  const filtered = onboardings.filter((o) => statusFilter === 'ALL' || o.status === statusFilter);

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'নতুন কর্মী অনবোর্ডিং ও চেকলিস্ট' : 'Employee Onboarding & 9-Step Checklist'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Track employee info, account creation, role/dept assignment, appointment letter, documents, training, equipment, orientation, and manager assignment.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'Pending', 'In Progress', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl cursor-pointer ${
                statusFilter === st
                  ? 'keep-white bg-[#831843] text-white font-bold'
                  : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
              }`}
            >
              {st === 'Pending' ? 'Not Started' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Start Onboarding Bar */}
      <form
        onSubmit={handleStartOnboarding}
        className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-5 gap-3 items-end"
      >
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">Select Staff</label>
          <select
            value={selectedStaffId || staff[0]?.id || 0}
            onChange={(e) => setSelectedStaffId(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.role})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">Department</label>
          <input
            type="text"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">Joining Date</label>
          <input
            type="date"
            value={joiningDate}
            onChange={(e) => setJoiningDate(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">Manager / Mentor</label>
          <input
            type="text"
            placeholder="Assigned manager"
            value={mentorName}
            onChange={(e) => setMentorName(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <button
          type="submit"
          className="keep-white px-4 py-2.5 rounded-xl bg-[#831843] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Start Onboarding</span>
        </button>
      </form>

      {/* Onboarding Cards */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
          No onboarding records yet. Select a staff member above to start onboarding.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((rec) => {
            const doneCount = rec.checklist.filter((c) => c.completed).length;
            const totalCount = rec.checklist.length || 1;
            const pct = Math.round((doneCount / totalCount) * 100);
            const liveStaff = staffById.get(rec.staffId);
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
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.status === 'Completed'
                            ? 'bg-emerald-500/20 text-emerald-500'
                            : rec.status === 'In Progress'
                            ? 'bg-amber-500/20 text-amber-500'
                            : 'bg-sky-500/20 text-sky-500'
                        }`}
                      >
                        {rec.status === 'Pending' ? 'Not Started' : rec.status}
                      </span>
                    </div>
                    <h4 className="text-base font-bold mt-0.5">{rec.staffName}</h4>
                    <div className="text-[var(--admin-text-muted)]">
                      {rec.department} • Joined {rec.joiningDate}{' '}
                      {rec.mentorName ? `• Manager: ${rec.mentorName}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={rec.assignedRole}
                      onChange={(e) =>
                        handleRoleUpdate(rec.id, e.target.value as StaffMember['role'])
                      }
                      className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      {STAFF_ROLE_OPTIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    {rec.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteAll(rec.id)}
                        className="keep-white px-2.5 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer"
                      >
                        Complete Onboarding
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-[var(--admin-text-muted)]">Checklist Progress</span>
                    <span className="font-mono font-bold tabular-nums">
                      {doneCount}/{totalCount} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                    <div
                      className="h-full bg-[#831843] transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Readiness Badges */}
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span
                    className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${
                      rec.documentsVerified
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    <FileCheck2 className="w-3 h-3" />
                    <span>
                      Documents {rec.documentsVerified ? 'Verified' : 'Pending'} (
                      {liveStaff?.documents?.length || 0} files)
                    </span>
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${
                      rec.trainingCompleted
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    <GraduationCap className="w-3 h-3" />
                    <span>Training {rec.trainingCompleted ? 'Done' : 'Pending'}</span>
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${
                      rec.accountSetupCompleted || liveStaff?.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    <Shield className="w-3 h-3" />
                    <span>Account {liveStaff?.status || 'Setup'}</span>
                  </span>
                </div>

                {/* Checklist Items */}
                <div className="space-y-1.5 pt-2 border-t border-[var(--admin-border)]">
                  {rec.checklist.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleToggleChecklist(rec.id, item.id)}
                      className="w-full flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-[var(--admin-surface-alt)] text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        {item.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--admin-text-muted)] shrink-0" />
                        )}
                        <span
                          className={
                            item.completed ? 'line-through text-[var(--admin-text-muted)]' : ''
                          }
                        >
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {item.assignedTo && (
                          <span className="text-[10px] text-[var(--admin-text-muted)]">
                            {item.assignedTo}
                          </span>
                        )}
                        <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]">
                          {item.category}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Add custom onboarding step..."
                    value={customItemText[rec.id] || ''}
                    onChange={(e) =>
                      setCustomItemText((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                  <input
                    type="text"
                    placeholder="Owner"
                    value={customAssigneeText[rec.id] || ''}
                    onChange={(e) =>
                      setCustomAssigneeText((prev) => ({ ...prev, [rec.id]: e.target.value }))
                    }
                    className="w-28 px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddChecklistItem(rec.id)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" /> Add
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
