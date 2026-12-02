import React, { useMemo, useState } from 'react';
import {
  CrmCustomer,
  CustomerNoteRecord,
  CustomerRiskConfig,
  CustomerRiskLogEntry,
  CustomerRiskRule,
  Language,
  StaffMember,
} from '../../../types';
import {
  CrmDatePreset,
  UnifiedCustomerRecord,
  matchesCrmDateRange,
  normalizeBdPhone,
} from '../utils/crmUtils';
import {
  ConfirmActionModal,
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from './CrmCommonControls';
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
  Plus,
  Edit3,
  Trash2,
  Power,
  ShieldCheck,
  AlertOctagon,
  UserCheck,
} from 'lucide-react';

interface CustomerFraudSectionProps {
  unifiedCustomers: UnifiedCustomerRecord[];
  crmCustomers: CrmCustomer[];
  customerNotes: CustomerNoteRecord[];
  customerRiskLogs: CustomerRiskLogEntry[];
  customerRiskConfig: CustomerRiskConfig;
  staff?: StaffMember[];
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

const METRIC_LABELS: Record<CustomerRiskRule['metric'], string> = {
  cancel_return_rate: 'Cancel / Return Rate (%)',
  failed_deliveries: 'Failed Deliveries (Count)',
  cod_cancellations: 'COD Cancellations (Count)',
  shared_phone_names: 'Shared Phone Distinct Names',
  high_value_cod: 'Avg / High-Value COD (BDT)',
};

export const CustomerFraudSection: React.FC<CustomerFraudSectionProps> = ({
  unifiedCustomers,
  crmCustomers,
  customerNotes,
  customerRiskLogs,
  customerRiskConfig,
  staff = [],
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
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [cfgDraft, setCfgDraft] = useState<CustomerRiskConfig>(customerRiskConfig);

  // Staff assignment map (per phone)
  const [assignedStaffMap, setAssignedStaffMap] = useState<Record<string, string>>({});

  // Action Modals
  const [actionTarget, setActionTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [actionMode, setActionMode] = useState<'review' | 'note' | 'resolve' | 'confirm_fraud' | null>(null);
  const [reasonDraft, setReasonDraft] = useState('');
  const [blockTarget, setBlockTarget] = useState<UnifiedCustomerRecord | null>(null);
  const [previewCustomer, setPreviewCustomer] = useState<UnifiedCustomerRecord | null>(null);

  // Custom Fraud Rules CRUD modal/draft state
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [ruleName, setRuleName] = useState('');
  const [ruleMetric, setRuleMetric] = useState<CustomerRiskRule['metric']>('cancel_return_rate');
  const [ruleOperator, setRuleOperator] = useState<CustomerRiskRule['operator']>('gte');
  const [ruleThreshold, setRuleThreshold] = useState('40');
  const [rulePoints, setRulePoints] = useState('25');
  const [ruleDesc, setRuleDesc] = useState('');
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<CustomerRiskRule | null>(null);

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
    const pendingReview = alertCustomers.filter((c) => {
      const crm = crmCustomers.find((x) => normalizeBdPhone(x.phone) === c.normalizedPhone);
      return !crm?.riskReviewedAt;
    }).length;
    return {
      totalAlerts: alertCustomers.length,
      pendingReview,
      high: activeCustomers.filter((c) => c.risk.level === 'High').length,
      critical: activeCustomers.filter((c) => c.risk.level === 'Critical').length,
      blocked: activeCustomers.filter((c) => c.isBlacklisted || c.status === 'Blocked').length,
    };
  }, [activeCustomers, alertCustomers, crmCustomers]);

  const filteredQueue = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCustomers
      .filter((c) => {
        if (levelFilter === 'Blocked' && !c.isBlacklisted && c.status !== 'Blocked') return false;
        if (levelFilter !== 'All' && levelFilter !== 'Blocked' && c.risk.level !== levelFilter) return false;
        if (!matchesCrmDateRange(c.lastOrderDate || c.registeredAt, datePreset, fromDate, toDate)) return false;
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
  }, [activeCustomers, levelFilter, search, datePreset, fromDate, toDate]);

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

  const appendRiskLog = (entry: Omit<CustomerRiskLogEntry, 'id'>) => {
    if (!onSaveCustomerRiskLogs) return;
    onSaveCustomerRiskLogs([{ id: `rlog-${Date.now()}`, ...entry }, ...customerRiskLogs]);
  };

  const upsertCrmRecord = (updated: CrmCustomer) => {
    if (!onSaveCustomers) return;
    const exists = crmCustomers.some((c) => c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone);
    onSaveCustomers(
      exists
        ? crmCustomers.map((c) => (c.id === updated.id || normalizeBdPhone(c.phone) === updated.phone ? updated : c))
        : [updated, ...crmCustomers]
    );
  };

  const handleConfirmBlockToggle = (reason: string) => {
    if (!blockTarget) return;
    const nowIso = new Date().toISOString();
    const base = ensureCrmRecord(blockTarget);
    const willBlock = !blockTarget.isBlacklisted;
    const updated: CrmCustomer = {
      ...base,
      isBlacklisted: willBlock,
      status: willBlock ? 'Blocked' : 'Active',
      statusOverridden: true,
      fraudRiskScore: willBlock ? 'High Risk / Fraud' : 'Safe',
      riskLevel: willBlock ? 'Critical' : 'Low',
      riskReviewedBy: userName,
      riskReviewedAt: nowIso,
      riskReviewNote: reason,
      updatedAt: nowIso,
    };
    upsertCrmRecord(updated);
    appendRiskLog({
      customerPhone: blockTarget.normalizedPhone,
      customerName: blockTarget.name,
      previousLevel: blockTarget.risk.level,
      newLevel: willBlock ? 'Critical' : 'Low',
      previousRisk: blockTarget.risk.level,
      newRisk: willBlock ? 'Critical' : 'Low',
      action: willBlock ? 'Blocked' : 'Unblocked',
      reason,
      reviewedBy: userName,
      reviewedAt: nowIso,
      performedBy: userName,
      timestamp: nowIso,
    });
    onNotify?.('warning', willBlock ? `${blockTarget.name} blocked with audit trail.` : `${blockTarget.name} unblocked.`);
    setBlockTarget(null);
  };

  const handleMarkFalsePositive = (c: UnifiedCustomerRecord) => {
    if (!canManage) return;
    const nowIso = new Date().toISOString();
    const base = ensureCrmRecord(c);
    upsertCrmRecord({
      ...base,
      riskLevel: 'Low',
      fraudRiskScore: 'Safe',
      riskReviewedBy: userName,
      riskReviewedAt: nowIso,
      riskReviewNote: 'Marked False Positive by fraud team',
      updatedAt: nowIso,
    });
    appendRiskLog({
      customerPhone: c.normalizedPhone,
      customerName: c.name,
      previousLevel: c.risk.level,
      newLevel: 'Low',
      action: 'False Positive',
      reason: 'Reviewed and cleared as False Positive',
      reviewedBy: userName,
      reviewedAt: nowIso,
    });
    onNotify?.('success', `${c.name} marked as False Positive (Risk lowered to Low).`);
  };

  const handleAssignStaff = (c: UnifiedCustomerRecord, staffName: string) => {
    setAssignedStaffMap((prev) => ({ ...prev, [c.normalizedPhone]: staffName }));
    if (staffName) {
      const nowIso = new Date().toISOString();
      appendRiskLog({
        customerPhone: c.normalizedPhone,
        customerName: c.name,
        previousLevel: c.risk.level,
        newLevel: c.risk.level,
        action: 'Assigned Staff',
        reason: `Assigned to ${staffName} for verification`,
        reviewedBy: userName,
        reviewedAt: nowIso,
      });
      onNotify?.('info', `Assigned ${c.name} to ${staffName}.`);
    }
  };

  const handleConfirmAction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionTarget || !actionMode) return;
    if ((actionMode === 'note' || actionMode === 'confirm_fraud') && !reasonDraft.trim()) {
      onNotify?.('error', 'Please enter a reason or risk note.');
      return;
    }

    const nowIso = new Date().toISOString();
    const base = ensureCrmRecord(actionTarget);

    if (actionMode === 'review' || actionMode === 'resolve') {
      upsertCrmRecord({
        ...base,
        riskReviewedBy: userName,
        riskReviewedAt: nowIso,
        riskReviewNote: reasonDraft.trim() || (actionMode === 'resolve' ? 'Alert resolved' : 'Reviewed by fraud team'),
        updatedAt: nowIso,
      });
      appendRiskLog({
        customerPhone: actionTarget.normalizedPhone,
        customerName: actionTarget.name,
        previousLevel: actionTarget.risk.level,
        newLevel: actionTarget.risk.level,
        action: actionMode === 'resolve' ? 'Resolved' : 'Reviewed',
        reason: reasonDraft.trim() || (actionMode === 'resolve' ? 'Alert resolved' : 'Marked reviewed'),
        reviewedBy: userName,
        reviewedAt: nowIso,
      });
      onNotify?.('success', `${actionTarget.name} marked as ${actionMode === 'resolve' ? 'Resolved' : 'Reviewed'}.`);
    } else if (actionMode === 'confirm_fraud') {
      upsertCrmRecord({
        ...base,
        riskLevel: 'Critical',
        fraudRiskScore: 'High Risk / Fraud',
        riskReviewedBy: userName,
        riskReviewedAt: nowIso,
        riskReviewNote: `Confirmed Fraud: ${reasonDraft.trim()}`,
        updatedAt: nowIso,
      });
      appendRiskLog({
        customerPhone: actionTarget.normalizedPhone,
        customerName: actionTarget.name,
        previousLevel: actionTarget.risk.level,
        newLevel: 'Critical',
        action: 'Confirmed Fraud',
        reason: reasonDraft.trim(),
        reviewedBy: userName,
        reviewedAt: nowIso,
      });
      onNotify?.('warning', `${actionTarget.name} flagged as Confirmed Fraud (manual review logged; block separately if required).`);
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
            noteType: 'Important',
            priority: 'High',
            tags: ['Fraud Check', 'Internal Risk'],
            source: 'Admin',
            status: 'Open',
            createdBy: userName,
            createdAt: nowIso,
          },
          ...customerNotes,
        ]);
      }
      appendRiskLog({
        customerPhone: actionTarget.normalizedPhone,
        customerName: actionTarget.name,
        previousLevel: actionTarget.risk.level,
        newLevel: actionTarget.risk.level,
        action: 'Note Added',
        reason: reasonDraft.trim(),
        reviewedBy: userName,
        reviewedAt: nowIso,
      });
      onNotify?.('success', 'Internal risk note saved.');
    }

    setActionTarget(null);
    setActionMode(null);
    setReasonDraft('');
  };

  // Custom Fraud Rules CRUD
  const openCreateRule = () => {
    setEditingRuleId(null);
    setRuleName('');
    setRuleMetric('cancel_return_rate');
    setRuleOperator('gte');
    setRuleThreshold('40');
    setRulePoints('25');
    setRuleDesc('');
    setRuleModalOpen(true);
  };

  const openEditRule = (rule: CustomerRiskRule) => {
    setEditingRuleId(rule.id);
    setRuleName(rule.name);
    setRuleMetric(rule.metric);
    setRuleOperator(rule.operator);
    setRuleThreshold(String(rule.threshold));
    setRulePoints(String(rule.riskPoints));
    setRuleDesc(rule.description || '');
    setRuleModalOpen(true);
  };

  const handleSaveCustomRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ruleName.trim() || !onSaveCustomerRiskConfig) return;
    const existingRules = cfgDraft.customRules || [];
    const nextRule: CustomerRiskRule = {
      id: editingRuleId || `crule-${Date.now()}`,
      name: ruleName.trim(),
      metric: ruleMetric,
      operator: ruleOperator,
      threshold: Math.max(1, Number(ruleThreshold) || 1),
      riskPoints: Math.max(5, Number(rulePoints) || 20),
      enabled: editingRuleId ? existingRules.find((r) => r.id === editingRuleId)?.enabled ?? true : true,
      description: ruleDesc.trim() || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const nextRules = editingRuleId
      ? existingRules.map((r) => (r.id === editingRuleId ? nextRule : r))
      : [nextRule, ...existingRules];
    const nextCfg = { ...cfgDraft, customRules: nextRules, updatedAt: new Date().toISOString(), updatedBy: userName };
    setCfgDraft(nextCfg);
    onSaveCustomerRiskConfig(nextCfg);
    setRuleModalOpen(false);
    onNotify?.('success', `Custom fraud rule "${nextRule.name}" saved.`);
  };

  const handleToggleRuleEnabled = (rule: CustomerRiskRule) => {
    if (!onSaveCustomerRiskConfig) return;
    const nextRules = (cfgDraft.customRules || []).map((r) => (r.id === rule.id ? { ...r, enabled: !r.enabled } : r));
    const nextCfg = { ...cfgDraft, customRules: nextRules };
    setCfgDraft(nextCfg);
    onSaveCustomerRiskConfig(nextCfg);
  };

  const handleConfirmDeleteRule = () => {
    if (!deleteRuleTarget || !onSaveCustomerRiskConfig) return;
    const nextRules = (cfgDraft.customRules || []).filter((r) => r.id !== deleteRuleTarget.id);
    const nextCfg = { ...cfgDraft, customRules: nextRules };
    setCfgDraft(nextCfg);
    onSaveCustomerRiskConfig(nextCfg);
    onNotify?.('info', `Deleted rule "${deleteRuleTarget.name}".`);
    setDeleteRuleTarget(null);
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
              : 'Explainable multi-factor risk assessment (never auto-blocks without human review) with custom rules & audit trail'}
          </p>
        </div>
      </div>

      {/* Sub-navigation Tabs — Deep Contrast */}
      <div className="flex flex-wrap items-center gap-2 bg-[var(--admin-surface)] p-2 rounded-2xl border border-[var(--admin-border)]">
        <button
          type="button"
          onClick={() => setActiveTab('alerts')}
          className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeTab === 'alerts' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>{isBn ? `ফ্রড অ্যালার্ট (${alertCustomers.length})` : `Fraud Alerts (${alertCustomers.length})`}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeTab === 'queue' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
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
          className={`px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors cursor-pointer border ${
            activeTab === 'rules' ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>{isBn ? 'ফ্রড রুলস' : 'Fraud Rules'}</span>
        </button>
      </div>

      {/* Tab 1: Fraud Alerts */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {/* 5 Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { key: 'All' as const, label: 'Total Alerts', val: kpis.totalAlerts, tone: 'text-[var(--admin-text)]' },
              { key: 'High' as const, label: 'Pending Review', val: kpis.pendingReview, tone: 'text-amber-600' },
              { key: 'High' as const, label: 'High Risk', val: kpis.high, tone: 'text-orange-600' },
              { key: 'Critical' as const, label: 'Critical Risk', val: kpis.critical, tone: 'text-rose-600' },
              { key: 'Blocked' as const, label: 'Blocked', val: kpis.blocked, tone: 'text-rose-700' },
            ].map((k, idx) => (
              <button
                key={`${k.label}-${idx}`}
                type="button"
                onClick={() => {
                  setLevelFilter(k.key);
                  setActiveTab('queue');
                }}
                className="p-3.5 rounded-2xl border bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843] text-left cursor-pointer transition-all"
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
                {alertCustomers.slice(0, 25).map((c) => (
                  <div key={c.normalizedPhone} className="p-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-3 hover:bg-[#FDF2F8]/30">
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
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewCustomer(c)}
                        className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3 h-3" /> Preview
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpen360(c.normalizedPhone)}
                        className="px-2.5 py-1 rounded-lg bg-[#831843] text-white text-[11px] font-bold cursor-pointer"
                      >
                        360°
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget(c);
                              setActionMode('confirm_fraud');
                              setReasonDraft('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-orange-500/40 text-orange-700 hover:bg-orange-600 hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <AlertOctagon className="w-3 h-3" /> Confirm Fraud
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMarkFalsePositive(c)}
                            className="px-2.5 py-1 rounded-lg border border-sky-500/40 text-sky-700 hover:bg-sky-600 hover:text-white font-semibold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <ShieldCheck className="w-3 h-3" /> False Positive
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setActionTarget(c);
                              setActionMode('resolve');
                              setReasonDraft('');
                            }}
                            className="px-2.5 py-1 rounded-lg border border-emerald-500/40 text-emerald-700 hover:bg-emerald-600 hover:text-white font-semibold cursor-pointer"
                          >
                            Resolve
                          </button>
                          <button
                            type="button"
                            onClick={() => setBlockTarget(c)}
                            className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer ${
                              c.isBlacklisted
                                ? 'border-emerald-500/40 text-emerald-700 hover:bg-emerald-600 hover:text-white'
                                : 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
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
          <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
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
                    className={`px-2.5 py-1 rounded-lg border text-[11px] transition-all cursor-pointer ${
                      levelFilter === lv ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <CrmDateRangeBar
              preset={datePreset}
              onPresetChange={setDatePreset}
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onReset={() => {
                setSearch('');
                setLevelFilter('All');
                setDatePreset('all');
                setFromDate('');
                setToDate('');
              }}
              isBn={isBn}
            />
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
                  <th className="p-3">Assigned Staff</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {filteredQueue.slice(0, 80).map((c) => (
                  <tr key={c.normalizedPhone} className="hover:bg-[#FDF2F8]/35">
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
                      <div className="inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-[var(--admin-text-muted)]" />
                        <select
                          disabled={!canManage}
                          value={assignedStaffMap[c.normalizedPhone] || ''}
                          onChange={(e) => handleAssignStaff(c, e.target.value)}
                          className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] max-w-[130px]"
                        >
                          <option value="">Unassigned</option>
                          {staff.map((st) => (
                            <option key={st.id} value={st.name}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setPreviewCustomer(c)}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                          title="Risk Breakdown Preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpen360(c.normalizedPhone)}
                          className="px-2 py-1 rounded-lg bg-[#831843] text-white text-[10px] font-bold cursor-pointer"
                          title="Open Customer 360"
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
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] text-emerald-600 hover:bg-emerald-600 hover:text-white cursor-pointer"
                              title="Start / Complete Review"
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
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              title="Add Internal Risk Note"
                            >
                              <StickyNote className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setBlockTarget(c)}
                              className={`p-1.5 rounded-lg border cursor-pointer ${
                                c.isBlacklisted
                                  ? 'border-emerald-500/40 text-emerald-600 hover:bg-emerald-600 hover:text-white'
                                  : 'border-rose-500/40 text-rose-600 hover:bg-rose-600 hover:text-white'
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

      {/* Tab 3: Fraud Rules & Custom Detection Rules CRUD */}
      {activeTab === 'rules' && (
        canManage && onSaveCustomerRiskConfig ? (
          <div className="space-y-4">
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
                    className="accent-[#831843]"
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
                    onSaveCustomerRiskConfig({ ...cfgDraft, updatedAt: new Date().toISOString(), updatedBy: userName });
                    onNotify?.('success', 'Fraud & risk thresholds updated.');
                  }}
                  className="px-4 py-1.5 rounded-lg bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer"
                >
                  Save Thresholds
                </button>
              </div>
            </div>

            {/* Custom Detection Rules CRUD */}
            <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4 text-xs">
              <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
                <div>
                  <div className="font-bold text-sm text-[var(--admin-text)]">
                    Custom Fraud Detection Rules ({(cfgDraft.customRules || []).length})
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)]">
                    Add custom scoring rules evaluated live across all customers (points add to Risk Score; human review still required before blocking).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openCreateRule}
                  className="px-3.5 py-1.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Create Rule
                </button>
              </div>

              {(cfgDraft.customRules || []).length === 0 ? (
                <div className="p-6 text-center text-[var(--admin-text-muted)] border border-dashed border-[var(--admin-border)] rounded-xl">
                  No custom fraud rules added yet. Click &quot;Create Rule&quot; to add weighted checks.
                </div>
              ) : (
                <div className="divide-y divide-[var(--admin-border)] border border-[var(--admin-border)] rounded-xl overflow-hidden">
                  {(cfgDraft.customRules || []).map((rule) => (
                    <div key={rule.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--admin-surface)]">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[var(--admin-text)]">{rule.name}</span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              rule.enabled
                                ? 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-700 border-rose-500/30'
                            }`}
                          >
                            {rule.enabled ? 'Enabled' : 'Disabled'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4] font-mono text-[10px] font-bold">
                            +{rule.riskPoints} pts
                          </span>
                        </div>
                        <div className="text-[11px] font-mono text-[var(--admin-text-muted)] mt-0.5">
                          Condition: {METRIC_LABELS[rule.metric]} {rule.operator === 'gte' ? '>=' : rule.operator === 'gt' ? '>' : '='} {rule.threshold}
                          {rule.description ? ` · ${rule.description}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleRuleEnabled(rule)}
                          title={rule.enabled ? 'Disable Rule' : 'Enable Rule'}
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                        >
                          <Power className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditRule(rule)}
                          title="Edit Rule"
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteRuleTarget(rule)}
                          title="Delete Rule"
                          className="p-1.5 rounded-lg border border-[var(--admin-border)] text-rose-500 hover:bg-rose-600 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[var(--admin-surface)] p-6 rounded-2xl border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
            You do not have permission to edit fraud rules.
          </div>
        )
      )}

      {/* Risk Preview Drawer/Modal */}
      {previewCustomer && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewCustomer(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <div>
                <h3 className="font-bold text-sm text-[#831843]">{previewCustomer.name} — Risk Profile</h3>
                <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                  {previewCustomer.customerCode} · {previewCustomer.phone}
                </div>
              </div>
              <button type="button" onClick={() => setPreviewCustomer(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Risk Score</div>
                <div className="font-bold text-base mt-0.5">{previewCustomer.risk.score} ({previewCustomer.risk.level})</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Delivery Rate</div>
                <div className="font-bold text-base text-emerald-600 mt-0.5">{previewCustomer.risk.deliverySuccessRate}%</div>
              </div>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Cancel / Return</div>
                <div className="font-bold text-base text-rose-600 mt-0.5">
                  {previewCustomer.alvinaCancelledOrders + previewCustomer.alvinaReturnedOrders} / {previewCustomer.alvinaTotalOrders}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="font-bold text-[var(--admin-text)]">Explainable Risk Drivers</div>
              <ul className="list-disc pl-4 space-y-1 text-[var(--admin-text-muted)]">
                {previewCustomer.risk.drivers.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => {
                  const p = previewCustomer.normalizedPhone;
                  setPreviewCustomer(null);
                  onOpenPurchaseHistory(p);
                }}
                className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white font-semibold cursor-pointer"
              >
                Purchase History
              </button>
              <button
                type="button"
                onClick={() => {
                  const p = previewCustomer.normalizedPhone;
                  setPreviewCustomer(null);
                  onOpen360(p);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Open Customer 360°
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review / Resolve / Note / Confirm Fraud Modal */}
      {actionTarget && actionMode && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setActionTarget(null);
            setActionMode(null);
          }}
        >
          <form
            onSubmit={handleConfirmAction}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm text-[#831843]">
                {actionMode === 'confirm_fraud'
                  ? `Confirm Fraud Flag — ${actionTarget.name}`
                  : actionMode === 'resolve'
                  ? `Resolve Alert — ${actionTarget.name}`
                  : actionMode === 'review'
                  ? `Mark Reviewed — ${actionTarget.name}`
                  : `Add Internal Risk Note — ${actionTarget.name}`}
              </h3>
              <button type="button" onClick={() => setActionMode(null)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <textarea
              rows={3}
              required={actionMode === 'note' || actionMode === 'confirm_fraud'}
              value={reasonDraft}
              onChange={(e) => setReasonDraft(e.target.value)}
              placeholder={
                actionMode === 'confirm_fraud'
                  ? 'Describe confirmed fraud indicators...'
                  : 'Enter review note or observation...'
              }
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setActionMode(null)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer"
              >
                Confirm
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Custom Rule Create/Edit Modal */}
      {ruleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setRuleModalOpen(false)}
        >
          <form
            onSubmit={handleSaveCustomRule}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-2.5">
              <h3 className="font-bold text-sm text-[#831843]">
                {editingRuleId ? 'Edit Fraud Rule' : 'Create Custom Fraud Rule'}
              </h3>
              <button type="button" onClick={() => setRuleModalOpen(false)} className="cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <div>
              <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Rule Name *</label>
              <input
                required
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                placeholder="e.g. Repeat High-Value COD Cancellations"
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Metric</label>
                <select
                  value={ruleMetric}
                  onChange={(e) => setRuleMetric(e.target.value as CustomerRiskRule['metric'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  {Object.entries(METRIC_LABELS).map(([k, lbl]) => (
                    <option key={k} value={k}>{lbl}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Operator</label>
                <select
                  value={ruleOperator}
                  onChange={(e) => setRuleOperator(e.target.value as CustomerRiskRule['operator'])}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                >
                  <option value="gte">&gt;= (Greater or Equal)</option>
                  <option value="gt">&gt; (Strictly Greater)</option>
                  <option value="eq">= (Equal)</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Threshold *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={ruleThreshold}
                  onChange={(e) => setRuleThreshold(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
              <div>
                <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Risk Points (+Score) *</label>
                <input
                  type="number"
                  min={5}
                  max={100}
                  required
                  value={rulePoints}
                  onChange={(e) => setRulePoints(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block mb-1 text-[var(--admin-text-muted)] font-semibold">Description</label>
              <input
                value={ruleDesc}
                onChange={(e) => setRuleDesc(e.target.value)}
                placeholder="Optional policy explanation..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setRuleModalOpen(false)} className="px-3 py-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#831843] text-white font-bold cursor-pointer">
                Save Rule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Block/Unblock Modal (Mandatory Audit Reason) */}
      <ConfirmActionModal
        open={Boolean(blockTarget)}
        title={blockTarget?.isBlacklisted ? `Unblock ${blockTarget.name}` : `Block ${blockTarget?.name || 'Customer'}`}
        description={
          blockTarget?.isBlacklisted
            ? 'Enter an audit note confirming why this customer should be unblocked and restored to active status.'
            : 'Customer accounts are never auto-blocked. Enter a mandatory audit reason to block this customer.'
        }
        confirmLabel={blockTarget?.isBlacklisted ? 'Confirm Unblock' : 'Confirm Block'}
        tone={blockTarget?.isBlacklisted ? 'primary' : 'danger'}
        requireReason
        reasonPlaceholder="Enter mandatory audit reason..."
        onConfirm={handleConfirmBlockToggle}
        onCancel={() => setBlockTarget(null)}
      />

      {/* Confirm Delete Custom Rule */}
      <ConfirmActionModal
        open={Boolean(deleteRuleTarget)}
        title="Delete Custom Fraud Rule"
        description={`Remove custom rule "${deleteRuleTarget?.name || ''}"? Risk scores will recalculate immediately.`}
        confirmLabel="Delete Rule"
        tone="danger"
        onConfirm={handleConfirmDeleteRule}
        onCancel={() => setDeleteRuleTarget(null)}
      />
    </div>
  );
};
