import React, { useState, useMemo } from 'react';
import {
  StaffMember,
  AttendanceEntry,
  LeaveRequestRecord,
  PayrollRecord,
  Order,
  HrJobVacancy,
  HrCandidate,
  HrTrainingProgram,
  HrOffboardingRecord,
  Language,
} from '../../../types';
import { ChartColumn, Download } from 'lucide-react';

type ReportId =
  | 'staff'
  | 'attendance'
  | 'late'
  | 'absence'
  | 'leave'
  | 'payroll'
  | 'salary'
  | 'performance'
  | 'recruitment'
  | 'training'
  | 'department'
  | 'turnover';

interface HrReportsViewProps {
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  orders: Order[];
  vacancies: HrJobVacancy[];
  candidates: HrCandidate[];
  trainings: HrTrainingProgram[];
  offboardings: HrOffboardingRecord[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const REPORT_LIST: { id: ReportId; label: string; bn: string }[] = [
  { id: 'staff', label: 'Staff Report', bn: 'স্টাফ রিপোর্ট' },
  { id: 'attendance', label: 'Attendance Report', bn: 'উপস্থিতি রিপোর্ট' },
  { id: 'late', label: 'Late Report', bn: 'লেট রিপোর্ট' },
  { id: 'absence', label: 'Absence Report', bn: 'অনুপস্থিতি রিপোর্ট' },
  { id: 'leave', label: 'Leave Report', bn: 'ছুটি রিপোর্ট' },
  { id: 'payroll', label: 'Payroll Report', bn: 'পেরোল রিপোর্ট' },
  { id: 'salary', label: 'Salary Report', bn: 'স্যালারি রিপোর্ট' },
  { id: 'performance', label: 'Performance Report', bn: 'পারফরম্যান্স রিপোর্ট' },
  { id: 'recruitment', label: 'Recruitment Report', bn: 'রিক্রুটমেন্ট রিপোর্ট' },
  { id: 'training', label: 'Training Report', bn: 'ট্রেনিং রিপোর্ট' },
  { id: 'department', label: 'Department / Role Report', bn: 'রোল ও ডিপার্টমেন্ট রিপোর্ট' },
  { id: 'turnover', label: 'Staff Turnover Report', bn: 'টার্নওভার রিপোর্ট' },
];

export const HrReportsView: React.FC<HrReportsViewProps> = ({
  staff,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  orders,
  vacancies,
  candidates,
  trainings,
  offboardings,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [activeReport, setActiveReport] = useState<ReportId>('staff');
  const [monthFilter, setMonthFilter] = useState<string>(todayStr.slice(0, 7));
  const [roleFilter, setRoleFilter] = useState<string>('ALL');

  const filteredStaff = useMemo(
    () => staff.filter((s) => roleFilter === 'ALL' || s.role === roleFilter),
    [staff, roleFilter]
  );

  const reportData = useMemo(() => {
    const activeOrders = orders.filter((o) => !o.deletedAt);

    switch (activeReport) {
      case 'staff':
        return {
          columns: ['ID', 'Name', 'Role', 'Email', 'Phone', 'Base Salary', 'Status'],
          rows: filteredStaff.map((s) => [
            s.id,
            s.name,
            s.role,
            s.email,
            s.phone || '—',
            `৳${(s.salaryAmount || 0).toLocaleString()}`,
            s.status,
          ]),
        };

      case 'attendance': {
        const list = attendanceRecords.filter((a) => (!monthFilter || a.date.startsWith(monthFilter)) && (roleFilter === 'ALL' || a.role === roleFilter));
        return {
          columns: ['Date', 'Staff', 'Role', 'Check In', 'Check Out', 'Duration', 'Status'],
          rows: list.map((a) => [a.date, a.staffName, a.role, a.timeIn, a.timeOut || '—', a.totalDurationLabel || '—', a.status]),
        };
      }

      case 'late': {
        const list = attendanceRecords.filter(
          (a) => a.status === 'Late' && (!monthFilter || a.date.startsWith(monthFilter)) && (roleFilter === 'ALL' || a.role === roleFilter)
        );
        return {
          columns: ['Date', 'Staff', 'Role', 'Check In', 'Note'],
          rows: list.map((a) => [a.date, a.staffName, a.role, a.timeIn, a.note || 'Late arrival']),
        };
      }

      case 'absence': {
        const list = attendanceRecords.filter(
          (a) => (a.status === 'Absent' || a.status === 'Leave') && (!monthFilter || a.date.startsWith(monthFilter))
        );
        return {
          columns: ['Date', 'Staff', 'Role', 'Status', 'Note'],
          rows: list.map((a) => [a.date, a.staffName, a.role, a.status, a.note || '—']),
        };
      }

      case 'leave': {
        const list = leaveRequests.filter((l) => (!monthFilter || l.startDate.startsWith(monthFilter)) && (roleFilter === 'ALL' || l.role === roleFilter));
        return {
          columns: ['Staff', 'Role', 'Type', 'From', 'To', 'Days', 'Status'],
          rows: list.map((l) => [l.staffName, l.role, l.leaveType, l.startDate, l.endDate, l.days, l.status]),
        };
      }

      case 'payroll': {
        const list = payrollRecords.filter((p) => (!monthFilter || p.month === monthFilter) && (roleFilter === 'ALL' || p.role === roleFilter));
        return {
          columns: ['Month', 'Staff', 'Role', 'Base', 'Bonus', 'Deduction', 'Net Payable', 'Status'],
          rows: list.map((p) => [
            p.month,
            p.staffName,
            p.role,
            `৳${p.baseSalary.toLocaleString()}`,
            `৳${p.bonus.toLocaleString()}`,
            `৳${p.deduction.toLocaleString()}`,
            `৳${p.netPayable.toLocaleString()}`,
            p.status,
          ]),
        };
      }

      case 'salary':
        return {
          columns: ['Staff', 'Role', 'Monthly Base', 'Paid Records', 'Total Disbursed', 'Pending Payable'],
          rows: filteredStaff.map((s) => {
            const recs = payrollRecords.filter((p) => p.staffId === s.id);
            const paid = recs.filter((p) => p.status === 'Paid').reduce((sum, r) => sum + r.netPayable, 0);
            const pending = recs.filter((p) => p.status === 'Pending').reduce((sum, r) => sum + r.netPayable, 0);
            return [s.name, s.role, `৳${(s.salaryAmount || 0).toLocaleString()}`, recs.filter((p) => p.status === 'Paid').length, `৳${paid.toLocaleString()}`, `৳${pending.toLocaleString()}`];
          }),
        };

      case 'performance':
        return {
          columns: ['Staff', 'Role', 'Orders Handled', 'Delivered', 'Returned/Cancelled', 'Sales Revenue'],
          rows: filteredStaff.map((s) => {
            const matched = activeOrders.filter((o) => o.enteredBy === s.name || o.enteredBy === s.role);
            const deliv = matched.filter((o) => o.status === 'Delivered').length;
            const ret = matched.filter((o) => o.status === 'Cancelled' || o.status === 'Returned').length;
            const rev = matched.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
            return [s.name, s.role, matched.length, deliv, ret, `৳${rev.toLocaleString()}`];
          }),
        };

      case 'recruitment':
        return {
          columns: ['Vacancy', 'Department', 'Target Role', 'Openings', 'Applicants', 'Selected / Hired', 'Status'],
          rows: vacancies.map((v) => {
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
            const avg = scored.length > 0 ? Math.round(scored.reduce((s, e) => s + (e.assessmentScore || 0), 0) / scored.length) : 0;
            return [t.title, t.category, t.trainer, t.scheduleDate, t.enrollments.length, comp, `${avg}%`, t.status];
          }),
        };

      case 'department': {
        const grouped = new Map<string, { total: number; active: number; salary: number }>();
        staff.forEach((s) => {
          const cur = grouped.get(s.role) || { total: 0, active: 0, salary: 0 };
          cur.total += 1;
          if (s.status === 'Active') cur.active += 1;
          cur.salary += s.salaryAmount || 0;
          grouped.set(s.role, cur);
        });
        return {
          columns: ['Role / Department', 'Total Headcount', 'Active', 'Inactive', 'Monthly Payroll Commitment'],
          rows: Array.from(grouped.entries()).map(([role, g]) => [role, g.total, g.active, g.total - g.active, `৳${g.salary.toLocaleString()}`]),
        };
      }

      case 'turnover': {
        return {
          columns: ['Staff', 'Role', 'Exit Type', 'Notice Date', 'Exit Date', 'Final Settlement', 'Status'],
          rows: offboardings.map((o) => [
            o.staffName,
            o.staffRole,
            o.exitType,
            o.noticeDate,
            o.exitDate,
            `৳${(o.pendingSalary - o.outstandingDues - o.advanceSettlement).toLocaleString()}`,
            o.status,
          ]),
        };
      }
    }
  }, [activeReport, filteredStaff, staff, attendanceRecords, leaveRequests, payrollRecords, orders, vacancies, candidates, trainings, offboardings, monthFilter, roleFilter]);

  const handleExportCsv = () => {
    const escape = (val: string | number) => `"${String(val).replace(/"/g, '""')}"`;
    const csv = [
      reportData.columns.map(escape).join(','),
      ...reportData.rows.map((r) => r.map(escape).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina-hr-${activeReport}-report-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify?.('success', isBn ? 'CSV রিপোর্ট ডাউনলোড হয়েছে' : `Exported ${activeReport} report CSV`);
  };

  const roles = Array.from(new Set(staff.map((s) => s.role)));

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ChartColumn className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'এইচআর ও স্টাফ রিপোর্ট সেন্টার' : 'HR & Staff Reports Center'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'উপস্থিতি, লেট, অনুপস্থিতি, ছুটি, পেরোল, পারফরম্যান্স, রিক্রুটমেন্ট, ট্রেনিং ও টার্নওভার রিপোর্ট'
              : 'Live analytics across Staff, Attendance, Late/Absence, Leave, Payroll, Performance, Recruitment, Training & Turnover'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{isBn ? 'CSV এক্সপোর্ট' : 'Export CSV'}</span>
        </button>
      </div>

      {/* Report Selector Grid */}
      <div className="flex flex-wrap gap-2 text-xs">
        {REPORT_LIST.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setActiveReport(r.id)}
            className={`px-3 py-2 rounded-xl font-semibold cursor-pointer ${
              activeReport === r.id
                ? 'keep-white bg-[#2563EB] text-white'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
            }`}
          >
            {isBn ? r.bn : r.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div>
          <label className="text-[var(--admin-text-muted)] mr-2">{isBn ? 'মাস:' : 'Month:'}</label>
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          />
        </div>
        <div>
          <label className="text-[var(--admin-text-muted)] mr-2">{isBn ? 'রোল:' : 'Role:'}</label>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
          >
            <option value="ALL">All Roles</option>
            {roles.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>
        <span className="ml-auto text-[var(--admin-text-muted)] font-mono tabular-nums">
          {reportData.rows.length} rows
        </span>
      </div>

      {/* Report Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                {reportData.columns.map((col) => (
                  <th key={col} className="p-3.5">{col}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.columns.length} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'এই ফিল্টারে কোনো রিপোর্ট ডাটা পাওয়া যায়নি।' : 'No matching records for this report filter.'}
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[var(--admin-soft-bg)]">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="p-3.5 font-medium text-[var(--admin-text)] tabular-nums">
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
    </div>
  );
};
