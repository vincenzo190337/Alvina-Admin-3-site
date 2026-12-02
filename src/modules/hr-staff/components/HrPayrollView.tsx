import React, { useMemo, useState } from 'react';
import {
  AttendanceEntry,
  Language,
  LeaveRequestRecord,
  PayrollRecord,
  StaffMember,
} from '../../../types';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import { maskAccountNumber, printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  CheckCircle2,
  DollarSign,
  Download,
  Edit3,
  FileSpreadsheet,
  Lock,
  Plus,
  Printer,
  Search,
  X,
} from 'lucide-react';

interface HrPayrollViewProps {
  staff: StaffMember[];
  attendanceRecords: AttendanceEntry[];
  leaveRequests: LeaveRequestRecord[];
  payrollRecords: PayrollRecord[];
  onSavePayroll?: (next: PayrollRecord[]) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  companyName?: string;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

const calcNet = (p: {
  baseSalary: number;
  allowances?: number;
  overtimePay?: number;
  bonus: number;
  deduction: number;
  advanceAdjustment?: number;
}) =>
  Math.max(
    0,
    Number(p.baseSalary || 0) +
      Number(p.allowances || 0) +
      Number(p.overtimePay || 0) +
      Number(p.bonus || 0) -
      Number(p.deduction || 0) -
      Number(p.advanceAdjustment || 0)
  );

export const HrPayrollView: React.FC<HrPayrollViewProps> = ({
  staff,
  attendanceRecords,
  leaveRequests,
  payrollRecords,
  onSavePayroll,
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions = [],
  companyName = 'ALVINA',
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const canAccessPayroll =
    ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Accountant', 'Accounts Manager', 'Manager'].includes(
      userRole
    ) ||
    staffGrantedPermissions.includes('staff.manage') ||
    staffGrantedPermissions.includes('payments.manage');

  const [monthFilter, setMonthFilter] = useState(todayStr.slice(0, 7));
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingRecord, setEditingRecord] = useState<PayrollRecord | null>(null);
  const [previewSlip, setPreviewSlip] = useState<PayrollRecord | null>(null);

  const departments = useMemo(() => {
    const s = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((m) => m.department && s.add(m.department));
    return Array.from(s);
  }, [staff]);

  const filteredRecords = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payrollRecords.filter((p) => {
      if (monthFilter && p.month !== monthFilter) return false;
      if (deptFilter !== 'All' && (p.department || 'Operations') !== deptFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (
        q &&
        !p.staffName.toLowerCase().includes(q) &&
        !(p.employeeId || '').toLowerCase().includes(q) &&
        !p.role.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [payrollRecords, monthFilter, deptFilter, statusFilter, search]);

  const kpis = useMemo(() => {
    const gross = filteredRecords.reduce(
      (s, r) => s + r.baseSalary + (r.allowances || 0) + (r.overtimePay || 0) + r.bonus,
      0
    );
    const totalDed = filteredRecords.reduce(
      (s, r) => s + r.deduction + (r.advanceAdjustment || 0),
      0
    );
    const netTotal = filteredRecords.reduce((s, r) => s + r.netPayable, 0);
    const paidTotal = filteredRecords
      .filter((r) => r.status === 'Paid')
      .reduce((s, r) => s + r.netPayable, 0);
    const pendingTotal = Math.max(0, netTotal - paidTotal);
    return { gross, totalDed, netTotal, paidTotal, pendingTotal };
  }, [filteredRecords]);

  if (!canAccessPayroll) {
    return (
      <div className="p-10 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center space-y-2">
        <Lock className="w-8 h-8 mx-auto text-amber-500" />
        <h3 className="font-bold text-base">Payroll Access Restricted</h3>
        <p className="text-xs text-[var(--admin-text-muted)]">
          Only Founder, Super Admin, Admin, HR Manager, or Accountant/Manager roles can view and manage payroll records.
        </p>
      </div>
    );
  }

  const handleGenerateMonthlyPayroll = () => {
    if (!onSavePayroll) return;
    const activeMembers = staff.filter((s) => s.status === 'Active');
    if (activeMembers.length === 0) {
      onNotify?.('warning', 'No active staff members found to generate payroll.');
      return;
    }

    const created: PayrollRecord[] = [];
    activeMembers.forEach((m) => {
      const exists = payrollRecords.some((p) => p.staffId === m.id && p.month === monthFilter);
      if (exists) return;

      // Calculate unpaid leave days in this month
      const unpaidDays = leaveRequests
        .filter(
          (l) =>
            l.status === 'Approved' &&
            l.leaveType === 'Unpaid' &&
            l.startDate.startsWith(monthFilter) &&
            (l.staffId === m.id || l.staffName.toLowerCase() === m.name.toLowerCase())
        )
        .reduce((sum, l) => sum + Number(l.days || 1), 0);

      // Calculate extra working minutes above 8h/day as overtime estimate
      const monthAtt = attendanceRecords.filter(
        (a) =>
          a.date.startsWith(monthFilter) &&
          (a.staffId === m.id || a.staffName.toLowerCase() === m.name.toLowerCase())
      );
      const overtimeMins = monthAtt.reduce(
        (sum, a) => sum + Math.max(0, (a.totalMinutes || 0) - 480),
        0
      );

      const base = Number(m.salaryAmount || 0);
      const allowances = Number(m.allowances || 0);
      const perDay = base > 0 ? Math.round(base / 30) : 0;
      const hourlyRate = base > 0 ? base / 240 : 0;
      const overtimePay = Math.round((overtimeMins / 60) * hourlyRate * 1.5);
      const deduction = unpaidDays * perDay;

      created.push({
        id: `PAY-${monthFilter.replace('-', '')}-${m.id}`,
        staffId: m.id,
        employeeId: m.employeeId || `EMP-${m.id}`,
        staffName: m.name,
        department: m.department || 'Operations',
        role: m.customRoleName || m.role,
        month: monthFilter,
        baseSalary: base,
        allowances,
        overtimePay,
        bonus: 0,
        deduction,
        advanceAdjustment: 0,
        netPayable: calcNet({
          baseSalary: base,
          allowances,
          overtimePay,
          bonus: 0,
          deduction,
          advanceAdjustment: 0,
        }),
        status: 'Draft',
        paymentMethod: m.paymentMethod || 'Cash',
        accountNumber: m.paymentAccountNumber || '',
      });
    });

    if (created.length === 0) {
      onNotify?.('info', `Payroll for ${monthFilter} is already generated for all active staff.`);
      return;
    }

    onSavePayroll([...created, ...payrollRecords]);
    onNotify?.('success', `Generated ${created.length} payroll draft(s) for ${monthFilter}.`);
  };

  const handleStatusUpdate = (ids: string[], nextStatus: PayrollRecord['status']) => {
    if (!onSavePayroll) return;
    const now = new Date().toISOString();
    const idSet = new Set(ids);
    const next = payrollRecords.map((p) => {
      if (!idSet.has(p.id)) return p;
      return {
        ...p,
        status: nextStatus,
        approvedBy: nextStatus === 'Approved' ? userName : p.approvedBy,
        approvedAt: nextStatus === 'Approved' ? now : p.approvedAt,
        paidBy: nextStatus === 'Paid' ? userName : p.paidBy,
        paidAt: nextStatus === 'Paid' ? now : p.paidAt,
      };
    });
    onSavePayroll(next);
    setSelectedIds([]);
    onNotify?.('success', `Updated ${ids.length} payroll record(s) to ${nextStatus}`);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecord || !onSavePayroll) return;
    const updated: PayrollRecord = {
      ...editingRecord,
      netPayable: calcNet(editingRecord),
    };
    onSavePayroll(payrollRecords.map((p) => (p.id === updated.id ? updated : p)));
    setEditingRecord(null);
    onNotify?.('success', `Saved payroll adjustments for ${updated.staffName}`);
  };

  const printPayslip = (rec: PayrollRecord) => {
    const gross = rec.baseSalary + (rec.allowances || 0) + (rec.overtimePay || 0) + rec.bonus;
    const totalDed = rec.deduction + (rec.advanceAdjustment || 0);
    const body = `
      <div class="summary-box">
        <div><strong>Company:</strong> ${companyName}</div>
        <div><strong>Employee:</strong> ${rec.staffName} (${rec.employeeId || rec.staffId})</div>
        <div><strong>Department / Role:</strong> ${rec.department || 'Operations'} · ${rec.role}</div>
        <div><strong>Pay Period:</strong> ${rec.month} · <strong>Status:</strong> ${rec.status}</div>
        <div><strong>Payment Method:</strong> ${rec.paymentMethod || 'Cash'} ${rec.accountNumber ? `(${maskAccountNumber(rec.accountNumber)})` : ''}</div>
      </div>
      <table>
        <thead><tr><th>Earnings / Deductions</th><th class="right">Amount (BDT)</th></tr></thead>
        <tbody>
          <tr><td>Base Salary</td><td class="right mono">৳${rec.baseSalary.toLocaleString()}</td></tr>
          <tr><td>Allowances</td><td class="right mono">৳${(rec.allowances || 0).toLocaleString()}</td></tr>
          <tr><td>Overtime Pay</td><td class="right mono">৳${(rec.overtimePay || 0).toLocaleString()}</td></tr>
          <tr><td>Bonuses</td><td class="right mono">৳${rec.bonus.toLocaleString()}</td></tr>
          <tr><td><strong>Gross Salary</strong></td><td class="right mono"><strong>৳${gross.toLocaleString()}</strong></td></tr>
          <tr><td>Deductions (Absence / Penalty)</td><td class="right mono">-৳${rec.deduction.toLocaleString()}</td></tr>
          <tr><td>Advance Adjustment</td><td class="right mono">-৳${(rec.advanceAdjustment || 0).toLocaleString()}</td></tr>
          <tr><td>Total Deductions</td><td class="right mono">-৳${totalDed.toLocaleString()}</td></tr>
          <tr class="total-row"><td>Net Payable Salary</td><td class="right mono">৳${rec.netPayable.toLocaleString()}</td></tr>
        </tbody>
      </table>
    `;
    printHtmlViaIframe(`Payslip - ${rec.staffName} (${rec.month})`, body);
  };

  const handleExportPayroll = (fmt: 'csv' | 'xlsx') => {
    const headers = [
      'Month',
      'Employee ID',
      'Staff Name',
      'Department',
      'Base',
      'Allowances',
      'Overtime',
      'Bonus',
      'Deductions',
      'Advance',
      'Net Payable',
      'Method',
      'Account',
      'Status',
    ];
    const rows = filteredRecords.map((p) => [
      p.month,
      p.employeeId || p.staffId,
      p.staffName,
      p.department || 'Operations',
      p.baseSalary,
      p.allowances || 0,
      p.overtimePay || 0,
      p.bonus,
      p.deduction,
      p.advanceAdjustment || 0,
      p.netPayable,
      p.paymentMethod || 'Cash',
      maskAccountNumber(p.accountNumber),
      p.status,
    ]);
    if (fmt === 'csv') exportRowsToCsv(`payroll-${monthFilter}`, headers, rows);
    else exportRowsToExcel(`payroll-${monthFilter}`, 'Payroll', headers, rows);
  };

  return (
    <div className="space-y-6 text-xs">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <DollarSign className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'বেতন ও পেরোল ব্যবস্থাপনা' : 'Payroll & Salary Disbursement'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Generate monthly payroll from staff salary, allowances, overtime &amp; unpaid leaves, manage approvals, and print payslips.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleGenerateMonthlyPayroll}
            className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Generate Monthly Payroll
          </button>
          <button
            type="button"
            onClick={() => handleExportPayroll('csv')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => handleExportPayroll('xlsx')}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Payroll Staff', value: filteredRecords.length },
          { label: 'Gross Salary', value: `৳${kpis.gross.toLocaleString()}` },
          { label: 'Total Deductions', value: `৳${kpis.totalDed.toLocaleString()}`, cls: 'text-rose-500' },
          { label: 'Net Paid', value: `৳${kpis.paidTotal.toLocaleString()}`, cls: 'text-emerald-500' },
          { label: 'Pending Payable', value: `৳${kpis.pendingTotal.toLocaleString()}`, cls: 'text-amber-500' },
        ].map((k) => (
          <div
            key={k.label}
            className="p-3.5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          >
            <div className="text-[11px] text-[var(--admin-text-muted)]">{k.label}</div>
            <div className={`text-lg font-black font-mono tabular-nums mt-1 ${k.cls || ''}`}>
              {k.value}
            </div>
          </div>
        ))}
      </div>

      {/* Filters & Bulk Actions */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 flex-1">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              placeholder="Search staff..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <input
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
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
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          >
            <option value="All">All Statuses</option>
            {['Draft', 'Pending Approval', 'Approved', 'Processing', 'Pending', 'Paid'].map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        {selectedIds.length > 0 && (
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => handleStatusUpdate(selectedIds, 'Approved')}
              className="keep-white px-3 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              Approve ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={() => handleStatusUpdate(selectedIds, 'Paid')}
              className="px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
            >
              Mark Paid ({selectedIds.length})
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <th className="p-3">
                <input
                  type="checkbox"
                  checked={
                    filteredRecords.length > 0 && selectedIds.length === filteredRecords.length
                  }
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? filteredRecords.map((r) => r.id) : [])
                  }
                />
              </th>
              <th className="p-3">Employee</th>
              <th className="p-3">Base</th>
              <th className="p-3">Allow / OT / Bonus</th>
              <th className="p-3">Deduction / Adv</th>
              <th className="p-3">Net Payable</th>
              <th className="p-3">Method</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                  No payroll records for {monthFilter}. Click &quot;Generate Monthly Payroll&quot; above.
                </td>
              </tr>
            ) : (
              filteredRecords.map((p) => (
                <tr key={p.id} className="border-b border-[var(--admin-border)]/60">
                  <td className="p-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={(e) =>
                        setSelectedIds((prev) =>
                          e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                        )
                      }
                    />
                  </td>
                  <td className="p-3">
                    <div className="font-bold">{p.staffName}</div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">
                      {p.department || 'Operations'} · {p.month}
                    </div>
                  </td>
                  <td className="p-3 font-mono">৳{p.baseSalary.toLocaleString()}</td>
                  <td className="p-3 font-mono">
                    +৳{((p.allowances || 0) + (p.overtimePay || 0) + p.bonus).toLocaleString()}
                  </td>
                  <td className="p-3 font-mono text-rose-500">
                    -৳{(p.deduction + (p.advanceAdjustment || 0)).toLocaleString()}
                  </td>
                  <td className="p-3 font-mono font-black text-emerald-500">
                    ৳{p.netPayable.toLocaleString()}
                  </td>
                  <td className="p-3">
                    <div>{p.paymentMethod || 'Cash'}</div>
                    {p.accountNumber && (
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                        {maskAccountNumber(p.accountNumber)}
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        p.status === 'Paid'
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : p.status === 'Approved'
                          ? 'bg-sky-500/15 text-sky-500'
                          : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex gap-1">
                      <button
                        type="button"
                        onClick={() => setEditingRecord({ ...p })}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                        title="Edit Salary Breakdown"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {p.status !== 'Approved' && p.status !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate([p.id], 'Approved')}
                          className="px-2 py-1 rounded-lg bg-sky-600 text-white font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                      )}
                      {p.status !== 'Paid' && (
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate([p.id], 'Paid')}
                          className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold flex items-center gap-0.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Pay
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setPreviewSlip(p);
                        }}
                        className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" /> Slip
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Edit Payroll Modal */}
      {editingRecord && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setEditingRecord(null)}
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3"
          >
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-base">
                Adjust Payroll — {editingRecord.staffName} ({editingRecord.month})
              </h4>
              <button type="button" onClick={() => setEditingRecord(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(
                [
                  ['baseSalary', 'Base Salary (৳)'],
                  ['allowances', 'Allowances (৳)'],
                  ['overtimePay', 'Overtime Pay (৳)'],
                  ['bonus', 'Bonus (৳)'],
                  ['deduction', 'Deductions (৳)'],
                  ['advanceAdjustment', 'Advance Adjustment (৳)'],
                ] as const
              ).map(([field, lbl]) => (
                <div key={field}>
                  <label className="block font-semibold mb-1">{lbl}</label>
                  <input
                    type="number"
                    min={0}
                    value={Number(editingRecord[field] || 0)}
                    onChange={(e) =>
                      setEditingRecord({
                        ...editingRecord,
                        [field]: Math.max(0, Number(e.target.value)),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                  />
                </div>
              ))}
              <div>
                <label className="block font-semibold mb-1">Payment Method</label>
                <select
                  value={editingRecord.paymentMethod || 'Cash'}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      paymentMethod: e.target.value as PayrollRecord['paymentMethod'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Cash">Cash</option>
                  <option value="bKash">bKash</option>
                  <option value="Nagad">Nagad</option>
                  <option value="Bank">Bank</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Account Number</label>
                <input
                  type="text"
                  value={editingRecord.accountNumber || ''}
                  onChange={(e) =>
                    setEditingRecord({ ...editingRecord, accountNumber: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div className="col-span-2">
                <label className="block font-semibold mb-1">Workflow Status</label>
                <select
                  value={editingRecord.status}
                  onChange={(e) =>
                    setEditingRecord({
                      ...editingRecord,
                      status: e.target.value as PayrollRecord['status'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {['Draft', 'Pending Approval', 'Approved', 'Processing', 'Pending', 'Paid'].map(
                    (st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] flex justify-between font-bold">
              <span>Computed Net Payable</span>
              <span className="font-mono text-emerald-500">
                ৳{calcNet(editingRecord).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingRecord(null)}
                className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Save Payroll
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Payslip Preview Modal */}
      {previewSlip && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewSlip(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
              <div>
                <div className="text-[11px] font-bold text-[#831843] uppercase">{companyName} Payslip</div>
                <h4 className="font-bold text-base">
                  {previewSlip.staffName} · {previewSlip.month}
                </h4>
              </div>
              <button type="button" onClick={() => setPreviewSlip(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span>Base Salary</span>
                <b className="font-mono">৳{previewSlip.baseSalary.toLocaleString()}</b>
              </div>
              <div className="flex justify-between">
                <span>Allowances</span>
                <b className="font-mono">৳{(previewSlip.allowances || 0).toLocaleString()}</b>
              </div>
              <div className="flex justify-between">
                <span>Overtime Pay</span>
                <b className="font-mono">৳{(previewSlip.overtimePay || 0).toLocaleString()}</b>
              </div>
              <div className="flex justify-between">
                <span>Bonus</span>
                <b className="font-mono">৳{previewSlip.bonus.toLocaleString()}</b>
              </div>
              <div className="flex justify-between text-rose-500">
                <span>Deductions &amp; Advance</span>
                <b className="font-mono">
                  -৳{(previewSlip.deduction + (previewSlip.advanceAdjustment || 0)).toLocaleString()}
                </b>
              </div>
              <div className="flex justify-between pt-2 border-t border-[var(--admin-border)] font-black text-sm">
                <span>Net Payable</span>
                <span className="font-mono text-emerald-500">
                  ৳{previewSlip.netPayable.toLocaleString()}
                </span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => printPayslip(previewSlip)}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Payslip
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
