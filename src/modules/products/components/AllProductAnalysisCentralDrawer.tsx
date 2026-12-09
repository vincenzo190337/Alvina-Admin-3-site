import React, { useState } from 'react';
import {
  linkCentralLocationEntry,
  saveProductThresholdOverride,
} from '../../../services/api/productAnalysisService';
import { Link2, MapPin, Save, ShieldCheck, X } from 'lucide-react';

interface AllProductAnalysisCentralDrawerProps {
  product: any | null;
  locations: Array<{ id: string; name: string; locationType: string }>;
  permissions: {
    canViewCost: boolean;
    canViewProfit: boolean;
    canManageLinks: boolean;
    canManageReconciliation: boolean;
  };
  onClose: () => void;
  onRefresh: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
}

export const AllProductAnalysisCentralDrawer: React.FC<AllProductAnalysisCentralDrawerProps> = ({
  product,
  locations,
  permissions,
  onClose,
  onRefresh,
  onNotify,
}) => {
  const [linkLocationId, setLinkLocationId] = useState(locations[1]?.id || locations[0]?.id || 'showroom');
  const [addQty, setAddQty] = useState(0);
  const [locationSku, setLocationSku] = useState('');
  const [notes, setNotes] = useState('');
  const [savingLink, setSavingLink] = useState(false);

  const [threshLocId, setThreshLocId] = useState('office');
  const [minStock, setMinStock] = useState(product?.minStock || 5);
  const [reorderPoint, setReorderPoint] = useState(product?.reorderPoint || 10);
  const [maxStock, setMaxStock] = useState(product?.maxStock || 120);
  const [leadTimeDays, setLeadTimeDays] = useState(product?.leadTimeDays || 7);
  const [savingThresh, setSavingThresh] = useState(false);

  if (!product) return null;

  const handleLinkSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingLink(true);
    const res = await linkCentralLocationEntry({
      productId: product.productId,
      locationId: linkLocationId,
      addStockQty: addQty,
      locationSku: locationSku.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    setSavingLink(false);
    if (res.ok) {
      onNotify?.('success', `Linked ${product.name} to ${linkLocationId}${addQty > 0 ? ` (+${addQty} units)` : ''}.`);
      setAddQty(0);
      setLocationSku('');
      setNotes('');
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to link location stock.');
    }
  };

  const handleThresholdSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingThresh(true);
    const res = await saveProductThresholdOverride({
      productId: product.productId,
      locationId: threshLocId,
      minStock,
      maxStock,
      reorderPoint,
      leadTimeDays,
    });
    setSavingThresh(false);
    if (res.ok) {
      onNotify?.('success', `Updated thresholds for ${product.name} at ${threshLocId}.`);
      onRefresh();
    } else {
      onNotify?.('error', res.error || 'Failed to save thresholds.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl h-full bg-[var(--admin-surface)] border-l border-[var(--admin-border)] flex flex-col overflow-hidden text-xs">
        <div className="px-5 py-4 border-b border-[var(--admin-border)] flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {product.image && (
              <img
                src={product.image}
                alt={product.name}
                className="w-11 h-11 rounded-lg object-cover border border-[var(--admin-border)] shrink-0"
              />
            )}
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--admin-text)] truncate">{product.name}</div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-mono tabular-nums mt-0.5">
                {product.centralProductId} · SKU {product.sku} · {product.category} · {product.productType}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg border border-[var(--admin-border)] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">On-Hand</div>
              <div className="text-base font-bold font-mono tabular-nums text-[var(--admin-text)]">
                {product.totalOnHand}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Available</div>
              <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                {product.totalAvailable}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Reserved / In-Transit</div>
              <div className="text-base font-bold font-mono tabular-nums text-[var(--admin-text)]">
                {product.totalReserved} / {product.totalInTransit}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Selling Price</div>
              <div className="text-base font-bold font-mono tabular-nums text-[var(--admin-text)]">
                ৳{Number(product.sellingPrice || 0).toLocaleString()}
              </div>
            </div>
          </div>

          {/* Pricing & Cost Details (RBAC Gated) */}
          <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">ABC Class</div>
              <div className="font-bold font-mono text-[var(--admin-text)]">
                Class {product.abcClass} ({product.abcSharePct}%)
              </div>
            </div>
            <div>
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Aging / Source</div>
              <div className="font-bold font-mono text-[var(--admin-text)]">
                {product.agingDays}d ({product.agingBucket})
              </div>
            </div>
            <div>
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Cost Price</div>
              <div className="font-bold font-mono text-[var(--admin-text)]">
                {permissions.canViewCost
                  ? product.costPrice !== null && product.costPrice !== undefined
                    ? `৳${Number(product.costPrice).toLocaleString()}`
                    : 'Not Set'
                  : 'Restricted'}
              </div>
            </div>
            <div>
              <div className="text-[10.5px] text-[var(--admin-text-muted)]">Gross Margin</div>
              <div className="font-bold font-mono text-[var(--admin-text)]">
                {permissions.canViewProfit
                  ? product.grossMarginPct !== null && product.grossMarginPct !== undefined
                    ? `${product.grossMarginPct}% (৳${Number(product.grossProfitWindow || 0).toLocaleString()})`
                    : 'N/A'
                  : 'Restricted'}
              </div>
            </div>
          </div>

          {/* Multi-Location Breakdown Table */}
          <div className="space-y-2">
            <h4 className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#DB2777]" />
              <span>Multi-Location Stock Breakdown (BOTH SYSTEM)</span>
            </h4>
            <div className="overflow-x-auto rounded-xl border border-[var(--admin-border)]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[10.5px] uppercase text-[var(--admin-text-muted)]">
                    <th className="p-2.5">Location</th>
                    <th className="p-2.5">Type</th>
                    <th className="p-2.5">Loc SKU</th>
                    <th className="p-2.5 text-right">On-Hand</th>
                    <th className="p-2.5 text-right">Reserved</th>
                    <th className="p-2.5 text-right">In-Transit</th>
                    <th className="p-2.5 text-right">Available</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {(product.locationBreakdown || []).map((lb: any) => (
                    <tr key={lb.id}>
                      <td className="p-2.5 font-semibold text-[var(--admin-text)]">{lb.locationName}</td>
                      <td className="p-2.5 text-[var(--admin-text-muted)]">{lb.locationType}</td>
                      <td className="p-2.5 font-mono text-[var(--admin-text-muted)]">{lb.locationSku || product.sku}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{lb.currentStock}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{lb.reservedStock}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums">{lb.inTransitStock}</td>
                      <td className="p-2.5 text-right font-mono tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                        {lb.availableStock}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Link Optional Location Entry */}
          {permissions.canManageLinks && (
            <form
              onSubmit={handleLinkSubmit}
              className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
            >
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#DB2777]" />
                <span>Add / Link Location Entry to Central Product</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Location</label>
                  <select
                    value={linkLocationId}
                    onChange={(e) => setLinkLocationId(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name} ({l.locationType})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">
                    Add Received / Opening Qty
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={addQty}
                    onChange={(e) => setAddQty(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">
                    Location SKU (Optional)
                  </label>
                  <input
                    value={locationSku}
                    onChange={(e) => setLocationSku(e.target.value)}
                    placeholder={`${product.sku}-SHW`}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-semibold text-[var(--admin-text)] mb-1">Notes</label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Reason or transfer ref..."
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingLink}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0F2342] text-white keep-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{savingLink ? 'Saving Link...' : 'Save Location Link'}</span>
              </button>
            </form>
          )}

          {/* Configurable Per-Location Thresholds */}
          {(permissions.canManageLinks || permissions.canManageReconciliation) && (
            <form
              onSubmit={handleThresholdSave}
              className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3"
            >
              <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>Configure Min / Reorder / Max Thresholds</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div>
                  <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Location</label>
                  <select
                    value={threshLocId}
                    onChange={(e) => setThreshLocId(e.target.value)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
                  >
                    {locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Min Stock</label>
                  <input
                    type="number"
                    min={0}
                    value={minStock}
                    onChange={(e) => setMinStock(Number(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Reorder Pt</label>
                  <input
                    type="number"
                    min={0}
                    value={reorderPoint}
                    onChange={(e) => setReorderPoint(Number(e.target.value) || 0)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Max Stock</label>
                  <input
                    type="number"
                    min={1}
                    value={maxStock}
                    onChange={(e) => setMaxStock(Number(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">Lead (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={leadTimeDays}
                    onChange={(e) => setLeadTimeDays(Number(e.target.value) || 1)}
                    className="w-full px-2 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs font-mono text-[var(--admin-text)]"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={savingThresh}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-bold text-[var(--admin-text)] hover:border-[#F472B6] cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingThresh ? 'Saving...' : 'Save Threshold Override'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
