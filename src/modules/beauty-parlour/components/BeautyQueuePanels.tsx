import React, { useEffect, useState } from 'react';
import { BeautyService, BeautySpecialist } from '../../../types';
import { beautyOpsApi } from '../../../services/beauty/beautyOpsApi';
import { Clock, ListPlus, Plus, Users } from 'lucide-react';

interface BeautyQueuePanelsProps {
  mode: 'walkin' | 'waitlist';
  services: BeautyService[];
  specialists: BeautySpecialist[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

export const BeautyQueuePanels: React.FC<BeautyQueuePanelsProps> = ({
  mode,
  services,
  specialists,
  onNotify,
}) => {
  const [walkins, setWalkins] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [serviceId, setServiceId] = useState(services[0]?.id || '');
  const [artistId, setArtistId] = useState(specialists[0]?.id || '');
  const [preferredDate, setPreferredDate] = useState(new Date().toISOString().slice(0, 10));

  useEffect(() => {
    beautyOpsApi.getOps().then((res) => {
      if (res.ok && res.data) {
        setWalkins(res.data.walkinQueues || []);
        setWaitlist(res.data.waitingLists || []);
      }
    });
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    const srv = services.find((s) => s.id === serviceId);
    const art = specialists.find((a) => a.id === artistId);
    if (mode === 'walkin') {
      const res = await beautyOpsApi.mutateOps('walkin', {
        queueNumber: `W-${String(walkins.length + 1).padStart(3, '0')}`,
        customerName,
        customerPhone,
        serviceId,
        serviceName: srv?.nameEn || 'Walk-in Service',
        artistId,
        artistName: art?.nameEn || 'Any Artist',
        status: 'Waiting',
      });
      if (res.ok && res.data) {
        setWalkins(res.data.items || []);
        setCustomerName('');
        setCustomerPhone('');
        onNotify?.('success', 'Walk-in client added to queue.');
      }
    } else {
      const res = await beautyOpsApi.mutateOps('waitlist', {
        customerName,
        customerPhone,
        serviceId,
        serviceName: srv?.nameEn || 'Requested Service',
        artistId,
        artistName: art?.nameEn || 'Preferred Artist',
        preferredDate,
        status: 'Waiting',
      });
      if (res.ok && res.data) {
        setWaitlist(res.data.items || []);
        setCustomerName('');
        setCustomerPhone('');
        onNotify?.('success', 'Client added to waiting list.');
      }
    }
  };

  const rows = mode === 'walkin' ? walkins : waitlist;
  const entity = mode === 'walkin' ? 'walkin' : 'waitlist';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <form onSubmit={handleAdd} className="rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-3">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          {mode === 'walkin' ? <Users className="w-4 h-4" /> : <ListPlus className="w-4 h-4" />}
          <span>{mode === 'walkin' ? 'Add Walk-in Client' : 'Add to Waiting List'}</span>
        </h3>
        <input
          required
          placeholder="Client Name *"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
        />
        <input
          placeholder="Mobile Number"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
        />
        <select
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>{s.nameEn}</option>
          ))}
        </select>
        <select
          value={artistId}
          onChange={(e) => setArtistId(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
        >
          <option value="">Any Available Artist</option>
          {specialists.map((a) => (
            <option key={a.id} value={a.id}>{a.nameEn}</option>
          ))}
        </select>
        {mode === 'waitlist' && (
          <input
            type="date"
            value={preferredDate}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)]"
          />
        )}
        <button type="submit" className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--admin-accent)] text-white cursor-pointer">
          <Plus className="w-3.5 h-3.5 inline mr-1" /> {mode === 'walkin' ? 'Issue Token' : 'Save Request'}
        </button>
      </form>

      <div className="lg:col-span-2 rounded-2xl border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 space-y-2.5">
        <h3 className="text-sm font-bold flex items-center gap-1.5">
          <Clock className="w-4 h-4" />
          <span>{mode === 'walkin' ? `Live Walk-in Queue (${rows.length})` : `Waiting List (${rows.length})`}</span>
        </h3>
        {rows.length === 0 ? (
          <p className="text-xs text-[var(--admin-text-muted)]">Queue is currently clear.</p>
        ) : (
          rows.map((r) => (
            <div key={r.id} className="p-3 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs flex justify-between items-center gap-3">
              <div>
                <div className="font-bold">
                  {r.queueNumber ? `${r.queueNumber} · ` : ''}
                  {r.customerName} ({r.customerPhone || 'N/A'})
                </div>
                <div className="text-[var(--admin-text-muted)]">
                  {r.serviceName} · {r.artistName} {r.preferredDate ? `· ${r.preferredDate}` : ''}
                </div>
              </div>
              <div className="flex gap-1.5">
                {['Waiting', 'In Service', 'Completed'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={async () => {
                      const res = await beautyOpsApi.mutateOps(entity, { ...r, status: st }, 'save');
                      if (res.ok && res.data) {
                        if (mode === 'walkin') setWalkins(res.data.items || []);
                        else setWaitlist(res.data.items || []);
                      }
                    }}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      r.status === st
                        ? 'bg-[var(--admin-accent)] text-white'
                        : 'border border-[var(--admin-border)] bg-[var(--admin-surface)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
