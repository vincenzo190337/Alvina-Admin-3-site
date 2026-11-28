import React, { useState } from 'react';
import { BeautyBranch, BeautyService, BeautySpecialist } from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import {
  Building2,
  CalendarDays,
  Edit3,
  MapPin,
  Phone,
  Plus,
  X,
} from 'lucide-react';

interface BeautyBranchesViewProps {
  branches: BeautyBranch[];
  services: BeautyService[];
  specialists: BeautySpecialist[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveBranches: (next: BeautyBranch[]) => void;
  onOpenBranchCalendar: (branchId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const BeautyBranchesView: React.FC<BeautyBranchesViewProps> = ({
  branches,
  services,
  specialists,
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveBranches,
  onOpenBranchCalendar,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.branches.manage', staffGrantedPermissions);

  const [editing, setEditing] = useState<BeautyBranch | null>(null);

  const openNewBranch = () => {
    setEditing({
      id: `branch-${Date.now()}`,
      nameEn: '',
      nameBn: '',
      code: `BR-${branches.length + 1}`,
      addressEn: '',
      addressBn: '',
      areaEn: '',
      areaBn: '',
      city: 'Dhaka',
      phone: '',
      whatsapp: '',
      mapUrl: '',
      descriptionEn: '',
      images: ['/src/assets/images/beauty_salon_interior_1795786079287.jpg'],
      availableServiceIds: services.map((s) => s.id),
      assignedStaffIds: [],
      maxConcurrentBookings: 4,
      openingHours: DAY_NAMES.map((_, day) => ({
        day,
        open: '10:00',
        close: '21:00',
        breakStart: '14:00',
        breakEnd: '14:45',
        off: false,
      })),
      holidays: [],
      specialHours: [],
      blockedSlots: [],
      paymentSettings: {
        payAtParlourEnabled: true,
        cashEnabled: true,
        advancePaymentEnabled: true,
        fullPaymentEnabled: true,
        bkashEnabled: true,
        nagadEnabled: true,
        rocketEnabled: true,
        bankEnabled: true,
        onlineGatewayConnected: false,
      },
      rescheduleMinNoticeHours: 4,
      cancelMinNoticeHours: 6,
      cancellationFeePercent: 20,
      depositRefundableBeforeHours: 12,
      isActive: true,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.nameEn.trim()) {
      onNotify?.('error', 'Branch name is required.');
      return;
    }
    const exists = branches.some((b) => b.id === editing.id);
    const next = exists ? branches.map((b) => (b.id === editing.id ? editing : b)) : [...branches, editing];
    onSaveBranches(next);
    setEditing(null);
    onNotify?.('success', 'Beauty Parlour branch saved.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি পার্লার শাখা সমূহ' : 'Beauty Parlour Branches'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'খোলার সময়, সাপ্তাহিক ছুটি, স্পেশাল আওয়ার, সর্বোচ্চ আসন ক্ষমতা এবং শাখার ক্যালেন্ডার'
              : 'Configure opening hours, weekly off days, holidays, concurrent slot capacity, and branch calendars'}
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openNewBranch}
            className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Branch</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {branches.map((br) => {
          const staffCount = specialists.filter((sp) => sp.branchIds.includes(br.id)).length;
          return (
            <div
              key={br.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-[var(--admin-text)]">{br.nameEn}</h3>
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                      {br.code}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#EC4899]" />
                    <span>{br.addressEn}</span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 flex items-center gap-1 font-mono">
                    <Phone className="w-3.5 h-3.5" />
                    <span>{br.phone}</span>
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-lg border text-[10px] font-bold ${
                    br.isActive
                      ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                      : 'bg-slate-500/15 text-slate-500 border-slate-500/30'
                  }`}
                >
                  {br.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono text-center">
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Max Concurrent</div>
                  <div className="font-bold">{br.maxConcurrentBookings} chairs</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Staff Assigned</div>
                  <div className="font-bold">{staffCount}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Holidays</div>
                  <div className="font-bold">{(br.holidays || []).length}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--admin-border)]">
                <button
                  type="button"
                  onClick={() => onOpenBranchCalendar(br.id)}
                  className="px-3 py-1.5 rounded-xl bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Branch Calendar</span>
                </button>
                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveBranches(
                          branches.map((b) => (b.id === br.id ? { ...b, isActive: !b.isActive } : b))
                        )
                      }
                      className="px-2.5 py-1.5 rounded-xl border border-[var(--admin-border)] font-semibold cursor-pointer"
                    >
                      {br.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(JSON.parse(JSON.stringify(br)))}
                      className="px-3 py-1.5 rounded-xl bg-[#0F2342] text-white keep-white font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Branch Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[92vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                {branches.some((b) => b.id === editing.id) ? 'Edit Branch Settings' : 'New Parlour Branch'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold">Branch Name (EN) *</label>
                <input
                  required
                  value={editing.nameEn}
                  onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Branch Code</label>
                <input
                  value={editing.code}
                  onChange={(e) => setEditing({ ...editing, code: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="font-semibold">Area / City</label>
                <input
                  value={editing.areaEn}
                  onChange={(e) => setEditing({ ...editing, areaEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Phone / WhatsApp</label>
                <input
                  value={editing.phone}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value, whatsapp: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold">Address (EN)</label>
                <input
                  value={editing.addressEn}
                  onChange={(e) => setEditing({ ...editing, addressEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Google Maps URL</label>
                <input
                  value={editing.mapUrl}
                  onChange={(e) => setEditing({ ...editing, mapUrl: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Max Concurrent Capacity</label>
                <input
                  type="number"
                  min={1}
                  value={editing.maxConcurrentBookings}
                  onChange={(e) =>
                    setEditing({ ...editing, maxConcurrentBookings: Number(e.target.value || 1) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="font-semibold">Branch Holidays (YYYY-MM-DD, comma separated)</label>
                <input
                  value={(editing.holidays || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      holidays: e.target.value.split(',').map((d) => d.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>

            {/* Opening Hours */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold">Weekly Opening Hours & Weekly Off</div>
              {editing.openingHours.map((sh, idx) => (
                <div key={sh.day} className="grid grid-cols-12 gap-2 items-center">
                  <span className="col-span-2 font-bold">{DAY_NAMES[sh.day]}</span>
                  <label className="col-span-2 flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(sh.off)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          openingHours: editing.openingHours.map((x, i) =>
                            i === idx ? { ...x, off: e.target.checked } : x
                          ),
                        })
                      }
                    />
                    <span>Off</span>
                  </label>
                  <input
                    type="time"
                    disabled={sh.off}
                    value={sh.open}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        openingHours: editing.openingHours.map((x, i) =>
                          i === idx ? { ...x, open: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-4 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                  <input
                    type="time"
                    disabled={sh.off}
                    value={sh.close}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        openingHours: editing.openingHours.map((x, i) =>
                          i === idx ? { ...x, close: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-4 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#0F2342] text-white keep-white font-bold cursor-pointer"
              >
                Save Branch
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
