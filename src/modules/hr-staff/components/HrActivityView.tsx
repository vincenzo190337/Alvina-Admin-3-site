import React, { useMemo, useState } from 'react';
import { HrActivityLog, Language, StaffMember } from '../../../types';
import { exportRowsToCsv, exportRowsToExcel } from '../../../utils/businessCategory';
import { printHtmlViaIframe } from '../../payments/utils/financeHelpers';
import {
  Activity,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
} from 'lucide-react';

interface HrActivityViewProps {
  staff: StaffMember[];
  hrActivityLogs: HrActivityLog[];
  lang?: Language;
}

export const HrActivityView: React.FC<HrActivityViewProps> = ({
  staff,
  hrActivityLogs,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const [search, setSearch] = useState('');
  const [employeeFilter, setEmployeeFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [actorFilter, setActorFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);

  const staffDeptById = useMemo(() => {
    const map = new Map<number, string>();
    staff.forEach((s) => map.set(s.id, s.department || 'Operations'));
    return map;
  }, [staff]);

  const actors = useMemo(() => {
    const set = new Set<string>();
    hrActivityLogs.forEach((l) => l.actorName && set.add(l.actorName));
    return Array.from(set);
  }, [hrActivityLogs]);

  const departments = useMemo(() => {
    const set = new Set<string>(['Operations', 'Sales & POS', 'Inventory', 'Finance', 'HR', 'Beauty Parlour']);
    staff.forEach((s) => s.department && set.add(s.department));
    return Array.from(set);
  }, [staff]);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = hrActivityLogs.filter((l) => {
      if (employeeFilter !== 'All' && l.targetStaffName !== employeeFilter) return false;
      if (typeFilter !== 'All' && l.actionType !== typeFilter) return false;
      if (actorFilter !== 'All' && l.actorName !== actorFilter) return false;
      if (deptFilter !== 'All') {
        const d = l.targetStaffId ? staffDeptById.get(l.targetStaffId) || 'Operations' : 'Operations';
        if (d !== deptFilter) return false;
      }
      const dStr = l.timestamp.slice(0, 10);
      if (dateFrom && dStr < dateFrom) return false;
      if (dateTo && dStr > dateTo) return false;
      if (
        q &&
        !l.details.toLowerCase().includes(q) &&
        !(l.targetStaffName || '').toLowerCase().includes(q) &&
        !l.actorName.toLowerCase().includes(q) &&
        !l.actionType.toLowerCase().includes(q) &&
        !l.id.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
    return [...list].sort((a, b) =>
      sortAsc ? a.timestamp.localeCompare(b.timestamp) : b.timestamp.localeCompare(a.timestamp)
    );
  }, [
    hrActivityLogs,
    search,
    employeeFilter,
    typeFilter,
    actorFilter,
    deptFilter,
    dateFrom,
    dateTo,
    sortAsc,
    staffDeptById,
  ]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const pagedLogs = filteredLogs.slice((page - 1) * pageSize, page * pageSize);

  const handleExport = (fmt: 'csv' | 'xlsx') => {
    const headers = [
      'Activity ID',
      'Activity Type',
      'Staff Name',
      'Performed By',
      'Date & Time',
      'Description',
      'Reason',
      'IP / Device',
    ];
    const rows = filteredLogs.map((l) => [
      l.id,
      l.actionType,
      l.targetStaffName || '—',
      `${l.actorName} (${l.actorRole})`,
      l.timestamp.slice(0, 19).replace('T', ' '),
      l.details,
      l.reason || '—',
      l.ipAddress || '—',
    ]);
    if (fmt === 'csv') exportRowsToCsv(`hr-activity-${todayStr}`, headers, rows);
    else exportRowsToExcel(`hr-activity-${todayStr}`, 'HR Activity', headers, rows);
  };

  const handlePrint = () => {
    const rowsHtml = filteredLogs
      .slice(0, 100)
      .map(
        (l) =>
          `<tr><td class="mono">${l.id}</td><td>${l.actionType}</td><td>${l.targetStaffName || '—'}</td><td>${l.actorName}</td><td class="mono">${l.timestamp.slice(0, 16).replace('T', ' ')}</td><td>${l.details}</td></tr>`
      )
      .join('');
    printHtmlViaIframe(
      'HR & Staff Activity Audit Log',
      `<table><thead><tr><th>ID</th><th>Type</th><th>Staff</th><th>Performed By</th><th>Time</th><th>Description</th></tr></thead><tbody>${rowsHtml}</tbody></table>`
    );
  };

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Activity className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'স্টাফ ও এইচআর অ্যাক্টিভিটি লগ' : 'Staff & HR Activity Audit Trail'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Read-only audit history of staff profile updates, role/permission changes, status transitions, attendance, leave, and payroll actions.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSortAsc((v) => !v)}
            className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
          >
            Sort: {sortAsc ? 'Oldest First' : 'Newest First'}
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
            className="keep-white px-3 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder="Search log..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={employeeFilter}
          onChange={(e) => {
            setEmployeeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Employees</option>
          {staff.map((s) => (
            <option key={s.id} value={s.name}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Activity Types</option>
          {[
            'Staff Created',
            'Profile Updated',
            'Role Changed',
            'Permission Updated',
            'Staff Deactivated',
            'Staff Reactivated',
            'Password Reset',
            'Attendance Updated',
            'Leave Action',
            'Payroll Action',
            'Recruitment Action',
            'Document Action',
            'Performance Review',
            'Login Activity',
          ].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={actorFilter}
          onChange={(e) => setActorFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
        >
          <option value="All">All Actors</option>
          {actors.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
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
        <div className="flex gap-1.5">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-1/2 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-1/2 px-2 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
      </div>

      {/* Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--admin-border)] text-[10px] uppercase text-[var(--admin-text-muted)]">
              <th className="p-3">Activity ID</th>
              <th className="p-3">Activity Type</th>
              <th className="p-3">Staff Name</th>
              <th className="p-3">Performed By</th>
              <th className="p-3">Date &amp; Time</th>
              <th className="p-3">Description</th>
              <th className="p-3">IP / Device</th>
            </tr>
          </thead>
          <tbody>
            {pagedLogs.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                  No activity logs match the current filters.
                </td>
              </tr>
            ) : (
              pagedLogs.map((l) => (
                <tr key={l.id} className="border-b border-[var(--admin-border)]/60">
                  <td className="p-3 font-mono text-[11px]">{l.id}</td>
                  <td className="p-3 font-bold text-[#831843]">{l.actionType}</td>
                  <td className="p-3">{l.targetStaffName || '—'}</td>
                  <td className="p-3">
                    {l.actorName}{' '}
                    <span className="text-[10px] text-[var(--admin-text-muted)]">({l.actorRole})</span>
                  </td>
                  <td className="p-3 font-mono text-[11px]">
                    {l.timestamp.slice(0, 16).replace('T', ' ')}
                  </td>
                  <td className="p-3">
                    <div>{l.details}</div>
                    {l.reason && (
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        Reason: {l.reason}
                      </div>
                    )}
                  </td>
                  <td className="p-3 font-mono text-[10px] text-[var(--admin-text-muted)]">
                    {l.ipAddress || '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-[var(--admin-text-muted)]">
            Showing {pagedLogs.length} of {filteredLogs.length} · Page {page} of {totalPages}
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
