import React, { useMemo, useState } from 'react';
import {
  FlashSale,
  Language,
  MarketingAutomation,
  MarketingCalendarReminder,
  MarketingCampaign,
  MarketingEmailCampaign,
  PromoCode,
  StaffMember,
  WebsiteOfferCampaign,
} from '../../../../types';
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  X,
} from 'lucide-react';

interface UnifiedCalendarItem {
  id: string;
  sourceType: 'campaign' | 'flash_sale' | 'promo_expiry' | 'email' | 'automation' | 'offer_campaign' | 'reminder';
  sourceId: string | number;
  title: string;
  date: string;
  endDate?: string;
  badgeColor: string;
  channel?: string;
  assignedStaff?: string;
  status: string;
}

interface MarketingCalendarViewProps {
  campaigns: MarketingCampaign[];
  onSaveCampaign: (cmp: MarketingCampaign) => void;
  offerCampaigns: WebsiteOfferCampaign[];
  flashSales: FlashSale[];
  coupons: PromoCode[];
  emailCampaigns: MarketingEmailCampaign[];
  automations: MarketingAutomation[];
  calendarReminders: MarketingCalendarReminder[];
  onSaveCalendarReminders: (next: MarketingCalendarReminder[]) => void;
  staff: StaffMember[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingCalendarView: React.FC<MarketingCalendarViewProps> = ({
  campaigns,
  onSaveCampaign,
  offerCampaigns,
  flashSales,
  coupons,
  emailCampaigns,
  automations,
  calendarReminders,
  onSaveCalendarReminders,
  staff,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [viewMode, setViewMode] = useState<'Monthly' | 'Weekly' | 'Daily' | 'List'>('Monthly');
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [editingReminder, setEditingReminder] = useState<MarketingCalendarReminder | null>(null);

  // Build unified calendar events strictly from real domain records
  const events = useMemo<UnifiedCalendarItem[]>(() => {
    const list: UnifiedCalendarItem[] = [];
    campaigns
      .filter((c) => !c.archived)
      .forEach((c) => {
        const d = (c.startDate || c.scheduledTime || '').slice(0, 10);
        if (!d) return;
        list.push({
          id: `cmp-${c.id}`,
          sourceType: 'campaign',
          sourceId: c.id,
          title: c.name,
          date: d,
          endDate: c.endDate,
          badgeColor: 'bg-pink-500/15 text-[#EC4899] border-pink-500/30',
          channel: c.channel,
          assignedStaff: c.assignedStaff,
          status: c.status,
        });
      });

    offerCampaigns.forEach((o) => {
      if (!o.startDate) return;
      list.push({
        id: `off-${o.id}`,
        sourceType: 'offer_campaign',
        sourceId: o.id,
        title: `Offer: ${o.name}`,
        date: o.startDate.slice(0, 10),
        endDate: o.endDate?.slice(0, 10),
        badgeColor: 'bg-amber-500/15 text-amber-500 border-amber-500/30',
        status: o.status,
      });
    });

    flashSales.forEach((f) => {
      const d = (f.startTime || '').slice(0, 10);
      if (!d) return;
      list.push({
        id: `fs-${f.id}`,
        sourceType: 'flash_sale',
        sourceId: f.id,
        title: `Flash Sale: ${f.title} (${f.discountPercent}%)`,
        date: d,
        endDate: f.endTime?.slice(0, 10),
        badgeColor: 'bg-rose-500/15 text-rose-500 border-rose-500/30',
        status: f.status,
      });
    });

    coupons.forEach((cp) => {
      if (!cp.expiryDate) return;
      list.push({
        id: `cp-${cp.id}`,
        sourceType: 'promo_expiry',
        sourceId: cp.id,
        title: `Promo Expiry: ${cp.code}`,
        date: cp.expiryDate.slice(0, 10),
        badgeColor: 'bg-sky-500/15 text-sky-500 border-sky-500/30',
        status: cp.status,
      });
    });

    emailCampaigns.forEach((em) => {
      const d = (em.scheduledAt || em.sentAt || em.createdAt || '').slice(0, 10);
      if (!d) return;
      list.push({
        id: `em-${em.id}`,
        sourceType: 'email',
        sourceId: em.id,
        title: `Email: ${em.name}`,
        date: d,
        badgeColor: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30',
        channel: 'Email',
        status: em.status,
      });
    });

    automations
      .filter((a) => a.status === 'Active')
      .forEach((a) => {
        list.push({
          id: `aut-${a.id}`,
          sourceType: 'automation',
          sourceId: a.id,
          title: `Auto: ${a.name}`,
          date: a.updatedAt.slice(0, 10),
          badgeColor: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30',
          channel: a.channel,
          status: a.status,
        });
      });

    calendarReminders.forEach((rem) => {
      list.push({
        id: `rem-${rem.id}`,
        sourceType: 'reminder',
        sourceId: rem.id,
        title: rem.title,
        date: rem.startDate.slice(0, 10),
        endDate: rem.endDate.slice(0, 10),
        badgeColor: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
        channel: rem.channel,
        assignedStaff: rem.assignedStaff,
        status: rem.status,
      });
    });

    return list.sort((a, b) => a.date.localeCompare(b.date));
  }, [campaigns, offerCampaigns, flashSales, coupons, emailCampaigns, automations, calendarReminders]);

  // Conflict detection: flag dates with >= 2 overlapping promotional campaigns/flash sales
  const conflictDates = useMemo(() => {
    const counts = new Map<string, number>();
    events
      .filter((e) => e.sourceType === 'campaign' || e.sourceType === 'flash_sale' || e.sourceType === 'offer_campaign')
      .forEach((e) => {
        counts.set(e.date, (counts.get(e.date) || 0) + 1);
      });
    const set = new Set<string>();
    counts.forEach((cnt, date) => {
      if (cnt >= 2) set.add(date);
    });
    return set;
  }, [events]);

  const monthDays = useMemo(() => {
    const dt = new Date(`${anchorDate}T00:00:00`);
    const year = dt.getFullYear();
    const month = dt.getMonth();
    const first = new Date(year, month, 1);
    const startWeekday = first.getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();
    const cells: { dateStr: string; day: number; inMonth: boolean }[] = [];
    for (let i = 0; i < startWeekday; i++) {
      const prevDt = new Date(year, month, i - startWeekday + 1);
      cells.push({ dateStr: prevDt.toISOString().slice(0, 10), day: prevDt.getDate(), inMonth: false });
    }
    for (let d = 1; d <= totalDays; d++) {
      const currDt = new Date(year, month, d);
      cells.push({ dateStr: currDt.toISOString().slice(0, 10), day: d, inMonth: true });
    }
    return cells;
  }, [anchorDate]);

  const weekDays = useMemo(() => {
    const dt = new Date(`${anchorDate}T00:00:00`);
    const dayOfWeek = dt.getDay();
    const start = new Date(dt.getTime() - dayOfWeek * 86400000);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime() + i * 86400000);
      return d.toISOString().slice(0, 10);
    });
  }, [anchorDate]);

  const shiftPeriod = (dir: -1 | 1) => {
    const dt = new Date(`${anchorDate}T00:00:00`);
    if (viewMode === 'Monthly') dt.setMonth(dt.getMonth() + dir);
    else if (viewMode === 'Weekly') dt.setDate(dt.getDate() + dir * 7);
    else dt.setDate(dt.getDate() + dir);
    setAnchorDate(dt.toISOString().slice(0, 10));
  };

  const handleDropToDate = (e: React.DragEvent, targetDate: string) => {
    e.preventDefault();
    const payload = e.dataTransfer.getData('text/plain');
    if (!payload) return;
    const [sourceType, rawId] = payload.split(':');
    if (sourceType === 'campaign') {
      const cmp = campaigns.find((c) => String(c.id) === rawId);
      if (cmp) {
        onSaveCampaign({ ...cmp, startDate: targetDate, scheduledTime: targetDate });
        onNotify?.('success', `Rescheduled "${cmp.name}" to ${targetDate}.`);
      }
    } else if (sourceType === 'reminder') {
      const rem = calendarReminders.find((r) => r.id === rawId);
      if (rem) {
        onSaveCalendarReminders(
          calendarReminders.map((r) => (r.id === rem.id ? { ...r, startDate: targetDate, endDate: targetDate } : r))
        );
        onNotify?.('success', `Rescheduled "${rem.title}" to ${targetDate}.`);
      }
    }
  };

  const handleSaveReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReminder || !editingReminder.title.trim()) return;
    const exists = calendarReminders.some((r) => r.id === editingReminder.id);
    const next = exists
      ? calendarReminders.map((r) => (r.id === editingReminder.id ? editingReminder : r))
      : [editingReminder, ...calendarReminders];
    onSaveCalendarReminders(next);
    setEditingReminder(null);
    onNotify?.('success', `Calendar entry "${editingReminder.title}" saved.`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'মার্কেটিং ক্যালেন্ডার ও প্ল্যানার' : 'Marketing Calendar'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Drag & drop campaigns or reminders to reschedule dates across Campaigns, Offers, Flash Sales, Promo Expiries & Emails.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex bg-[var(--admin-surface)] p-1 rounded-xl border border-[var(--admin-border)]">
            {(['Monthly', 'Weekly', 'Daily', 'List'] as const).map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => setViewMode(vm)}
                className={`px-3 py-1 rounded-lg font-semibold cursor-pointer ${
                  viewMode === vm ? 'bg-[#0F2342] text-white keep-white' : 'text-[var(--admin-text-muted)]'
                }`}
              >
                {vm}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              setEditingReminder({
                id: `cal-${Date.now()}`,
                title: '',
                category: 'Campaign',
                startDate: anchorDate,
                endDate: anchorDate,
                assignedStaff: staff[0]?.name || '',
                channel: 'Multi-Channel',
                reminderMinutesBefore: 60,
                status: 'Planned',
              })
            }
            className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>Add Event / Task</span>
          </button>
        </div>
      </div>

      {/* Navigation + Conflict Alert */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => shiftPeriod(-1)} className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-4 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono font-bold text-[var(--admin-text)]">
            {anchorDate.slice(0, 7)}
          </span>
          <button type="button" onClick={() => shiftPeriod(1)} className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {conflictDates.size > 0 && (
          <div className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-500 font-semibold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>{conflictDates.size} date(s) have overlapping promotional campaigns</span>
          </div>
        )}
      </div>

      {/* Monthly Grid */}
      {viewMode === 'Monthly' && (
        <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="grid grid-cols-7 bg-[var(--admin-surface)] border-b border-[var(--admin-border)] text-center font-bold text-[var(--admin-text-muted)] py-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-[var(--admin-border)]">
            {monthDays.map((cell) => {
              const dayEvents = events.filter((e) => e.date === cell.dateStr);
              const hasConflict = conflictDates.has(cell.dateStr);
              return (
                <div
                  key={cell.dateStr}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => handleDropToDate(e, cell.dateStr)}
                  className={`min-h-[104px] p-2 space-y-1 ${cell.inMonth ? '' : 'opacity-40'} ${
                    cell.dateStr === anchorDate ? 'bg-pink-500/5' : ''
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="font-bold text-[var(--admin-text)]">{cell.day}</span>
                    {hasConflict && (
                      <span title="Overlapping campaigns">
                        <AlertTriangle className="w-3 h-3 text-amber-500" />
                      </span>
                    )}
                  </div>
                  {dayEvents.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      draggable={ev.sourceType === 'campaign' || ev.sourceType === 'reminder'}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', `${ev.sourceType}:${ev.sourceId}`)}
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold truncate cursor-grab ${ev.badgeColor}`}
                      title={`${ev.title} (${ev.status})`}
                    >
                      {ev.title}
                    </div>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="text-[10px] text-[var(--admin-text-muted)] font-mono">+{dayEvents.length - 3} more</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Weekly View */}
      {viewMode === 'Weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3 text-xs">
          {weekDays.map((dayStr) => {
            const dayEvents = events.filter((e) => e.date === dayStr);
            return (
              <div
                key={dayStr}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => handleDropToDate(e, dayStr)}
                className="p-3 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 min-h-[160px]"
              >
                <div className="font-mono font-bold text-[var(--admin-text)] pb-1 border-b border-[var(--admin-border)]">
                  {dayStr}
                </div>
                {dayEvents.length === 0 ? (
                  <div className="text-[11px] text-[var(--admin-text-muted)]">No events</div>
                ) : (
                  dayEvents.map((ev) => (
                    <div
                      key={ev.id}
                      draggable={ev.sourceType === 'campaign' || ev.sourceType === 'reminder'}
                      onDragStart={(e) => e.dataTransfer.setData('text/plain', `${ev.sourceType}:${ev.sourceId}`)}
                      className={`p-2 rounded-xl border text-[11px] font-semibold ${ev.badgeColor}`}
                    >
                      {ev.title}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Daily View */}
      {viewMode === 'Daily' && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Schedule for {anchorDate}</h3>
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          {events.filter((e) => e.date === anchorDate).length === 0 ? (
            <p className="text-[var(--admin-text-muted)] py-6 text-center">No scheduled marketing items on {anchorDate}.</p>
          ) : (
            <div className="space-y-2">
              {events
                .filter((e) => e.date === anchorDate)
                .map((ev) => (
                  <div key={ev.id} className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex items-center justify-between">
                    <div>
                      <div className="font-bold text-[var(--admin-text)]">{ev.title}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        {ev.sourceType} · {ev.channel || 'Store'} {ev.assignedStaff ? `· Staff: ${ev.assignedStaff}` : ''}
                      </div>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${ev.badgeColor}`}>{ev.status}</span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* List View */}
      {viewMode === 'List' && (
        <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Event / Campaign</th>
                <th className="p-3">Type</th>
                <th className="p-3">Staff</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-[var(--admin-text-muted)]">No scheduled marketing events yet.</td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[var(--admin-soft-bg)]">
                    <td className="p-3 font-mono text-[var(--admin-text)]">{ev.date}</td>
                    <td className="p-3 font-semibold text-[var(--admin-text)]">{ev.title}</td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{ev.sourceType}</td>
                    <td className="p-3 text-[var(--admin-text-muted)]">{ev.assignedStaff || '—'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${ev.badgeColor}`}>{ev.status}</span>
                    </td>
                    <td className="p-3 text-right">
                      {ev.sourceType === 'reminder' && (
                        <button
                          type="button"
                          onClick={() => onSaveCalendarReminders(calendarReminders.filter((r) => r.id !== ev.sourceId))}
                          className="text-rose-500 cursor-pointer p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Event / Task Reminder Modal */}
      {editingReminder && (
        <div onClick={() => setEditingReminder(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveReminder}
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="font-bold text-base text-[var(--admin-text)]">Add Marketing Calendar Event</h3>
              <button type="button" onClick={() => setEditingReminder(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">Title *</label>
              <input
                required
                value={editingReminder.title}
                onChange={(e) => setEditingReminder({ ...editingReminder, title: e.target.value })}
                placeholder="e.g. Eid Reel Shoot & Launch Prep"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Category</label>
                <select
                  value={editingReminder.category}
                  onChange={(e) => setEditingReminder({ ...editingReminder, category: e.target.value as MarketingCalendarReminder['category'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Campaign">Campaign</option>
                  <option value="Holiday / Eid">Holiday / Eid</option>
                  <option value="Email">Email</option>
                  <option value="Promo Expiry">Promo Expiry</option>
                  <option value="Team Task">Team Task</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Assign Staff</label>
                <select
                  value={editingReminder.assignedStaff || ''}
                  onChange={(e) => setEditingReminder({ ...editingReminder, assignedStaff: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="">Unassigned</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Start Date</label>
                <input
                  type="date"
                  value={editingReminder.startDate}
                  onChange={(e) => setEditingReminder({ ...editingReminder, startDate: e.target.value, endDate: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Reminder Lead Time</label>
                <select
                  value={editingReminder.reminderMinutesBefore ?? 60}
                  onChange={(e) => setEditingReminder({ ...editingReminder, reminderMinutesBefore: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value={30}>30 minutes before</option>
                  <option value={60}>1 hour before</option>
                  <option value={1440}>1 day before</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button type="button" onClick={() => setEditingReminder(null)} className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
                Save Event
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
