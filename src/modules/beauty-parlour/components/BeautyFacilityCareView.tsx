import React, { useEffect, useState } from 'react';
import { beautyOpsApi } from '../../../services/beauty/beautyOpsApi';
import {
  AlertTriangle,
  ClipboardCheck,
  Plus,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';

interface BeautyFacilityCareViewProps {
  lang: 'en' | 'bn';
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type FacilityTab = 'tasks' | 'sterilization' | 'equipment' | 'maintenance' | 'incidents' | 'audits';

export const BeautyFacilityCareView: React.FC<BeautyFacilityCareViewProps> = ({ lang, onNotify }) => {
  const isBn = lang === 'bn';
  const [tab, setTab] = useState<FacilityTab>('tasks');

  const [equipment, setEquipment] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [sterilizations, setSterilizations] = useState<any[]>([]);
  const [maintenance, setMaintenance] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [inspections, setInspections] = useState<any[]>([]);

  const [taskTitle, setTaskTitle] = useState('');
  const [taskZone, setTaskZone] = useState('Facial Room');
  const [sterilItem, setSterilItem] = useState('');
  const [sterilMethod, setSterilMethod] = useState('UV Sterilizer');
  const [equipName, setEquipName] = useState('');
  const [equipStatus, setEquipStatus] = useState('Active');
  const [maintItem, setMaintItem] = useState('');
  const [incidentTitle, setIncidentTitle] = useState('');
  const [auditScore, setAuditScore] = useState(95);
  const [auditNote, setAuditNote] = useState('');

  const loadData = async () => {
    const res = await beautyOpsApi.getFacilityCare();
    if (res.ok && res.data) {
      setEquipment(res.data.equipment || []);
      setTasks(res.data.cleaningTasks || []);
      setSterilizations(res.data.sterilizationRecords || []);
      setMaintenance(res.data.maintenanceRecords || []);
      setIncidents(res.data.safetyIncidents || []);
      setInspections(res.data.inspections || []);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveEntity = async (
    entity: 'task' | 'sterilization' | 'equipment' | 'maintenance' | 'incident' | 'inspection',
    record: Record<string, any>,
    setter: (items: any[]) => void
  ) => {
    const res = await beautyOpsApi.mutateFacilityCare(entity, record, 'save');
    if (res.ok && res.data) {
      setter(Array.isArray(res.data.items) ? res.data.items : []);
      onNotify?.('success', 'Facility care record saved.');
    } else {
      onNotify?.('error', res.error || 'Failed to save facility record.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[var(--admin-accent)]" />
            <span>{isBn ? 'ফ্যাসিলিটি কেয়ার ও হাইজিন' : 'Facility Care & Hygiene'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            Cleaning schedules, sterilization cycles, equipment register, maintenance, safety incidents &amp; hygiene audits.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] p-1 rounded-xl">
          {[
            { id: 'tasks' as const, label: `Cleaning (${tasks.length})` },
            { id: 'sterilization' as const, label: `Sterilization (${sterilizations.length})` },
            { id: 'equipment' as const, label: `Equipment (${equipment.length})` },
            { id: 'maintenance' as const, label: `Maintenance (${maintenance.length})` },
            { id: 'incidents' as const, label: `Safety (${incidents.length})` },
            { id: 'audits' as const, label: `Audits (${inspections.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === item.id
                  ? 'bg-[var(--admin-accent)] text-white'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!taskTitle.trim()) return;
              saveEntity('task', { title: taskTitle, zone: taskZone, status: 'Pending', dueDate: new Date().toISOString().slice(0, 10) }, (items) => {
                setTasks(items);
                setTaskTitle('');
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> New Cleaning Task</h3>
            <input
              required
              placeholder="Cleaning Task Title *"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <input
              placeholder="Zone / Room"
              value={taskZone}
              onChange={(e) => setTaskZone(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              <Plus className="w-3.5 h-3.5 inline mr-1" /> Add Task
            </button>
          </form>

          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            <h3 className="text-sm font-bold">Cleaning Checklist</h3>
            {tasks.length === 0 ? (
              <p className="text-xs text-[var(--admin-text-muted)]">No cleaning tasks logged yet.</p>
            ) : (
              tasks.map((t) => (
                <div key={t.id} className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs flex justify-between items-center">
                  <div>
                    <div className="font-bold">{t.title}</div>
                    <div className="text-[var(--admin-text-muted)]">{t.zone} · {t.dueDate}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      saveEntity('task', { ...t, status: t.status === 'Completed' ? 'Pending' : 'Completed' }, setTasks)
                    }
                    className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] font-semibold cursor-pointer"
                  >
                    {t.status}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'sterilization' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!sterilItem.trim()) return;
              saveEntity(
                'sterilization',
                { toolSet: sterilItem, method: sterilMethod, date: new Date().toISOString().slice(0, 10), verified: true },
                (items) => {
                  setSterilizations(items);
                  setSterilItem('');
                }
              );
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold">Log Sterilization Cycle</h3>
            <input
              required
              placeholder="Tool Set / Tray Name *"
              value={sterilItem}
              onChange={(e) => setSterilItem(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <select
              value={sterilMethod}
              onChange={(e) => setSterilMethod(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              <option value="UV Sterilizer">UV Sterilizer</option>
              <option value="Autoclave">Autoclave</option>
              <option value="Barbicide Disinfection">Barbicide Disinfection</option>
            </select>
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Save Sterilization Log
            </button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            {sterilizations.map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex justify-between">
                <span className="font-bold">{s.toolSet} ({s.method})</span>
                <span className="text-emerald-600 font-semibold">{s.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'equipment' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!equipName.trim()) return;
              saveEntity('equipment', { name: equipName, status: equipStatus }, (items) => {
                setEquipment(items);
                setEquipName('');
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold flex items-center gap-1.5"><Wrench className="w-4 h-4" /> Register Equipment</h3>
            <input
              required
              placeholder="Equipment Name *"
              value={equipName}
              onChange={(e) => setEquipName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <select
              value={equipStatus}
              onChange={(e) => setEquipStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            >
              <option value="Active">Active</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Out of Service">Out of Service</option>
            </select>
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Add Equipment
            </button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            {equipment.map((eq) => (
              <div key={eq.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex justify-between items-center">
                <span className="font-bold">{eq.name}</span>
                <button
                  type="button"
                  onClick={() =>
                    saveEntity('equipment', { ...eq, status: eq.status === 'Active' ? 'Maintenance' : 'Active' }, setEquipment)
                  }
                  className="px-2.5 py-1 rounded border border-[var(--admin-border)] bg-[var(--admin-surface)] font-semibold cursor-pointer"
                >
                  {eq.status}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!maintItem.trim()) return;
              saveEntity('maintenance', { description: maintItem, date: new Date().toISOString().slice(0, 10), status: 'Scheduled' }, (items) => {
                setMaintenance(items);
                setMaintItem('');
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold">Log Maintenance</h3>
            <input
              required
              placeholder="Equipment / Room Repair *"
              value={maintItem}
              onChange={(e) => setMaintItem(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Save Maintenance
            </button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            {maintenance.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex justify-between">
                <span className="font-bold">{m.description}</span>
                <span>{m.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'incidents' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!incidentTitle.trim()) return;
              saveEntity('incident', { title: incidentTitle, date: new Date().toISOString().slice(0, 10), status: 'Open' }, (items) => {
                setIncidents(items);
                setIncidentTitle('');
              });
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold flex items-center gap-1.5"><AlertTriangle className="w-4 h-4 text-amber-500" /> Safety Incident</h3>
            <input
              required
              placeholder="Incident Summary *"
              value={incidentTitle}
              onChange={(e) => setIncidentTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Log Safety Incident
            </button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            {incidents.map((inc) => (
              <div key={inc.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex justify-between">
                <span className="font-bold">{inc.title}</span>
                <span>{inc.status} · {inc.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'audits' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveEntity(
                'inspection',
                { score: auditScore, notes: auditNote, date: new Date().toISOString().slice(0, 10) },
                (items) => {
                  setInspections(items);
                  setAuditNote('');
                }
              );
            }}
            className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3"
          >
            <h3 className="text-sm font-bold flex items-center gap-1.5"><ClipboardCheck className="w-4 h-4" /> Hygiene Inspection</h3>
            <input
              type="number"
              min={0}
              max={100}
              value={auditScore}
              onChange={(e) => setAuditScore(Number(e.target.value || 0))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <textarea
              rows={3}
              placeholder="Inspector Notes"
              value={auditNote}
              onChange={(e) => setAuditNote(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
            />
            <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
              Save Hygiene Audit
            </button>
          </form>
          <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2">
            {inspections.map((ins) => (
              <div key={ins.id} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs flex justify-between">
                <span>Score: <strong>{ins.score}/100</strong> — {ins.notes || 'Passed'}</span>
                <span>{ins.date}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
