import React, { useMemo, useState } from 'react';
import {
  AttendanceEntry,
  HrCandidate,
  HrJobVacancy,
  HrOffboardingRecord,
  HrPerformanceReview,
  HrTrainingProgram,
  Language,
  LeaveRequestRecord,
  Order,
  PayrollRecord,
  StaffMember,
} from '../../../types';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import { printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  ChartColumn,
  Download,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';

type ReportCategoryId =
  | 'staff'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'performance'
  | 'recruitment'
  | 'training';

interface HrReportsViewProps {
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  performanceReviews?: HrPerformanceReview[];
  orders: Order[];
  vacancies: HrJobVacancy[];
  candidates: HrCandidate[];
  trainings: HrTrainingProgram[];
  offboardings: HrOffboardingRecord[];
  userRole?: string;
  staffGrantedPermissions?: string[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const HrReportsView: React.FC<HrReportsViewProps> = ({
  staff,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  performanceReviews = [],
  orders,
  vacancies,
  candidates,
  trainings,
  offboardings,
  userRole = 'Admin',
  staffGrantedPermissions = [],
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const canViewPayroll =
    ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Accountant', 'Accounts Manager', 'Manager'].includes(
      userRole
    ) ||
    staffGrantedPermissions.includes('staff.manage') ||
    staffGrantedPermissions.includes('payments.manage');

  const reportTabs = useMemo(
    () =>
      (
        [
          { id: 'staff', label: 'Staff Reports' },
          { id: 'attendance', label: 'Attendance Reports' },
          { id: 'leave', label: 'Leave Reports' },
          ...(canViewPayroll ? [{ id: 'payroll', label: 'Payroll Reports' } as const] : []),
          { id: 'performance', label: 'Performance Reports' },
          { id: 'recruitment', label: 'Recruitment Reports' },
          { id: 'training', label: 'Training Reports' },
        ] as const
      ),
    [canViewPayroll]
  );

  const [activeReport, setActiveReport] = useState<ReportCategoryId>('staff');
  const [attMode, setAttMode] = useState<'daily' | 'monthly' | 'late' | 'absence' | 'hours'>('daily');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [empFilter, setEmpFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);

  const departments = useMemo(() => {
    const s = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((m) => m.department && s.add(m.department));
    return Array.from(s);
  }, [staff]);

  const roles = useMemo(() => Array.from(new Set(staff.map((s) => s.role))), [staff]);

  const filteredStaff = useMemo(
    () =>
      staff.filter((s) => {
        if (deptFilter !== 'All' && (s.department || 'Operations') !== deptFilter) return false;
        if (roleFilter !== 'ALL' && s.role !== roleFilter) return false;
        if (empFilter !== 'ALL' && String(s.id) !== empFilter) return false;
        if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
        return true;
      }),
    [staff, deptFilter, roleFilter, empFilter, statusFilter]
  );

  const reportData = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);
    const inDateRange = (d?: string) => {
      if (!d) return true;
      const iso = d.slice(0, 10);
      if (dateFrom && iso < dateFrom) return false;
      if (dateTo && iso > dateTo) return false;
      return true;
    };

    switch (activeReport) {
      case 'staff':
        return {
          columns: [
            'Employee ID',
            'Name',
            'Department',
            'Role',
            'Employment Type',
            'Status',
            ...(canViewPayroll ? ['Base Salary'] : []),
            'Offboarding Cases',
          ],
          rows: filteredStaff.map((s) => [
            s.employeeId || `EMP-${s.id}`,
            s.name,
            s.department || 'Operations',
            s.customRoleName || s.role,
            s.employmentType || 'Full Time',
            s.status,
            ...(canViewPayroll ? [`৳${(s.salaryAmount || 0).toLocaleString()}`] : []),
            offboardings.filter((o) => o.staffId === s.id).length,
          ]),
        };

      case 'attendance': {
        const list = attendanceRecords.filter(
          (a) =>
            inDateRange(a.date) &&
            (deptFilter === 'All' || (a.department || 'Operations') === deptFilter) &&
            (roleFilter === 'ALL' || a.role === roleFilter) &&
            (empFilter === 'ALL' || String(a.staffId) === empFilter) &&
            (statusFilter === 'ALL' || a.status === statusFilter)
        );
        if (attMode === 'late') {
          const lateList = list.filter((a) => a.status === 'Late' || (a.lateMinutes || 0) > 0);
          return {
            columns: ['Date', 'Staff', 'Dept', 'Check In', 'Late (mins)', 'Note'],
            rows: lateList.map((a) => [
              a.date,
              a.staffName,
              a.department || 'Operations',
              a.timeIn,
              a.lateMinutes ?? 0,
              a.note || 'Late',
            ]),
          };
        }
        if (attMode === 'absence') {
          const absList = list.filter((a) => a.status === 'Absent' || a.status === 'On Leave' || a.status === 'Leave');
          return {
            columns: ['Date', 'Staff', 'Dept', 'Status', 'Note'],
            rows: absList.map((a) => [
              a.date,
              a.staffName,
              a.department || 'Operations',
              a.status,
              a.note || '—',
            ]),
          };
        }
        if (attMode === 'monthly' || attMode === 'hours') {
          return {
            columns: ['Staff', 'Dept', 'Logs', 'Present', 'Late', 'Absent', 'Total Working Hours'],
            rows: filteredStaff.map((s) => {
              const slogs = list.filter(
                (a) => a.staffId === s.id || a.staffName.toLowerCase() === s.name.toLowerCase()
              );
              const mins = slogs.reduce((sum, a) => sum + (a.totalMinutes || 0), 0);
              return [
                s.name,
                s.department || 'Operations',
                slogs.length,
                slogs.filter((a) => a.status === 'Present').length,
                slogs.filter((a) => a.status === 'Late').length,
                slogs.filter((a) => a.status === 'Absent').length,
                `${Math.floor(mins / 60)}h ${mins % 60}m`,
              ];
            }),
          };
        }
        return {
          columns: ['Date', 'Staff', 'Dept', 'In', 'Out', 'Duration', 'Status'],
          rows: list.map((a) => [
            a.date,
            a.staffName,
            a.department || 'Operations',
            a.timeIn,
            a.timeOut || '—',
            a.totalDurationLabel || '—',
            a.status,
          ]),
        };
      }

      case 'leave': {
        const list = leaveRequests.filter(
          (l) =>
            inDateRange(l.startDate) &&
            (deptFilter === 'All' || (l.department || 'Operations') === deptFilter) &&
            (roleFilter === 'ALL' || l.role === roleFilter) &&
            (statusFilter === 'ALL' || l.status === statusFilter)
        );
        return {
          columns: ['Staff', 'Department', 'Type', 'From', 'To', 'Days', 'Status'],
          rows: list.map((l) => [
            l.staffName,
            l.department || 'Operations',
            l.leaveType,
            l.startDate,
            l.endDate,
            l.days,
            l.status,
          ]),
        };
      }

      case 'payroll': {
        const list = payrollRecords.filter(
          (p) =>
            (deptFilter === 'All' || (p.department || 'Operations') === deptFilter) &&
            (roleFilter === 'ALL' || p.role === roleFilter) &&
            (empFilter === 'ALL' || String(p.staffId) === empFilter) &&
            (statusFilter === 'ALL' || p.status === statusFilter)
        );
        return {
          columns: ['Month', 'Staff', 'Dept', 'Base', 'Allowances', 'Bonus', 'Deductions', 'Net Payable', 'Status'],
          rows: list.map((p) => [
            p.month,
            p.staffName,
            p.department || 'Operations',
            `৳${p.baseSalary.toLocaleString()}`,
            `৳${(p.allowances || 0).toLocaleString()}`,
            `৳${p.bonus.toLocaleString()}`,
            `৳${(p.deduction + (p.advanceAdjustment || 0)).toLocaleString()}`,
            `৳${p.netPayable.toLocaleString()}`,
            p.status,
          ]),
        };
      }

      case 'performance': {
        return {
          columns: ['Staff', 'Dept', 'Appraisals', 'Latest Score', 'Orders Handled', 'Delivered', 'Sales Revenue'],
          rows: filteredStaff.map((s) => {
            const revs = performanceReviews.filter((r) => r.staffId === s.id);
            const latest = revs[0];
            const matched = activeOrders.filter((o) => o.enteredBy === s.name || o.enteredBy === s.role);
            const deliv = matched.filter((o) => o.status === 'Delivered').length;
            const rev = matched.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
            return [
              s.name,
              s.department || 'Operations',
              revs.length,
              latest ? `${latest.overallScore}% (${latest.ratingLabel})` : '—',
              matched.length,
              deliv,
              `৳${rev.toLocaleString()}`,
            ];
          }),
        };
      }

      case 'recruitment':
        return {
          columns: ['Vacancy', 'Department', 'Target Role', 'Openings', 'Applicants', 'Selected / Hired', 'Status'],
          rows: vacancies
            .filter((v) => deptFilter === 'All' || v.department === deptFilter)
            .map((v) => {
              const cands = candidates.filter((c) => c.vacancyId === v.id);
              const hired = cands.filter((c) => c.stage === 'Selected' || c.stage === 'Hired').length;
              return [v.title, v.department, v.targetRole, v.openings, cands.length, hired, v.status];
            }),
        };

      case 'training':
        return {
          columns: ['Program', 'Category', 'Trainer', 'Date', 'Enrolled', 'Completed', 'Avg Score', 'Status'],
          rows: trainings.map((t) => {
            const comp = t.enrollments.filter((e) => e.completionStatus === 'Completed').length;
            const scored = t.enrollments.filter((e) => typeof e.assessmentScore === 'number');
            const avg =
              scored.length > 0
                ? Math.round(
                    scored.reduce((s, e) => s + (e.assessmentScore || 0), 0) / scored.length
                  )
                : 0;
            return [
              t.title,
              t.category,
              t.trainer,
              t.scheduleDate,
              t.enrollments.length,
              comp,
              `${avg}%`,
              t.status,
            ];
          }),
        };
    }
  }, [
    activeReport,
    attMode,
    filteredStaff,
    attendanceRecords,
    leaveRequests,
    payrollRecords,
    performanceReviews,
    orders,
    vacancies,
    candidates,
    trainings,
    offboardings,
    deptFilter,
    roleFilter,
    empFilter,
    statusFilter,
    dateFrom,
    dateTo,
    canViewPayroll,
  ]);

  const sortedRows = useMemo(() => {
    const copy = [...reportData.rows];
    copy.sort((a, b) => {
      const va = String(a[0] ?? '');
      const vb = String(b[0] ?? '');
      return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va);
    });
    return copy;
  }, [reportData.rows, sortAsc]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const pagedRows = sortedRows.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const fname = `alvina-hr-${activeReport}-report-${todayStr}`;
    if (fmt === 'csv') exportRowsToCsv(fname, reportData.columns, sortedRows);
    else exportRowsToExcel(fname, activeReport.toUpperCase(), reportData.columns, sortedRows);
    onNotify?.('success', `Exported ${activeReport} report`);
  };

  const handlePrint = () => {
    const ths = reportData.columns.map((c) => `<th>${c}</th>`).join('');
    const trs = sortedRows
      .slice(0, 120)
      .map((r) => `<tr>${r.map((cell) => `<td>${cell}</td>`).join('')}</tr>`)
      .join('');
    printHtmlViaIframe(
      `HR Report — ${activeReport.toUpperCase()}`,
      `<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`
    );
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ChartColumn className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'এইচআর ও স্টাফ রিপোর্ট সেন্টার' : 'HR & Staff Reports Center'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Staff, Attendance (Daily/Monthly/Late/Absence/Hours), Leave, Payroll, Performance, Recruitment &amp; Training reports.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            Sort: {sortAsc ? 'A → Z' : 'Z → A'}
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
          <button
            type="button"
            onClick={handlePrint}
            className="keep-white px-3.5 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print / PDF
          </button>
        </div>
      </div>

      {/* 7 Report Tabs */}
      <div className="flex flex-wrap gap-2">
        {reportTabs.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => {
              setActiveReport(r.id);
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl cursor-pointer ${
              activeReport === r.id
                ? 'keep-white bg-[#831843] text-white font-bold'
                : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text-muted)] font-semibold'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {activeReport === 'attendance' && (
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'daily', label: 'Daily Logs' },
              { id: 'monthly', label: 'Monthly Summary' },
              { id: 'late', label: 'Late Report' },
              { id: 'absence', label: 'Absence & Leave' },
              { id: 'hours', label: 'Working Hours' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setAttMode(m.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg cursor-pointer ${
                attMode === m.id
                  ? 'keep-white bg-[#831843] text-white font-bold'
                  : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <input
          type="date"
          value={dateFrom}
          onChange={(e) => {
            setDateFrom(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => {
            setDateTo(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        />
        <select
          value={deptFilter}
          onChange={(e) => {
            setDeptFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Departments</option>
          {departments.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="ALL">All Roles</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          value={empFilter}
          onChange={(e) => {
            setEmpFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="ALL">All Employees</option>
          {staff.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="ALL">All Statuses</option>
          {['Active', 'Inactive', 'Present', 'Late', 'Absent', 'Pending', 'Approved', 'Paid'].map(
            (st) => (
              <option key={st} value={st}>
                {st}
              </option>
            )
          )}
        </select>
      </div>

      {/* Report Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                {reportData.columns.map((col) => (
                  <th key={col} className="p-3.5">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {pagedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={reportData.columns.length}
                    className="p-10 text-center text-[var(--admin-text-muted)]"
                  >
                    No matching records for this report filter.
                  </td>
                </tr>
              ) : (
                pagedRows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-3.5 font-medium tabular-nums">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-[var(--admin-text-muted)]">
            Showing {pagedRows.length} of {sortedRows.length} · Page {page} of {totalPages}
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
    </div>
  );
};
