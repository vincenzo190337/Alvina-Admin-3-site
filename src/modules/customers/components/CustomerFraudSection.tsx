import React, { useMemo, useState } from 'react';
import {
  CrmCustomer,
  CustomerNoteRecord,
  CustomerRiskConfig,
  CustomerRiskLogEntry,
  Language,
} from '../../../types';
import { UnifiedCustomerRecord, normalizeBdPhone } from '../utils/crmUtils';
import { permissionService } from '../../../services/permissions/permissionsService';
import { LiveFraudCheckerWidget } from '../../../components/LiveFraudCheckerWidget';
import {
  ShieldAlert,
  SlidersHorizontal,
  Search,
  Ban,
  CheckCircle2,
  Eye,
  StickyNote,
  X,
  History,
} from 'lucide-react';

interface CustomerFraudSectionProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  customerNotes: CustomerNoteRecord[];
  customerRiskLogs: CustomerRiskLogEntry[];
  customerRiskConfig: CustomerRiskConfig;
  onSaveCustomers?: (next: CrmCustomer[]) => void;
  onSaveCustomerNotes?: (next: CustomerNoteRecord[]) => void;
  onSaveCustomerRiskLogs?: (next: CustomerRiskLogEntry[]) => void;
  onSaveCustomerRiskConfig?: (next: CustomerRiskConfig) => void;
  onOpen360: (phone: string) => void;
  onOpenPurchaseHistory: (phone: string) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  userRole: string;
  userName: string;
  staffGrantedPermissions?: string[];
  lang: Language;
}

const RISK_BADGE: Record<'Low' | 'Medium' | 'High' | 'Critical', string> = {
  Low: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Medium: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
  High: 'bg-orange-500/10 text-orange-700 dark:text-orange-300 border-orange-500/30',
  Critical: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
};

export const CustomerFraudSection: React.FC<CustomerFraudSectionProps> = ({
  unifiedCustomers,
  crmCustomers,
  customerNotes,
  customerRiskLogs,
  customerRiskConfig,
  onSaveCustomers,
  onSaveCustomerNotes,
  onSaveCustomerRiskLogs,
  onSaveCustomerRiskConfig,
  onOpen360,
  onOpenPurchaseHistory,
  onNotify,
  userRole,
  userName,
  staffGrantedPermissions,
  lang,
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(userRole, 'customer_fraud.manage', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'alerts' | 'queue' | 'rules'>('alerts');
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Low' | 'Medium' | 'High' | 'Critical' | 'Blocked'>('All');
  const [cfgDraft, setCfgDraft] = useState<CustomerRiskConfig>(customerRiskConfig);

  // Action Modals
  const [actionTarget, setActionTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [actionMode, setActionMode] = useState<'block' | 'review' | 'note' | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');

  const activeCustomers = useMemo(() => unifiedCustomers.filter((c) => !c.isArchived), [unifiedCustomers]);

  const alertCustomers = useMemo(
    () =>
      activeCustomers
        .filter(
          (c) =>
            c.risk.level === 'Critical' ||
            c.risk.level === 'High' ||
            c.isBlacklisted ||
            c.status === 'Blocked'
        )
        .sort((a, b) => b.risk.score - a.risk.score),
    [activeCustomers]
  );

  const kpis = useMemo(() => {
    return {
      low: activeCustomers.filter((c) => c.risk.level === 'Low' && !c.isBlacklisted).length,
      medium: activeCustomers.filter((c) => c.risk.level === 'Medium').length,
      high: activeCustomers.filter((c) => c.risk.level === 'High').length,
      critical: activeCustomers.filter((c) => c.risk.level === 'Critical').length,
      blocked: activeCustomers.filter((c) => c.isBlacklisted || c.status === 'Blocked').length,
    };
  }, [activeCustomers]);

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCustomers
      .filter((c) => {
        if (levelFilter === 'Blocked' && !c.isBlacklisted && c.status !== 'Blocked') return false;
        if (levelFilter !== 'All' && levelFilter !== 'Blocked' && c.risk.level !== levelFilter) return false;
        if (q) {
          const hit =
            c.name.toLowerCase().includes(q) ||
            c.phone.includes(q) ||
            c.customerCode.toLowerCase().includes(q) ||
            c.risk.drivers.some((d) => d.toLowerCase().includes(q));
          if (!hit) return false;
        }
        return true;
      })
      .sort((a, b) => b.risk.score - a.risk.score);
  }, [activeCustomers, levelFilter, search]);

  const ensureCrmRecord = (cust: UnifiedCustomerRecord): CrmCustomer => {
    const existing = crmCustomers.find((c) => normalizeBdPhone(c.phone) === cust.normalizedPhone);
    if (existing) return existing;
    return {
      id: cust.id,
      customerCode: cust.customerCode,
      name: cust.name,
      phone: cust.normalizedPhone,
      email: cust.email,
      address: cust.address,
      totalOrders: cust.alvinaTotalOrders,
      deliveredCount: cust.alvinaDeliveredOrders,
      cancelledCount: cust.alvinaCancelledOrders,
      returnedCount: cust.alvinaReturnedOrders,
      totalSpent: cust.alvinaTotalSpent,
      fraudRiskScore: 'Safe',
      tags: cust.tags,
      groupIds: cust.groupIds,
      status: cust.status,
      source: cust.source,
      isBlacklisted: cust.isBlacklisted,
      registeredAt: cust.registeredAt,
    };
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget || !actionMode) return;
    if ((actionMode === 'block' || actionMode === 'note') && !reasonDraft.trim()) {
      onNotify?.('error', 'Please enter a reason or risk note.');
      return;
    }

    const nowIso = new Date().toISOString();
    const base = ensureCrmRecord(actionTarget);

    if (actionMode === 'block' && onSaveCustomers) {
      const willBlock = !actionTarget.isBlacklisted;
      const updated: CrmCustomer = {
        ...base,
        isBlacklisted: willBlock,
        status: willBlock ? 'Blocked' : 'Active',
        statusOverridden: true,
        fraudRiskScore: willBlock ? 'High Risk / Fraud' : 'Safe',
        riskLevel: willBlock ? 'Critical' : 'Low',
        riskReviewedBy: userName,
        riskReviewedAt: nowIso,
        riskReviewNote: reasonDraft.trim(),
        updatedAt: nowIso,
      };
      const exists = crmCustomers.some((c) => c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone);
      onSaveCustomers(
        exists
          ? crmCustomers.map((c) => (c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone ? updated : c))
          : [updated, ...crmCustomers]
      );
      if (onSaveCustomerRiskLogs) {
        onSaveCustomerRiskLogs([
          {
            id: `rlog-${Date.now()}`,
            customerPhone: actionTarget.normalizedPhone,
            customerName: actionTarget.name,
            previousLevel: actionTarget.risk.level,
            newLevel: willBlock ? 'Critical' : 'Low',
            previousRisk: actionTarget.risk.level,
            newRisk: willBlock ? 'Critical' : 'Low',
            action: willBlock ? 'Blocked' : 'Unblocked',
            reason: reasonDraft.trim(),
            reviewedBy: userName,
            reviewedAt: nowIso,
            performedBy: userName,
            timestamp: nowIso,
          },
          ...customerRiskLogs,
        ]);
      }
      onNotify?.('warning', willBlock ? `${actionTarget.name} blocked.` : `${actionTarget.name} unblocked.`);
    } else if (actionMode === 'review' && onSaveCustomers) {
      const updated: CrmCustomer = {
        ...base,
        riskReviewedBy: userName,
        riskReviewedAt: nowIso,
        riskReviewNote: reasonDraft.trim() || 'Reviewed by fraud team',
        updatedAt: nowIso,
      };
      const exists = crmCustomers.some((c) => c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone);
      onSaveCustomers(
        exists
          ? crmCustomers.map((c) => (c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone ? updated : c))
          : [updated, ...crmCustomers]
      );
      if (onSaveCustomerRiskLogs) {
        onSaveCustomerRiskLogs([
          {
            id: `rlog-${Date.now()}`,
            customerPhone: actionTarget.normalizedPhone,
            customerName: actionTarget.name,
            previousLevel: actionTarget.risk.level,
            newLevel: actionTarget.risk.level,
            action: 'Reviewed',
            reason: reasonDraft.trim() || 'Marked reviewed',
            reviewedBy: userName,
            reviewedAt: nowIso,
          },
          ...customerRiskLogs,
        ]);
      }
      onNotify?.('success', `${actionTarget.name} marked as reviewed.`);
    } else if (actionMode === 'note') {
      if (onSaveCustomerNotes) {
        onSaveCustomerNotes([
          {
            id: `rnote-${Date.now()}`,
            customerName: actionTarget.name,
            phone: actionTarget.normalizedPhone,
            customerDetails: actionTarget.address,
            date: nowIso.slice(0, 10),
            note: `[Risk Note] ${reasonDraft.trim()}`,
            tags: ['Fraud Check', 'Internal Risk'],
            source: 'Admin',
            status: 'Open',
            createdBy: userName,
            createdAt: nowIso,
          },
          ...customerNotes,
        ]);
      }
      if (onSaveCustomerRiskLogs) {
        onSaveCustomerRiskLogs([
          {
            id: `rlog-${Date.now()}`,
            customerPhone: actionTarget.normalizedPhone,
            customerName: actionTarget.name,
            previousLevel: actionTarget.risk.level,
            newLevel: actionTarget.risk.level,
            action: 'Note Added',
            reason: reasonDraft.trim(),
            reviewedBy: userName,
            reviewedAt: nowIso,
          },
          ...customerRiskLogs,
        ]);
      }
      onNotify?.('success', 'Internal risk note saved.');
    }

    setActionTarget(null);
    setActionMode(null);
    setReasonDraft('');
  };

  return (
    <div className="space-y-4">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase tracking-wider">
            Customers &amp; CRM / Fraud Check
          </div>
          <h2 className="text-xl font-bold text-[var(--admin-text)] mt-0.5 flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'কাস্টমার ফ্রড ও ঝুঁকি বিশ্লেষণ' : 'Customer Fraud & Risk'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            {isBn
              ? 'কনফিগারযোগ্য রিস্ক থ্রেশহোল্ড, রিটার্ন ও ব্যর্থ ডেলিভারি স্কোরিং, এবং অডিটসহ ব্লক/রিভিউ ওয়ার্কফ্লো'
              : 'Explainable multi-factor risk assessment (never flags from a single cancellation) with threshold controls and audit trail'}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'alerts'
              ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
              : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{isBn ? `ফ্রড অ্যালার্ট (${alertCustomers.length})` : `Fraud Alerts (${alertCustomers.length})`}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'queue'
              ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
              : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
          }`}
        >
          <Search className="w-3.5 h-3.5" />
          <span>{isBn ? `রিভিউ কিউ (${activeCustomers.length})` : `Review Queue (${activeCustomers.length})`}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setCfgDraft(customerRiskConfig);
            setActiveTab('rules');
          }}
          className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
            activeTab === 'rules'
              ? 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
              : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] border border-transparent'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isBn ? 'ফ্রড রুলস' : 'Fraud Rules'}</span>
        </button>
      </div>

      {/* Tab 1: Fraud Alerts */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { key: 'Low' as const, label: 'Low Risk', val: kpis.low, tone: 'text-emerald-600' },
              { key: 'Medium' as const, label: 'Medium Risk', val: kpis.medium, tone: 'text-amber-600' },
              { key: 'High' as const, label: 'High Risk', val: kpis.high, tone: 'text-orange-600' },
              { key: 'Critical' as const, label: 'Critical Risk', val: kpis.critical, tone: 'text-rose-600' },
              { key: 'Blocked' as const, label: 'Blocked', val: kpis.blocked, tone: 'text-rose-700' },
            ].map((k) => (
              <button
                key={k.key}
                type="button"
                onClick={() => {
                  setLevelFilter(k.key);
                  setActiveTab('queue');
                }}
                className="p-3.5 rounded-2xl border bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#F9A8D4] text-left cursor-pointer transition-colors"
              >
                <div className="text-[11px] font-semibold text-[var(--admin-text-muted)] uppercase">{k.label}</div>
                <div className={`text-2xl font-bold font-mono tabular-nums mt-0.5 ${k.tone}`}>{k.val}</div>
              </button>
            ))}
          </div>

          {/* Live Courier Fraud Checker Tool */}
          <LiveFraudCheckerWidget crmCustomers={crmCustomers} lang={lang} />

          {/* Flagged High / Critical / Blocked Alert Cards */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
              <div className="font-bold text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-rose-500" />
                <span>High-Risk &amp; Flagged Customer Alerts ({alertCustomers.length})</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('queue')}
                className="text-[11px] font-bold text-[#831843] hover:underline cursor-pointer"
              >
                Open Full Review Queue →
              </button>
            </div>
            {alertCustomers.length === 0 ? (
              <div className="p-6 text-center text-[var(--admin-text-muted)]">
                No High Risk, Critical, or Blocked customer alerts right now.
              </div>
            ) : (
              <div className="divide-y divide-[var(--admin-border)]">
                {alertCustomers.slice(0, 20).map((c) => (
                  <div key={c.normalizedPhone} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FDF2F8]/30">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-[var(--admin-text)]">{c.name}</span>
                        <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                          {c.customerCode} · {c.phone}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${RISK_BADGE[c.risk.level]}`}>
                          {c.risk.level} ({c.risk.score})
                        </span>
                        {c.isBlacklisted && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold">
                            Blocked
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                        {c.risk.drivers.join(' · ')}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onOpen360(c.normalizedPhone)}
                        className="px-2.5 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[11px] font-bold cursor-pointer"
                      >
                        360°
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget(c);
                              setActionMode('review');
                              setReasonDraft('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] text-emerald-600 font-semibold cursor-pointer"
                          >
                            Review
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget(c);
                              setActionMode('block');
                              setReasonDraft('');
                            }}
                            className={`px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                              c.isBlacklisted ? 'border-emerald-500/40 text-emerald-600' : 'border-rose-500/40 text-rose-600'
                            }`}
                          >
                            {c.isBlacklisted ? 'Unblock' : 'Block'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Audit Log */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center gap-2 font-bold text-sm">
              <History className="w-4 h-4 text-[#EC4899]" />
              <span>Fraud &amp; Risk Audit Log ({customerRiskLogs.length})</span>
            </div>
            <div className="divide-y divide-[var(--admin-border)] max-h-64 overflow-y-auto">
              {customerRiskLogs.length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)]">No fraud review or block audit entries yet.</div>
              ) : (
                customerRiskLogs.slice(0, 40).map((rl) => (
                  <div key={rl.id} className="p-3 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-bold text-[var(--admin-text)]">{rl.customerName}</span>{' '}
                      <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">({rl.customerPhone})</span> ·{' '}
                      <span className="font-bold text-[#831843]">{rl.action}</span>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">{rl.reason}</div>
                    </div>
                    <div className="text-right text-[10px] font-mono text-[var(--admin-text-muted)] shrink-0">
                      <div>{rl.reviewedBy || rl.performedBy}</div>
                      <div>{(rl.reviewedAt || rl.timestamp || '').slice(0, 16).replace('T', ' ')}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Review Queue */}
      {activeTab === 'queue' && (
        <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="relative w-full sm:w-80">
              <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer, phone, or risk driver..."
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', 'Critical', 'High', 'Medium', 'Low', 'Blocked'] as const).map((lv) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setLevelFilter(lv)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    levelFilter === lv
                      ? 'bg-[#FDF2F8] border-[#F9A8D4] text-[#831843] font-bold'
                      : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {lv}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[10px] uppercase text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">Customer</th>
                  <th className="p-3 text-right">ALVINA Orders</th>
                  <th className="p-3 text-right">Delv. Rate</th>
                  <th className="p-3 text-right">Cancel/Ret</th>
                  <th className="p-3">Risk Level</th>
                  <th className="p-3">Explainable Drivers</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredQueue.slice(0, 80).map((c) => (
                  <tr key={c.normalizedPhone} className="hover:bg-[#FDF2F8]/40">
                    <td className="p-3">
                      <div className="font-bold text-[var(--admin-text)]">{c.name}</div>
                      <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">
                        {c.customerCode} · {c.phone}
                      </div>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">{c.alvinaTotalOrders}</td>
                    <td className="p-3 text-right font-mono tabular-nums font-bold">
                      <span className={c.risk.deliverySuccessRate >= 80 ? 'text-emerald-600' : 'text-rose-600'}>
                        {c.risk.deliverySuccessRate}%
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono tabular-nums">
                      {c.alvinaCancelledOrders + c.alvinaReturnedOrders}
                    </td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${RISK_BADGE[c.risk.level]}`}>
                        {c.risk.level} ({c.risk.score})
                      </span>
                    </td>
                    <td className="p-3 max-w-xs">
                      <div className="text-[11px] text-[var(--admin-text)]">{c.risk.drivers[0]}</div>
                      {c.risk.advanceFeeRecommended && (
                        <div className="text-[10px] font-semibold text-amber-700 mt-0.5">
                          Advance delivery fee recommended
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onOpen360(c.normalizedPhone)}
                          className="px-2 py-1 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] text-[10px] font-bold cursor-pointer"
                          title="Open Customer 360"
                        >
                          360°
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPurchaseHistory(c.normalizedPhone)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] cursor-pointer"
                          title="View Orders"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        {canManage && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setActionTarget(c);
                                setActionMode('review');
                                setReasonDraft('');
                              }}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-emerald-600 hover:bg-emerald-500/10 cursor-pointer"
                              title="Mark Reviewed"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionTarget(c);
                                setActionMode('note');
                                setReasonDraft('');
                              }}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#FDF2F8] cursor-pointer"
                              title="Add Internal Risk Note"
                            >
                              <StickyNote className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActionTarget(c);
                                setActionMode('block');
                                setReasonDraft('');
                              }}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                c.isBlacklisted
                                  ? 'border-emerald-500/40 text-emerald-600'
                                  : 'border-rose-500/40 text-rose-600'
                              }`}
                              title={c.isBlacklisted ? 'Unblock Customer' : 'Block Customer'}
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 3: Fraud Rules */}
      {activeTab === 'rules' && (
        canManage && onSaveCustomerRiskConfig ? (
          <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[#F9A8D4] space-y-4 text-xs">
            <div>
              <div className="font-bold text-sm text-[#831843]">Configurable Fraud &amp; Risk Thresholds</div>
              <p className="text-[var(--admin-text-muted)] mt-0.5">
                Adjust automated risk scoring thresholds and courier safety safeguards.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Min Orders Before Flag</label>
                <input
                  type="number"
                  min={2}
                  value={cfgDraft.minOrdersForAutoFlag ?? 3}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, minOrdersForAutoFlag: Number(e.target.value) || 3 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Medium Risk Cancel/Return %</label>
                <input
                  type="number"
                  min={10}
                  max={95}
                  value={cfgDraft.mediumRiskReturnRatePercent ?? cfgDraft.mediumRiskFailedDeliveryRate ?? 30}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, mediumRiskReturnRatePercent: Number(e.target.value) || 30 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">High Risk Cancel/Return %</label>
                <input
                  type="number"
                  min={20}
                  max={95}
                  value={cfgDraft.highRiskReturnRatePercent ?? cfgDraft.highRiskFailedDeliveryRate ?? 50}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, highRiskReturnRatePercent: Number(e.target.value) || 50 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Critical Risk Cancel/Return %</label>
                <input
                  type="number"
                  min={40}
                  max={100}
                  value={cfgDraft.criticalRiskReturnRatePercent ?? 75}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, criticalRiskReturnRatePercent: Number(e.target.value) || 75 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Failed Delivery Alert Count</label>
                <input
                  type="number"
                  min={1}
                  value={cfgDraft.flagMultipleFailedDeliveriesCount ?? 2}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, flagMultipleFailedDeliveriesCount: Number(e.target.value) || 2 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">Shared Phone Name Conflict</label>
                <input
                  type="number"
                  min={2}
                  value={cfgDraft.flagDuplicatePhoneDiffNamesCount ?? 3}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, flagDuplicatePhoneDiffNamesCount: Number(e.target.value) || 3 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)]">High COD Cancel Threshold</label>
                <input
                  type="number"
                  min={1}
                  value={cfgDraft.flagHighCodCancellationThreshold ?? 2}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, flagHighCodCancellationThreshold: Number(e.target.value) || 2 })}
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <label className="flex items-center gap-2 pt-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(cfgDraft.autoAdvanceFeeOnHighRisk ?? true)}
                  onChange={(e) => setCfgDraft({ ...cfgDraft, autoAdvanceFeeOnHighRisk: e.target.checked })}
                  className="accent-[#EC4899]"
                />
                <span>Recommend Advance Fee on High/Critical</span>
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setCfgDraft(customerRiskConfig)}
                className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => {
                  onSaveCustomerRiskConfig(cfgDraft);
                  onNotify?.('success', 'Fraud & risk thresholds updated.');
                }}
                className="px-4 py-1.5 rounded-lg bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843] font-bold cursor-pointer"
              >
                Save Thresholds
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-[var(--admin-surface)] p-6 rounded-2xl border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
            You do not have permission to edit fraud rules.
          </div>
        )
      )}

      {/* Action Modal */}
      {actionTarget && actionMode && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4"
          onClick={() => {
            setActionTarget(null);
            setActionMode(null);
          }}
        >
          <form
            onSubmit={handleConfirmAction}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm">
                {actionMode === 'block'
                  ? actionTarget.isBlacklisted
                    ? `Unblock ${actionTarget.name}`
                    : `Block ${actionTarget.name}`
                  : actionMode === 'review'
                  ? `Mark Reviewed — ${actionTarget.name}`
                  : `Add Internal Risk Note — ${actionTarget.name}`}
              </h3>
              <button type="button" onClick={() => setActionMode(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <textarea
              rows={3}
              required={actionMode !== 'review'}
              value={reasonDraft}
              onChange={(e) => setReasonDraft(e.target.value)}
              placeholder={
                actionMode === 'block'
                  ? 'Enter mandatory audit reason for blocking/unblocking...'
                  : 'Enter review note or observation...'
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActionMode(null)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">Cancel</button>
              <button
                type="submit"
                className={`px-4 py-1.5 rounded-lg font-bold cursor-pointer ${
                  actionMode === 'block' && !actionTarget.isBlacklisted
                    ? 'bg-rose-600 text-white'
                    : 'bg-[#FDF2F8] border border-[#F9A8D4] text-[#831843]'
                }`}
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
