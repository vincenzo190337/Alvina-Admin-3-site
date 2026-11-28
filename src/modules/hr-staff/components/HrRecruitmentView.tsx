import React, { useState, useMemo } from 'react';
import {
  HrJobVacancy,
  HrCandidate,
  HrCandidateStage,
  StaffMember,
  Language,
} from '../../../types';
import { SYSTEM_ROLES } from '../../../services/permissions/permissionsService';
import { auditService } from '../../../services/audit/auditService';
import {
  UserSearch,
  Plus,
  Briefcase,
  Calendar,
  FileText,
  UserPlus,
  CheckCircle2,
  XCircle,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';

interface HrRecruitmentViewProps {
  vacancies: HrJobVacancy[];
  candidates: HrCandidate[];
  staff: StaffMember[];
  onSaveVacancies: (next: HrJobVacancy[]) => void;
  onSaveCandidates: (next: HrCandidate[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userRole?: string;
  lang?: Language;
}

const STAGES: HrCandidateStage[] = [
  'Applied',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
  'Hired',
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

export const HrRecruitmentView: React.FC<HrRecruitmentViewProps> = ({
  vacancies,
  candidates,
  staff,
  onSaveVacancies,
  onSaveCandidates,
  onSaveStaff,
  onNotify,
  userName = 'Admin',
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [activeTab, setActiveTab] = useState<'vacancies' | 'candidates' | 'history'>('candidates');
  const [stageFilter, setStageFilter] = useState<'ALL' | HrCandidateStage>('ALL');
  const [vacancyFilter, setVacancyFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Vacancy Modal/Form
  const [showVacancyForm, setShowVacancyForm] = useState(false);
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

  // Interview Schedule Drawer
  const [schedulingCandidate, setSchedulingCandidate] = useState<HrCandidate | null>(null);
  const [intDate, setIntDate] = useState(todayStr);
  const [intTime, setIntTime] = useState('11:00');
  const [intMode, setIntMode] = useState<'In-Person' | 'Phone' | 'Video'>('In-Person');
  const [intNote, setIntNote] = useState('');

  // Convert to Staff Confirmation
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

  const handleCreateVacancy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vacTitle.trim()) return;
    const now = new Date().toISOString();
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
    setVacTitle('');
    setVacDesc('');
    setShowVacancyForm(false);
    setCandVacancyId(item.id);
    onNotify?.('success', isBn ? 'নতুন জব ভ্যাকেন্সি যোগ হয়েছে' : `Job vacancy "${item.title}" posted`);
  };

  const handleToggleVacancyStatus = (id: string, nextStatus: HrJobVacancy['status']) => {
    const next = vacancies.map((v) =>
      v.id === id ? { ...v, status: nextStatus, updatedAt: new Date().toISOString() } : v
    );
    onSaveVacancies(next);
    onNotify?.('info', isBn ? 'ভ্যাকেন্সি স্ট্যাটাস আপডেট হয়েছে' : `Vacancy status set to ${nextStatus}`);
  };

  const handleDeleteVacancy = (id: string) => {
    onSaveVacancies(vacancies.filter((v) => v.id !== id));
    onNotify?.('info', isBn ? 'ভ্যাকেন্সি মুছে ফেলা হয়েছে' : 'Vacancy removed');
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
      email: candEmail.trim() || `${candName.trim().toLowerCase().replace(/\s+/g, '.')}@candidate.local`,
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
    onNotify?.('success', isBn ? `${item.name} প্রার্থী হিসেবে যোগ হয়েছে` : `Added candidate ${item.name}`);
  };

  const handleUpdateStage = (candidateId: string, stage: HrCandidateStage) => {
    const next = candidates.map((c) =>
      c.id === candidateId ? { ...c, stage, updatedAt: new Date().toISOString() } : c
    );
    onSaveCandidates(next);
    onNotify?.('success', isBn ? `স্টেজ আপডেট: ${stage}` : `Candidate moved to ${stage}`);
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
    onNotify?.('success', isBn ? 'ইন্টারভিউ শিডিউল সংরক্ষিত হয়েছে' : `Interview scheduled for ${schedulingCandidate.name}`);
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
        (convertingCandidate.email && s.email.toLowerCase() === convertingCandidate.email.toLowerCase()) ||
        (convertingCandidate.phone && s.phone === convertingCandidate.phone)
    );
    if (existingMatch) {
      onNotify?.(
        'warning',
        isBn
          ? `এই ইমেইল/ফোন নম্বর দিয়ে ${existingMatch.name} ইতোমধ্যেই স্টাফ তালিকায় আছেন`
          : `Staff member ${existingMatch.name} already exists with this email/phone`
      );
      return;
    }

    const newStaffId = Date.now();
    const roleDef = (SYSTEM_ROLES as Record<string, (typeof SYSTEM_ROLES)[keyof typeof SYSTEM_ROLES] | undefined>)[convertRole];
    const newStaff: StaffMember = {
      id: newStaffId,
      name: convertingCandidate.name,
      email: convertingCandidate.email,
      phone: convertingCandidate.phone,
      password: convertPassword || 'alvina123',
      role: convertRole,
      salaryAmount: Number(convertSalary) || 0,
      status: 'Active',
      isActiveStatus: true,
      lastActiveAt: new Date().toISOString(),
      permissions: {
        canEditOrders: roleDef?.allowedActions.includes('edit') ?? true,
        canDeleteOrders: convertRole === 'Super Admin' || convertRole === 'Admin',
        canApproveRefund: roleDef?.allowedActions.includes('approve') ?? false,
        canViewProfit: convertRole === 'Super Admin' || convertRole === 'Admin' || convertRole === 'Manager' || convertRole === 'Accounts Manager',
        canManageProducts: convertRole === 'Super Admin' || convertRole === 'Admin' || convertRole === 'Product Manager' || convertRole === 'Inventory & Stock Manager',
        canShowroomPOS: convertRole === 'Showroom Staff' || convertRole === 'Admin' || convertRole === 'Super Admin',
        canCourierSend: convertRole === 'Super Admin' || convertRole === 'Admin' || convertRole === 'Delivery & Courier Manager' || convertRole === 'Order Manager',
        canExportData: roleDef?.allowedActions.includes('export') ?? (convertRole === 'Super Admin' || convertRole === 'Admin' || convertRole === 'Manager'),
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
    onNotify?.(
      'success',
      isBn
        ? `${convertingCandidate.name}-কে সফলভাবে স্টাফ হিসেবে যুক্ত করা হয়েছে`
        : `${convertingCandidate.name} converted to active Staff (${convertRole})`
    );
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

  const openVacanciesCount = vacancies.filter((v) => v.status === 'Open').length;
  const scheduledCount = candidates.filter((c) => c.stage === 'Interview Scheduled').length;
  const selectedCount = candidates.filter((c) => c.stage === 'Selected').length;
  const hiredCount = candidates.filter((c) => c.stage === 'Hired').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UserSearch className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'রিক্রুটমেন্ট ও নিয়োগ পাইপলাইন' : 'Recruitment & Hiring Pipeline'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'জব ভ্যাকেন্সি, প্রার্থী আবেদন, ইন্টারভিউ শিডিউল এবং নির্বাচিত প্রার্থীকে সরাসরি স্টাফে রূপান্তর করুন'
              : 'Manage job vacancies, candidate CVs, interview schedules, and convert selected hires directly into Staff'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowVacancyForm((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Briefcase className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন ভ্যাকেন্সি' : 'Post Vacancy'}</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCandidateForm((v) => !v)}
            className="keep-white px-3.5 py-2 rounded-xl bg-[#2563EB] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'প্রার্থী যোগ করুন' : 'Add Candidate'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'খোলা পদ' : 'Open Vacancies'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">{openVacanciesCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট আবেদন' : 'Total Candidates'}</div>
          <div className="text-2xl font-black text-[#2563EB] font-mono tabular-nums mt-1">{candidates.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ইন্টারভিউ শিডিউল' : 'Interviews Scheduled'}</div>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums mt-1">{scheduledCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'নির্বাচিত / নিয়োগপ্রাপ্ত' : 'Selected / Hired'}</div>
          <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1">
            {selectedCount} / {hiredCount}
          </div>
        </div>
      </div>

      {/* Vacancy Form */}
      {showVacancyForm && (
        <form onSubmit={handleCreateVacancy} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">{isBn ? 'নতুন জব ভ্যাকেন্সি তৈরি' : 'Create Job Vacancy'}</h4>
            <button type="button" onClick={() => setShowVacancyForm(false)} className="text-xs text-[var(--admin-text-muted)] cursor-pointer">
              {isBn ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              required
              placeholder={isBn ? 'পদের নাম (যেমন: Showroom Executive)' : 'Job Title (e.g. Showroom Executive)'}
              value={vacTitle}
              onChange={(e) => setVacTitle(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              placeholder={isBn ? 'ডিপার্টমেন্ট' : 'Department (e.g. Sales, Operations)'}
              value={vacDept}
              onChange={(e) => setVacDept(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <select
              value={vacRole}
              onChange={(e) => setVacRole(e.target.value as StaffMember['role'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              {STAFF_ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              placeholder={isBn ? 'শূন্যপদ সংখ্যা' : 'Openings'}
              value={vacOpenings}
              onChange={(e) => setVacOpenings(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <select
              value={vacType}
              onChange={(e) => setVacType(e.target.value as HrJobVacancy['employmentType'])}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Internship">Internship</option>
            </select>
            <input
              type="text"
              placeholder={isBn ? 'বেতন রেঞ্জ' : 'Salary Range (e.g. 18,000 - 25,000)'}
              value={vacSalary}
              onChange={(e) => setVacSalary(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              placeholder={isBn ? 'লোকেশন' : 'Location'}
              value={vacLocation}
              onChange={(e) => setVacLocation(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="date"
              value={vacClosing}
              onChange={(e) => setVacClosing(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              placeholder={isBn ? 'দায়িত্ব / বিবরণ' : 'Short Job Summary'}
              value={vacDesc}
              onChange={(e) => setVacDesc(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer">
              {isBn ? 'ভ্যাকেন্সি প্রকাশ করুন' : 'Publish Vacancy'}
            </button>
          </div>
        </form>
      )}

      {/* Candidate Form */}
      {showCandidateForm && (
        <form onSubmit={handleCreateCandidate} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">{isBn ? 'নতুন প্রার্থী আবেদন যোগ' : 'Add Candidate Application'}</h4>
            <button type="button" onClick={() => setShowCandidateForm(false)} className="text-xs text-[var(--admin-text-muted)] cursor-pointer">
              {isBn ? 'বন্ধ করুন' : 'Close'}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select
              value={candVacancyId}
              onChange={(e) => setCandVacancyId(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="">{isBn ? 'ভ্যাকেন্সি নির্বাচন (ঐচ্ছিক)' : 'Select Vacancy (Optional)'}</option>
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>{v.title} ({v.status})</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder={isBn ? 'প্রার্থীর নাম' : 'Candidate Name *'}
              value={candName}
              onChange={(e) => setCandName(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="text"
              required
              placeholder={isBn ? 'মোবাইল নম্বর *' : 'Phone Number *'}
              value={candPhone}
              onChange={(e) => setCandPhone(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="email"
              placeholder={isBn ? 'ইমেইল' : 'Email Address'}
              value={candEmail}
              onChange={(e) => setCandEmail(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder={isBn ? 'অভিজ্ঞতা (বছর)' : 'Experience (Years)'}
              value={candExp}
              onChange={(e) => setCandExp(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <input
              type="number"
              min={0}
              placeholder={isBn ? 'প্রত্যাশিত বেতন (BDT)' : 'Expected Salary (BDT)'}
              value={candSalary}
              onChange={(e) => setCandSalary(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
            <label className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-[var(--admin-text-muted)] flex items-center gap-2 cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
              <span className="truncate">{candCvName || (isBn ? 'CV আপলোড (PDF/DOC, <2MB)' : 'Upload CV (PDF/DOC, <2MB)')}</span>
              <input type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={handleCvUpload} className="hidden" />
            </label>
            <input
              type="text"
              placeholder={isBn ? 'নোট / পোর্টফোলিও লিংক' : 'CV / Portfolio Note'}
              value={candCvNote}
              onChange={(e) => setCandCvNote(e.target.value)}
              className="md:col-span-2 px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            />
          </div>
          <div className="flex justify-end">
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer">
              {isBn ? 'প্রার্থী সংরক্ষণ করুন' : 'Save Candidate'}
            </button>
          </div>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs">
          {[
            { id: 'candidates' as const, label: isBn ? 'প্রার্থী পাইপলাইন' : 'Candidate Pipeline' },
            { id: 'vacancies' as const, label: isBn ? 'জব ভ্যাকেন্সি' : 'Job Vacancies' },
            { id: 'history' as const, label: isBn ? 'রিক্রুটমেন্ট ইতিহাস' : 'Recruitment History' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                activeTab === t.id
                  ? 'keep-white bg-[#2563EB] text-white'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab !== 'vacancies' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isBn ? 'নাম/ফোন খুঁজুন...' : 'Search candidate...'}
                className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'ALL' | HrCandidateStage)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="ALL">{isBn ? 'সব স্টেজ' : 'All Stages'}</option>
              {STAGES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
            <select
              value={vacancyFilter}
              onChange={(e) => setVacancyFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
            >
              <option value="ALL">{isBn ? 'সব ভ্যাকেন্সি' : 'All Vacancies'}</option>
              {vacancies.map((v) => (
                <option key={v.id} value={v.id}>{v.title}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Vacancies View */}
      {activeTab === 'vacancies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {vacancies.length === 0 ? (
            <div className="md:col-span-3 p-10 text-center rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'এখনো কোনো জব ভ্যাকেন্সি তৈরি করা হয়নি।' : 'No job vacancies posted yet. Click "Post Vacancy" to create one.'}
            </div>
          ) : (
            vacancies.map((v) => {
              const appCount = candidates.filter((c) => c.vacancyId === v.id).length;
              return (
                <div key={v.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono text-[#2563EB] font-bold">{v.id}</span>
                      <h4 className="text-sm font-bold text-[var(--admin-text)]">{v.title}</h4>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{v.department} • Target Role: {v.targetRole}</div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        v.status === 'Open'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : v.status === 'On Hold'
                          ? 'bg-amber-500/20 text-amber-300'
                          : 'bg-rose-500/20 text-rose-300'
                      }`}
                    >
                      {v.status}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--admin-text-muted)]">
                    <div>{isBn ? 'শূন্যপদ:' : 'Openings:'} <strong className="text-[var(--admin-text)] tabular-nums">{v.openings}</strong></div>
                    <div>{isBn ? 'আবেদন:' : 'Applicants:'} <strong className="text-[var(--admin-text)] tabular-nums">{appCount}</strong></div>
                    <div className="col-span-2">{isBn ? 'বেতন:' : 'Salary:'} <span className="text-[var(--admin-text)]">{v.salaryRange}</span></div>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)] text-xs">
                    <div className="flex gap-1.5">
                      {v.status !== 'Open' && (
                        <button type="button" onClick={() => handleToggleVacancyStatus(v.id, 'Open')} className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer">
                          Reopen
                        </button>
                      )}
                      {v.status === 'Open' && (
                        <button type="button" onClick={() => handleToggleVacancyStatus(v.id, 'Closed')} className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-300 font-semibold cursor-pointer">
                          Close
                        </button>
                      )}
                    </div>
                    <button type="button" onClick={() => handleDeleteVacancy(v.id)} className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer">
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
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                <tr>
                  <th className="p-3.5">{isBn ? 'প্রার্থী' : 'Candidate'}</th>
                  <th className="p-3.5">{isBn ? 'পদ / ভ্যাকেন্সি' : 'Vacancy'}</th>
                  <th className="p-3.5">{isBn ? 'অভিজ্ঞতা ও প্রত্যাশা' : 'Exp & Expected'}</th>
                  <th className="p-3.5">{isBn ? 'সিভি / নোট' : 'CV & Notes'}</th>
                  <th className="p-3.5">{isBn ? 'ইন্টারভিউ' : 'Interview'}</th>
                  <th className="p-3.5">{isBn ? 'স্টেজ' : 'Stage'}</th>
                  <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'কোনো প্রার্থী পাওয়া যায়নি।' : 'No candidates match the current filters.'}
                    </td>
                  </tr>
                ) : (
                  filteredCandidates.map((c) => (
                    <tr key={c.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5">
                        <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{c.phone} • {c.email}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-[var(--admin-text)]">{c.vacancyTitle}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{c.appliedDate}</div>
                      </td>
                      <td className="p-3.5 tabular-nums">
                        <div className="text-[var(--admin-text)]">{c.experienceYears} yrs</div>
                        <div className="text-[11px] text-emerald-400 font-mono">
                          ৳{(c.expectedSalary || 0).toLocaleString()}
                        </div>
                      </td>
                      <td className="p-3.5">
                        {c.cvDataUrl ? (
                          <a
                            href={c.cvDataUrl}
                            download={c.cvFileName || 'cv'}
                            className="inline-flex items-center gap-1 text-[#2563EB] hover:underline font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>{c.cvFileName || 'Download CV'}</span>
                          </a>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">{c.cvNote || '—'}</span>
                        )}
                      </td>
                      <td className="p-3.5 text-[11px]">
                        {c.interviewDate ? (
                          <div>
                            <div className="font-semibold text-[var(--admin-text)]">{c.interviewDate} {c.interviewTime}</div>
                            <div className="text-[var(--admin-text-muted)]">{c.interviewMode}</div>
                          </div>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">—</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            c.stage === 'Hired' || c.stage === 'Selected'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : c.stage === 'Rejected'
                              ? 'bg-rose-500/20 text-rose-300'
                              : c.stage === 'Interview Scheduled'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {c.stage}
                        </span>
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
                                className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Calendar className="w-3 h-3" />
                                <span>{isBn ? 'ইন্টারভিউ' : 'Interview'}</span>
                              </button>
                              {c.stage !== 'Selected' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStage(c.id, 'Selected')}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3 h-3" />
                                  <span>Select</span>
                                </button>
                              )}
                              {c.stage === 'Selected' && (
                                <button
                                  type="button"
                                  onClick={() => openConvertModal(c)}
                                  className="keep-white px-2.5 py-1 rounded-lg bg-[#2563EB] text-white font-bold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <UserPlus className="w-3 h-3" />
                                  <span>{isBn ? 'স্টাফে যুক্ত করুন' : 'Convert to Staff'}</span>
                                </button>
                              )}
                              {c.stage !== 'Rejected' && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateStage(c.id, 'Rejected')}
                                  className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 font-semibold cursor-pointer inline-flex items-center gap-1"
                                >
                                  <XCircle className="w-3 h-3" />
                                  <span>Reject</span>
                                </button>
                              )}
                            </>
                          )}
                          {c.stage === 'Hired' && (
                            <span className="text-[11px] text-emerald-400 font-semibold">
                              Staff #{c.hiredStaffId}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Interview Scheduling Modal */}
      {schedulingCandidate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleSaveInterview} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ইন্টারভিউ শিডিউল:' : 'Schedule Interview:'} {schedulingCandidate.name}
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Date</label>
                <input type="date" required value={intDate} onChange={(e) => setIntDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Time</label>
                <input type="time" required value={intTime} onChange={(e) => setIntTime(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
              <div className="col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Interview Mode</label>
                <select value={intMode} onChange={(e) => setIntMode(e.target.value as 'In-Person' | 'Phone' | 'Video')} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                  <option value="In-Person">In-Person</option>
                  <option value="Phone">Phone</option>
                  <option value="Video">Video</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-[var(--admin-text-muted)] mb-1">Notes</label>
                <input type="text" value={intNote} onChange={(e) => setIntNote(e.target.value)} placeholder="Panel, location, or focus area" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button type="button" onClick={() => setSchedulingCandidate(null)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer">Cancel</button>
              <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Save Schedule</button>
            </div>
          </form>
        </div>
      )}

      {/* Convert to Staff Modal */}
      {convertingCandidate && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form onSubmit={handleConvertToStaff} className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <h4 className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'স্টাফ অ্যাকাউন্ট তৈরি করুন:' : 'Convert Candidate to Staff:'} {convertingCandidate.name}
            </h4>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'এই প্রার্থী মূল Staff ডিরেক্টরিতে যুক্ত হবেন এবং ড্যাশবোর্ড অ্যাক্সেস পাবেন।'
                : 'Creates an active StaffMember record in the primary Staff Directory with assigned role permissions.'}
            </p>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Assign Role</label>
                <select value={convertRole} onChange={(e) => setConvertRole(e.target.value as StaffMember['role'])} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
                  {STAFF_ROLE_OPTIONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Monthly Base Salary (BDT)</label>
                <input type="number" min={0} required value={convertSalary} onChange={(e) => setConvertSalary(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
              <div>
                <label className="block text-[var(--admin-text-muted)] mb-1">Initial Login Password</label>
                <input type="text" required value={convertPassword} onChange={(e) => setConvertPassword(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </div>
            </div>
            <div className="flex justify-end gap-2 text-xs">
              <button type="button" onClick={() => setConvertingCandidate(null)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] cursor-pointer">Cancel</button>
              <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Confirm & Add Staff</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
