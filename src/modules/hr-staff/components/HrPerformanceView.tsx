import React, { useMemo, useState } from 'react';
import {
  AttendanceEntry,
  BusinessCategoryScope,
  HrPerformanceReview,
  Language,
  Order,
  StaffMember,
} from '../../../types';
import {
  BUSINESS_CATEGORY_SCOPES,
  exportRowsToCsv,
  exportRowsToExcel,
} from '../../../utils/businessCategory';
import { printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  Award,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  Printer,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react';

interface HrPerformanceViewProps {
  staff: StaffMember[];
  orders?: Order[];
  attendanceRecords?: AttendanceEntry[];
  performanceReviews: HrPerformanceReview[];
  onSavePerformanceReviews: (next: HrPerformanceReview[]) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userRole?: string;
  lang?: Language;
}

const computeRatingLabel = (score: number): HrPerformanceReview['ratingLabel'] => {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 50) return 'Average';
  return 'Needs Improvement';
};

export const HrPerformanceView: React.FC<HrPerformanceViewProps> = ({
  staff,
  orders = [],
  attendanceRecords = [],
  performanceReviews,
  onSavePerformanceReviews,
  onNotify,
  userName = 'Admin',
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);
  const canApprove =
    userRole === 'Founder' ||
    userRole === 'Super Admin' ||
    userRole === 'Admin' ||
    userRole === 'HR Manager';

  const [tab, setTab] = useState<'reviews' | 'order_kpi'>('reviews');
  const [search, setSearch] = useState('');
  const [periodFilter, setPeriodFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [divisionFilter, setDivisionFilter] = useState<BusinessCategoryScope>('All');

  // Review modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<HrPerformanceReview | null>(null);
  const [previewReview, setPreviewReview] = useState<HrPerformanceReview | null>(null);

  const [formStaffId, setFormStaffId] = useState<number>(staff[0]?.id || 0);
  const [formPeriodType, setFormPeriodType] =
    useState<HrPerformanceReview['periodType']>('Monthly');
  const [formPeriodLabel, setFormPeriodLabel] = useState<string>(todayStr.slice(0, 7));
  const [formCategory, setFormCategory] = useState<BusinessCategoryScope>('All');
  const [formGoalsScore, setFormGoalsScore] = useState<number>(80);
  const [formKpiScore, setFormKpiScore] = useState<number>(80);
  const [formAttScore, setFormAttScore] = useState<number>(85);
  const [formGoalsSummary, setFormGoalsSummary] = useState<string>('');
  const [formManagerFeedback, setFormManagerFeedback] = useState<string>('');
  const [formEmployeeFeedback, setFormEmployeeFeedback] = useState<string>('');
  const [formAchievements, setFormAchievements] = useState<string>('');
  const [formImprovementPlan, setFormImprovementPlan] = useState<string>('');
  const [formStatus, setFormStatus] = useState<HrPerformanceReview['status']>('Draft');

  const staffOrderKpis = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    return staff.map((s) => {
      const matched = activeOrders.filter(
        (o) =>
          o.enteredBy === s.name ||
          o.enteredBy === s.role ||
          (s.role === 'Super Admin' && !o.enteredBy)
      );
      const delivered = matched.filter((o) => o.status === 'Delivered');
      const cancelled = matched.filter(
        (o) => o.status === 'Cancelled' || o.status === 'Returned'
      );
      const totalRevenue = matched.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      const attLogs = attendanceRecords.filter(
        (a) => a.staffId === s.id || a.staffName.toLowerCase() === s.name.toLowerCase()
      );
      const presentCount = attLogs.filter((a) => a.status === 'Present').length;
      const attPct =
        attLogs.length > 0 ? Math.round((presentCount / attLogs.length) * 100) : 100;
      const deliveryRate =
        matched.length > 0 ? Math.round((delivered.length / matched.length) * 100) : 0;

      return {
        staff: s,
        totalOrders: matched.length,
        deliveredCount: delivered.length,
        cancelledCount: cancelled.length,
        totalRevenue,
        deliveryRate,
        attendanceRate: attPct,
      };
    });
  }, [staff, orders, attendanceRecords]);

  const filteredReviews = useMemo(() => {
    const q = search.trim().toLowerCase();
    return performanceReviews.filter((r) => {
      if (periodFilter !== 'All' && r.periodType !== periodFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (divisionFilter !== 'All' && (r.businessCategory || 'All') !== divisionFilter)
        return false;
      if (q) {
        const hit =
          r.staffName.toLowerCase().includes(q) ||
          (r.employeeId || '').toLowerCase().includes(q) ||
          (r.department || '').toLowerCase().includes(q) ||
          r.periodLabel.toLowerCase().includes(q) ||
          r.ratingLabel.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [performanceReviews, search, periodFilter, statusFilter, divisionFilter]);

  const summaryKpis = useMemo(() => {
    const total = performanceReviews.length;
    const approved = performanceReviews.filter((r) => r.status === 'Approved').length;
    const pendingReviews = performanceReviews.filter((r) => r.status !== 'Approved').length;
    const avgScore =
      total > 0
        ? Math.round(
            performanceReviews.reduce((s, r) => s + Number(r.overallScore || 0), 0) / total
          )
        : 0;
    const topPerformers = performanceReviews.filter(
      (r) => r.ratingLabel === 'Excellent'
    ).length;
    const needsImprovement = performanceReviews.filter(
      (r) => r.ratingLabel === 'Needs Improvement'
    ).length;
    return { total, approved, pendingReviews, avgScore, topPerformers, needsImprovement };
  }, [performanceReviews]);

  const openCreateModal = () => {
    const first = staff[0];
    setEditingReview(null);
    setFormStaffId(first?.id || 0);
    setFormPeriodType('Monthly');
    setFormPeriodLabel(todayStr.slice(0, 7));
    setFormCategory(first?.businessCategory || 'All');
    setFormGoalsScore(80);
    setFormKpiScore(80);
    setFormAttScore(85);
    setFormGoalsSummary('');
    setFormManagerFeedback('');
    setFormEmployeeFeedback('');
    setFormAchievements('');
    setFormImprovementPlan('');
    setFormStatus('Draft');
    setModalOpen(true);
  };

  const openEditModal = (rev: HrPerformanceReview) => {
    setEditingReview(rev);
    setFormStaffId(rev.staffId);
    setFormPeriodType(rev.periodType);
    setFormPeriodLabel(rev.periodLabel);
    setFormCategory(rev.businessCategory || 'All');
    setFormGoalsScore(rev.goalsScore);
    setFormKpiScore(rev.kpiScore);
    setFormAttScore(rev.attendanceScore);
    setFormGoalsSummary(rev.goalsSummary);
    setFormManagerFeedback(rev.managerFeedback);
    setFormEmployeeFeedback(rev.employeeFeedback || '');
    setFormAchievements(rev.achievements || '');
    setFormImprovementPlan(rev.improvementPlan || '');
    setFormStatus(rev.status);
    setModalOpen(true);
  };

  const handleSaveReview = (e: React.FormEvent) => {
    e.preventDefault();
    const member = staff.find((s) => s.id === formStaffId);
    if (!member) {
      onNotify?.('error', isBn ? 'স্টাফ নির্বাচন করুন।' : 'Please select a staff member.');
      return;
    }
    const g = Math.min(100, Math.max(1, Number(formGoalsScore) || 1));
    const k = Math.min(100, Math.max(1, Number(formKpiScore) || 1));
    const a = Math.min(100, Math.max(1, Number(formAttScore) || 1));
    const overall = Math.round((g + k + a) / 3);
    const ratingLabel = computeRatingLabel(overall);
    const nowIso = new Date().toISOString();

    const record: HrPerformanceReview = {
      id: editingReview?.id || `PERF-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      employeeId: member.employeeId,
      staffName: member.name,
      department: member.department,
      role: member.role,
      businessCategory: formCategory,
      periodType: formPeriodType,
      periodLabel: formPeriodLabel.trim() || todayStr.slice(0, 7),
      reviewerName: editingReview?.reviewerName || userName,
      goalsScore: g,
      kpiScore: k,
      attendanceScore: a,
      overallScore: overall,
      ratingLabel,
      goalsSummary: formGoalsSummary.trim(),
      managerFeedback: formManagerFeedback.trim(),
      employeeFeedback: formEmployeeFeedback.trim() || undefined,
      achievements: formAchievements.trim() || undefined,
      improvementPlan: formImprovementPlan.trim() || undefined,
      status: formStatus,
      approvedBy:
        formStatus === 'Approved' ? editingReview?.approvedBy || userName : undefined,
      approvedAt:
        formStatus === 'Approved' ? editingReview?.approvedAt || nowIso : undefined,
      createdAt: editingReview?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const next = editingReview
      ? performanceReviews.map((r) => (r.id === editingReview.id ? record : r))
      : [record, ...performanceReviews];

    onSavePerformanceReviews(next);
    setModalOpen(false);
    onNotify?.(
      'success',
      isBn
        ? `${member.name}-এর পারফরম্যান্স মূল্যায়ন সংরক্ষিত হয়েছে`
        : `Performance review saved for ${member.name}`
    );
  };

  const handleTransitionStatus = (
    rev: HrPerformanceReview,
    nextStatus: HrPerformanceReview['status']
  ) => {
    const nowIso = new Date().toISOString();
    const next = performanceReviews.map((r) =>
      r.id === rev.id
        ? {
            ...r,
            status: nextStatus,
            approvedBy: nextStatus === 'Approved' ? userName : r.approvedBy,
            approvedAt: nextStatus === 'Approved' ? nowIso : r.approvedAt,
            updatedAt: nowIso,
          }
        : r
    );
    onSavePerformanceReviews(next);
    onNotify?.('success', `Review ${rev.id} marked ${nextStatus}.`);
  };

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = [
      'Review ID',
      'Employee ID',
      'Staff Name',
      'Department',
      'Role',
      'Division',
      'Period Type',
      'Period Label',
      'Goals Score',
      'KPI Score',
      'Attendance Score',
      'Overall Score',
      'Rating',
      'Status',
      'Reviewer',
    ];
    const rows = filteredReviews.map((r) => [
      r.id,
      r.employeeId || `STF-${r.staffId}`,
      r.staffName,
      r.department || 'General',
      r.role,
      r.businessCategory || 'All',
      r.periodType,
      r.periodLabel,
      r.goalsScore,
      r.kpiScore,
      r.attendanceScore,
      r.overallScore,
      r.ratingLabel,
      r.status,
      r.reviewerName,
    ]);
    const fname = `alvina-hr-performance-${todayStr}`;
    if (fmt === 'csv') exportRowsToCsv(`${fname}.csv`, headers, rows);
    else exportRowsToExcel(`${fname}.xlsx`, 'Performance Reviews', headers, rows);
    onNotify?.('success', isBn ? 'পারফরম্যান্স রিপোর্ট এক্সপোর্ট হয়েছে' : 'Performance report exported.');
  };

  const previewOverall = Math.round(
    ((Number(formGoalsScore) || 0) + (Number(formKpiScore) || 0) + (Number(formAttScore) || 0)) /
      3
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Staff &amp; HR / Performance &amp; KPI
          </div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2 mt-0.5">
            <Award className="w-5 h-5 text-[#831843]" />
            <span>
              {isBn
                ? 'স্টাফ পারফরম্যান্স মূল্যায়ন ও অর্ডার কেপিআই'
                : 'Staff Performance Appraisals & Live Order KPI'}
            </span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'লক্ষ্য, কেপিআই, উপস্থিতি স্কোর মূল্যায়ন এবং প্রকৃত অর্ডার বিক্রয় বিশ্লেষণ'
              : 'Track appraisal cycles (Goals, KPI, Attendance) alongside live order handling metrics'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
            <button
              type="button"
              onClick={() => setTab('reviews')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                tab === 'reviews'
                  ? 'keep-white bg-[#831843] text-white'
                  : 'text-[var(--admin-text-muted)]'
              }`}
            >
              {isBn
                ? `পারফরম্যান্স রিভিউ (${performanceReviews.length})`
                : `Performance Reviews (${performanceReviews.length})`}
            </button>
            <button
              type="button"
              onClick={() => setTab('order_kpi')}
              className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                tab === 'order_kpi'
                  ? 'keep-white bg-[#831843] text-white'
                  : 'text-[var(--admin-text-muted)]'
              }`}
            >
              {isBn ? 'লাইভ অর্ডার KPI' : 'Live Order KPI'}
            </button>
          </div>

          {tab === 'reviews' && (
            <>
              <button
                type="button"
                onClick={() => handleExport('csv')}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => handleExport('xlsx')}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] font-semibold flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
              <button
                type="button"
                onClick={openCreateModal}
                className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isBn ? 'নতুন মূল্যায়ন' : 'New Review'}</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Total Appraisals
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-[var(--admin-text)]">
            {summaryKpis.total}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Approved
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-emerald-500">
            {summaryKpis.approved}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Pending Reviews
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-amber-500">
            {summaryKpis.pendingReviews}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Avg Overall Score
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-[#831843]">
            {summaryKpis.avgScore}%
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Excellent Rated
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-emerald-500">
            {summaryKpis.topPerformers}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">
            Needs Improvement
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums mt-1 text-rose-500">
            {summaryKpis.needsImprovement}
          </div>
        </div>
      </div>

      {tab === 'reviews' ? (
        <>
          {/* Filters */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isBn ? 'স্টাফ, আইডি, বিভাগ বা পিরিয়ড খুঁজুন...' : 'Search staff, ID, dept, period...'
                }
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <select
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="All">All Cycles</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Half-Yearly">Half-Yearly</option>
              <option value="Yearly">Yearly</option>
              <option value="Custom">Custom</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              <option value="All">Status: All</option>
              <option value="Draft">Draft</option>
              <option value="Submitted">Submitted</option>
              <option value="Approved">Approved</option>
            </select>
            <select
              value={divisionFilter}
              onChange={(e) => setDivisionFilter(e.target.value as BusinessCategoryScope)}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                <option key={sc} value={sc}>
                  Division: {sc}
                </option>
              ))}
            </select>
          </div>

          {/* Reviews Table */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto text-xs">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3.5">Staff Member</th>
                  <th className="p-3.5">Cycle &amp; Period</th>
                  <th className="p-3.5">Division</th>
                  <th className="p-3.5 text-right">Goals</th>
                  <th className="p-3.5 text-right">KPI</th>
                  <th className="p-3.5 text-right">Attend.</th>
                  <th className="p-3.5 text-right">Overall</th>
                  <th className="p-3.5">Rating</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredReviews.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="p-10 text-center text-[var(--admin-text-muted)]">
                      {isBn
                        ? 'কোনো পারফরম্যান্স রিভিউ পাওয়া যায়নি। নতুন মূল্যায়ন যোগ করুন।'
                        : 'No performance reviews found yet. Click "New Review" to evaluate a team member.'}
                    </td>
                  </tr>
                ) : (
                  filteredReviews.map((rev) => (
                    <tr key={rev.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5">
                        <div className="font-bold text-[var(--admin-text)]">{rev.staffName}</div>
                        <div className="text-[10px] text-[var(--admin-text-muted)]">
                          {rev.employeeId || `STF-${rev.staffId}`} · {rev.department || rev.role}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold">{rev.periodType}</div>
                        <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                          {rev.periodLabel}
                        </div>
                      </td>
                      <td className="p-3.5">{rev.businessCategory || 'All'}</td>
                      <td className="p-3.5 text-right font-mono tabular-nums">{rev.goalsScore}%</td>
                      <td className="p-3.5 text-right font-mono tabular-nums">{rev.kpiScore}%</td>
                      <td className="p-3.5 text-right font-mono tabular-nums">
                        {rev.attendanceScore}%
                      </td>
                      <td className="p-3.5 text-right font-mono tabular-nums font-bold text-[#2563EB]">
                        {rev.overallScore}%
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rev.ratingLabel === 'Excellent'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : rev.ratingLabel === 'Good'
                              ? 'bg-sky-500/15 text-sky-500'
                              : rev.ratingLabel === 'Average'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {rev.ratingLabel}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rev.status === 'Approved'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : rev.status === 'Submitted'
                              ? 'bg-sky-500/15 text-sky-500'
                              : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)]'
                          }`}
                        >
                          {rev.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewReview(rev)}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                            title="View / Print Review"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditModal(rev)}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                            title="Edit Review"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {rev.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => handleTransitionStatus(rev, 'Submitted')}
                              className="px-2 py-1 rounded-lg bg-sky-500/15 text-sky-500 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                            >
                              <Send className="w-3 h-3" /> Submit
                            </button>
                          )}
                          {rev.status !== 'Approved' && canApprove && (
                            <button
                              type="button"
                              onClick={() => handleTransitionStatus(rev, 'Approved')}
                              className="px-2 py-1 rounded-lg bg-emerald-500/15 text-emerald-500 text-[10px] font-bold cursor-pointer flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3 h-3" /> Approve
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        /* Live Order KPI Table */
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Staff Desk</th>
                <th className="p-3.5">Department / Role</th>
                <th className="p-3.5 text-right">Assigned Orders</th>
                <th className="p-3.5 text-right">Delivered</th>
                <th className="p-3.5 text-right">Cancelled / Returned</th>
                <th className="p-3.5 text-right">Success Rate</th>
                <th className="p-3.5 text-right">Attendance %</th>
                <th className="p-3.5 text-right">Revenue Handled</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {staffOrderKpis.map((row) => (
                <tr key={row.staff.id} className="hover:bg-[var(--admin-soft-bg)]">
                  <td className="p-3.5 font-bold text-[var(--admin-text)]">{row.staff.name}</td>
                  <td className="p-3.5 text-[var(--admin-text-muted)]">
                    {row.staff.department || 'Operations'} · {row.staff.role}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums">{row.totalOrders}</td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-emerald-500">
                    {row.deliveredCount}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums text-rose-500">
                    {row.cancelledCount}
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-bold">
                    {row.deliveryRate}%
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums">
                    {row.attendanceRate}%
                  </td>
                  <td className="p-3.5 text-right font-mono tabular-nums font-bold text-[var(--admin-text)]">
                    ৳{row.totalRevenue.toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Review Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSaveReview}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h4 className="text-sm font-bold flex items-center gap-2">
                <Star className="w-4 h-4 text-[#2563EB]" />
                <span>
                  {editingReview ? `Edit Appraisal (${editingReview.id})` : 'New Staff Performance Review'}
                </span>
              </h4>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Staff Member *
                </label>
                <select
                  value={formStaffId}
                  onChange={(e) => setFormStaffId(Number(e.target.value))}
                  disabled={Boolean(editingReview)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Business Category
                </label>
                <select
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value as BusinessCategoryScope)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {BUSINESS_CATEGORY_SCOPES.map((sc) => (
                    <option key={sc} value={sc}>
                      {sc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Cycle Type
                </label>
                <select
                  value={formPeriodType}
                  onChange={(e) =>
                    setFormPeriodType(e.target.value as HrPerformanceReview['periodType'])
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Monthly">Monthly</option>
                  <option value="Quarterly">Quarterly</option>
                  <option value="Half-Yearly">Half-Yearly</option>
                  <option value="Yearly">Yearly</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Period Label *
                </label>
                <input
                  required
                  value={formPeriodLabel}
                  onChange={(e) => setFormPeriodLabel(e.target.value)}
                  placeholder="e.g. 2026-12 or Q4 2026"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <label className="block mb-1 font-semibold">Goals Score (1-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={formGoalsScore}
                  onChange={(e) => setFormGoalsScore(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold">KPI Score (1-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={formKpiScore}
                  onChange={(e) => setFormKpiScore(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold">Attendance (1-100)</label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={formAttScore}
                  onChange={(e) => setFormAttScore(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Auto Rating
                </label>
                <div className="px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono font-bold text-[#2563EB]">
                  {previewOverall}% · {computeRatingLabel(previewOverall)}
                </div>
              </div>
            </div>

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                Goals &amp; Achievement Summary *
              </label>
              <textarea
                required
                rows={2}
                value={formGoalsSummary}
                onChange={(e) => setFormGoalsSummary(e.target.value)}
                placeholder="Key targets achieved during this period..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div>
              <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                Manager Feedback *
              </label>
              <textarea
                required
                rows={2}
                value={formManagerFeedback}
                onChange={(e) => setFormManagerFeedback(e.target.value)}
                placeholder="Strengths, improvements, and next cycle action plan..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Key Achievements
                </label>
                <input
                  value={formAchievements}
                  onChange={(e) => setFormAchievements(e.target.value)}
                  placeholder="Highlights & milestones"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Improvement Plan
                </label>
                <input
                  value={formImprovementPlan}
                  onChange={(e) => setFormImprovementPlan(e.target.value)}
                  placeholder="Training or focus areas"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Employee Self-Feedback (Optional)
                </label>
                <input
                  value={formEmployeeFeedback}
                  onChange={(e) => setFormEmployeeFeedback(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block mb-1 font-semibold text-[var(--admin-text-muted)]">
                  Workflow Status
                </label>
                <select
                  value={formStatus}
                  onChange={(e) =>
                    setFormStatus(e.target.value as HrPerformanceReview['status'])
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Draft">Draft</option>
                  <option value="Submitted">Submitted</option>
                  {canApprove && <option value="Approved">Approved</option>}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Print / Preview Review Modal */}
      {previewReview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          onClick={() => setPreviewReview(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <div className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                  {previewReview.id} · {previewReview.periodType} ({previewReview.periodLabel})
                </div>
                <h4 className="text-base font-bold text-[var(--admin-text)]">
                  {previewReview.staffName} — Performance Appraisal
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setPreviewReview(null)}
                className="p-1 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Goals</div>
                <div className="font-mono font-bold text-sm">{previewReview.goalsScore}%</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">KPI</div>
                <div className="font-mono font-bold text-sm">{previewReview.kpiScore}%</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)]">
                <div className="text-[10px] text-[var(--admin-text-muted)]">Attend.</div>
                <div className="font-mono font-bold text-sm">{previewReview.attendanceScore}%</div>
              </div>
              <div className="p-2.5 rounded-xl bg-[#2563EB]/10">
                <div className="text-[10px] text-[#2563EB] font-bold">Overall</div>
                <div className="font-mono font-bold text-sm text-[#2563EB]">
                  {previewReview.overallScore}%
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <div>
                <div className="font-bold text-[var(--admin-text-muted)] uppercase text-[10px]">
                  Goals Summary
                </div>
                <p className="mt-0.5 text-[var(--admin-text)]">{previewReview.goalsSummary}</p>
              </div>
              <div>
                <div className="font-bold text-[var(--admin-text-muted)] uppercase text-[10px]">
                  Manager Feedback
                </div>
                <p className="mt-0.5 text-[var(--admin-text)]">{previewReview.managerFeedback}</p>
              </div>
              {previewReview.employeeFeedback && (
                <div>
                  <div className="font-bold text-[var(--admin-text-muted)] uppercase text-[10px]">
                    Employee Feedback
                  </div>
                  <p className="mt-0.5 text-[var(--admin-text)]">
                    {previewReview.employeeFeedback}
                  </p>
                </div>
              )}
            </div>
            <div className="flex justify-between items-center pt-3 border-t border-[var(--admin-border)]">
              <span className="text-[10px] text-[var(--admin-text-muted)]">
                Reviewer: {previewReview.reviewerName} · Status: {previewReview.status}
              </span>
              <button
                type="button"
                onClick={() => {
                  const html = `
                    <div class="summary-box">
                      <div><strong>Staff:</strong> ${previewReview.staffName} (${previewReview.department || previewReview.role})</div>
                      <div><strong>Cycle:</strong> ${previewReview.periodType} (${previewReview.periodLabel}) · <strong>Reviewer:</strong> ${previewReview.reviewerName}</div>
                    </div>
                    <table>
                      <tr><th>Goals Score</th><td class="right mono">${previewReview.goalsScore}%</td><th>KPI Score</th><td class="right mono">${previewReview.kpiScore}%</td></tr>
                      <tr><th>Attendance Score</th><td class="right mono">${previewReview.attendanceScore}%</td><th>Overall Score</th><td class="right mono"><strong>${previewReview.overallScore}% (${previewReview.ratingLabel})</strong></td></tr>
                    </table>
                    <p><strong>Goals Summary:</strong> ${previewReview.goalsSummary}</p>
                    <p><strong>Manager Feedback:</strong> ${previewReview.managerFeedback}</p>
                    ${previewReview.achievements ? `<p><strong>Achievements:</strong> ${previewReview.achievements}</p>` : ''}
                    ${previewReview.improvementPlan ? `<p><strong>Improvement Plan:</strong> ${previewReview.improvementPlan}</p>` : ''}
                  `;
                  printHtmlViaIframe(`Performance Review - ${previewReview.staffName}`, html);
                }}
                className="keep-white px-3.5 py-1.5 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
