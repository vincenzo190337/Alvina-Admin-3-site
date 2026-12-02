import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Search } from 'lucide-react';
import { ReportTableColumn } from '../utils/reportHelpers';

export interface KpiCardItem {
  label: string;
  value: string;
  sublabel?: string;
  tone?: 'default' | 'emerald' | 'rose' | 'amber' | 'sky' | 'pink';
}

const TONE_MAP: Record<NonNullable<KpiCardItem['tone']>, string> = {
  default: 'text-[var(--admin-text)]',
  emerald: 'text-emerald-600 dark:text-emerald-400',
  rose: 'text-rose-600 dark:text-rose-400',
  amber: 'text-amber-600 dark:text-amber-400',
  sky: 'text-sky-600 dark:text-sky-400',
  pink: 'text-[#9D174D] dark:text-[#F472B6]',
};

export const ReportKpiGrid: React.FC<{ items: KpiCardItem[]; cols?: 3 | 4 | 5 }> = ({
  items,
  cols = 4,
}) => {
  const gridCls =
    cols === 5
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      : cols === 3
      ? 'grid-cols-1 sm:grid-cols-3'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className={`grid ${gridCls} gap-3`}>
      {items.map((item, idx) => (
        <div
          key={idx}
          className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
        >
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] tracking-wide">
            {item.label}
          </div>
          <div
            className={`text-xl font-extrabold mt-1.5 font-mono tabular-nums tracking-tight ${
              TONE_MAP[item.tone || 'default']
            }`}
          >
            {item.value}
          </div>
          {item.sublabel && (
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-1 tabular-nums">
              {item.sublabel}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export interface SubTabOption<T extends string> {
  id: T;
  labelEn: string;
  labelBn: string;
  icon?: React.ComponentType<{ className?: string }>;
}

export function ReportSubPageTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  isBn,
}: {
  tabs: SubTabOption<T>[];
  activeTab: T;
  onChange: (id: T) => void;
  isBn: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-xl border border-[var(--admin-border)]">
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const active = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`px-3.5 py-2 rounded-lg text-xs flex items-center gap-1.5 border transition-colors cursor-pointer ${
              active
                ? 'bg-[#831843] border-[#831843] text-white keep-white font-bold'
                : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:border-[#F9A8D4] font-semibold'
            }`}
          >
            {Icon && <Icon className="w-3.5 h-3.5 shrink-0" />}
            <span>{isBn ? tab.labelBn : tab.labelEn}</span>
          </button>
        );
      })}
    </div>
  );
}

export interface BarChartSeriesItem {
  label: string;
  value: number;
  secondaryValue?: number;
  hint?: string;
}

export const ReportBarChart: React.FC<{
  title: string;
  subtitle?: string;
  items: BarChartSeriesItem[];
  primaryLabel?: string;
  secondaryLabel?: string;
  valuePrefix?: string;
  primaryColor?: string;
  secondaryColor?: string;
  emptyText?: string;
}> = ({
  title,
  subtitle,
  items,
  primaryLabel = 'Revenue',
  secondaryLabel,
  valuePrefix = '৳',
  primaryColor = '#9D174D',
  secondaryColor = '#0F766E',
  emptyText = 'No chart data in selected filter window',
}) => {
  const maxVal = Math.max(
    1,
    ...items.map((i) => Math.max(Number(i.value || 0), Number(i.secondaryValue || 0)))
  );

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[var(--admin-text)]">{title}</h3>
          {subtitle && <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-3 text-[11px] font-semibold text-[var(--admin-text-muted)]">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: primaryColor }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm inline-block" style={{ backgroundColor: secondaryColor }} />
              {secondaryLabel}
            </span>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center text-xs text-[var(--admin-text-muted)]">{emptyText}</div>
      ) : (
        <div className="grid gap-2 pt-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
          {items.map((item, idx) => {
            const h1 = Math.max(4, Math.round((Number(item.value || 0) / maxVal) * 128));
            const h2 =
              item.secondaryValue !== undefined
                ? Math.max(4, Math.round((Number(item.secondaryValue || 0) / maxVal) * 128))
                : 0;
            return (
              <div key={idx} className="flex flex-col items-center justify-end gap-1.5 group">
                <div className="h-36 w-full flex items-end justify-center gap-1 border-b border-[var(--admin-border)] pb-1">
                  <div
                    className="w-full max-w-[20px] rounded-t transition-opacity group-hover:opacity-85"
                    style={{ height: `${h1}px`, backgroundColor: primaryColor }}
                    title={`${item.label} · ${primaryLabel}: ${valuePrefix}${Math.round(item.value).toLocaleString()}`}
                  />
                  {item.secondaryValue !== undefined && (
                    <div
                      className="w-full max-w-[20px] rounded-t transition-opacity group-hover:opacity-85"
                      style={{ height: `${h2}px`, backgroundColor: secondaryColor }}
                      title={`${item.label} · ${secondaryLabel || 'Secondary'}: ${valuePrefix}${Math.round(
                        item.secondaryValue
                      ).toLocaleString()}`}
                    />
                  )}
                </div>
                <div className="text-[10px] font-medium text-[var(--admin-text-muted)] truncate w-full text-center font-mono tabular-nums">
                  {item.label}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export interface ShareSegment {
  label: string;
  value: number;
  color: string;
}

export const ReportDonutShareCard: React.FC<{
  title: string;
  subtitle?: string;
  segments: ShareSegment[];
  valuePrefix?: string;
}> = ({ title, subtitle, segments, valuePrefix = '৳' }) => {
  const total = segments.reduce((s, seg) => s + Math.max(0, Number(seg.value || 0)), 0);
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="p-4 sm:p-5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
      <div>
        <h3 className="text-sm font-bold text-[var(--admin-text)]">{title}</h3>
        {subtitle && <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{subtitle}</p>}
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="relative w-28 h-28 shrink-0">
          <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="transparent"
              stroke="var(--admin-border)"
              strokeWidth="12"
            />
            {total > 0 &&
              segments.map((seg, idx) => {
                const segVal = Math.max(0, Number(seg.value || 0));
                const segLen = (segVal / total) * circumference;
                const dashOffset = -cumulativeOffset;
                cumulativeOffset += segLen;
                if (segLen <= 0) return null;
                return (
                  <circle
                    key={idx}
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="transparent"
                    stroke={seg.color}
                    strokeWidth="12"
                    strokeDasharray={`${segLen} ${circumference}`}
                    strokeDashoffset={dashOffset}
                  />
                );
              })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-[9px] font-bold uppercase text-[var(--admin-text-muted)]">Total</span>
            <span className="text-xs font-extrabold font-mono tabular-nums text-[var(--admin-text)]">
              {valuePrefix}
              {Math.round(total).toLocaleString()}
            </span>
          </div>
        </div>

        <div className="flex-1 w-full space-y-2.5">
          {segments.map((seg, idx) => {
            const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
            return (
              <div key={idx} className="space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-semibold text-[var(--admin-text)] truncate">
                    <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: seg.color }} />
                    <span className="truncate">{seg.label}</span>
                  </span>
                  <span className="font-mono tabular-nums font-bold text-[var(--admin-text)] shrink-0">
                    {valuePrefix}
                    {Math.round(seg.value).toLocaleString()} ({pct}%)
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: seg.color }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const ReportDataTable: React.FC<{
  title?: string;
  columns: ReportTableColumn[];
  rows: Record<string, string | number>[];
  search: string;
  onSearchChange: (v: string) => void;
  scopeBadge?: string;
  isBn: boolean;
}> = ({ title, columns, rows, search, onSearchChange, scopeBadge, isBn }) => {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = q
      ? rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)))
      : rows;
    if (sortKey) {
      list = [...list].sort((a, b) => {
        const av = a[sortKey] ?? '';
        const bv = b[sortKey] ?? '';
        const an = Number(String(av).replace(/[^0-9.-]/g, ''));
        const bn = Number(String(bv).replace(/[^0-9.-]/g, ''));
        const bothNumeric =
          typeof av === 'number' ||
          typeof bv === 'number' ||
          (/^[৳+\-\d.,%\s]+$/.test(String(av)) && /^[৳+\-\d.,%\s]+$/.test(String(bv)));
        const cmp =
          bothNumeric && !Number.isNaN(an) && !Number.isNaN(bn)
            ? an - bn
            : String(av).localeCompare(String(bv));
        return sortAsc ? cmp : -cmp;
      });
    }
    return list;
  }, [rows, search, sortKey, sortAsc]);

  const displayed = showAll ? filtered : filtered.slice(0, 100);

  return (
    <div className="bg-[var(--admin-surface)] rounded-xl border border-[var(--admin-border)] overflow-hidden">
      <div className="p-3.5 border-b border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--admin-surface-alt)]">
        <div className="flex items-center gap-3">
          {title && <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--admin-text)]">{title}</h3>}
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isBn ? 'রিপোর্টে খুঁজুন...' : 'Search rows...'}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#831843]"
            />
          </div>
        </div>
        <div className="flex items-center gap-3 text-[11px] text-[var(--admin-text-muted)] font-mono tabular-nums">
          <span>
            {filtered.length} {isBn ? 'টি রেকর্ড' : 'records'}
            {scopeBadge ? ` · ${scopeBadge}` : ''}
          </span>
          {filtered.length > 100 && (
            <button
              type="button"
              onClick={() => setShowAll((p) => !p)}
              className="text-[#831843] dark:text-[#F472B6] font-bold hover:underline cursor-pointer"
            >
              {showAll ? (isBn ? 'কম দেখান' : 'Show 100') : isBn ? 'সব দেখান' : `Show All (${filtered.length})`}
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs text-[var(--admin-soft-text)]">
          <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={() => {
                    if (sortKey === col.key) setSortAsc((p) => !p);
                    else {
                      setSortKey(col.key);
                      setSortAsc(false);
                    }
                  }}
                  className={`p-3 cursor-pointer select-none hover:text-[var(--admin-text)] ${
                    col.align === 'right' ? 'text-right' : 'text-left'
                  }`}
                >
                  <span className="inline-flex items-center gap-1">
                    {col.label}
                    <ArrowUpDown className="w-3 h-3 opacity-50" />
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--admin-border)]">
            {displayed.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="p-8 text-center text-[var(--admin-text-muted)]">
                  {isBn ? 'নির্বাচিত ফিল্টারে কোনো তথ্য পাওয়া যায়নি' : 'No matching records for the selected filter'}
                </td>
              </tr>
            ) : (
              displayed.map((row, idx) => (
                <tr key={idx} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`p-3 ${
                        col.align === 'right' ? 'text-right font-mono tabular-nums font-semibold' : ''
                      }`}
                    >
                      {row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
