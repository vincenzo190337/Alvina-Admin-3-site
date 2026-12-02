import React, { useMemo, useState } from 'react';
import {
  FinanceAccountRecord,
  FinanceJournalEntry,
  FinanceJournalLine,
} from '../../../types';
import { auditService } from '../../../services/audit/auditService';
import { hasDuplicateJournalSource, printHtmlViaIframe } from '../utils/financeHelpers';
import {
  NotebookPen,
  Plus,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Download,
  Eye,
  Printer,
  X,
  ListTree,
  Search,
} from 'lucide-react';

interface FinanceJournalEntriesViewProps {
  entries: FinanceJournalEntry[];
  onSaveEntries: (next: FinanceJournalEntry[]) => void;
  accounts: FinanceAccountRecord[];
  userName?: string;
  onNavigate: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: 'en' | 'bn';
}

const SOURCE_TYPES: NonNullable<FinanceJournalEntry['sourceType']>[] = [
  'Manual',
  'Order',
  'Sales Entry',
  'Income',
  'Expense',
  'Transfer',
  'Refund',
  'Settlement',
  'Tax',
  'Opening Balance',
  'Adjustment',
];

const makeBlankLine = (accounts: FinanceAccountRecord[]): FinanceJournalLine => {
  const first = accounts.find((a) => a.status === 'Active');
  return {
    id: `jl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    accountId: first?.id || '',
    accountCode: first?.code || '',
    accountName: first?.name || '',
    description: '',
    debit: 0,
    credit: 0,
  };
};

export const FinanceJournalEntriesView: React.FC<FinanceJournalEntriesViewProps> = ({
  entries,
  onSaveEntries,
  accounts,
  userName = 'Admin',
  onNavigate,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.status === 'Active').sort((a, b) => a.code.localeCompare(b.code)),
    [accounts]
  );

  const [statusFilter, setStatusFilter] = useState<'All' | 'Posted' | 'Draft' | 'Reversed'>('All');
  const [search, setSearch] = useState('');

  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [sourceRefId, setSourceRefId] = useState('');
  const [sourceType, setSourceType] = useState<FinanceJournalEntry['sourceType']>('Manual');
  const [memo, setMemo] = useState('');
  const [lines, setLines] = useState<FinanceJournalLine[]>([]);
  const [voucherModal, setVoucherModal] = useState<FinanceJournalEntry | null>(null);

  const totalDebit = useMemo(() => lines.reduce((s, l) => s + Number(l.debit || 0), 0), [lines]);
  const totalCredit = useMemo(() => lines.reduce((s, l) => s + Number(l.credit || 0), 0), [lines]);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const summary = useMemo(() => {
    const posted = entries.filter((e) => e.status === 'Posted');
    const drafts = entries.filter((e) => e.status === 'Draft');
    const reversed = entries.filter((e) => e.status === 'Reversed');
    const postedVolume = posted.reduce((s, e) => s + Number(e.totalDebit || 0), 0);
    return {
      total: entries.length,
      postedCount: posted.length,
      draftCount: drafts.length,
      reversedCount: reversed.length,
      postedVolume,
    };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((e) => (statusFilter === 'All' ? true : e.status === statusFilter))
      .filter((e) =>
        !q
          ? true
          : e.entryNumber.toLowerCase().includes(q) ||
            e.memo.toLowerCase().includes(q) ||
            (e.reference || '').toLowerCase().includes(q) ||
            (e.sourceRefId || '').toLowerCase().includes(q)
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [entries, statusFilter, search]);

  const openNewVoucher = () => {
    if (activeAccounts.length < 2) {
      onNotify?.(
        'warning',
        isBn
          ? 'জার্নাল এন্ট্রি তৈরির জন্য চার্ট অব অ্যাকাউন্টস-এ অন্তত ২টি সক্রিয় অ্যাকাউন্ট প্রয়োজন।'
          : 'Please initialize or create at least 2 active accounts in Chart of Accounts first.'
      );
      return;
    }
    setEditingId(null);
    setDate(new Date().toISOString().slice(0, 10));
    setReference('');
    setSourceRefId('');
    setSourceType('Manual');
    setMemo('');
    setLines([makeBlankLine(activeAccounts), makeBlankLine(activeAccounts)]);
    setIsModalOpen(true);
  };

  const openEditDraft = (je: FinanceJournalEntry) => {
    setEditingId(je.id);
    setDate(je.date);
    setReference(je.reference || '');
    setSourceRefId(je.sourceRefId || '');
    setSourceType(je.sourceType || 'Manual');
    setMemo(je.memo);
    setLines(je.lines.map((l) => ({ ...l })));
    setIsModalOpen(true);
  };

  const updateLineAccount = (lineId: string, accountId: string) => {
    const acc = activeAccounts.find((a) => a.id === accountId);
    setLines((prev) =>
      prev.map((l) =>
        l.id === lineId
          ? {
              ...l,
              accountId,
              accountCode: acc?.code || '',
              accountName: acc?.name || '',
            }
          : l
      )
    );
  };

  const saveVoucher = (targetStatus: 'Draft' | 'Posted') => {
    if (!memo.trim()) {
      onNotify?.('error', isBn ? 'জার্নাল বিবরণ (Memo) লিখুন।' : 'Enter a journal memo/narration.');
      return;
    }
    if (hasDuplicateJournalSource(entries, sourceType, reference, sourceRefId, editingId)) {
      onNotify?.('error', 'Duplicate source detected: an active journal entry already exists for this Source Ref ID or Source Type + Reference.');
      return;
    }

    const validLines = lines.filter((l) => l.accountId && (Number(l.debit) > 0 || Number(l.credit) > 0));
    if (validLines.length < 2) {
      onNotify?.('error', isBn ? 'কমপক্ষে ২টি ডেবিট/ক্রেডিট লাইন যোগ করুন।' : 'At least 2 non-zero lines are required.');
      return;
    }
    const deb = validLines.reduce((s, l) => s + Number(l.debit || 0), 0);
    const cred = validLines.reduce((s, l) => s + Number(l.credit || 0), 0);
    if (targetStatus === 'Posted' && (Math.abs(deb - cred) >= 0.01 || deb <= 0)) {
      onNotify?.('error', isBn ? 'পোস্ট করার আগে ডেবিট এবং ক্রেডিট সমান হতে হবে।' : 'Debits must equal Credits before posting.');
      return;
    }

    const now = new Date().toISOString();
    const existing = editingId ? entries.find((e) => e.id === editingId) : undefined;
    const nextNum = existing?.entryNumber || `JE-${new Date().getFullYear()}-${String(entries.length + 1).padStart(4, '0')}`;

    const entry: FinanceJournalEntry = {
      id: editingId || `je-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      entryNumber: nextNum,
      date,
      reference: reference.trim() || undefined,
      sourceRefId: sourceRefId.trim() || undefined,
      sourceType,
      memo: memo.trim(),
      status: targetStatus,
      lines: validLines,
      totalDebit: deb,
      totalCredit: cred,
      createdBy: existing?.createdBy || userName,
      postedAt: targetStatus === 'Posted' ? now : existing?.postedAt,
      createdAt: existing?.createdAt || now,
      updatedAt: now,
    };

    const next = editingId ? entries.map((e) => (e.id === editingId ? entry : e)) : [entry, ...entries];
    onSaveEntries(next);

    if (targetStatus === 'Posted') {
      auditService.logEvent({
        entityType: 'order',
        entityId: entry.entryNumber,
        action: 'CREATE',
        details: `Posted Journal Entry ${entry.entryNumber} (৳${deb.toLocaleString()}): ${entry.memo}`,
        changedBy: { userId: 'finance', userName, role: 'Admin' },
      });
    }

    setIsModalOpen(false);
    onNotify?.(
      'success',
      targetStatus === 'Posted'
        ? isBn
          ? `জার্নাল ${entry.entryNumber} পোস্ট করা হয়েছে।`
          : `Journal entry ${entry.entryNumber} posted.`
        : isBn
        ? `ড্রাফট ${entry.entryNumber} সেভ হয়েছে।`
        : `Draft ${entry.entryNumber} saved.`
    );
  };

  const handleReverse = (je: FinanceJournalEntry) => {
    if (je.status !== 'Posted') return;
    const now = new Date().toISOString();
    const revNum = `JE-REV-${entries.length + 1}`;
    const reversalEntry: FinanceJournalEntry = {
      id: `je-rev-${Date.now()}`,
      entryNumber: revNum,
      date: now.slice(0, 10),
      reference: `REV of ${je.entryNumber}`,
      sourceRefId: `REV-${je.id}`,
      sourceType: 'Adjustment',
      memo: `Reversal of ${je.entryNumber}: ${je.memo}`,
      status: 'Posted',
      lines: je.lines.map((l, idx) => ({
        ...l,
        id: `jl-rev-${Date.now()}-${idx}`,
        debit: l.credit,
        credit: l.debit,
      })),
      totalDebit: je.totalCredit,
      totalCredit: je.totalDebit,
      createdBy: userName,
      postedAt: now,
      createdAt: now,
      updatedAt: now,
    };

    const next = [
      reversalEntry,
      ...entries.map((e) => (e.id === je.id ? { ...e, status: 'Reversed' as const, reversedAt: now, updatedAt: now } : e)),
    ];
    onSaveEntries(next);
    auditService.logEvent({
      entityType: 'order',
      entityId: je.entryNumber,
      action: 'UPDATE',
      details: `Reversed ${je.entryNumber} via ${revNum} (৳${je.totalDebit.toLocaleString()})`,
      changedBy: { userId: 'finance', userName, role: 'Admin' },
    });
    onNotify?.('info', isBn ? `${je.entryNumber} রিভার্স করা হয়েছে।` : `Entry ${je.entryNumber} reversed via ${revNum}.`);
  };

  const printVoucher = (je: FinanceJournalEntry) => {
    printHtmlViaIframe(
      `Journal Voucher - ${je.entryNumber}`,
      `<h2>Journal Voucher · ${je.entryNumber}</h2>
      <table>
        <tr><th>Date</th><td>${je.date}</td><th>Status</th><td>${je.status}</td></tr>
        <tr><th>Source</th><td>${je.sourceType || 'Manual'}</td><th>Reference</th><td>${je.reference || je.sourceRefId || '—'}</td></tr>
        <tr><th>Memo</th><td colspan="3">${je.memo}</td></tr>
      </table>
      <table>
        <thead><tr><th>Account</th><th>Note</th><th class="right">Debit</th><th class="right">Credit</th></tr></thead>
        <tbody>
          ${je.lines.map((l) => `<tr><td>${l.accountCode} · ${l.accountName}</td><td>${l.description || '—'}</td><td class="right">${l.debit > 0 ? `৳${Number(l.debit).toLocaleString()}` : '—'}</td><td class="right">${l.credit > 0 ? `৳${Number(l.credit).toLocaleString()}` : '—'}</td></tr>`).join('')}
          <tr class="total-row"><td colspan="2">Totals</td><td class="right">৳${je.totalDebit.toLocaleString()}</td><td class="right">৳${je.totalCredit.toLocaleString()}</td></tr>
        </tbody>
      </table>`
    );
  };

  const handleExportCsv = () => {
    const header = ['Entry Number', 'Date', 'Status', 'Source', 'Source Ref ID', 'Reference', 'Memo', 'Total Debit', 'Total Credit', 'Created By'];
    const rows = filteredEntries.map((e) => [
      e.entryNumber,
      e.date,
      e.status,
      e.sourceType || 'Manual',
      e.sourceRefId || '',
      e.reference || '',
      `"${e.memo.replace(/"/g, '""')}"`,
      e.totalDebit,
      e.totalCredit,
      e.createdBy,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina-journal-entries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <NotebookPen className="w-5 h-5 text-[#60A5FA]" />
            <span>{isBn ? 'জার্নাল এন্ট্রি (ডাবল-এন্ট্রি ভাউচার)' : 'Journal Entries'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'ডেবিট ও ক্রেডিট সমান রেখে ডাবল-এন্ট্রি জার্নাল ভাউচার তৈরি, পোস্ট ও রিভার্স করুন'
              : 'Create, validate, post, and reverse balanced double-entry accounting vouchers (posted entries cannot be deleted)'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('chart_of_accounts')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <ListTree className="w-3.5 h-3.5 text-[#60A5FA]" />
            <span>{isBn ? 'চার্ট অব অ্যাকাউন্টস' : 'Chart of Accounts'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={openNewVoucher}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#831843] border border-[#831843] text-white keep-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন জার্নাল' : 'New Journal Entry'}</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট ভাউচার' : 'Total Journal Vouchers'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono mt-1 tabular-nums">{summary.total}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'পোস্টেড এন্ট্রি' : 'Posted Entries'}</div>
          <div className="text-2xl font-black text-emerald-400 font-mono mt-1 tabular-nums">{summary.postedCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'পোস্টেড ভলিউম' : 'Posted Ledger Volume'}</div>
          <div className="text-2xl font-black text-[#60A5FA] font-mono mt-1 tabular-nums">৳{summary.postedVolume.toLocaleString()}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'ড্রাফট / রিভার্সড' : 'Drafts / Reversed'}</div>
          <div className="text-2xl font-black text-amber-400 font-mono mt-1 tabular-nums">
            {summary.draftCount} / {summary.reversedCount}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 justify-between bg-[var(--admin-surface-alt)] p-3.5 rounded-2xl border border-[var(--admin-border)] text-xs">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={isBn ? 'এন্ট্রি নম্বর, রেফারেন্স বা বিবরণ...' : 'Search by voucher #, source ref, or memo...'}
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          />
        </div>
        <div className="flex gap-1.5">
          {(['All', 'Posted', 'Draft', 'Reversed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl border cursor-pointer ${
                statusFilter === st ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold' : 'bg-[var(--admin-surface)] border-[var(--admin-border)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Entries List */}
      <div className="space-y-3">
        {filteredEntries.length === 0 ? (
          <div className="p-10 text-center text-xs text-[var(--admin-text-muted)] bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)]">
            {isBn ? 'কোনো জার্নাল এন্ট্রি পাওয়া যায়নি।' : 'No journal entries found. Click "New Journal Entry" to record a double-entry voucher.'}
          </div>
        ) : (
          filteredEntries.map((je) => (
            <div key={je.id} className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-sm text-[var(--admin-text)]">{je.entryNumber}</span>
                  <span className="font-mono text-[var(--admin-text-muted)]">{je.date}</span>
                  {je.sourceType && (
                    <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px]">
                      {je.sourceType}
                    </span>
                  )}
                  {je.sourceRefId && (
                    <span className="px-2 py-0.5 rounded-md bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[10px]">
                      RefID: {je.sourceRefId}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                      je.status === 'Posted'
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : je.status === 'Reversed'
                        ? 'bg-rose-500/15 text-rose-400'
                        : 'bg-amber-500/15 text-amber-400'
                    }`}
                  >
                    {je.status}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setVoucherModal(je)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                  >
                    <Eye className="w-3 h-3" /> View Voucher
                  </button>
                  <button
                    type="button"
                    onClick={() => printVoucher(je)}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                    title="Print Voucher"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                  {je.status === 'Draft' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditDraft(je)}
                        className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                      >
                        {isBn ? 'এডিট' : 'Edit'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSaveEntries(entries.filter((x) => x.id !== je.id))}
                        className="p-1.5 rounded-lg bg-[var(--admin-surface)] text-rose-400 cursor-pointer"
                        title={isBn ? 'ডিলিট' : 'Delete Draft'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                  {je.status === 'Posted' && (
                    <button
                      type="button"
                      onClick={() => handleReverse(je)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/15 text-rose-400 hover:bg-rose-500/25 font-semibold cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>{isBn ? 'রিভার্স' : 'Reverse'}</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="text-[var(--admin-text)] font-medium">
                {je.memo}
                {je.reference && <span className="ml-2 text-[var(--admin-text-muted)] font-mono">({je.reference})</span>}
              </div>

              <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)]">
                    <tr>
                      <th className="p-2.5">{isBn ? 'অ্যাকাউন্ট' : 'Account'}</th>
                      <th className="p-2.5">{isBn ? 'নোট' : 'Line Note'}</th>
                      <th className="p-2.5 text-right">{isBn ? 'ডেবিট' : 'Debit'}</th>
                      <th className="p-2.5 text-right">{isBn ? 'ক্রেডিট' : 'Credit'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {je.lines.map((line) => (
                      <tr key={line.id}>
                        <td className="p-2.5 font-medium text-[var(--admin-text)]">
                          <span className="font-mono text-[#60A5FA] mr-1.5">{line.accountCode}</span>
                          {line.accountName}
                        </td>
                        <td className="p-2.5 text-[var(--admin-text-muted)]">{line.description || '—'}</td>
                        <td className="p-2.5 text-right font-mono tabular-nums">
                          {line.debit > 0 ? `৳${Number(line.debit).toLocaleString()}` : '—'}
                        </td>
                        <td className="p-2.5 text-right font-mono tabular-nums">
                          {line.credit > 0 ? `৳${Number(line.credit).toLocaleString()}` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-[var(--admin-surface)] font-bold">
                    <tr>
                      <td colSpan={2} className="p-2.5 text-right text-[var(--admin-text-muted)]">{isBn ? 'মোট' : 'Totals'}</td>
                      <td className="p-2.5 text-right font-mono text-emerald-400 tabular-nums">৳{je.totalDebit.toLocaleString()}</td>
                      <td className="p-2.5 text-right font-mono text-emerald-400 tabular-nums">৳{je.totalCredit.toLocaleString()}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          ))
        )}
      </div>

      {/* View Voucher Modal */}
      {voucherModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setVoucherModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-xl rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <div>
                <h4 className="font-bold text-base">Voucher {voucherModal.entryNumber}</h4>
                <div className="text-[var(--admin-text-muted)]">{voucherModal.date} · {voucherModal.sourceType || 'Manual'} · {voucherModal.status}</div>
              </div>
              <button type="button" onClick={() => setVoucherModal(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="font-semibold">{voucherModal.memo}</div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-mono mt-1">
                Reference: {voucherModal.reference || '—'} · Source Ref ID: {voucherModal.sourceRefId || '—'} · By: {voucherModal.createdBy}
              </div>
            </div>
            <table className="w-full text-left border border-[var(--admin-border)] rounded-xl overflow-hidden">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase">
                <tr><th className="p-2.5">Account</th><th className="p-2.5">Note</th><th className="p-2.5 text-right">Debit</th><th className="p-2.5 text-right">Credit</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {voucherModal.lines.map((l) => (
                  <tr key={l.id}>
                    <td className="p-2.5 font-mono">{l.accountCode} · {l.accountName}</td>
                    <td className="p-2.5">{l.description || '—'}</td>
                    <td className="p-2.5 text-right font-mono">{l.debit > 0 ? `৳${Number(l.debit).toLocaleString()}` : '—'}</td>
                    <td className="p-2.5 text-right font-mono">{l.credit > 0 ? `৳${Number(l.credit).toLocaleString()}` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => printVoucher(voucherModal)} className="px-3.5 py-2 rounded-xl bg-[#831843] text-white keep-white font-bold flex items-center gap-1 cursor-pointer">
                <Printer className="w-3.5 h-3.5" /> Print Voucher
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Voucher Builder Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h4 className="text-base font-bold text-[var(--admin-text)]">
                {editingId ? (isBn ? 'ড্রাফট জার্নাল এডিট' : 'Edit Draft Journal Entry') : (isBn ? 'নতুন ডাবল-এন্ট্রি ভাউচার' : 'New Double-Entry Journal Voucher')}
              </h4>
              <button type="button" onClick={() => setIsModalOpen(false)} className="p-1 rounded-lg hover:bg-[var(--admin-soft-bg)] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'তারিখ' : 'Entry Date'}</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'উৎস' : 'Source Type'}</label>
                <select
                  value={sourceType}
                  onChange={(e) => setSourceType(e.target.value as FinanceJournalEntry['sourceType'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {SOURCE_TYPES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'রেফারেন্স নং' : 'Reference #'}</label>
                <input
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Invoice / Chalan / Ref"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">Source Ref ID (Unique)</label>
                <input
                  value={sourceRefId}
                  onChange={(e) => setSourceRefId(e.target.value)}
                  placeholder="e.g. ORD-1024"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--admin-text-muted)] mb-1">{isBn ? 'ভাউচার বিবরণ *' : 'Journal Memo *'}</label>
              <input
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder={isBn ? 'যেমন: মাসিক শোরুম ভাড়া সমন্বয়...' : 'e.g. Monthly showroom rent accrual or bank transfer'}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--admin-text)]">{isBn ? 'ডেবিট ও ক্রেডিট লাইন' : 'Debit & Credit Lines'}</span>
                <button
                  type="button"
                  onClick={() => setLines((prev) => [...prev, makeBlankLine(activeAccounts)])}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isBn ? 'লাইন যোগ করুন' : 'Add Line'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {lines.map((line) => (
                  <div key={line.id} className="grid grid-cols-12 gap-2 items-center bg-[var(--admin-surface-alt)] p-2.5 rounded-xl border border-[var(--admin-border)]">
                    <div className="col-span-12 sm:col-span-5">
                      <select
                        value={line.accountId}
                        onChange={(e) => updateLineAccount(line.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      >
                        {activeAccounts.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.code} · {acc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-12 sm:col-span-3">
                      <input
                        value={line.description || ''}
                        onChange={(e) =>
                          setLines((prev) => prev.map((x) => (x.id === line.id ? { ...x, description: e.target.value } : x)))
                        }
                        placeholder={isBn ? 'নোট' : 'Line note'}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-2">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={line.debit || ''}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          setLines((prev) => prev.map((x) => (x.id === line.id ? { ...x, debit: v, credit: v > 0 ? 0 : x.credit } : x)));
                        }}
                        placeholder="Debit"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-right"
                      />
                    </div>
                    <div className="col-span-5 sm:col-span-1.5">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={line.credit || ''}
                        onChange={(e) => {
                          const v = Math.max(0, Number(e.target.value) || 0);
                          setLines((prev) => prev.map((x) => (x.id === line.id ? { ...x, credit: v, debit: v > 0 ? 0 : x.debit } : x)));
                        }}
                        placeholder="Credit"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-right"
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-0.5 flex justify-end">
                      <button
                        type="button"
                        disabled={lines.length <= 2}
                        onClick={() => setLines((prev) => prev.filter((x) => x.id !== line.id))}
                        className="p-1.5 rounded-lg text-rose-400 disabled:opacity-30 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="flex items-center gap-4 font-mono">
                <span>Debit: <strong className="text-[var(--admin-text)]">৳{totalDebit.toLocaleString()}</strong></span>
                <span>Credit: <strong className="text-[var(--admin-text)]">৳{totalCredit.toLocaleString()}</strong></span>
                <span className={`font-bold ${isBalanced ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isBalanced
                    ? isBn ? 'ব্যালেন্সড ✓' : 'Balanced ✓'
                    : `${isBn ? 'পার্থক্য:' : 'Diff:'} ৳${Math.abs(totalDebit - totalCredit).toLocaleString()}`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => saveVoucher('Draft')}
                  className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-semibold cursor-pointer"
                >
                  {isBn ? 'ড্রাফট সেভ' : 'Save Draft'}
                </button>
                <button
                  type="button"
                  disabled={!isBalanced}
                  onClick={() => saveVoucher('Posted')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#831843] border border-[#831843] disabled:opacity-40 text-white keep-white font-bold cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isBn ? 'পোস্ট করুন' : 'Post Entry'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
