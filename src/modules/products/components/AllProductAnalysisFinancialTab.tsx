import React from 'react';
import type { ProductAnalysisOverviewSnapshot } from '../../../services/api/productAnalysisService';

interface AllProductAnalysisFinancialTabProps {
  snapshot: ProductAnalysisOverviewSnapshot;
  abcMetric: 'salesValue' | 'costValue' | 'profit' | 'units';
  abcA: number;
  abcB: number;
  onChangeAbc: (metric: 'salesValue' | 'costValue' | 'profit' | 'units', a: number, b: number) => void;
  onSelectProduct: (product: any) => void;
}

export const AllProductAnalysisFinancialTab: React.FC<AllProductAnalysisFinancialTabProps> = ({
  snapshot,
  abcMetric,
  abcA,
  abcB,
  onChangeAbc,
  onSelectProduct,
}) => {
  const { permissions, overviewStats, products, categoryBreakdown, returnSummary } = snapshot;

  const classCounts = {
    A: products.filter((p) => p.abcClass === 'A').length,
    B: products.filter((p) => p.abcClass === 'B').length,
    C: products.filter((p) => p.abcClass === 'C').length,
  };

  return (
    <div className="space-y-4">
      {/* Section 9 & 17 Header Cards: Inventory Valuation & Profit Margin Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Potential Retail Value</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
            ৳{Number(overviewStats.potentialSalesValue || 0).toLocaleString()}
          </div>
          <div className="text-[10.5px] text-[var(--admin-text-muted)]">Available × Selling Price</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Current Stock Cost Value</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
            {permissions.canViewCost
              ? `৳${Number(overviewStats.totalCostValue || 0).toLocaleString()}`
              : 'Restricted (RBAC)'}
          </div>
          <div className="text-[10.5px] text-[var(--admin-text-muted)]">
            {overviewStats.missingCostCount > 0
              ? `${overviewStats.missingCostCount} items missing cost`
              : 'Actual recorded buying cost'}
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Net Sales ({overviewStats.dateWindowLabel})</div>
          <div className="text-lg font-bold font-mono tabular-nums text-[var(--admin-text)] mt-0.5">
            ৳{Number(overviewStats.netSalesWindow || 0).toLocaleString()}
          </div>
          <div className="text-[10.5px] text-[var(--admin-text-muted)]">
            {overviewStats.unitsSoldWindow.toLocaleString()} units sold (finalized)
          </div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Product Gross Profit</div>
          <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
            {permissions.canViewProfit
              ? `৳${Number(overviewStats.grossProfitWindow || 0).toLocaleString()}`
              : 'Restricted (RBAC)'}
          </div>
          <div className="text-[10.5px] text-[var(--admin-text-muted)]">Excludes delivery & tax</div>
        </div>
        <div className="p-3.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[11px] text-[var(--admin-text-muted)]">Returns & Exchange Impact</div>
          <div className="text-lg font-bold font-mono tabular-nums text-rose-500 mt-0.5">
            {returnSummary.totalReturnQty + returnSummary.totalExchangeQty} pcs
          </div>
          <div className="text-[10.5px] text-[var(--admin-text-muted)]">
            Refund ৳{Number(returnSummary.totalRefundAmount || 0).toLocaleString()} · Dmg {returnSummary.totalDamagedReturnQty}
          </div>
        </div>
      </div>

      {/* Section 16: Configurable ABC Analysis Controls */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xs font-bold text-[var(--admin-text)]">16. ABC Classification Controls & Cutoffs</h3>
            <p className="text-[11px] text-[var(--admin-text-muted)]">
              Class A = top {abcA}% cumulative · Class B = {abcA}%–{abcB}% · Class C = remaining {100 - abcB}%. Counts: A({classCounts.A}) · B({classCounts.B}) · C({classCounts.C})
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={abcMetric}
              onChange={(e) =>
                onChangeAbc(e.target.value as 'salesValue' | 'costValue' | 'profit' | 'units', abcA, abcB)
              }
              className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            >
              <option value="salesValue">By Net Sales Value</option>
              <option value="units">By Sold Units</option>
              {permissions.canViewCost && <option value="costValue">By Stock Cost Value</option>}
              {permissions.canViewProfit && <option value="profit">By Gross Profit</option>}
            </select>
            <label className="inline-flex items-center gap-1 text-[11px] text-[var(--admin-text-muted)]">
              <span>A%:</span>
              <input
                type="number"
                min={50}
                max={90}
                value={abcA}
                onChange={(e) => onChangeAbc(abcMetric, Number(e.target.value) || 80, abcB)}
                className="w-14 px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </label>
            <label className="inline-flex items-center gap-1 text-[11px] text-[var(--admin-text-muted)]">
              <span>B%:</span>
              <input
                type="number"
                min={60}
                max={99}
                value={abcB}
                onChange={(e) => onChangeAbc(abcMetric, abcA, Number(e.target.value) || 95)}
                className="w-14 px-2 py-1 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-[var(--admin-text)]"
              />
            </label>
          </div>
        </div>
      </div>

      {/* Category Valuation & Margin Summary Table */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
        <h3 className="text-xs font-bold text-[var(--admin-text)]">Category-wise Sales, Valuation & Profit</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 px-3 text-right">SKUs</th>
                <th className="py-2 px-3 text-right">On-Hand</th>
                <th className="py-2 px-3 text-right">Units Sold</th>
                <th className="py-2 px-3 text-right">Net Sales</th>
                <th className="py-2 px-3 text-right">Retail Value</th>
                {permissions.canViewCost && <th className="py-2 px-3 text-right">Cost Value</th>}
                {permissions.canViewProfit && <th className="py-2 pl-3 text-right">Gross Profit</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {categoryBreakdown.map((c) => (
                <tr key={c.category} className="hover:bg-[var(--admin-surface-alt)]">
                  <td className="py-2 pr-3 font-semibold text-[var(--admin-text)]">{c.category}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{c.productCount}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{c.onHand}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">{c.unitsSold}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">৳{c.netSales.toLocaleString()}</td>
                  <td className="py-2 px-3 text-right font-mono tabular-nums">৳{c.retailVal.toLocaleString()}</td>
                  {permissions.canViewCost && (
                    <td className="py-2 px-3 text-right font-mono tabular-nums">
                      ৳{Number(c.costVal || 0).toLocaleString()}
                    </td>
                  )}
                  {permissions.canViewProfit && (
                    <td className="py-2 pl-3 text-right font-mono tabular-nums font-semibold text-emerald-600 dark:text-emerald-400">
                      ৳{Number(c.grossProfit || 0).toLocaleString()}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product-wise Valuation, ABC, Profit Margin & Returns Table */}
      <div className="p-4 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2.5">
        <h3 className="text-xs font-bold text-[var(--admin-text)]">
          8 · 9 · 16 · 17 · 18 — Product Sales, Valuation, ABC, Margin & Return Breakdown
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 px-2 text-center">ABC</th>
                <th className="py-2 px-2 text-right">Sold</th>
                <th className="py-2 px-2 text-right">Net Sales</th>
                <th className="py-2 px-2 text-right">Discount</th>
                <th className="py-2 px-2 text-right">Returns / Exch</th>
                <th className="py-2 px-2 text-right">Return Rate</th>
                {permissions.canViewCost && <th className="py-2 px-2 text-right">Cost Val</th>}
                {permissions.canViewProfit && <th className="py-2 pl-2 text-right">Gross Margin</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {products.slice(0, 80).map((p) => (
                <tr
                  key={p.productId}
                  onClick={() => onSelectProduct(p)}
                  className="hover:bg-[var(--admin-surface-alt)] cursor-pointer"
                >
                  <td className="py-2 pr-3">
                    <div className="font-semibold text-[var(--admin-text)]">{p.name}</div>
                    <div className="text-[10.5px] text-[var(--admin-text-muted)] font-mono">
                      {p.sku} · {p.category}
                    </div>
                  </td>
                  <td className="py-2 px-2 text-center font-mono font-bold">
                    {p.abcClass} ({p.abcSharePct}%)
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">{p.unitsSoldWindow}</td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">
                    ৳{Number(p.netSalesWindow || 0).toLocaleString()}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums text-[var(--admin-text-muted)]">
                    ৳{Number(p.discountImpactWindow || 0).toLocaleString()}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">
                    {p.returnQty} / {p.exchangeQty}
                  </td>
                  <td className="py-2 px-2 text-right font-mono tabular-nums">{p.returnRatePct}%</td>
                  {permissions.canViewCost && (
                    <td className="py-2 px-2 text-right font-mono tabular-nums">
                      {p.currentCostValue !== null && p.currentCostValue !== undefined
                        ? `৳${Number(p.currentCostValue).toLocaleString()}`
                        : 'Missing'}
                    </td>
                  )}
                  {permissions.canViewProfit && (
                    <td className="py-2 pl-2 text-right font-mono tabular-nums font-semibold">
                      {p.grossMarginPct !== null && p.grossMarginPct !== undefined
                        ? `${p.grossMarginPct}% (৳${Number(p.grossProfitWindow || 0).toLocaleString()})`
                        : 'No Cost'}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
