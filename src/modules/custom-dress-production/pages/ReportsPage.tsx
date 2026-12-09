import React, { useMemo, useState } from 'react';
import { ChartNoAxesCombined, Download, FileSpreadsheet, Printer } from 'lucide-react';
import type { CustomDressStateBundle } from '../../../types';
import { exportRowsToCsv, exportRowsToExcelHtml, formatBdt, openPrintableDocument } from '../utils/cdpHelpers';

interface ReportsPageProps {
  state: CustomDressStateBundle;
}

type ReportTab = 'orders' | 'production' | 'karigor' | 'tailor' | 'billing' | 'costs';

export const ReportsPage: React.FC<ReportsPageProps> = ({ state }) => {
  const [tab, setTab] = useState<ReportTab>('orders');

  const reportData = useMemo(() => {
    if (tab === 'orders') {
      return {
        title: 'Custom Dress Order Book Report',
        headers: ['Order ID', 'Date', 'Source', 'Customer', 'Phone', 'Qty', 'Total', 'Due', 'Status'],
        rows: state.orders.map((o) => [o.orderCode, o.orderDate, o.orderSource, o.customerName, o.customerPhone, o.totalQuantity, o.grandTotal, o.dueAmount, o.status]),
      };
    }
    if (tab === 'production') {
      return {
        title: 'Karigor Production Pipeline Report',
        headers: ['Slip', 'Order ID', 'Design', 'Karigor', 'Assigned', 'Accepted', 'Rejected', 'Pending', 'Status'],
        rows: state.productionAssignments.map((a) => [a.assignmentCode, a.orderCode, a.designCode, a.karigorName, a.assignedQuantity, a.acceptedQuantity, a.rejectedQuantity, a.pendingQuantity, a.status]),
      };
    }
    if (tab === 'karigor') {
      return {
        title: 'Karigor Per-Piece Payable & Payout Report',
        headers: ['Code', 'Karigor Name', 'Phone', 'Accepted Pcs', 'Earned (৳)', 'Paid (৳)', 'Due (৳)'],
        rows: state.karigors.map((k) => {
          const assigns = state.productionAssignments.filter((a) => a.karigorId === k.id && a.status !== 'Cancelled');
          const earned = assigns.reduce((s, a) => s + a.payableEarned, 0);
          const pcs = assigns.reduce((s, a) => s + a.acceptedQuantity, 0);
          const paid = state.karigorPayments.filter((p) => p.karigorId === k.id).reduce((s, p) => s + p.amount, 0);
          return [k.karigorCode, k.name, k.phone, pcs, earned, paid, Math.max(0, earned - paid)];
        }),
      };
    }
    if (tab === 'tailor') {
      return {
        title: 'Tailor Per-Piece Sewing & Payout Report',
        headers: ['Code', 'Tailor Name', 'Phone', 'Accepted Sewn', 'Earned (৳)', 'Paid (৳)', 'Due (৳)'],
        rows: state.tailors.map((t) => {
          const assigns = state.tailorAssignments.filter((a) => a.tailorId === t.id && a.status !== 'Cancelled');
          const earned = assigns.reduce((s, a) => s + a.payableEarned, 0);
          const pcs = assigns.reduce((s, a) => s + a.acceptedQuantity, 0);
          const paid = state.tailorPayments.filter((p) => p.tailorId === t.id).reduce((s, p) => s + p.amount, 0);
          return [t.tailorCode, t.name, t.phone, pcs, earned, paid, Math.max(0, earned - paid)];
        }),
      };
    }
    if (tab === 'billing') {
      return {
        title: 'Automatic Billing & Courier Report',
        headers: ['Invoice #', 'Order ID', 'Customer', 'Qty', 'Grand Total', 'Due', 'Courier', 'Tracking', 'Status'],
        rows: state.invoices.map((i) => [i.invoiceNumber, i.orderCode, i.customerName, i.totalBilledQuantity, i.grandTotal, i.dueAmount, i.courierName || '-', i.trackingNumber || '-', i.status]),
      };
    }
    return {
      title: 'Production Cost & Gross Margin Report',
      headers: ['Order ID', 'Design Code', 'Material', 'Karigor', 'Tailor', 'Total Direct Cost', 'Revenue', 'Gross Margin'],
      rows: state.costRecords.map((c) => [c.orderCode, c.designCode, c.materialCost, c.karigorCost, c.tailorCost, c.totalDirectCost, c.sellingRevenue, c.grossMargin]),
    };
  }, [tab, state]);

  const tabs: { id: ReportTab; label: string }[] = [
    { id: 'orders', label: 'Order Report' },
    { id: 'production', label: 'Production Report' },
    { id: 'karigor', label: 'Karigor Report' },
    { id: 'tailor', label: 'Tailor Report' },
    { id: 'billing', label: 'Billing Report' },
    { id: 'costs', label: 'Cost Report' },
  ];

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ChartNoAxesCombined className="w-5 h-5 text-pink-600" />
            <span>Custom Dress Production Reports</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">Live real-time operational & financial reports across all 6 production dimensions.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportRowsToCsv(`cdp-${tab}-report-${new Date().toISOString().slice(0, 10)}.csv`, reportData.headers, reportData.rows)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </button>
          <button
            type="button"
            onClick={() => exportRowsToExcelHtml(`cdp-${tab}-report`, reportData.title, reportData.headers, reportData.rows)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
          </button>
          <button
            type="button"
            onClick={() =>
              openPrintableDocument(
                reportData.title,
                `<h2>ALVINA — ${reportData.title}</h2><div class="meta">Generated ${new Date().toLocaleString()}</div><table><thead><tr>${reportData.headers.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${reportData.rows.map((r) => `<tr>${r.map((c) => `<td>${String(c ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>`
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              tab === t.id
                ? 'bg-slate-900 dark:bg-pink-600 text-white'
                : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[11px] uppercase text-[var(--admin-text-muted)]">
              <tr>
                {reportData.headers.map((h) => (
                  <th key={h} className="px-3 py-2.5 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportData.headers.length} className="px-4 py-8 text-center text-[var(--admin-text-muted)]">
                    No records available for {reportData.title}.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx}>
                    {row.map((cell, ci) => (
                      <td key={ci} className="px-3 py-2.5 tabular-nums whitespace-nowrap">
                        {typeof cell === 'number' && reportData.headers[ci].includes('৳') ? formatBdt(cell) : String(cell ?? '')}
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
