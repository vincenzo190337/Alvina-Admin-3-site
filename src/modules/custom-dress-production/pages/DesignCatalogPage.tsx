import React, { useMemo, useState } from 'react';
import { Archive, CheckCircle2, Copy, Edit3, Plus, Search, Shirt, Upload, X } from 'lucide-react';
import type { CustomDressDesign, CustomDressStateBundle } from '../../../types';
import { customDressApi } from '../../../services/api/customDressApi';
import { permissionService } from '../../../services/permissions/permissionsService';
import { formatBdt } from '../utils/cdpHelpers';

interface DesignCatalogPageProps {
  state: CustomDressStateBundle;
  userRole: string;
  staffGrantedPermissions?: string[];
  onStateUpdated: (next: CustomDressStateBundle) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const DesignCatalogPage: React.FC<DesignCatalogPageProps> = ({
  state,
  userRole,
  staffGrantedPermissions,
  onStateUpdated,
  onNotify,
}) => {
  const canManage = permissionService.hasPermission(userRole, 'cdp.designs.manage', staffGrantedPermissions);
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [designCode, setDesignCode] = useState('');
  const [designName, setDesignName] = useState('');
  const [category, setCategory] = useState('Custom Dress');
  const [fabricType, setFabricType] = useState('');
  const [workType, setWorkType] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [sizesText, setSizesText] = useState('36, 38, 40, 42, 44, Custom');
  const [pantText, setPantText] = useState('Straight Pant, Palazzo, Salwar');
  const [defaultSellingPrice, setDefaultSellingPrice] = useState(4200);
  const [defaultMaterialCost, setDefaultMaterialCost] = useState(1300);
  const [defaultKarigorRate, setDefaultKarigorRate] = useState(state.settings.defaultKarigorRate);
  const [defaultTailorRate, setDefaultTailorRate] = useState(state.settings.defaultTailorRate);
  const [estimatedProductionDays, setEstimatedProductionDays] = useState(state.settings.defaultProductionDays);
  const [notes, setNotes] = useState('');

  const filteredDesigns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.designs.filter((d) => {
      if (!showArchived && d.isArchived) return false;
      if (q) {
        const hay = `${d.designCode} ${d.designName} ${d.category} ${d.fabricType || ''} ${d.workType || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [state.designs, search, showArchived]);

  const openModal = (d?: CustomDressDesign) => {
    if (d) {
      setEditingId(d.id);
      setDesignCode(d.designCode);
      setDesignName(d.designName);
      setCategory(d.category);
      setFabricType(d.fabricType || '');
      setWorkType(d.workType || '');
      setImageUrl(d.imageUrl || '');
      setSizesText(d.availableSizes.join(', '));
      setPantText(d.pantOptions.join(', '));
      setDefaultSellingPrice(d.defaultSellingPrice);
      setDefaultMaterialCost(d.defaultMaterialCost);
      setDefaultKarigorRate(d.defaultKarigorRate);
      setDefaultTailorRate(d.defaultTailorRate);
      setEstimatedProductionDays(d.estimatedProductionDays);
      setNotes(d.notes || '');
    } else {
      setEditingId(undefined);
      setDesignCode('');
      setDesignName('');
      setCategory('Custom Dress');
      setFabricType('');
      setWorkType('');
      setImageUrl('');
      setSizesText('36, 38, 40, 42, 44, Custom');
      setPantText('Straight Pant, Palazzo, Salwar');
      setDefaultSellingPrice(4200);
      setDefaultMaterialCost(1300);
      setDefaultKarigorRate(state.settings.defaultKarigorRate);
      setDefaultTailorRate(state.settings.defaultTailorRate);
      setEstimatedProductionDays(state.settings.defaultProductionDays);
      setNotes('');
    }
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await customDressApi.saveDesign({
        id: editingId,
        designCode: designCode.trim(),
        designName: designName.trim(),
        category: category.trim(),
        fabricType: fabricType.trim(),
        workType: workType.trim(),
        imageUrl: imageUrl.trim() || undefined,
        availableSizes: sizesText.split(',').map((s) => s.trim()).filter(Boolean),
        pantOptions: pantText.split(',').map((s) => s.trim()).filter(Boolean),
        defaultSellingPrice,
        defaultMaterialCost,
        defaultKarigorRate,
        defaultTailorRate,
        estimatedProductionDays,
        notes,
      });
      onStateUpdated(res.state);
      setModalOpen(false);
      onNotify?.('success', `Saved Design ${res.design.designCode}.`);
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to save design.');
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (id: string, payload: { isActive?: boolean; isArchived?: boolean; duplicate?: boolean }) => {
    try {
      const res = await customDressApi.updateDesignStatus(id, payload);
      onStateUpdated(res.state);
      onNotify?.('success', payload.duplicate ? 'Design duplicated.' : 'Design status updated.');
    } catch (err: any) {
      onNotify?.('error', err?.message || 'Failed to update design.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Shirt className="w-5 h-5 text-pink-600" />
            <span>Design Catalog</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Standardized design master with default selling prices, material cost, Karigor per-piece rate, Tailor per-piece rate, and reference images.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search design code or name..."
              className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)]"
            />
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-[var(--admin-text-muted)] px-2 cursor-pointer">
            <input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} />
            <span>Show Archived</span>
          </label>
          {canManage && (
            <button
              type="button"
              onClick={() => openModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Design
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredDesigns.map((d) => {
          const directCost = d.defaultMaterialCost + d.defaultKarigorRate + d.defaultTailorRate;
          const estMargin = d.defaultSellingPrice - directCost;
          return (
            <div key={d.id} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3 flex flex-col justify-between">
              <div className="flex items-start gap-3">
                {d.imageUrl ? (
                  <img src={d.imageUrl} alt={d.designName} className="w-16 h-16 rounded-xl object-cover border border-[var(--admin-border)] shrink-0" />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-center text-sm font-bold text-[var(--admin-text-muted)] shrink-0">
                    {d.designCode.slice(0, 4)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      {d.designCode}
                    </span>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${d.isActive && !d.isArchived ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                      {d.isArchived ? 'Archived' : d.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-[var(--admin-text)] mt-1 truncate">{d.designName}</h3>
                  <div className="text-xs text-[var(--admin-text-muted)]">{d.category} · {d.fabricType || 'Standard Fabric'}</div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] text-xs tabular-nums">
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Price</div>
                  <div className="font-bold">{formatBdt(d.defaultSellingPrice)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Karigor/pc</div>
                  <div className="font-semibold">{formatBdt(d.defaultKarigorRate)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Tailor/pc</div>
                  <div className="font-semibold">{formatBdt(d.defaultTailorRate)}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Est. Margin</div>
                  <div className="font-bold text-emerald-600">{formatBdt(estMargin)}</div>
                </div>
              </div>

              <div className="text-[11px] text-[var(--admin-text-muted)] flex flex-wrap gap-2">
                <span>Sizes: {d.availableSizes.join(', ')}</span>
                <span>· {d.estimatedProductionDays} days lead</span>
              </div>

              {canManage && (
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--admin-border)] text-xs">
                  <button
                    type="button"
                    onClick={() => openModal(d)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] font-medium cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(d.id, { duplicate: true })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] font-medium cursor-pointer"
                  >
                    <Copy className="w-3 h-3" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(d.id, { isActive: !d.isActive })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] font-medium cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" /> {d.isActive ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(d.id, { isArchived: !d.isArchived })}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[var(--admin-surface-alt)] font-medium cursor-pointer"
                  >
                    <Archive className="w-3 h-3" /> {d.isArchived ? 'Restore' : 'Archive'}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl w-full max-w-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold">{editingId ? 'Edit Design' : 'Add Custom Dress Design'}</h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1.5 rounded-lg hover:bg-[var(--admin-surface-alt)] cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Design Code *</label>
                <input required value={designCode} onChange={(e) => setDesignCode(e.target.value)} placeholder="e.g. A01 SBDN" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Design Name *</label>
                <input required value={designName} onChange={(e) => setDesignName(e.target.value)} placeholder="e.g. Denim koti A01 SBDN" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Category</label>
                <input value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Fabric Type</label>
                <input value={fabricType} onChange={(e) => setFabricType(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Work Type</label>
                <input value={workType} onChange={(e) => setWorkType(e.target.value)} placeholder="Karchupi / Handwork / Embroidery" className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Estimated Production Days</label>
                <input type="number" min={1} value={estimatedProductionDays} onChange={(e) => setEstimatedProductionDays(Math.max(1, Number(e.target.value) || 7))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Available Dress Sizes (comma-separated)</label>
                <input value={sizesText} onChange={(e) => setSizesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Pant Options (comma-separated)</label>
                <input value={pantText} onChange={(e) => setPantText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Selling Price (৳)</label>
                <input type="number" min={0} value={defaultSellingPrice} onChange={(e) => setDefaultSellingPrice(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Material Cost / pc (৳)</label>
                <input type="number" min={0} value={defaultMaterialCost} onChange={(e) => setDefaultMaterialCost(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Karigor Rate / pc (৳)</label>
                <input type="number" min={0} value={defaultKarigorRate} onChange={(e) => setDefaultKarigorRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Default Tailor Rate / pc (৳)</label>
                <input type="number" min={0} value={defaultTailorRate} onChange={(e) => setDefaultTailorRate(Math.max(0, Number(e.target.value) || 0))} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] tabular-nums" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Reference Image URL or Upload</label>
                <div className="flex items-center gap-2">
                  <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." className="flex-1 px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
                  <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer font-semibold">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = () => setImageUrl(String(reader.result || ''));
                        reader.readAsDataURL(file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text-muted)] mb-1">Production Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[var(--admin-border)] text-xs font-semibold cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-pink-600 text-white text-xs font-semibold cursor-pointer">
                {saving ? 'Saving...' : 'Save Design'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
