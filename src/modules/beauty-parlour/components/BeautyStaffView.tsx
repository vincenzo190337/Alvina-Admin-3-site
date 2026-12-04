import React, { useMemo, useState } from 'react';
import {
  BeautyBooking,
  BeautyBranch,
  BeautyService,
  BeautySpecialist,
  StaffMember,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import {
  CalendarClock,
  Edit3,
  Plus,
  Search,
  Star,
  UsersRound,
  X,
} from 'lucide-react';

interface BeautyStaffViewProps {
  specialists: BeautySpecialist[];
  hrStaff: StaffMember[];
  services: BeautyService[];
  branches: BeautyBranch[];
  bookings: BeautyBooking[];
  userRole: string;
  staffGrantedPermissions?: string[];
  lang: 'en' | 'bn';
  onSaveSpecialists: (next: BeautySpecialist[]) => void;
  onNavigate?: (pageId: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const BeautyStaffView: React.FC<BeautyStaffViewProps> = ({
  specialists,
  hrStaff,
  services,
  branches,
  bookings,
  userRole,
  staffGrantedPermissions,
  lang,
  onSaveSpecialists,
  onNavigate,
  onNotify,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'beauty.staff.manage', staffGrantedPermissions);

  const [tab, setTab] = useState<'All' | 'Active' | 'Inactive' | 'Available' | 'Busy' | 'On Leave'>('All');
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<BeautySpecialist | null>(null);
  const [historyStaff, setHistoryStaff] = useState<BeautySpecialist | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return specialists.filter((sp) => {
      if (tab === 'Active' && !sp.isActive) return false;
      if (tab === 'Inactive' && sp.isActive) return false;
      if (tab === 'Available' && (sp.availabilityStatus || 'Available') !== 'Available') return false;
      if (tab === 'Busy' && sp.availabilityStatus !== 'Busy') return false;
      if (tab === 'On Leave' && sp.availabilityStatus !== 'On Leave') return false;
      if (q) {
        return (
          sp.nameEn.toLowerCase().includes(q) ||
          sp.designationEn.toLowerCase().includes(q) ||
          (sp.phone || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [specialists, tab, search]);

  const openNewSpecialist = () => {
    setEditing({
      id: `spec-${Date.now()}`,
      nameEn: '',
      nameBn: '',
      designationEn: 'Beauty Specialist',
      designationBn: 'বিউটি স্পেশালিস্ট',
      phone: '',
      email: '',
      photo: '/src/assets/images/beauty_parlour_hero_1795786077164.jpg',
      specializationsEn: ['Hair & Skin Care'],
      specializationsBn: [],
      skillsEn: ['Consultation'],
      skillsBn: [],
      experienceYears: 3,
      bioEn: '',
      bioBn: '',
      assignedServiceIds: [],
      branchIds: branches[0] ? [branches[0].id] : [],
      rating: 4.9,
      reviewCount: 0,
      portfolioImages: [],
      workingHours: DAY_NAMES.map((_, day) => ({
        day,
        open: '10:00',
        close: '20:30',
        breakStart: '14:00',
        breakEnd: '14:45',
        off: day === 2,
      })),
      unavailableDates: [],
      holidays: [],
      availabilityStatus: 'Available',
      commissionPercent: 10,
      isBookingEnabled: true,
      isActive: true,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.nameEn.trim()) {
      onNotify?.('error', 'Specialist name is required.');
      return;
    }
    const exists = specialists.some((s) => s.id === editing.id);
    const next = exists
      ? specialists.map((s) => (s.id === editing.id ? editing : s))
      : [...specialists, editing];
    onSaveSpecialists(next);
    setEditing(null);
    onNotify?.('success', 'Beauty specialist profile & schedule saved.');
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <UsersRound className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'বিউটি স্টাফ ও স্পেশালিস্ট শিডিউলিং' : 'Beauty Staff & Specialist Scheduling'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'বিদ্যমান HR ডিরেক্টরির সাথে সংযুক্ত — সার্ভিস, শাখা, সাপ্তাহিক শিফট, ব্রেক এবং ছুটি ব্যবস্থাপনা'
              : 'Links with HR Staff Directory for payroll/attendance while managing salon skills, branches, shifts & off-days'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('staff_directory')}
              className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold cursor-pointer"
            >
              HR Staff Directory →
            </button>
          )}
          {canManage && (
            <button
              type="button"
              onClick={openNewSpecialist}
              className="px-3.5 py-2 rounded-xl bg-[#0F2342] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Specialist</span>
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Active', 'Inactive', 'Available', 'Busy', 'On Leave'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`px-3 py-1 rounded-xl font-semibold border cursor-pointer ${
                tab === t
                  ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                  : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-[var(--admin-text-muted)]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search specialist..."
            className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
          />
        </div>
      </div>

      {/* Specialist Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map((sp) => {
          const spBookings = bookings.filter((b) => b.assignedStaffId === sp.id);
          const completed = spBookings.filter((b) => b.status === 'Completed').length;
          const revenue = spBookings
            .filter((b) => !['Cancelled', 'Rejected'].includes(b.status))
            .reduce((s, b) => s + Number(b.totalAmount || 0), 0);

          return (
            <div
              key={sp.id}
              className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3 text-xs"
            >
              <div className="flex items-start gap-3">
                <img
                  src={sp.photo}
                  alt={sp.nameEn}
                  className="w-14 h-14 rounded-xl object-cover border border-[var(--admin-border)] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-[var(--admin-text)] truncate">{sp.nameEn}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border ${
                        sp.isActive
                          ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30'
                          : 'bg-slate-500/15 text-slate-500 border-slate-500/30'
                      }`}
                    >
                      {sp.availabilityStatus || (sp.isActive ? 'Available' : 'Inactive')}
                    </span>
                  </div>
                  <div className="text-[11px] text-[var(--admin-text-muted)]">{sp.designationEn}</div>
                  <div className="flex items-center gap-3 mt-1 text-[11px]">
                    <span className="flex items-center gap-0.5 text-amber-500 font-bold">
                      <Star className="w-3 h-3 fill-amber-400" /> {sp.rating}
                    </span>
                    <span className="text-[var(--admin-text-muted)]">{sp.experienceYears} yrs exp</span>
                    <span className="text-[var(--admin-text-muted)]">
                      {sp.assignedServiceIds.length} services
                    </span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center font-mono">
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Bookings</div>
                  <div className="font-bold text-[var(--admin-text)]">{spBookings.length}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Done</div>
                  <div className="font-bold text-emerald-500">{completed}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Revenue</div>
                  <div className="font-bold text-[#831843]">৳{revenue.toLocaleString()}</div>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setHistoryStaff(sp)}
                  className="text-[11px] font-semibold text-[#EC4899] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Performance & Bookings</span>
                </button>
                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveSpecialists(
                          specialists.map((s) => (s.id === sp.id ? { ...s, isActive: !s.isActive } : s))
                        )
                      }
                      className="px-2 py-1 rounded-lg border border-[var(--admin-border)] text-[10px] font-semibold cursor-pointer"
                    >
                      {sp.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(JSON.parse(JSON.stringify(sp)))}
                      className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Edit Specialist & Schedule Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSave}
            className="w-full max-w-3xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 my-auto max-h-[92vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">
                Specialist Profile & Weekly Schedule
              </h3>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold">Link Existing HR Staff (Optional)</label>
                <select
                  value={editing.hrStaffId || ''}
                  onChange={(e) => {
                    const hr = hrStaff.find((h) => String(h.id) === e.target.value);
                    setEditing({
                      ...editing,
                      hrStaffId: hr ? hr.id : undefined,
                      nameEn: hr && !editing.nameEn ? hr.name : editing.nameEn,
                      phone: hr && !editing.phone ? hr.phone : editing.phone,
                    });
                  }}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="">Independent Beauty Specialist</option>
                  {hrStaff.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold">Availability Status</label>
                <select
                  value={editing.availabilityStatus || 'Available'}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      availabilityStatus: e.target.value as BeautySpecialist['availabilityStatus'],
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="Available">Available</option>
                  <option value="Busy">Busy</option>
                  <option value="On Leave">On Leave</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <GalleryImageField
                  label={lang === 'bn' ? 'স্পেশালিস্ট ছবি' : 'Specialist Photo'}
                  value={editing.photo || ''}
                  onChange={(url) => setEditing({ ...editing, photo: url })}
                  folder="Pages"
                  previewShape="avatar"
                  lang={lang}
                />
              </div>
              <div>
                <label className="font-semibold">Full Name (EN) *</label>
                <input
                  required
                  value={editing.nameEn}
                  onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Designation (EN)</label>
                <input
                  value={editing.designationEn}
                  onChange={(e) => setEditing({ ...editing, designationEn: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Phone</label>
                <input
                  value={editing.phone || ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Commission %</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editing.commissionPercent || 0}
                  onChange={(e) =>
                    setEditing({ ...editing, commissionPercent: Number(e.target.value || 0) })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>

              <div>
                <label className="font-semibold">Skills (comma separated)</label>
                <input
                  value={(editing.skillsEn || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      skillsEn: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </div>
              <div>
                <label className="font-semibold">Unavailable / Holiday Dates (YYYY-MM-DD, comma sep)</label>
                <input
                  value={(editing.unavailableDates || []).join(', ')}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      unavailableDates: e.target.value.split(',').map((x) => x.trim()).filter(Boolean),
                    })
                  }
                  className="mt-1 w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>

              {/* Branches & Services */}
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold">Assigned Branches</div>
                {branches.map((br) => {
                  const checked = editing.branchIds.includes(br.id);
                  return (
                    <label key={br.id} className="flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setEditing({
                            ...editing,
                            branchIds: checked
                              ? editing.branchIds.filter((id) => id !== br.id)
                              : [...editing.branchIds, br.id],
                          })
                        }
                      />
                      <span>{br.nameEn}</span>
                    </label>
                  );
                })}
              </div>

              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <div className="font-bold">Assigned Services</div>
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {services.map((srv) => {
                    const checked = editing.assignedServiceIds.includes(srv.id);
                    return (
                      <label key={srv.id} className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setEditing({
                              ...editing,
                              assignedServiceIds: checked
                                ? editing.assignedServiceIds.filter((id) => id !== srv.id)
                                : [...editing.assignedServiceIds, srv.id],
                            })
                          }
                        />
                        <span>{srv.nameEn}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 7-Day Weekly Schedule */}
            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="font-bold text-[var(--admin-text)]">Weekly Working Hours, Breaks & Off Days</div>
              {editing.workingHours.map((sh, idx) => (
                <div key={sh.day} className="grid grid-cols-12 gap-1.5 items-center">
                  <span className="col-span-2 font-bold">{DAY_NAMES[sh.day]}</span>
                  <label className="col-span-2 flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(sh.off)}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          workingHours: editing.workingHours.map((x, i) =>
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
                        workingHours: editing.workingHours.map((x, i) =>
                          i === idx ? { ...x, open: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-2 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                  <input
                    type="time"
                    disabled={sh.off}
                    value={sh.close}
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        workingHours: editing.workingHours.map((x, i) =>
                          i === idx ? { ...x, close: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-2 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                  <input
                    type="time"
                    disabled={sh.off}
                    value={sh.breakStart || ''}
                    placeholder="Brk Start"
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        workingHours: editing.workingHours.map((x, i) =>
                          i === idx ? { ...x, breakStart: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-2 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                  />
                  <input
                    type="time"
                    disabled={sh.off}
                    value={sh.breakEnd || ''}
                    placeholder="Brk End"
                    onChange={(e) =>
                      setEditing({
                        ...editing,
                        workingHours: editing.workingHours.map((x, i) =>
                          i === idx ? { ...x, breakEnd: e.target.value } : x
                        ),
                      })
                    }
                    className="col-span-2 px-2 py-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)]"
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
                Save Specialist
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Staff Booking History Modal */}
      {historyStaff && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          onClick={() => setHistoryStaff(null)}
        >
          <div
            className="w-full max-w-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)]">
                {historyStaff.nameEn} — Booking History
              </h4>
              <button type="button" onClick={() => setHistoryStaff(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              {bookings
                .filter((b) => b.assignedStaffId === historyStaff.id)
                .map((b) => (
                  <div
                    key={b.id}
                    className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex justify-between"
                  >
                    <div>
                      <div className="font-bold">
                        {b.bookingNumber} · {b.customerName}
                      </div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">
                        {b.date} {b.startTime} · {(b.serviceSnapshots || []).map((s) => s.nameEn).join(', ')}
                      </div>
                    </div>
                    <div className="text-right font-mono">
                      <div className="font-bold">৳{b.totalAmount.toLocaleString()}</div>
                      <div className="text-[10px] text-[var(--admin-text-muted)]">{b.status}</div>
                    </div>
                  </div>
                ))}
              {bookings.filter((b) => b.assignedStaffId === historyStaff.id).length === 0 && (
                <div className="py-6 text-center text-[var(--admin-text-muted)]">No bookings assigned yet.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
