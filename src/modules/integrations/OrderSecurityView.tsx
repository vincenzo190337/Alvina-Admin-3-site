import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ClipboardCheck,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from 'lucide-react';
import { integrationsApi } from '../../services/api/integrationsService';
import type {
  FraudCheckRecord,
  IntegrationProviderConnection,
  ManualReviewRecord,
  Order,
  OrderSecuritySettings,
  OtpUseCaseKey,
  OtpVerificationRecord,
  SecurityBlockAllowRule,
  SecurityEventLog,
} from '../../types';
import {
  IntegrationPageHeader,
  MiniStatBars,
  PaginationBar,
  StatusBadge,
} from './IntegrationUiShared';

interface OrderSecurityViewProps {
  orders: Order[];
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
}

type SecTab =
  | 'overview'
  | 'fraud_check'
  | 'risk_eval'
  | 'otp'
  | 'failed_deliveries'
  | 'blocklist'
  | 'review_queue'
  | 'logs_settings';

const OTP_USE_CASES: { key: OtpUseCaseKey; label: string }[] = [
  { key: 'account_registration', label: 'Account Registration' },
  { key: 'mobile_verification', label: 'Mobile Number Verification' },
  { key: 'mobile_change', label: 'Mobile Number Change' },
  { key: 'password_reset', label: 'Password Reset' },
  { key: 'account_recovery', label: 'Account Recovery' },
  { key: 'suspicious_login', label: 'Suspicious Login' },
  { key: 'high_risk_order', label: 'High-Risk Order Verification' },
  { key: 'cod_verification', label: 'Cash On Delivery (COD) Verification' },
  { key: 'repeat_failed_delivery', label: 'Repeat Failed Delivery Customer' },
];

export const OrderSecurityView: React.FC<OrderSecurityViewProps> = ({ orders, onNotify }) => {
  const [activeTab, setActiveTab] = useState<SecTab>('overview');
  const [settings, setSettings] = useState<OrderSecuritySettings | null>(null);
  const [fraudRecords, setFraudRecords] = useState<FraudCheckRecord[]>([]);
  const [otpRecords, setOtpRecords] = useState<OtpVerificationRecord[]>([]);
  const [rules, setRules] = useState<SecurityBlockAllowRule[]>([]);
  const [reviewQueue, setReviewQueue] = useState<ManualReviewRecord[]>([]);
  const [logs, setLogs] = useState<SecurityEventLog[]>([]);
  const [providers, setProviders] = useState<IntegrationProviderConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  // Fraud Check Tester
  const [fraudMobile, setFraudMobile] = useState('');
  const [fraudProviderId, setFraudProviderId] = useState('');
  const [latestFraudResult, setLatestFraudResult] = useState<{ record: FraudCheckRecord; internalOrderCount: number } | null>(null);

  // Order Risk Eval
  const [evalOrderId, setEvalOrderId] = useState<number>(orders.find((o) => !o.deletedAt)?.id || 0);
  const [latestEval, setLatestEval] = useState<ManualReviewRecord | null>(null);

  // OTP Tester
  const [otpMobile, setOtpMobile] = useState('');
  const [otpPurpose, setOtpPurpose] = useState<OtpUseCaseKey>('high_risk_order');
  const [otpIdToVerify, setOtpIdToVerify] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');

  // Blocklist Form
  const [newRuleCat, setNewRuleCat] = useState<SecurityBlockAllowRule['ruleCategory']>('Blocked Mobile');
  const [newRuleType, setNewRuleType] = useState<SecurityBlockAllowRule['blockType']>('Permanent');
  const [newRuleValue, setNewRuleValue] = useState('');
  const [newRuleReason, setNewRuleReason] = useState('');
  const [newRuleExpiry, setNewRuleExpiry] = useState('');

  // Review Notes
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [logPage, setLogPage] = useState(1);

  const loadData = useCallback(async () => {
    setLoading(true);
    const [secRes, provRes] = await Promise.all([
      integrationsApi.getOrderSecurity(),
      integrationsApi.getProviders(),
    ]);
    if (secRes.ok && secRes.data) {
      setSettings(secRes.data.settings);
      setFraudRecords(secRes.data.fraudCheckRecords || []);
      setOtpRecords(secRes.data.otpRecords || []);
      setRules(secRes.data.blockAllowRules || []);
      setReviewQueue(secRes.data.manualReviewQueue || []);
      setLogs(secRes.data.securityLogs || []);
    } else if (secRes.error) {
      onNotify?.('error', secRes.error);
    }
    if (provRes.ok && provRes.data) {
      setProviders(provRes.data.providers || []);
    }
    setLoading(false);
  }, [onNotify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeOrders = useMemo(() => orders.filter((o) => !o.deletedAt), [orders]);

  // Real failed delivery analytics from ALVINA orders
  const failedDeliveryByCustomer = useMemo(() => {
    const map = new Map<string, { customer: string; phone: string; total: number; delivered: number; failed: number }>();
    for (const o of activeOrders) {
      const key = String(o.phone || o.customer);
      if (!map.has(key)) {
        map.set(key, { customer: o.customer, phone: o.phone || 'N/A', total: 0, delivered: 0, failed: 0 });
      }
      const entry = map.get(key)!;
      entry.total++;
      if (o.status === 'Delivered') entry.delivered++;
      if (['Cancelled', 'Returned', 'Delivery Cancel', 'Return', 'Lost'].includes(o.status)) entry.failed++;
    }
    return Array.from(map.values())
      .filter((c) => c.failed > 0)
      .sort((a, b) => b.failed - a.failed);
  }, [activeOrders]);

  const kpis = useMemo(() => {
    const pendingReviews = reviewQueue.filter((r) => ['Pending Review', 'On Hold'].includes(r.reviewStatus)).length;
    const highRiskCount = reviewQueue.filter((r) => ['High', 'Critical'].includes(r.riskLevel)).length +
      fraudRecords.filter((f) => ['High', 'Critical'].includes(f.riskLevel)).length;
    const otpSent = otpRecords.length;
    const otpVerified = otpRecords.filter((o) => o.otpStatus === 'Verified').length;
    const blockedActive = rules.filter((r) => r.status === 'Active' && r.ruleCategory.startsWith('Blocked')).length;
    const duplicateFlags = logs.filter((l) => l.event === 'Duplicate Detection').length;
    const suspiciousFlags = logs.filter((l) => l.event === 'Suspicious Order').length;
    return {
      totalFraudChecks: fraudRecords.length,
      highRiskCount,
      suspiciousFlags,
      duplicateFlags,
      otpSent,
      otpVerified,
      blockedActive,
      pendingReviews,
      failedDeliveries: failedDeliveryByCustomer.reduce((s, c) => s + c.failed, 0),
    };
  }, [fraudRecords, reviewQueue, otpRecords, rules, logs, failedDeliveryByCustomer]);

  const riskChartItems = useMemo(() => {
    const levels: Record<string, number> = { Low: 0, Medium: 0, High: 0, Critical: 0, 'New Customer': 0 };
    for (const r of reviewQueue) {
      if (r.riskLevel === 'New Customer / No Courier History') levels['New Customer']++;
      else levels[r.riskLevel] = (levels[r.riskLevel] || 0) + 1;
    }
    for (const f of fraudRecords) {
      if (f.riskLevel === 'New Customer / No Courier History') levels['New Customer']++;
      else levels[f.riskLevel] = (levels[f.riskLevel] || 0) + 1;
    }
    return Object.entries(levels).map(([label, value]) => ({
      label,
      value,
      color: label === 'High' || label === 'Critical' ? 'bg-rose-600' : label === 'Medium' ? 'bg-amber-500' : 'bg-emerald-600',
    }));
  }, [reviewQueue, fraudRecords]);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setBusy('save-settings');
    const res = await integrationsApi.saveOrderSecuritySettings(settings);
    setBusy(null);
    if (res.ok && res.data?.settings) {
      setSettings(res.data.settings);
      onNotify?.('success', 'Order Security, Fraud Shield, Duplicate Prevention & OTP settings saved.');
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to save security settings.');
    }
  };

  const handleRunFraudCheck = async () => {
    if (!fraudMobile.trim()) {
      onNotify?.('error', 'Enter Customer Mobile Number to check courier fraud history.');
      return;
    }
    setBusy('fraud-check');
    const res = await integrationsApi.runFraudCheck({
      mobile: fraudMobile.trim(),
      providerId: fraudProviderId || undefined,
    });
    setBusy(null);
    if (res.ok && res.data?.record) {
      setLatestFraudResult({
        record: res.data.record,
        internalOrderCount: res.data.internalOrderCount || 0,
      });
      onNotify?.('success', `Fraud check completed via ${res.data.record.providerName}.`);
      await loadData();
    } else {
      onNotify?.('error', res.error || res.data?.error || 'Fraud check request failed.');
    }
  };

  const handleEvaluateOrder = async () => {
    if (!evalOrderId) {
      onNotify?.('error', 'Select an order to evaluate risk.');
      return;
    }
    setBusy('eval-order');
    const res = await integrationsApi.evaluateOrderRisk(evalOrderId);
    setBusy(null);
    if (res.ok && res.data?.evaluation) {
      setLatestEval(res.data.evaluation);
      onNotify?.('info', `Order ${res.data.evaluation.orderNumber} Risk Score: ${res.data.evaluation.fraudScore}/100 (${res.data.evaluation.riskLevel})`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Evaluation failed.');
    }
  };

  const handleSendOtp = async () => {
    if (!otpMobile.trim()) {
      onNotify?.('error', 'Enter recipient mobile number.');
      return;
    }
    setBusy('send-otp');
    const res = await integrationsApi.sendCustomerOtp({ mobile: otpMobile.trim(), purpose: otpPurpose });
    setBusy(null);
    if (res.ok && res.data?.record) {
      setOtpIdToVerify(res.data.record.id);
      onNotify?.('success', `OTP submitted via ${res.data.record.providerName}. Verification ID: ${res.data.record.id}`);
      await loadData();
    } else {
      onNotify?.('error', res.error || res.data?.error || 'OTP delivery failed.');
    }
  };

  const handleVerifyOtp = async () => {
    if (!otpIdToVerify.trim() || !otpCodeInput.trim()) {
      onNotify?.('error', 'Select an OTP Record ID and enter the verification code.');
      return;
    }
    setBusy('verify-otp');
    const res = await integrationsApi.verifyCustomerOtp({ otpId: otpIdToVerify.trim(), code: otpCodeInput.trim() });
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', 'Customer OTP verified successfully.');
      setOtpCodeInput('');
      await loadData();
    } else {
      onNotify?.('error', res.error || res.data?.error || 'OTP verification failed.');
      await loadData();
    }
  };

  const handleAddRule = async () => {
    if (!newRuleValue.trim() || !newRuleReason.trim()) {
      onNotify?.('error', 'Target Value and Reason are required.');
      return;
    }
    setBusy('add-rule');
    const res = await integrationsApi.saveBlockAllowRule('save', {
      ruleCategory: newRuleCat,
      blockType: newRuleType,
      value: newRuleValue.trim(),
      reason: newRuleReason.trim(),
      expiresAt: newRuleExpiry || undefined,
    });
    setBusy(null);
    if (res.ok && res.data?.rules) {
      setRules(res.data.rules);
      setNewRuleValue('');
      setNewRuleReason('');
      setNewRuleExpiry('');
      onNotify?.('success', `${newRuleCat} rule added.`);
    } else {
      onNotify?.('error', res.error || 'Failed to add rule.');
    }
  };

  const handleRuleAction = async (rule: SecurityBlockAllowRule, action: 'remove' | 'expire') => {
    setBusy(`rule-${rule.id}`);
    const res = await integrationsApi.saveBlockAllowRule(action, { id: rule.id, valueMasked: rule.valueMasked });
    setBusy(null);
    if (res.ok && res.data?.rules) {
      setRules(res.data.rules);
      onNotify?.('info', `Rule marked as ${action === 'expire' ? 'Expired' : 'Removed'}.`);
    }
  };

  const handleReviewAction = async (id: string, action: 'approve' | 'hold' | 'reject' | 'verify_customer' | 'note') => {
    setBusy(`rev-${id}`);
    const res = await integrationsApi.reviewQueueAction(id, action, reviewNotes[id]);
    setBusy(null);
    if (res.ok) {
      onNotify?.('success', `Review action "${action}" applied and audit logged.`);
      await loadData();
    } else {
      onNotify?.('error', res.error || 'Failed to apply review action.');
    }
  };

  const fraudProviders = providers.filter((p) => p.category === 'Fraud Checker');
  const smsProviders = providers.filter((p) => p.category === 'SMS');
  const pagedLogs = logs.slice((logPage - 1) * 10, logPage * 10);

  return (
    <div className="space-y-6 pb-10">
      <IntegrationPageHeader
        title="Order Security"
        subtitle="Fake Order Shield, Duplicate Prevention, Multi-Courier Customer Fraud Checker, Risk Scoring, Cryptographic Customer OTP Verification, Block/Allow Lists & Manual Review Queue."
        badges={
          <>
            <StatusBadge status={settings?.fakeOrderShield.enabled ? 'Active' : 'Disabled'} size="sm" />
            {kpis.pendingReviews > 0 && <StatusBadge status={`${kpis.pendingReviews} Pending Review`} size="sm" />}
          </>
        }
        actions={
          <>
            <button
              type="button"
              onClick={loadData}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </button>
            {settings && (
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={busy === 'save-settings'}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" /> {busy === 'save-settings' ? 'Saving...' : 'Save Security Policy'}
              </button>
            )}
          </>
        }
      />

      {/* 9 Security KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Courier Fraud Checks', value: kpis.totalFraudChecks, sub: 'External courier lookups' },
          { label: 'High Risk Orders', value: kpis.highRiskCount, sub: 'Flagged High / Critical' },
          { label: 'Suspicious / Duplicate', value: `${kpis.suspiciousFlags} / ${kpis.duplicateFlags}`, sub: 'Shield triggers' },
          { label: 'OTP Verified / Sent', value: `${kpis.otpVerified} / ${kpis.otpSent}`, sub: 'Hashed scrypt OTPs' },
          { label: 'Pending Review / Blocked', value: `${kpis.pendingReviews} / ${kpis.blockedActive}`, sub: `${kpis.failedDeliveries} failed delivery orders` },
        ].map((k) => (
          <div key={k.label} className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-3.5">
            <div className="text-[11px] font-medium text-[var(--admin-text-muted)]">{k.label}</div>
            <div className="text-xl font-bold text-[var(--admin-text)] tabular-nums mt-0.5">{k.value}</div>
            <div className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Fake Order Shield & Duplicate Guard', icon: ShieldCheck },
          { id: 'fraud_check', label: 'Customer Fraud Check', icon: Search },
          { id: 'risk_eval', label: 'Customer & Order Risk Scoring', icon: ShieldAlert },
          { id: 'otp', label: 'Customer OTP Verification', icon: KeyRound },
          { id: 'failed_deliveries', label: 'Failed Delivery Analysis', icon: AlertTriangle },
          { id: 'blocklist', label: `Block / Allow Lists (${rules.filter((r) => r.status === 'Active').length})`, icon: Ban },
          { id: 'review_queue', label: `Manual Review Queue (${kpis.pendingReviews})`, icon: ClipboardCheck },
          { id: 'logs_settings', label: 'Security Logs & Thresholds', icon: Lock },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as SecTab)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer ${
                activeTab === t.id
                  ? 'keep-white bg-[#831843] text-white border-[#831843]'
                  : 'bg-[var(--admin-surface)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && settings && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <div className="text-sm font-bold">Fake Order Shield Rules</div>
            {[
              ['enabled', 'Enable Fake Order Shield'],
              ['checkDuplicateCustomers', 'Detect Duplicate Customers'],
              ['checkUnverifiedCustomers', 'Flag Unverified Mobile Numbers'],
              ['checkHighOrderFrequency', 'Detect High Order Frequency'],
              ['checkFailedDeliveryHistory', 'Check Failed Delivery History'],
              ['checkUnusualOrderValues', 'Check Unusual Order Value Threshold'],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((settings.fakeOrderShield as any)[k])}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      fakeOrderShield: { ...settings.fakeOrderShield, [k]: e.target.checked },
                    })
                  }
                  className="accent-[#831843]"
                />
              </label>
            ))}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[11px] font-semibold block mb-1">Risk Threshold (0–100)</label>
                <input
                  type="number"
                  value={settings.fakeOrderShield.detectionThreshold}
                  onChange={(e) => setSettings({ ...settings, fakeOrderShield: { ...settings.fakeOrderShield, detectionThreshold: Number(e.target.value) } })}
                  className="w-full px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Default Action</label>
                <select
                  value={settings.fakeOrderShield.defaultAction}
                  onChange={(e) => setSettings({ ...settings, fakeOrderShield: { ...settings.fakeOrderShield, defaultAction: e.target.value as any } })}
                  className="w-full px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  {['Warning', 'Require OTP', 'Manual Review', 'Hold Order', 'Block Order'].map((a) => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <div className="text-sm font-bold">Duplicate Order Prevention</div>
            <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300">
              Safeguard: Shared mobile networks/Wi-Fi are common in Bangladesh. Never auto-block an order solely from shared IP or device without matching mobile/product checks.
            </div>
            {[
              ['enabled', 'Enable Duplicate Order Detection'],
              ['checkSameMobile', 'Check Same Mobile Number'],
              ['checkSameProduct', 'Check Same Product Items'],
              ['checkSameCustomer', 'Check Same Customer Profile'],
              ['neverBlockSharedIpSolely', 'Never Auto-Block Shared IP/Device Alone'],
            ].map(([k, label]) => (
              <label key={k} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer">
                <span>{label}</span>
                <input
                  type="checkbox"
                  checked={Boolean((settings.duplicatePrevention as any)[k])}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      duplicatePrevention: { ...settings.duplicatePrevention, [k]: e.target.checked },
                    })
                  }
                  className="accent-[#831843]"
                />
              </label>
            ))}
            <div>
              <label className="text-[11px] font-semibold block mb-1">Duplicate Window (Minutes)</label>
              <input
                type="number"
                value={settings.duplicatePrevention.detectionWindowMinutes}
                onChange={(e) => setSettings({ ...settings, duplicatePrevention: { ...settings.duplicatePrevention, detectionWindowMinutes: Number(e.target.value) } })}
                className="w-full px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
            </div>
          </div>

          <MiniStatBars title="Order & Customer Risk Distribution" items={riskChartItems} />
        </div>
      )}

      {activeTab === 'fraud_check' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold">Customer Fraud Check (Multi-Courier Parcel Lookup)</h2>
              <p className="text-xs text-[var(--admin-text-muted)]">
                Queries your configured Fraud Checker provider API (with automatic backup failover). Fraud results are decision support only — legitimate customers with zero courier history are reported as <strong>New Customer / No Courier History</strong>.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                placeholder="Customer Mobile (01XXXXXXXXX)"
                value={fraudMobile}
                onChange={(e) => setFraudMobile(e.target.value)}
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
              <select
                value={fraudProviderId}
                onChange={(e) => setFraudProviderId(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value="">Auto (Primary -&gt; Backup Priority)</option>
                {fraudProviders.map((p) => (
                  <option key={p.id} value={p.id}>{p.providerName} ({p.connectionStatus})</option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy === 'fraud-check'}
                onClick={handleRunFraudCheck}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                {busy === 'fraud-check' ? 'Checking...' : 'Check Customer Risk'}
              </button>
            </div>

            {latestFraudResult && (
              <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold">
                      {latestFraudResult.record.mobileMasked} · Provider: {latestFraudResult.record.providerName}
                    </div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      ALVINA Internal History: {latestFraudResult.internalOrderCount} order(s) (kept separate from courier API)
                    </div>
                  </div>
                  <StatusBadge status={latestFraudResult.record.riskLevel} size="sm" />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)]">Total Parcels: <strong>{latestFraudResult.record.totalParcels}</strong></div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] text-emerald-600">Delivered: <strong>{latestFraudResult.record.delivered}</strong></div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] text-rose-600">Cancelled: <strong>{latestFraudResult.record.cancelled}</strong></div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)] text-amber-600">Returned: <strong>{latestFraudResult.record.returned}</strong></div>
                  <div className="p-2.5 rounded-xl bg-[var(--admin-surface)]">Success Rate: <strong>{latestFraudResult.record.dataAvailable ? `${latestFraudResult.record.successRate}%` : 'N/A'}</strong></div>
                </div>
                {latestFraudResult.record.warning && (
                  <div className="text-xs text-amber-600">{latestFraudResult.record.warning}</div>
                )}
              </div>
            )}
          </div>

          {/* Fraud Check History */}
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold">Fraud Check History</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-3">Mobile</th>
                    <th className="py-2 pr-3">Provider</th>
                    <th className="py-2 pr-3">Parcels / Delivered / Cancel</th>
                    <th className="py-2 pr-3">Risk Level</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {fraudRecords.length === 0 ? (
                    <tr><td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No fraud checks recorded yet.</td></tr>
                  ) : (
                    fraudRecords.slice(0, 20).map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono">{r.mobileMasked}</td>
                        <td className="py-2 pr-3">{r.providerName}</td>
                        <td className="py-2 pr-3 tabular-nums">{r.totalParcels} / {r.delivered} / {r.cancelled}</td>
                        <td className="py-2 pr-3"><StatusBadge status={r.riskLevel} /></td>
                        <td className="py-2 pr-3"><StatusBadge status={r.status} /></td>
                        <td className="py-2 text-[var(--admin-text-muted)]">{new Date(r.checkedAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'risk_eval' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold">Order Risk Scoring &amp; Factor Breakdown</h2>
              <p className="text-xs text-[var(--admin-text-muted)]">Evaluate any real order to inspect exact risk factors and auto-queue suspicious orders.</p>
            </div>
            <div className="flex gap-2">
              <select
                value={evalOrderId}
                onChange={(e) => setEvalOrderId(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value={0}>Select Order...</option>
                {activeOrders.slice(0, 40).map((o) => (
                  <option key={o.id} value={o.id}>{o.orderNumber || `ORD-${o.id}`} — {o.customer} (৳{o.total})</option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy === 'eval-order'}
                onClick={handleEvaluateOrder}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                {busy === 'eval-order' ? 'Scoring...' : 'Evaluate Order Risk'}
              </button>
            </div>
          </div>

          {latestEval && (
            <div className="bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-sm font-bold">{latestEval.orderNumber} — {latestEval.customerName}</div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-bold">Score: {latestEval.fraudScore}/100</span>
                  <StatusBadge status={latestEval.riskLevel} size="sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                {latestEval.contributingFactors.length === 0 ? (
                  <div className="text-xs text-emerald-600">Zero risk factors triggered.</div>
                ) : (
                  latestEval.contributingFactors.map((f, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--admin-surface)]">
                      <span><strong>{f.factor}:</strong> {f.detail}</span>
                      <span className="font-mono font-bold text-[#831843]">+{f.points} pts</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'otp' && settings && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* OTP Settings */}
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
              <div className="text-sm font-bold">Customer OTP Policy &amp; Use-Cases</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-semibold block mb-1">OTP Length</label>
                  <select
                    value={settings.otp.length}
                    onChange={(e) => setSettings({ ...settings, otp: { ...settings.otp, length: Number(e.target.value) as 4 | 6 } })}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                  >
                    <option value={4}>4 Digits</option>
                    <option value={6}>6 Digits</option>
                  </select>
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Expiry (Seconds)</label>
                  <input
                    type="number"
                    value={settings.otp.expirationSeconds}
                    onChange={(e) => setSettings({ ...settings, otp: { ...settings.otp, expirationSeconds: Number(e.target.value) } })}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold block mb-1">Max Attempts</label>
                  <input
                    type="number"
                    value={settings.otp.maxAttempts}
                    onChange={(e) => setSettings({ ...settings, otp: { ...settings.otp, maxAttempts: Number(e.target.value) } })}
                    className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold block mb-1">Primary SMS Provider for OTP</label>
                <select
                  value={settings.otp.primarySmsProviderId || ''}
                  onChange={(e) => setSettings({ ...settings, otp: { ...settings.otp, primarySmsProviderId: e.target.value } })}
                  className="w-full px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  <option value="">Auto (Use Connections SMS Routing)</option>
                  {smsProviders.map((p) => <option key={p.id} value={p.id}>{p.providerName} ({p.connectionStatus})</option>)}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {OTP_USE_CASES.map((uc) => (
                  <label key={uc.key} className="flex items-center gap-2 text-xs p-2 rounded-lg bg-[var(--admin-surface-alt)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(settings.otp.useCases[uc.key])}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          otp: { ...settings.otp, useCases: { ...settings.otp.useCases, [uc.key]: e.target.checked } },
                        })
                      }
                      className="accent-[#831843]"
                    />
                    <span className="truncate">{uc.label}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Interactive OTP Send / Verify */}
            <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
              <div className="text-sm font-bold flex items-center gap-2"><Smartphone className="w-4 h-4 text-[#831843]" /> Send &amp; Verify Customer OTP</div>
              <p className="text-xs text-[var(--admin-text-muted)]">
                OTPs are generated via CSPRNG on the server, hashed with scrypt, sent through your configured SMS gateway, and never returned in API responses or logs.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Customer Mobile (01XXXXXXXXX)"
                  value={otpMobile}
                  onChange={(e) => setOtpMobile(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                />
                <select
                  value={otpPurpose}
                  onChange={(e) => setOtpPurpose(e.target.value as OtpUseCaseKey)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
                >
                  {OTP_USE_CASES.map((u) => <option key={u.key} value={u.key}>{u.label}</option>)}
                </select>
              </div>
              <button
                type="button"
                disabled={busy === 'send-otp'}
                onClick={handleSendOtp}
                className="keep-white w-full py-2 rounded-xl bg-[#831843] text-white text-xs font-bold cursor-pointer"
              >
                {busy === 'send-otp' ? 'Dispatching via SMS...' : 'Send Customer OTP'}
              </button>

              <div className="pt-3 border-t border-[var(--admin-border)] grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  placeholder="OTP Record ID"
                  value={otpIdToVerify}
                  onChange={(e) => setOtpIdToVerify(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono"
                />
                <input
                  type="text"
                  placeholder="Customer Code"
                  value={otpCodeInput}
                  onChange={(e) => setOtpCodeInput(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs font-mono"
                />
                <button
                  type="button"
                  disabled={busy === 'verify-otp'}
                  onClick={handleVerifyOtp}
                  className="px-3 py-2 rounded-xl border border-[#831843] text-[#831843] text-xs font-bold cursor-pointer"
                >
                  Verify OTP Code
                </button>
              </div>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold">OTP Verification History (Masked &amp; Zero-Code Exposure)</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-3">OTP ID</th>
                    <th className="py-2 pr-3">Mobile</th>
                    <th className="py-2 pr-3">Purpose</th>
                    <th className="py-2 pr-3">Provider</th>
                    <th className="py-2 pr-3">Attempts</th>
                    <th className="py-2 pr-3">OTP Status</th>
                    <th className="py-2 pr-3">SMS Status</th>
                    <th className="py-2">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {otpRecords.length === 0 ? (
                    <tr><td colSpan={8} className="py-6 text-center text-[var(--admin-text-muted)]">No OTP records yet.</td></tr>
                  ) : (
                    otpRecords.slice(0, 20).map((o) => (
                      <tr key={o.id}>
                        <td className="py-2 pr-3 font-mono">{o.id}</td>
                        <td className="py-2 pr-3 font-mono">{o.mobileMasked}</td>
                        <td className="py-2 pr-3">{o.purpose}</td>
                        <td className="py-2 pr-3">{o.providerName}</td>
                        <td className="py-2 pr-3 tabular-nums">{o.attempts} / {o.maxAttempts}</td>
                        <td className="py-2 pr-3"><StatusBadge status={o.otpStatus} /></td>
                        <td className="py-2 pr-3"><StatusBadge status={o.smsStatus} /></td>
                        <td className="py-2 text-[var(--admin-text-muted)]">{new Date(o.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'failed_deliveries' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold">Failed Delivery &amp; Return History (Live Order Data)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Phone</th>
                  <th className="py-2 pr-3">Total Orders</th>
                  <th className="py-2 pr-3">Delivered</th>
                  <th className="py-2 pr-3">Cancelled / Returned</th>
                  <th className="py-2">Failure Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {failedDeliveryByCustomer.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-[var(--admin-text-muted)]">Zero failed delivery orders detected.</td></tr>
                ) : (
                  failedDeliveryByCustomer.slice(0, 25).map((c) => {
                    const rate = Math.round((c.failed / Math.max(1, c.total)) * 100);
                    return (
                      <tr key={`${c.customer}-${c.phone}`}>
                        <td className="py-2.5 pr-3 font-semibold">{c.customer}</td>
                        <td className="py-2.5 pr-3 font-mono">{c.phone}</td>
                        <td className="py-2.5 pr-3 tabular-nums">{c.total}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-emerald-600">{c.delivered}</td>
                        <td className="py-2.5 pr-3 tabular-nums text-rose-600">{c.failed}</td>
                        <td className="py-2.5"><StatusBadge status={rate >= 50 ? 'High' : 'Medium'} /> <span className="ml-1 font-mono">{rate}%</span></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'blocklist' && (
        <div className="space-y-4">
          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold">Add Block / Allow Security Rule</h2>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <select
                value={newRuleCat}
                onChange={(e) => setNewRuleCat(e.target.value as any)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                {['Blocked Mobile', 'Blocked IP', 'Blocked Device', 'Blocked Customer', 'Trusted Customer', 'Allowed IP'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <select
                value={newRuleType}
                onChange={(e) => setNewRuleType(e.target.value as any)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              >
                <option value="Permanent">Permanent</option>
                <option value="Temporary">Temporary</option>
                <option value="Trusted">Trusted</option>
              </select>
              <input
                type="text"
                placeholder="Mobile, IP, Device or Customer ID"
                value={newRuleValue}
                onChange={(e) => setNewRuleValue(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
              <input
                type="text"
                placeholder="Reason"
                value={newRuleReason}
                onChange={(e) => setNewRuleReason(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-xs"
              />
              <button
                type="button"
                onClick={handleAddRule}
                disabled={busy === 'add-rule'}
                className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Rule
              </button>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    <th className="py-2 pr-3">Category</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Target</th>
                    <th className="py-2 pr-3">Reason</th>
                    <th className="py-2 pr-3">Status</th>
                    <th className="py-2">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {rules.length === 0 ? (
                    <tr><td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No block or allow rules added yet.</td></tr>
                  ) : (
                    rules.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2.5 pr-3 font-semibold">{r.ruleCategory}</td>
                        <td className="py-2.5 pr-3">{r.blockType}</td>
                        <td className="py-2.5 pr-3 font-mono">{r.valueMasked || r.value}</td>
                        <td className="py-2.5 pr-3">{r.reason}</td>
                        <td className="py-2.5 pr-3"><StatusBadge status={r.status} /></td>
                        <td className="py-2.5 space-x-2">
                          {r.status === 'Active' && (
                            <>
                              <button type="button" onClick={() => handleRuleAction(r, 'expire')} className="text-amber-600 font-semibold cursor-pointer">Expire</button>
                              <button type="button" onClick={() => handleRuleAction(r, 'remove')} className="text-rose-600 font-semibold cursor-pointer">Remove</button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'review_queue' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-3">
          <h2 className="text-sm font-bold">Manual Order Security Review Queue</h2>
          <div className="space-y-3">
            {reviewQueue.length === 0 ? (
              <div className="py-8 text-center text-xs text-[var(--admin-text-muted)]">
                <CheckCircle2 className="w-5 h-5 text-emerald-500 mx-auto mb-1" />
                Manual review queue is clear.
              </div>
            ) : (
              reviewQueue.map((item) => (
                <div key={item.id} className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold">{item.orderNumber} · {item.customerName} ({item.mobileMasked})</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">
                        Section: {item.businessSection} · Score: {item.fraudScore}/100 · {new Date(item.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.riskLevel} />
                      <StatusBadge status={item.reviewStatus} size="sm" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      placeholder="Reviewer notes..."
                      value={reviewNotes[item.id] ?? item.notes ?? ''}
                      onChange={(e) => setReviewNotes({ ...reviewNotes, [item.id]: e.target.value })}
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs"
                    />
                    <button type="button" onClick={() => handleReviewAction(item.id, 'approve')} className="keep-white px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer">Approve</button>
                    <button type="button" onClick={() => handleReviewAction(item.id, 'hold')} className="px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-700 text-xs font-bold cursor-pointer">Hold</button>
                    <button type="button" onClick={() => handleReviewAction(item.id, 'reject')} className="keep-white px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer">Reject</button>
                    <button type="button" onClick={() => handleReviewAction(item.id, 'verify_customer')} className="px-3 py-1.5 rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface)] text-xs font-semibold cursor-pointer">Mark Verified</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === 'logs_settings' && (
        <div className="bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold">Security Event &amp; Audit Logs</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                  <th className="py-2 pr-3">Event</th>
                  <th className="py-2 pr-3">Customer / Order</th>
                  <th className="py-2 pr-3">Details</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Actor</th>
                  <th className="py-2">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {pagedLogs.length === 0 ? (
                  <tr><td colSpan={6} className="py-6 text-center text-[var(--admin-text-muted)]">No security events recorded yet.</td></tr>
                ) : (
                  pagedLogs.map((l) => (
                    <tr key={l.id}>
                      <td className="py-2.5 pr-3 font-semibold">{l.event}</td>
                      <td className="py-2.5 pr-3">{l.orderNumber || l.customer || '—'}</td>
                      <td className="py-2.5 pr-3 text-[var(--admin-text-muted)]">{l.details}</td>
                      <td className="py-2.5 pr-3"><StatusBadge status={l.status} /></td>
                      <td className="py-2.5 pr-3">{l.actor}</td>
                      <td className="py-2.5 text-[var(--admin-text-muted)]">{new Date(l.timestamp).toLocaleString()}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar page={logPage} pageSize={10} total={logs.length} onPageChange={setLogPage} />
        </div>
      )}
    </div>
  );
};
