import React, { useMemo, useState } from 'react';
import {
  HrCandidate,
  HrCandidateStage,
  HrJobVacancy,
  Language,
  StaffMember,
} from '../../../types';
import { SYSTEM_ROLES } from '../../../services/permissions/permissionsService';
import { auditService } from '../../../services/audit/auditService';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Plus,
  Search,
  Trash2,
  Upload,
  UserPlus,
  UserSearch,
  XCircle,
} from 'lucide-react';

interface HrRecruitmentViewProps {
  vacancies: HrJobVacancy[];
  candidates: HrCandidate[];
  staff: StaffMember[];
  onSaveVacancies: (next: HrJobVacancy[]) => void;
  onSaveCandidates: (next: HrCandidate[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onHireInAddStaff?: (candidate: HrCandidate, vacancy?: HrJobVacancy) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userRole?: string;
  lang?: Language;
}

const STAGES: HrCandidateStage[] = [
  'Applied',
  'Screening',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Hired',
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

export const HrRecruitmentView: React.FC<HrRecruitmentViewProps> = ({
  vacancies,
  candidates,
  staff,
  onSaveVacancies,
  onSaveCandidates,
  onSaveStaff,
  onHireInAddStaff,
  onNotify,
  userName = 'Admin',
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [activeTab, setActiveTab] = useState<'candidates' | 'vacancies' | 'history'>('candidates');
  const [stageFilter, setStageFilter] = useState<'ALL' | HrCandidateStage>('ALL');
  const [vacancyFilter, setVacancyFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Vacancy Create / Edit Form
  const [showVacancyForm, setShowVacancyForm] = useState(false);
  const [editingVacancy, setEditingVacancy] = useState<HrJobVacancy | null>(null);
  const [vacTitle, setVacTitle] = useState('');
  const [vacDept, setVacDept] = useState('Operations');
  const [vacRole, setVacRole] = useState<StaffMember['role']>('Staff');
  const [vacOpenings, setVacOpenings] = useState(1);
  const [vacType, setVacType] = useState<HrJobVacancy['employmentType']>('Full-Time');
  const [vacLocation, setVacLocation] = useState('Dhaka Showroom & HQ');
  const [vacSalary, setVacSalary] = useState('18,000 - 25,000 BDT');
  const [vacClosing, setVacClosing] = useState('');
  const [vacDesc, setVacDesc] = useState('');

  // Candidate Form
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [candVacancyId, setCandVacancyId] = useState<string>(vacancies[0]?.id || '');
  const [candName, setCandName] = useState('');
  const [candPhone, setCandPhone] = useState('');
  const [candEmail, setCandEmail] = useState('');
  const [candExp, setCandExp] = useState(1);
  const [candSalary, setCandSalary] = useState(20000);
  const [candCvName, setCandCvName] = useState('');
  const [candCvDataUrl, setCandCvDataUrl] = useState('');
  const [candCvNote, setCandCvNote] = useState('');

  // Interview Schedule Modal
  const [schedulingCandidate, setSchedulingCandidate] = useState<HrCandidate | null>(null);
  const [intDate, setIntDate] = useState(todayStr);
  const [intTime, setIntTime] = useState('11:00');
  const [intMode, setIntMode] = useState<'In-Person' | 'Phone' | 'Video'>('In-Person');
  const [intNote, setIntNote] = useState('');

  // Quick Convert to Staff Modal
  const [convertingCandidate, setConvertingCandidate] = useState<HrCandidate | null>(null);
  const [convertRole, setConvertRole] = useState<StaffMember['role']>('Staff');
  const [convertSalary, setConvertSalary] = useState<number>(20000);
  const [convertPassword, setConvertPassword] = useState<string>('alvina123');

  const handleCvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.('error', isBn ? 'CV ফাইল ২MB এর কম হতে হবে' : 'CV file must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCandCvName(file.name);
        setCandCvDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const openEditVacancy = (v: HrJobVacancy) => {
    setEditingVacancy(v);
    setVacTitle(v.title);
    setVacDept(v.department);
    setVacRole(v.targetRole);
    setVacOpenings(v.openings);
    setVacType(v.employmentType);
    setVacLocation(v.location);
    setVacSalary(v.salaryRange);
    setVacClosing(v.closingDate || '');
    setVacDesc(v.description || '');
    setShowVacancyForm(true);
  };

  const handleSaveVacancy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacTitle.trim()) return;
    const now = new Date().toISOString();
    if (editingVacancy) {
      const updated: HrJobVacancy = {
        ...editingVacancy,
        title: vacTitle.trim(),
        department: vacDept.trim() || 'Operations',
        targetRole: vacRole,
        openings: Math.max(1, Number(vacOpenings) || 1),
        employmentType: vacType,
        location: vacLocation.trim() || 'Dhaka',
        salaryRange: vacSalary.trim() || 'Negotiable',
        description: vacDesc.trim(),
        closingDate: vacClosing || undefined,
        updatedAt: now,
      };
      onSaveVacancies(vacancies.map((v) => (v.id === updated.id ? updated : v)));
      onNotify?.('success', `Updated vacancy "${updated.title}"`);
    } else {
      const item: HrJobVacancy = {
        id: `VAC-${Date.now().toString().slice(-6)}`,
        title: vacTitle.trim(),
        department: vacDept.trim() || 'Operations',
        targetRole: vacRole,
        openings: Math.max(1, Number(vacOpenings) || 1),
        employmentType: vacType,
        location: vacLocation.trim() || 'Dhaka',
        salaryRange: vacSalary.trim() || 'Negotiable',
        description: vacDesc.trim(),
        postedDate: todayStr,
        closingDate: vacClosing || undefined,
        status: 'Open',
        createdAt: now,
        updatedAt: now,
      };
      onSaveVacancies([item, ...vacancies]);
      auditService.logEvent({
        entityType: 'staff',
        entityId: item.id,
        action: 'CREATE',
        changedBy: { userId: userName, userName, role: userRole },
        details: `Posted job vacancy: ${item.title} (${item.openings} openings)`,
      });
      setCandVacancyId(item.id);
      onNotify?.('success', `Job vacancy "${item.title}" posted`);
    }
    setEditingVacancy(null);
    setVacTitle('');
    setVacDesc('');
    setShowVacancyForm(false);
  };

  const handleToggleVacancyStatus = (id: string, nextStatus: HrJobVacancy['status']) => {
    const next = vacancies.map((v) =>
      v.id === id ? { ...v, status: nextStatus, updatedAt: new Date().toISOString() } : v
    );
    onSaveVacancies(next);
    onNotify?.('info', `Vacancy status set to ${nextStatus}`);
  };

  const handleDeleteVacancy = (id: string) => {
    onSaveVacancies(vacancies.filter((v) => v.id !== id));
    onNotify?.('info', 'Vacancy removed');
  };

  const handleCreateCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!candName.trim() || !candPhone.trim()) return;
    const matchedVac = vacancies.find((v) => v.id === candVacancyId) || vacancies[0];
    const item: HrCandidate = {
      id: `CND-${Date.now().toString().slice(-6)}`,
      vacancyId: matchedVac?.id || 'GENERAL',
      vacancyTitle: matchedVac?.title || 'General Application',
      name: candName.trim(),
      phone: candPhone.trim(),
      email:
        candEmail.trim() ||
        `${candName.trim().toLowerCase().replace(/\s+/g, '.')}@candidate.local`,
      experienceYears: Math.max(0, Number(candExp) || 0),
      expectedSalary: Number(candSalary) || 0,
      cvFileName: candCvName || undefined,
      cvDataUrl: candCvDataUrl || undefined,
      cvNote: candCvNote.trim() || undefined,
      stage: 'Applied',
      appliedDate: todayStr,
      updatedAt: new Date().toISOString(),
    };
    onSaveCandidates([item, ...candidates]);
    setCandName('');
    setCandPhone('');
    setCandEmail('');
    setCandCvName('');
    setCandCvDataUrl('');
    setCandCvNote('');
    setShowCandidateForm(false);
    onNotify?.('success', `Added candidate ${item.name}`);
  };

  const handleUpdateStage = (candidateId: string, stage: HrCandidateStage) => {
    const next = candidates.map((c) =>
      c.id === candidateId ? { ...c, stage, updatedAt: new Date().toISOString() } : c
    );
    onSaveCandidates(next);
    onNotify?.('success', `Candidate moved to ${stage}`);
  };

  const handleSaveInterview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingCandidate) return;
    const next = candidates.map((c) =>
      c.id === schedulingCandidate.id
        ? {
            ...c,
            stage: 'Interview Scheduled' as HrCandidateStage,
            interviewDate: intDate,
            interviewTime: intTime,
            interviewMode: intMode,
            interviewNote: intNote.trim(),
            updatedAt: new Date().toISOString(),
          }
        : c
    );
    onSaveCandidates(next);
    onNotify?.('success', `Interview scheduled for ${schedulingCandidate.name}`);
    setSchedulingCandidate(null);
  };

  const openConvertModal = (c: HrCandidate) => {
    const matchedVac = vacancies.find((v) => v.id === c.vacancyId);
    setConvertingCandidate(c);
    setConvertRole(matchedVac?.targetRole || 'Staff');
    setConvertSalary(c.expectedSalary || 20000);
    setConvertPassword('alvina123');
  };

  const handleConvertToStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!convertingCandidate) return;

    const existingMatch = staff.find(
      (s) =>
        (convertingCandidate.email &&
          s.email.toLowerCase() === convertingCandidate.email.toLowerCase()) ||
        (convertingCandidate.phone && s.phone === convertingCandidate.phone)
    );
    if (existingMatch) {
      onNotify?.(
        'warning',
        `Staff member ${existingMatch.name} already exists with this email/phone`
      );
      return;
    }

    const newStaffId = Date.now();
    const matchedVac = vacancies.find((v) => v.id === convertingCandidate.vacancyId);
    const roleDef = (
      SYSTEM_ROLES as Record<string, (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES] | undefined>
    )[convertRole];
    const newStaff: StaffMember = {
      id: newStaffId,
      employeeId: `EMP-${String(staff.length + 101).padStart(3, '0')}`,
      name: convertingCandidate.name,
      email: convertingCandidate.email,
      phone: convertingCandidate.phone,
      password: convertPassword || 'alvina123',
      role: convertRole,
      department: matchedVac?.department || 'Operations',
      joiningDate: todayStr,
      salaryAmount: Number(convertSalary) || 0,
      status: 'Active',
      isActiveStatus: true,
      lastActiveAt: new Date().toISOString(),
      permissions: {
        canEditOrders: roleDef?.allowedActions.includes('edit') ?? true,
        canDeleteOrders: convertRole === 'Super Admin' || convertRole === 'Admin',
        canApproveRefund: roleDef?.allowedActions.includes('approve') ?? false,
        canViewProfit:
          convertRole === 'Super Admin' ||
          convertRole === 'Admin' ||
          convertRole === 'Manager' ||
          convertRole === 'Accounts Manager',
        canManageProducts:
          convertRole === 'Super Admin' ||
          convertRole === 'Admin' ||
          convertRole === 'Product Manager' ||
          convertRole === 'Inventory & Stock Manager',
        canShowroomPOS:
          convertRole === 'Showroom Staff' || convertRole === 'Admin' || convertRole === 'Super Admin',
        canCourierSend:
          convertRole === 'Super Admin' ||
          convertRole === 'Admin' ||
          convertRole === 'Delivery & Courier Manager' ||
          convertRole === 'Order Manager',
        canExportData:
          roleDef?.allowedActions.includes('export') ??
          (convertRole === 'Super Admin' || convertRole === 'Admin' || convertRole === 'Manager'),
        canSuperEdit: convertRole === 'Super Admin',
      },
    };

    onSaveStaff(newStaff);
    const updatedCandidates = candidates.map((c) =>
      c.id === convertingCandidate.id
        ? {
            ...c,
            stage: 'Hired' as HrCandidateStage,
            hiredStaffId: newStaffId,
            updatedAt: new Date().toISOString(),
          }
        : c
    );
    onSaveCandidates(updatedCandidates);
    auditService.logEvent({
      entityType: 'staff',
      entityId: String(newStaffId),
      action: 'CREATE',
      changedBy: { userId: userName, userName, role: userRole },
      details: `Converted selected candidate ${convertingCandidate.name} to Staff (${convertRole})`,
    });
    onNotify?.('success', `${convertingCandidate.name} converted to active Staff (${convertRole})`);
    setConvertingCandidate(null);
  };

  const filteredCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (activeTab === 'history' && c.stage !== 'Hired' && c.stage !== 'Rejected') return false;
      if (stageFilter !== 'ALL' && c.stage !== stageFilter) return false;
      if (vacancyFilter !== 'ALL' && c.vacancyId !== vacancyFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          c.email.toLowerCase().includes(q) ||
          c.vacancyTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [candidates, activeTab, stageFilter, vacancyFilter, searchQuery]);

  const pageSize = 12;
  const totalPages = Math.max(1, Math.ceil(filteredCandidates.length / pageSize));
  const pagedCandidates = filteredCandidates.slice((page - 1) * pageSize, page * pageSize);

  const stageCounts = useMemo(() => {
    const counts: Record<HrCandidateStage, number> = {
      Applied: 0,
      Screening: 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Selected: 0,
      Rejected: 0,
      Hired: 0,
    };
    candidates.forEach((c) => {
      counts[c.stage] = (counts[c.stage] || 0) + 1;
    });
    return counts;
  }, [candidates]);

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = ['Candidate', 'Phone', 'Email', 'Vacancy', 'Exp (yrs)', 'Expected Salary', 'Stage', 'Applied Date'];
    const rows = filteredCandidates.map((c) => [
      c.name,
      c.phone,
      c.email,
      c.vacancyTitle,
      c.experienceYears,
      c.expectedSalary || 0,
      c.stage,
      c.appliedDate,
    ]);
    if (fmt === 'csv') exportRowsToCsv(`recruitment-${todayStr}`, headers, rows);
    else exportRowsToExcel(`recruitment-${todayStr}`, 'Recruitment', headers, rows);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserSearch className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'রিক্রুটমেন্ট ও নিয়োগ পাইপলাইন' : 'Recruitment & Hiring Pipeline'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage job openings, 7-stage candidate pipeline, interview schedules, and direct staff conversion.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setEditingVacancy(null);
              setVacTitle('');
              setShowVacancyForm((v) => !v);
            }}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন ভ্যাকেন্সি' : 'Post Vacancy'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCandidateForm((v) => !v)}
            className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রার্থী যোগ করুন' : 'Add Candidate'}</span>
          </button>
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
        </div>
      </div>

      {/* 7-Stage Pipeline KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[10px] text-[var(--admin-text-muted)]">Open Jobs</div>
          <div className="text-xl font-black font-mono tabular-nums mt-1 text-[#831843]">
            {vacancies.filter((v) => v.status === 'Open').length}
          </div>
        </div>
        {STAGES.map((st) => (
          <div
            key={st}
            className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <div className="text-[10px] text-[var(--admin-text-muted)] truncate">{st}</div>
            <div className="text-xl font-black font-mono tabular-nums mt-1">
              {stageCounts[st] || 0}
            </div>
          </div>
        ))}
      </div>

      {/* Vacancy Form */}
      {showVacancyForm && (
        <form
          onSubmit={handleSaveVacancy}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold">
              {editingVacancy ? `Edit Vacancy: ${editingVacancy.title}` : 'Create Job Vacancy'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowVacancyForm(false);
                setEditingVacancy(null);
              }}
              className="cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder="Job Title *"
              value={vacTitle}
              onChange={(e) => setVacTitle(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              placeholder="Department"
              value={vacDept}
              onChange={(e) => setVacDept(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={vacRole}
              onChange={(e) => setVacRole(e.target.value as StaffMember['role'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {STAFF_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              placeholder="Openings"
              value={vacOpenings}
              onChange={(e) => setVacOpenings(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <select
              value={vacType}
              onChange={(e) => setVacType(e.target.value as HrJobVacancy['employmentType'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
            <input
              type="text"
              placeholder="Salary Range"
              value={vacSalary}
              onChange={(e) => setVacSalary(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              placeholder="Location"
              value={vacLocation}
              onChange={(e) => setVacLocation(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="date"
              value={vacClosing}
              onChange={(e) => setVacClosing(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              placeholder="Short Job Summary"
              value={vacDesc}
              onChange={(e) => setVacDesc(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              {editingVacancy ? 'Save Vacancy Changes' : 'Publish Vacancy'}
            </button>
          </div>
        </form>
      )}

      {/* Candidate Form */}
      {showCandidateForm && (
        <form
          onSubmit={handleCreateCandidate}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold">Add Candidate Application</h4>
            <button type="button" onClick={() => setShowCandidateForm(false)} className="cursor-pointer">
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={candVacancyId}
              onChange={(e) => setCandVacancyId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="">Select Vacancy (Optional)</option>
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title} ({v.status})
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Candidate Name *"
              value={candName}
              onChange={(e) => setCandName(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="text"
              required
              placeholder="Phone Number *"
              value={candPhone}
              onChange={(e) => setCandPhone(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="email"
              placeholder="Email Address"
              value={candEmail}
              onChange={(e) => setCandEmail(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="number"
              min={0}
              placeholder="Experience (Years)"
              value={candExp}
              onChange={(e) => setCandExp(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <input
              type="number"
              min={0}
              placeholder="Expected Salary (BDT)"
              value={candSalary}
              onChange={(e) => setCandSalary(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <label className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-dashed border-[var(--admin-border)] flex items-center gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#831843]" />
              <span className="truncate">{candCvName || 'Upload CV (PDF/DOC, <2MB)'}</span>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                onChange={handleCvUpload}
                className="hidden"
              />
            </label>
            <input
              type="text"
              placeholder="Candidate Notes / Portfolio"
              value={candCvNote}
              onChange={(e) => setCandCvNote(e.target.value)}
              className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              Save Candidate
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs + Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'candidates' as const, label: 'Candidate Pipeline' },
            { id: 'vacancies' as const, label: `Job Vacancies (${vacancies.length})` },
            { id: 'history' as const, label: 'Recruitment History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl cursor-pointer ${
                activeTab === t.id
                  ? 'keep-white bg-[#831843] text-white font-bold'
                  : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab !== 'vacancies' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search candidate..."
                className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => {
                setStageFilter(e.target.value as 'ALL' | HrCandidateStage);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              <option value="ALL">All Stages</option>
              {STAGES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            <select
              value={vacancyFilter}
              onChange={(e) => {
                setVacancyFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
            >
              <option value="ALL">All Vacancies</option>
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.title}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Vacancies View */}
      {activeTab === 'vacancies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vacancies.length === 0 ? (
            <div className="md:col-span-3 p-10 text-center rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
              No job vacancies posted yet. Click &quot;Post Vacancy&quot; to create one.
            </div>
          ) : (
            vacancies.map((v) => {
              const appCount = candidates.filter((c) => c.vacancyId === v.id).length;
              return (
                <div
                  key={v.id}
                  className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-[#831843] font-bold">
                        {v.id}
                      </span>
                      <h4 className="text-sm font-bold">{v.title}</h4>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        {v.department} • Target: {v.targetRole}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        v.status === 'Open'
                          ? 'bg-emerald-500/20 text-emerald-500'
                          : v.status === 'On Hold'
                          ? 'bg-amber-500/20 text-amber-500'
                          : 'bg-rose-500/20 text-rose-500'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--admin-text-muted)]">
                    <div>
                      Openings: <strong className="font-mono">{v.openings}</strong>
                    </div>
                    <div>
                      Applicants: <strong className="font-mono">{appCount}</strong>
                    </div>
                    <div className="col-span-2">Salary: {v.salaryRange}</div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditVacancy(v)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      {v.status !== 'Open' ? (
                        <button
                          type="button"
                          onClick={() => handleToggleVacancyStatus(v.id, 'Open')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-500 font-semibold cursor-pointer"
                        >
                          Reopen
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleVacancyStatus(v.id, 'Closed')}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-500 font-semibold cursor-pointer"
                        >
                          Close
                        </button>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteVacancy(v.id)}
                      className="text-rose-500 p-1 cursor-pointer"
                      aria-label="Delete vacancy"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Candidates / History Table */}
      {activeTab !== 'vacancies' && (
        <>
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                  <tr>
                    <th className="p-3.5">Candidate</th>
                    <th className="p-3.5">Vacancy</th>
                    <th className="p-3.5">Exp &amp; Expected</th>
                    <th className="p-3.5">CV &amp; Notes</th>
                    <th className="p-3.5">Interview</th>
                    <th className="p-3.5">Stage</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {pagedCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                        No candidates match the current filters.
                      </td>
                    </tr>
                  ) : (
                    pagedCandidates.map((c) => {
                      const matchedVac = vacancies.find((v) => v.id === c.vacancyId);
                      return (
                        <tr key={c.id}>
                          <td className="p-3.5">
                            <div className="font-bold">{c.name}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)]">
                              {c.phone} • {c.email}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold">{c.vacancyTitle}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                              {c.appliedDate}
                            </div>
                          </td>
                          <td className="p-3.5 tabular-nums">
                            <div>{c.experienceYears} yrs</div>
                            <div className="text-[11px] text-emerald-500 font-mono">
                              ৳{(c.expectedSalary || 0).toLocaleString()}
                            </div>
                          </td>
                          <td className="p-3.5">
                            {c.cvDataUrl ? (
                              <a
                                href={c.cvDataUrl}
                                download={c.cvFileName || 'cv'}
                                className="inline-flex items-center gap-1 text-[#831843] font-semibold"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>{c.cvFileName || 'Download CV'}</span>
                              </a>
                            ) : (
                              <span className="text-[var(--admin-text-muted)]">
                                {c.cvNote || '—'}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-[11px]">
                            {c.interviewDate ? (
                              <div>
                                <div className="font-semibold">
                                  {c.interviewDate} {c.interviewTime}
                                </div>
                                <div className="text-[var(--admin-text-muted)]">
                                  {c.interviewMode}
                                </div>
                              </div>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="p-3.5">
                            <select
                              disabled={c.stage === 'Hired'}
                              value={c.stage}
                              onChange={(e) =>
                                handleUpdateStage(c.id, e.target.value as HrCandidateStage)
                              }
                              className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-bold text-[11px]"
                            >
                              {STAGES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5 text-right">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {c.stage !== 'Hired' && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSchedulingCandidate(c);
                                      setIntDate(c.interviewDate || todayStr);
                                      setIntTime(c.interviewTime || '11:00');
                                      setIntMode(c.interviewMode || 'In-Person');
                                      setIntNote(c.interviewNote || '');
                                    }}
                                    className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Calendar className="w-3 h-3" /> Interview
                                  </button>
                                  {c.stage === 'Selected' && onHireInAddStaff && (
                                    <button
                                      type="button"
                                      onClick={() => onHireInAddStaff(c, matchedVac)}
                                      className="keep-white px-2.5 py-1 rounded-lg bg-[#831843] text-white font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <UserPlus className="w-3 h-3" /> Hire (Add Staff)
                                    </button>
                                  )}
                                  {c.stage === 'Selected' && (
                                    <button
                                      type="button"
                                      onClick={() => openConvertModal(c)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <CheckCircle2 className="w-3 h-3" /> Quick Hire
                                    </button>
                                  )}
                                  {c.stage !== 'Rejected' && (
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateStage(c.id, 'Rejected')}
                                      className="px-2 py-1 rounded-lg bg-rose-500/20 text-rose-500 font-semibold cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <XCircle className="w-3 h-3" /> Reject
                                    </button>
                                  )}
                                </>
                              )}
                              {c.stage === 'Hired' && (
                                <span className="text-[11px] text-emerald-500 font-semibold">
                                  Staff #{c.hiredStaffId}
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <span className="text-[var(--admin-text-muted)]">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Interview Scheduling Modal */}
      {schedulingCandidate && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setSchedulingCandidate(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveInterview}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4"
          >
            <h4 className="text-sm font-bold">
              Schedule Interview: {schedulingCandidate.name}
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={intDate}
                  onChange={(e) => setIntDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Time</label>
                <input
                  type="time"
                  required
                  value={intTime}
                  onChange={(e) => setIntTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Interview Mode</label>
                <select
                  value={intMode}
                  onChange={(e) => setIntMode(e.target.value as 'In-Person' | 'Phone' | 'Video')}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="In-Person">In-Person</option>
                  <option value="Phone">Phone</option>
                  <option value="Video">Video</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Notes</label>
                <input
                  type="text"
                  value={intNote}
                  onChange={(e) => setIntNote(e.target.value)}
                  placeholder="Panel, location, or focus area"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSchedulingCandidate(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Convert to Staff Modal */}
      {convertingCandidate && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setConvertingCandidate(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleConvertToStaff}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4"
          >
            <h4 className="text-sm font-bold">
              Quick Convert to Staff: {convertingCandidate.name}
            </h4>
            <div className="space-y-3">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Assign Role</label>
                <select
                  value={convertRole}
                  onChange={(e) => setConvertRole(e.target.value as StaffMember['role'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {STAFF_ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">
                  Monthly Base Salary (BDT)
                </label>
                <input
                  type="number"
                  min={0}
                  required
                  value={convertSalary}
                  onChange={(e) => setConvertSalary(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">
                  Initial Login Password
                </label>
                <input
                  type="text"
                  required
                  minLength={6}
                  value={convertPassword}
                  onChange={(e) => setConvertPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConvertingCandidate(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Confirm &amp; Add Staff
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
