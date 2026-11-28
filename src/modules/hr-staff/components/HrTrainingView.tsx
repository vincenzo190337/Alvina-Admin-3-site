import React, { useState } from 'react';
import {
  HrTrainingProgram,
  HrTrainingEnrollment,
  StaffMember,
  Language,
} from '../../../types';
import {
  GraduationCap,
  Plus,
  Users,
  Calendar,
  BookOpen,
  Award,
  Trash2,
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
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HrTrainingProgram['category']>('Sales & Service');
  const [trainer, setTrainer] = useState('Operations Lead');
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [scheduleTime, setScheduleTime] = useState('10:30');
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
      category,
      trainer: trainer.trim() || 'HR Team',
      scheduleDate,
      scheduleTime,
      mode,
      materialsNote: materialsNote.trim() || undefined,
      materialUrl: materialUrl.trim() || undefined,
      enrollments: [],
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
    };
    onSaveTrainings([program, ...trainings]);
    setTitle('');
    setMaterialsNote('');
    setMaterialUrl('');
    setShowForm(false);
    onNotify?.('success', isBn ? 'নতুন ট্রেনিং প্রোগ্রাম তৈরি হয়েছে' : `Created training program "${program.title}"`);
  };

  const handleAssignStaff = (programId: string) => {
    const targetId = assignStaffMap[programId] || staff[0]?.id;
    const member = staff.find((s) => s.id === targetId);
    if (!member) return;
    const next = trainings.map((p) => {
      if (p.id !== programId) return p;
      if (p.enrollments.some((e) => e.staffId === member.id)) {
        onNotify?.('info', isBn ? `${member.name} আগেই অ্যাসাইন করা আছেন` : `${member.name} is already enrolled`);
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
        const progress = patch.progressPercent !== undefined ? Math.min(100, Math.max(0, patch.progressPercent)) : en.progressPercent;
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
      const allCompleted = enrollments.length > 0 && enrollments.every((e) => e.completionStatus === 'Completed');
      const anyProgress = enrollments.some((e) => e.progressPercent > 0);
      return {
        ...p,
        enrollments,
        status: (allCompleted ? 'Completed' : anyProgress ? 'In Progress' : p.status) as HrTrainingProgram['status'],
        updatedAt: new Date().toISOString(),
      };
    });
    onSaveTrainings(next);
  };

  const handleDeleteProgram = (programId: string) => {
    onSaveTrainings(trainings.filter((p) => p.id !== programId));
    onNotify?.('info', isBn ? 'ট্রেনিং প্রোগ্রাম মুছে ফেলা হয়েছে' : 'Training program deleted');
  };

  const totalEnrollments = trainings.reduce((sum, p) => sum + p.enrollments.length, 0);
  const completedEnrollments = trainings.reduce(
    (sum, p) => sum + p.enrollments.filter((e) => e.completionStatus === 'Completed').length,
    0
  );

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-sky-400" />
            <span>{isBn ? 'স্টাফ ট্রেনিং ও স্কিল ডেভেলপমেন্ট' : 'Staff Training & Skill Development'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'ট্রেনিং প্রোগ্রাম, শিডিউল, ম্যাটেরিয়াল, স্টাফ অ্যাসাইনমেন্ট ও মূল্যায়ন স্কোর পরিচালনা করুন'
              : 'Create training programs, assign staff, track progress percentages, and record assessment scores'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isBn ? 'নতুন ট্রেনিং প্রোগ্রাম' : 'New Training Program'}</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট প্রোগ্রাম' : 'Training Programs'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">{trainings.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'অংশগ্রহণকারী' : 'Staff Enrolled'}</div>
          <div className="text-2xl font-black text-[#2563EB] font-mono tabular-nums mt-1">{totalEnrollments}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সম্পন্ন করেছে' : 'Completed'}</div>
          <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1">{completedEnrollments}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'সম্পন্নের হার' : 'Completion Rate'}</div>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums mt-1">
            {totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0}%
          </div>
        </div>
      </div>

      {showForm && (
        <form onSubmit={handleCreateProgram} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input type="text" required placeholder={isBn ? 'ট্রেনিং শিরোনাম' : 'Training Program Title *'} value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            <select value={category} onChange={(e) => setCategory(e.target.value as HrTrainingProgram['category'])} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              <option value="Sales & Service">Sales & Service</option>
              <option value="ERP & POS">ERP & POS</option>
              <option value="Product & Fabric">Product & Fabric</option>
              <option value="Safety & Policy">Safety & Policy</option>
              <option value="Leadership">Leadership</option>
            </select>
            <input type="text" placeholder={isBn ? 'ট্রেইনারের নাম' : 'Trainer Name'} value={trainer} onChange={(e) => setTrainer(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            <input type="date" value={scheduleDate} onChange={(e) => setScheduleDate(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            <input type="time" value={scheduleTime} onChange={(e) => setScheduleTime(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            <select value={mode} onChange={(e) => setMode(e.target.value as HrTrainingProgram['mode'])} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              <option value="In-Person">In-Person</option>
              <option value="Online">Online</option>
              <option value="Workshop">Workshop</option>
            </select>
            <input type="text" placeholder={isBn ? 'ট্রেনিং ম্যাটেরিয়াল নোট' : 'Training Materials Note'} value={materialsNote} onChange={(e) => setMaterialsNote(e.target.value)} className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            <input type="url" placeholder={isBn ? 'ম্যাটেরিয়াল লিংক (ঐচ্ছিক)' : 'Material Link URL (Optional)'} value={materialUrl} onChange={(e) => setMaterialUrl(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
          </div>
          <div className="flex justify-end gap-2 text-xs">
            <button type="button" onClick={() => setShowForm(false)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text-muted)] cursor-pointer">Cancel</button>
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Create Program</button>
          </div>
        </form>
      )}

      {/* Program List */}
      {trainings.length === 0 ? (
        <div className="p-10 text-center rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
          {isBn ? 'এখনো কোনো ট্রেনিং প্রোগ্রাম তৈরি করা হয়নি।' : 'No training programs yet. Click "New Training Program" to schedule one.'}
        </div>
      ) : (
        <div className="space-y-4">
          {trainings.map((p) => (
            <div key={p.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono text-[#2563EB] font-bold">{p.id}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">{p.category}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-300' : p.status === 'In Progress' ? 'bg-amber-500/20 text-amber-300' : 'bg-sky-500/20 text-sky-300'
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                  <h4 className="text-base font-bold text-[var(--admin-text)] mt-1">{p.title}</h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--admin-text-muted)] mt-1">
                    <span className="inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> Trainer: {p.trainer}</span>
                    <span className="inline-flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {p.scheduleDate} {p.scheduleTime} ({p.mode})</span>
                    {p.materialsNote && <span className="inline-flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> {p.materialsNote}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={assignStaffMap[p.id] || staff[0]?.id || 0}
                    onChange={(e) => setAssignStaffMap((prev) => ({ ...prev, [p.id]: Number(e.target.value) }))}
                    className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    {staff.map((s) => (
                      <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAssignStaff(p.id)}
                    className="keep-white px-3 py-1.5 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer"
                  >
                    {isBn ? 'অ্যাসাইন' : 'Assign Staff'}
                  </button>
                  <button type="button" onClick={() => handleDeleteProgram(p.id)} className="p-1.5 text-rose-400 hover:text-rose-300 cursor-pointer">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {p.enrollments.length > 0 && (
                <div className="overflow-x-auto border-t border-[var(--admin-border)] pt-3">
                  <table className="w-full text-left text-xs">
                    <thead className="text-[10px] uppercase text-[var(--admin-text-muted)]">
                      <tr>
                        <th className="py-2">{isBn ? 'স্টাফ' : 'Staff Member'}</th>
                        <th className="py-2">{isBn ? 'অগ্রগতি (%)' : 'Progress %'}</th>
                        <th className="py-2">{isBn ? 'অ্যাসেসমেন্ট স্কোর' : 'Assessment Score'}</th>
                        <th className="py-2">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--admin-border)]">
                      {p.enrollments.map((en) => (
                        <tr key={en.staffId}>
                          <td className="py-2.5 font-semibold text-[var(--admin-text)]">
                            {en.staffName} <span className="text-[11px] font-normal text-[var(--admin-text-muted)]">({en.staffRole})</span>
                          </td>
                          <td className="py-2.5">
                            <div className="flex items-center gap-2">
                              <input
                                type="range"
                                min={0}
                                max={100}
                                step={10}
                                value={en.progressPercent}
                                onChange={(e) => handleUpdateEnrollment(p.id, en.staffId, { progressPercent: Number(e.target.value) })}
                                className="w-28"
                              />
                              <span className="font-mono tabular-nums text-[var(--admin-text)]">{en.progressPercent}%</span>
                            </div>
                          </td>
                          <td className="py-2.5">
                            <div className="inline-flex items-center gap-1">
                              <Award className="w-3.5 h-3.5 text-amber-400" />
                              <input
                                type="number"
                                min={0}
                                max={100}
                                placeholder="0-100"
                                value={en.assessmentScore ?? ''}
                                onChange={(e) =>
                                  handleUpdateEnrollment(p.id, en.staffId, {
                                    assessmentScore: e.target.value === '' ? undefined : Number(e.target.value),
                                  })
                                }
                                className="w-16 px-2 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono tabular-nums"
                              />
                            </div>
                          </td>
                          <td className="py-2.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                en.completionStatus === 'Completed'
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : en.completionStatus === 'In Progress'
                                  ? 'bg-amber-500/20 text-amber-300'
                                  : 'bg-sky-500/20 text-sky-300'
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
