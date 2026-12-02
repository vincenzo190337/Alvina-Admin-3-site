import React, { useMemo, useState } from 'react';
import {
  HrTrainingEnrollment,
  HrTrainingProgram,
  Language,
  StaffMember,
} from '../../../types';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import {
  Award,
  BookOpen,
  Calendar,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';

interface HrTrainingViewProps {
  trainings: HrTrainingProgram[];
  staff: StaffMember[];
  onSaveTrainings: (next: HrTrainingProgram[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const HrTrainingView: React.FC<HrTrainingViewProps> = ({
  trainings,
  staff,
  onSaveTrainings,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HrTrainingProgram['category']>('Sales & Service');
  const [trainer, setTrainer] = useState('Operations Lead');
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [scheduleTime, setScheduleTime] = useState('10:30');
  const [duration, setDuration] = useState('2 Hours');
  const [cost, setCost] = useState<number>(0);
  const [mode, setMode] = useState<HrTrainingProgram['mode']>('In-Person');
  const [materialsNote, setMaterialsNote] = useState('');
  const [materialUrl, setMaterialUrl] = useState('');

  const [assignStaffMap, setAssignStaffMap] = useState<Record<string, number>>({});

  const handleCreateProgram = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const now = new Date().toISOString();
    const program: HrTrainingProgram = {
      id: `TRN-${Date.now().toString().slice(-6)}`,
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      trainer: trainer.trim() || 'HR Team',
      scheduleDate,
      scheduleTime,
      duration: duration.trim() || undefined,
      cost: Math.max(0, Number(cost) || 0),
      mode,
      materialsNote: materialsNote.trim() || undefined,
      materialUrl: materialUrl.trim() || undefined,
      enrollments: [],
      status: scheduleDate > todayStr ? 'Upcoming' : 'Scheduled',
      createdAt: now,
      updatedAt: now,
    };
    onSaveTrainings([program, ...trainings]);
    setTitle('');
    setDescription('');
    setMaterialsNote('');
    setMaterialUrl('');
    setCost(0);
    setShowForm(false);
    onNotify?.('success', `Created training program "${program.title}"`);
  };

  const handleStatusChange = (programId: string, status: HrTrainingProgram['status']) => {
    onSaveTrainings(
      trainings.map((p) =>
        p.id === programId ? { ...p, status, updatedAt: new Date().toISOString() } : p
      )
    );
  };

  const handleAssignStaff = (programId: string) => {
    const targetId = assignStaffMap[programId] || staff[0]?.id;
    const member = staff.find((s) => s.id === targetId);
    if (!member) return;
    const next = trainings.map((p) => {
      if (p.id !== programId) return p;
      if (p.enrollments.some((e) => e.staffId === member.id)) {
        onNotify?.('info', `${member.name} is already enrolled`);
        return p;
      }
      const enrollment: HrTrainingEnrollment = {
        staffId: member.id,
        staffName: member.name,
        staffRole: member.role,
        progressPercent: 0,
        completionStatus: 'Assigned',
      };
      return {
        ...p,
        status: p.status === 'Completed' ? 'In Progress' : p.status,
        enrollments: [...p.enrollments, enrollment],
        updatedAt: new Date().toISOString(),
      };
    });
    onSaveTrainings(next);
  };

  const handleUpdateEnrollment = (
    programId: string,
    staffId: number,
    patch: Partial<HrTrainingEnrollment>
  ) => {
    const next = trainings.map((p) => {
      if (p.id !== programId) return p;
      const enrollments = p.enrollments.map((en) => {
        if (en.staffId !== staffId) return en;
        const progress =
          patch.progressPercent !== undefined
            ? Math.min(100, Math.max(0, patch.progressPercent))
            : en.progressPercent;
        const completionStatus: HrTrainingEnrollment['completionStatus'] =
          progress >= 100 ? 'Completed' : progress > 0 ? 'In Progress' : 'Assigned';
        return {
          ...en,
          ...patch,
          progressPercent: progress,
          completionStatus,
          completedAt: completionStatus === 'Completed' ? en.completedAt || todayStr : undefined,
        };
      });
      const allCompleted =
        enrollments.length > 0 && enrollments.every((e) => e.completionStatus === 'Completed');
      const anyProgress = enrollments.some((e) => e.progressPercent > 0);
      return {
        ...p,
        enrollments,
        status: (allCompleted
          ? 'Completed'
          : anyProgress
          ? 'In Progress'
          : p.status) as HrTrainingProgram['status'],
        updatedAt: new Date().toISOString(),
      };
    });
    onSaveTrainings(next);
  };

  const handleDeleteProgram = (programId: string) => {
    onSaveTrainings(trainings.filter((p) => p.id !== programId));
    onNotify?.('info', 'Training program deleted');
  };

  const filteredTrainings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return trainings.filter((p) => {
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.title.toLowerCase().includes(q) &&
        !p.trainer.toLowerCase().includes(q) &&
        !p.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [trainings, search, statusFilter]);

  const totalEnrollments = trainings.reduce((sum, p) => sum + p.enrollments.length, 0);
  const completedEnrollments = trainings.reduce(
    (sum, p) => sum + p.enrollments.filter((e) => e.completionStatus === 'Completed').length,
    0
  );

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = ['ID', 'Title', 'Category', 'Trainer', 'Date', 'Duration', 'Cost', 'Enrolled', 'Completed', 'Status'];
    const rows = filteredTrainings.map((p) => [
      p.id,
      p.title,
      p.category,
      p.trainer,
      p.scheduleDate,
      p.duration || '—',
      p.cost || 0,
      p.enrollments.length,
      p.enrollments.filter((e) => e.completionStatus === 'Completed').length,
      p.status,
    ]);
    if (fmt === 'csv') exportRowsToCsv(`hr-training-${todayStr}`, headers, rows);
    else exportRowsToExcel(`hr-training-${todayStr}`, 'Training', headers, rows);
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'স্টাফ ট্রেনিং ও স্কিল ডেভেলপমেন্ট' : 'Staff Training & Skill Development'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Create training programs with duration &amp; budget, assign staff, and track progress &amp; assessment scores.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport('csv')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport('xlsx')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Training Program</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Training Programs</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1">{trainings.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Staff Enrolled</div>
          <div className="text-2xl font-black text-[#831843] font-mono tabular-nums mt-1">
            {totalEnrollments}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Completed</div>
          <div className="text-2xl font-black text-emerald-500 font-mono tabular-nums mt-1">
            {completedEnrollments}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Completion Rate</div>
          <div className="text-2xl font-black text-amber-500 font-mono tabular-nums mt-1">
            {totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0}%
          </div>
        </div>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateProgram}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Training Program Title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as HrTrainingProgram['category'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Sales & Service">Sales &amp; Service</option>
              <option value="ERP & POS">ERP &amp; POS</option>
              <option value="Product & Fabric">Product &amp; Fabric</option>
              <option value="Safety & Policy">Safety &amp; Policy</option>
              <option value="Leadership">Leadership</option>
            </select>
            <input
              type="text"
              placeholder="Trainer Name"
              value={trainer}
              onChange={(e) => setTrainer(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => setScheduleDate(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="time"
              value={scheduleTime}
              onChange={(e) => setScheduleTime(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as HrTrainingProgram['mode'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="In-Person">In-Person</option>
              <option value="Online">Online</option>
              <option value="Workshop">Workshop</option>
            </select>
            <input
              type="text"
              placeholder="Duration (e.g. 3 Hours / 2 Days)"
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="number"
              min={0}
              placeholder="Cost / Budget (৳)"
              value={cost}
              onChange={(e) => setCost(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
            />
            <input
              type="url"
              placeholder="Material Link URL (Optional)"
              value={materialUrl}
              onChange={(e) => setMaterialUrl(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              placeholder="Training Description & Objectives"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              placeholder="Training Materials Note"
              value={materialsNote}
              onChange={(e) => setMaterialsNote(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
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
              Create Program
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder="Search programs or trainers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
        >
          <option value="All">All Statuses</option>
          {['Upcoming', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Program List */}
      {filteredTrainings.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
          No training programs match the filter. Click &quot;New Training Program&quot; to schedule one.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTrainings.map((p) => (
            <div
              key={p.id}
              className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#831843] font-bold">{p.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface-alt)]">
                      {p.category}
                    </span>
                    <select
                      value={p.status}
                      onChange={(e) =>
                        handleStatusChange(p.id, e.target.value as HrTrainingProgram['status'])
                      }
                      className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                    >
                      {['Upcoming', 'Scheduled', 'In Progress', 'Completed', 'Cancelled'].map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <h4 className="text-base font-bold mt-1">{p.title}</h4>
                  {p.description && (
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
                      {p.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[var(--admin-text-muted)] mt-1">
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" /> Trainer: {p.trainer}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" /> {p.scheduleDate} {p.scheduleTime} ({p.mode})
                    </span>
                    {p.duration && <span>Duration: {p.duration}</span>}
                    {typeof p.cost === 'number' && p.cost > 0 && (
                      <span className="font-mono">Budget: ৳{p.cost.toLocaleString()}</span>
                    )}
                    {p.materialsNote && (
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="w-3.5 h-3.5" /> {p.materialsNote}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    value={assignStaffMap[p.id] || staff[0]?.id || 0}
                    onChange={(e) =>
                      setAssignStaffMap((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))
                    }
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssignStaff(p.id)}
                    className="keep-white px-3 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
                  >
                    Assign Staff
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProgram(p.id)}
                    className="p-1.5 text-rose-500 cursor-pointer"
                    aria-label="Delete training program"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {p.enrollments.length > 0 && (
                <div className="overflow-x-auto border-t border-[var(--admin-border)] pt-3">
                  <table className="w-full text-left">
                    <thead className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                      <tr>
                        <th className="py-2">Staff Member</th>
                        <th className="py-2">Progress %</th>
                        <th className="py-2">Assessment Score</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {p.enrollments.map((en) => (
                        <tr key={en.staffId}>
                          <td className="py-2.5 font-semibold">
                            {en.staffName}{' '}
                            <span className="text-[11px] font-normal text-[var(--admin-text-muted)]">
                              ({en.staffRole})
                            </span>
                          </td>
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={10}
                                value={en.progressPercent}
                                onChange={(e) =>
                                  handleUpdateEnrollment(p.id, en.staffId, {
                                    progressPercent: Number(e.target.value),
                                  })
                                }
                                className="w-28"
                              />
                              <span className="font-mono tabular-nums">{en.progressPercent}%</span>
                            </div>
                          </td>
                          <td className="py-2.5">
                            <div className="inline-flex items-center gap-1">
                              <Award className="w-3.5 h-3.5 text-amber-500" />
                              <input
                                type="number"
                                min={0}
                                max={100}
                                placeholder="0-100"
                                value={en.assessmentScore ?? ''}
                                onChange={(e) =>
                                  handleUpdateEnrollment(p.id, en.staffId, {
                                    assessmentScore:
                                      e.target.value === '' ? undefined : Number(e.target.value),
                                  })
                                }
                                className="w-16 px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono tabular-nums"
                              />
                            </div>
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                en.completionStatus === 'Completed'
                                  ? 'bg-emerald-500/20 text-emerald-500'
                                  : en.completionStatus === 'In Progress'
                                  ? 'bg-amber-500/20 text-amber-500'
                                  : 'bg-sky-500/20 text-sky-500'
                              }`}
                            >
                              {en.completionStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
