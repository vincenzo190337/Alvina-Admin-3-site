import React, { useState, useMemo } from 'react';
import {
  HrOnboardingRecord,
  HrOnboardingChecklistItem,
  StaffMember,
  Language,
} from '../../../types';
import {
  ClipboardCheck,
  Plus,
  CheckCircle2,
  Circle,
  UserCheck,
  FileCheck2,
  Shield,
  GraduationCap,
} from 'lucide-react';

interface HrOnboardingViewProps {
  onboardings: HrOnboardingRecord[];
  staff: StaffMember[];
  onSaveOnboardings: (next: HrOnboardingRecord[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const DEFAULT_CHECKLIST: Omit<HrOnboardingChecklistItem, 'completed'>[] = [
  { id: 'chk-join-1', label: 'Signed Appointment Letter & Joining Form', category: 'Joining' },
  { id: 'chk-join-2', label: 'Showroom / HQ Orientation & Shift Briefing', category: 'Joining' },
  { id: 'chk-doc-1', label: 'NID / Passport Copy Submitted & Verified', category: 'Documents' },
  { id: 'chk-doc-2', label: 'Emergency Contact & Bank/MFS Details Recorded', category: 'Documents' },
  { id: 'chk-trn-1', label: 'ERP Order / POS Workflow Training Completed', category: 'Training' },
  { id: 'chk-acc-1', label: 'Staff Account & Role Permissions Activated', category: 'Account Setup' },
];

const STAFF_ROLE_OPTIONS: StaffMember['role'][] = [
  'Super Admin',
  'Admin',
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

  const staffById = useMemo(() => {
    const map = new Map<number, StaffMember>();
    staff.forEach((s) => map.set(s.id, s));
    return map;
  }, [staff]);

  const handleStartOnboarding = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === selectedStaffId) || staff[0];
    if (!member) {
      onNotify?.('warning', isBn ? 'আগে স্টাফ তৈরি করুন' : 'Please add a staff member first');
      return;
    }
    if (onboardings.some((o) => o.staffId === member.id)) {
      onNotify?.('info', isBn ? `${member.name}-এর অনবোর্ডিং রেকর্ড আগেই তৈরি আছে` : `Onboarding already exists for ${member.name}`);
      return;
    }

    const docsVerified = (member.documents?.length || 0) > 0;
    const accActive = member.status === 'Active';
    const checklist: HrOnboardingChecklistItem[] = DEFAULT_CHECKLIST.map((item) => ({
      ...item,
      completed:
        (item.id === 'chk-doc-1' && docsVerified) ||
        (item.id === 'chk-acc-1' && accActive),
    }));

    const record: HrOnboardingRecord = {
      id: `ONB-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      department: department.trim() || 'Operations',
      assignedRole: member.role,
      joiningDate,
      mentorName: mentorName.trim() || undefined,
      accountSetupCompleted: accActive,
      documentsVerified: docsVerified,
      trainingCompleted: false,
      checklist,
      status: 'In Progress',
      updatedAt: new Date().toISOString(),
    };

    onSaveOnboardings([record, ...onboardings]);
    onNotify?.('success', isBn ? `${member.name}-এর অনবোর্ডিং শুরু হয়েছে` : `Onboarding started for ${member.name}`);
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
          ? { ...c, completed: !c.completed, completedAt: !c.completed ? new Date().toISOString().slice(0, 10) : undefined }
          : c
      );
      const documentsVerified = checklist.filter((c) => c.category === 'Documents').every((c) => c.completed);
      const trainingCompleted = checklist.filter((c) => c.category === 'Training').every((c) => c.completed);
      const accountSetupCompleted = checklist.filter((c) => c.category === 'Account Setup').every((c) => c.completed);
      return recalcStatus({ ...rec, checklist, documentsVerified, trainingCompleted, accountSetupCompleted });
    });
    onSaveOnboardings(next);
  };

  const handleAddChecklistItem = (recordId: string) => {
    const text = (customItemText[recordId] || '').trim();
    if (!text) return;
    const next = onboardings.map((rec) => {
      if (rec.id !== recordId) return rec;
      const checklist: HrOnboardingChecklistItem[] = [
        ...rec.checklist,
        { id: `chk-${Date.now()}`, label: text, category: 'Joining', completed: false },
      ];
      return recalcStatus({ ...rec, checklist });
    });
    onSaveOnboardings(next);
    setCustomItemText((prev) => ({ ...prev, [recordId]: '' }));
  };

  const handleRoleUpdate = (recordId: string, assignedRole: StaffMember['role']) => {
    const next = onboardings.map((rec) =>
      rec.id === recordId ? { ...rec, assignedRole, updatedAt: new Date().toISOString() } : rec
    );
    onSaveOnboardings(next);
  };

  const filtered = onboardings.filter((o) => statusFilter === 'ALL' || o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-emerald-400" />
            <span>{isBn ? 'নতুন কর্মী অনবোর্ডিং ও চেকলিস্ট' : 'Employee Onboarding & Readiness Checklist'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'জয়েনিং চেকলিস্ট, ডকুমেন্ট ভেরিফিকেশন, ট্রেনিং ও অ্যাকাউন্ট সেটআপ ট্র্যাক করুন'
              : 'Track joining checklists, document verification, initial training, and role setup for new staff'}
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          {(['ALL', 'Pending', 'In Progress', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl font-semibold cursor-pointer ${
                statusFilter === st
                  ? 'keep-white bg-[#2563EB] text-white'
                  : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Start Onboarding Bar */}
      <form onSubmit={handleStartOnboarding} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-5 gap-3 text-xs items-end">
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'স্টাফ নির্বাচন' : 'Select Staff'}</label>
          <select
            value={selectedStaffId || staff[0]?.id || 0}
            onChange={(e) => setSelectedStaffId(Number(e.target.value))}
            className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            {staff.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'ডিপার্টমেন্ট' : 'Department'}</label>
          <input type="text" value={department} onChange={(e) => setDepartment(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'যোগদানের তারিখ' : 'Joining Date'}</label>
          <input type="date" value={joiningDate} onChange={(e) => setJoiningDate(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
        </div>
        <div>
          <label className="block text-[var(--admin-text-muted)] mb-1">{isBn ? 'মেন্টর / সুপারভাইজার' : 'Mentor / Buddy'}</label>
          <input type="text" placeholder="Optional" value={mentorName} onChange={(e) => setMentorName(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
        </div>
        <button type="submit" className="keep-white px-4 py-2.5 rounded-xl bg-[#2563EB] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          <span>{isBn ? 'অনবোর্ডিং শুরু' : 'Start Onboarding'}</span>
        </button>
      </form>

      {/* Onboarding Cards */}
      {filtered.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
          {isBn ? 'কোনো অনবোর্ডিং রেকর্ড পাওয়া যায়নি।' : 'No onboarding records yet. Select a staff member above to start onboarding.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((rec) => {
            const doneCount = rec.checklist.filter((c) => c.completed).length;
            const totalCount = rec.checklist.length || 1;
            const pct = Math.round((doneCount / totalCount) * 100);
            const liveStaff = staffById.get(rec.staffId);
            return (
              <div key={rec.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#2563EB] font-bold">{rec.id}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rec.status === 'Completed'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : rec.status === 'In Progress'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {rec.status}
                      </span>
                    </div>
                    <h4 className="text-base font-bold text-[var(--admin-text)] mt-0.5">{rec.staffName}</h4>
                    <div className="text-xs text-[var(--admin-text-muted)]">
                      {rec.department} • Joined {rec.joiningDate} {rec.mentorName ? `• Mentor: ${rec.mentorName}` : ''}
                    </div>
                  </div>
                  <select
                    value={rec.assignedRole}
                    onChange={(e) => handleRoleUpdate(rec.id, e.target.value as StaffMember['role'])}
                    className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                  >
                    {STAFF_ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                {/* Progress Bar */}
                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--admin-text-muted)]">{isBn ? 'অগ্রগতি' : 'Checklist Progress'}</span>
                    <span className="font-mono font-bold text-[var(--admin-text)] tabular-nums">{doneCount}/{totalCount} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-[var(--admin-surface)] overflow-hidden">
                    <div className="h-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>

                {/* Readiness Badges */}
                <div className="flex flex-wrap gap-2 text-[11px]">
                  <span className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${rec.documentsVerified ? 'bg-emerald-500/15 text-emerald-300' : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'}`}>
                    <FileCheck2 className="w-3 h-3" />
                    <span>Documents {rec.documentsVerified ? 'Verified' : 'Pending'} ({liveStaff?.documents?.length || 0} files)</span>
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${rec.trainingCompleted ? 'bg-emerald-500/15 text-emerald-300' : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'}`}>
                    <GraduationCap className="w-3 h-3" />
                    <span>Training {rec.trainingCompleted ? 'Done' : 'Pending'}</span>
                  </span>
                  <span className={`px-2.5 py-1 rounded-lg inline-flex items-center gap-1 ${rec.accountSetupCompleted || liveStaff?.status === 'Active' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'}`}>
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
                      className="w-full flex items-center justify-between gap-2 p-2 rounded-xl hover:bg-[var(--admin-soft-bg)] text-left text-xs cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        {item.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-[var(--admin-text-muted)] shrink-0" />
                        )}
                        <span className={item.completed ? 'line-through text-[var(--admin-text-muted)]' : 'text-[var(--admin-text)]'}>
                          {item.label}
                        </span>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-[var(--admin-surface)] text-[var(--admin-text-muted)]">
                        {item.category}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 text-xs">
                  <input
                    type="text"
                    placeholder={isBn ? 'কাস্টম চেকলিস্ট আইটেম যোগ করুন...' : 'Add custom onboarding step...'}
                    value={customItemText[rec.id] || ''}
                    onChange={(e) => setCustomItemText((prev) => ({ ...prev, [rec.id]: e.target.value }))}
                    className="flex-1 px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddChecklistItem(rec.id)}
                    className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>Add</span>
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
