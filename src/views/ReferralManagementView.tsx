/**
 * ALVINA ERP - REFERRAL & DISCOUNT HUB MANAGEMENT VIEW
 * Unique referral ID generator, delivered-only 5% reward unlock, max 5 referrals/month cap,
 * paired referrer <-> referred customer tracking, and anti-fraud audit.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  ReferralCampaignConfig,
  ReferralCustomerRecord,
  ReferralOrderReward,
  CrmCustomer,
  Order,
  Language,
} from '../types';
import {
  Gift,
  Percent,
  Search,
  Plus,
  Copy,
  Award,
  Clock,
  Sliders,
  ShieldCheck,
  Check,
  X,
  Link2,
  Download,
  FileSpreadsheet,
  Eye,
  Power,
} from 'lucide-react';
import {
  CrmDatePreset,
  normalizeBdPhone,
  matchesCrmDateRange,
  exportRowsToCsv,
  exportRowsToXlsx,
} from '../modules/customers/utils/crmUtils';
import {
  ConfirmActionModal,
  CrmDateRangeBar,
  DEEP_ACTIVE_BTN,
  DEEP_TAB_ACTIVE,
  DEEP_TAB_INACTIVE,
  INACTIVE_BTN,
} from '../modules/customers/components/CrmCommonControls';

interface ReferralManagementViewProps {
  config: ReferralCampaignConfig;
  referrers: ReferralCustomerRecord[];
  rewards: ReferralOrderReward[];
  orders?: Order[];
  customers?: CrmCustomer[];
  onSaveConfig: (cfg: ReferralCampaignConfig) => void;
  onCreateReferrer?: (rec: ReferralCustomerRecord) => void;
  onApproveReward: (id: string) => void;
  onRejectReward: (id: string, reason: string) => void;
  onAdjustDiscount: (referrerId: string, amount: number) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const ReferralManagementView: React.FC<ReferralManagementViewProps> = ({
  config,
  referrers,
  rewards,
  orders = [],
  customers = [],
  onSaveConfig,
  onCreateReferrer,
  onApproveReward,
  onRejectReward,
  onAdjustDiscount,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'overview' | 'referrers' | 'rewards' | 'settings'>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [rewardStatusFilter, setRewardStatusFilter] = useState<
    'All' | 'Pending' | 'Qualified' | 'Approved' | 'Rewarded' | 'Completed' | 'Rejected' | 'Cancelled'
  >('All');

  // Date Filters
  const [datePreset, setDatePreset] = useState<CrmDatePreset>('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Settings edit state
  const [cfgState, setCfgState] = useState<ReferralCampaignConfig>(config);
  const [isSavedMsg, setIsSavedMsg] = useState(false);

  // Create Unique Referral Link state
  const [localReferrers, setLocalReferrers] = useState<ReferralCustomerRecord[]>([]);
  const [referrerStatusOverrides, setReferrerStatusOverrides] = useState<Record<string, 'Active' | 'Inactive'>>({});
  const [selectedCrmId, setSelectedCrmId] = useState('');
  const [newRefName, setNewRefName] = useState('');
  const [newRefPhone, setNewRefPhone] = useState('');
  const [newRefRewardPct, setNewRefRewardPct] = useState(String(config.discountPercentage || 5));
  const [newRefUsageLimit, setNewRefUsageLimit] = useState('');
  const [newRefExpiryDate, setNewRefExpiryDate] = useState('');
  const [createRefError, setCreateRefError] = useState('');

  // Modals
  const [rejectingRewardId, setRejectingRewardId] = useState<string | null>(null);
  const [adjustingReferrer, setAdjustingReferrer] = useState<ReferralCustomerRecord | null>(null);
  const [adjustAmount, setAdjustAmount] = useState('');
  const [viewingReward, setViewingReward] = useState<ReferralOrderReward | null>(null);
  const [viewingReferrer, setViewingReferrer] = useState<ReferralCustomerRecord | null>(null);

  // Copy notification & feedback
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const allReferrers = useMemo(() => {
    const existingIds = new Set(referrers.map((r) => r.id));
    const merged = [...localReferrers.filter((r) => !existingIds.has(r.id)), ...referrers];
    return merged.map((r) => ({
      ...r,
      status: referrerStatusOverrides[r.id] || r.status || 'Active',
    }));
  }, [referrers, localReferrers, referrerStatusOverrides]);

  useEffect(() => {
    if (!adjustingReferrer && !viewingReward && !viewingReferrer) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdjustingReferrer(null);
        setViewingReward(null);
        setViewingReferrer(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [adjustingReferrer, viewingReward, viewingReferrer]);

  const currentMonth = new Date().toISOString().slice(0, 7);
  const monthlyLimit = Math.min(5, config.usageLimitPerCustomer || 5);

  const getMonthlyRewardCount = (referralCode: string) =>
    rewards.filter(
      (rw) =>
        rw.referralCode === referralCode &&
        (rw.status === 'Approved' || rw.status === 'Rewarded' || rw.status === 'Completed') &&
        (rw.createdAt || '').slice(0, 7) === currentMonth
    ).length;

  const handleCopyLink = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedCode(id);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(cfgState);
    setIsSavedMsg(true);
    setTimeout(() => setIsSavedMsg(false), 2500);
  };

  const handlePickCrmCustomer = (custId: string) => {
    setSelectedCrmId(custId);
    const found = customers.find((c) => String(c.id) === custId);
    if (found) {
      setNewRefName(found.name);
      setNewRefPhone(found.phone);
      setCreateRefError('');
    }
  };

  const handleGenerateReferralLink = (e: React.FormEvent) => {
    e.preventDefault();
    setCreateRefError('');
    const cleanName = newRefName.trim();
    const cleanPhone = newRefPhone.trim();

    if (!cleanName || cleanPhone.length < 10) {
      setCreateRefError(
        isBn
          ? 'সঠিক গ্রাহকের নাম এবং কমপক্ষে ১০ ডিজিটের মোবাইল নম্বর দিন।'
          : 'Enter customer name and valid phone number.'
      );
      return;
    }

    const normalizedNewPhone = normalizeBdPhone(cleanPhone);
    if (allReferrers.some((r) => normalizeBdPhone(r.referrerPhone) === normalizedNewPhone && normalizedNewPhone.length >= 10)) {
      setCreateRefError(
        isBn
          ? 'এই মোবাইল নম্বরে ইতিমধ্যে একটি রেফারেল লিংক চালু রয়েছে।'
          : 'A unique referral ID already exists for this phone number.'
      );
      return;
    }

    const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const code = `ALV-REF-${suffix}`;
    const newRecord: ReferralCustomerRecord = {
      id: `ref-${Date.now()}`,
      referrerName: cleanName,
      referrerPhone: cleanPhone,
      referralCode: code,
      referralLink: `https://alvina.com.bd/?ref=${code}`,
      totalClicks: 0,
      successfulReferrals: 0,
      pendingReferrals: 0,
      rejectedReferrals: 0,
      totalDiscountEarned: 0,
      totalDiscountUsed: 0,
      availableDiscount: 0,
      status: 'Active',
      rewardPercent: Number(newRefRewardPct) > 0 ? Number(newRefRewardPct) : config.discountPercentage || 5,
      usageLimit: Number(newRefUsageLimit) > 0 ? Number(newRefUsageLimit) : undefined,
      expiryDate: newRefExpiryDate || undefined,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (onCreateReferrer) {
      onCreateReferrer(newRecord);
    } else {
      setLocalReferrers((prev) => [newRecord, ...prev]);
      onNotify?.('success', isBn ? 'ইউনিক রেফারেল লিংক তৈরি হয়েছে।' : 'Unique referral link generated.');
    }

    setSelectedCrmId('');
    setNewRefName('');
    setNewRefPhone('');
    setNewRefUsageLimit('');
    setNewRefExpiryDate('');
    setActionBanner({
      type: 'success',
      msg: isBn
        ? `রেফারেল লিংক তৈরি হয়েছে: ${newRecord.referralLink}`
        : `Generated Referral Link: ${newRecord.referralLink}`,
    });
  };

  const handleToggleReferrerStatus = (rec: ReferralCustomerRecord) => {
    const nextStatus: 'Active' | 'Inactive' = (rec.status || 'Active') === 'Active' ? 'Inactive' : 'Active';
    setReferrerStatusOverrides((prev) => ({ ...prev, [rec.id]: nextStatus }));
    onNotify?.('info', `${rec.referralCode} marked ${nextStatus}.`);
  };

  const handleApproveWithValidation = (rw: ReferralOrderReward) => {
    const referrerNorm = normalizeBdPhone(rw.referrerPhone);
    const referredNorm = normalizeBdPhone(rw.referredCustomerPhone);
    if (referrerNorm && referredNorm && referrerNorm === referredNorm) {
      setActionBanner({
        type: 'error',
        msg: isBn
          ? 'স্ব-রেফারেল অনুমোদনযোগ্য নয়: রেফারার ও ক্রেতার মোবাইল নম্বর একই।'
          : 'Self-referral blocked: referrer and referred customer share the same phone number.',
      });
      return;
    }

    const duplicateOrderReward = rewards.find(
      (other) =>
        other.id !== rw.id &&
        String(other.orderId) === String(rw.orderId) &&
        (other.status === 'Approved' || other.status === 'Rewarded' || other.status === 'Completed')
    );
    if (duplicateOrderReward) {
      setActionBanner({
        type: 'error',
        msg: isBn
          ? `অর্ডার #${rw.orderId}-এর জন্য ইতিমধ্যে একটি রিওয়ার্ড অনুমোদিত রয়েছে।`
          : `Order #${rw.orderId} already has an approved or rewarded credit.`,
      });
      return;
    }

    const linkedOrder = orders.find((o) => o.id === rw.orderId);
    if (config.rewardAfterDelivery && linkedOrder && linkedOrder.status !== 'Delivered') {
      setActionBanner({
        type: 'error',
        msg: isBn
          ? `অর্ডার #${rw.orderId} এখনো Delivered হয়নি (${linkedOrder.status})। ডেলিভারির পরেই রিওয়ার্ড রিলিজ হবে।`
          : `Order #${rw.orderId} is currently ${linkedOrder.status}. Rewards unlock only after Delivered.`,
      });
      return;
    }

    const monthlyCap = Math.min(5, config.usageLimitPerCustomer || 5);
    const usedThisMonth = getMonthlyRewardCount(rw.referralCode);
    if (usedThisMonth >= monthlyCap) {
      setActionBanner({
        type: 'error',
        msg: isBn
          ? `${rw.referrerName}-এর এই মাসের সর্বোচ্চ ${monthlyCap}টি রেফারেল সীমা পূর্ণ হয়েছে।`
          : `${rw.referrerName} reached the monthly cap of ${monthlyCap} referrals.`,
      });
      return;
    }

    setActionBanner(null);
    onApproveReward(rw.id);
  };

  // Filtered lists
  const filteredReferrers = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return allReferrers.filter(
      (r) =>
        !q ||
        r.referrerName.toLowerCase().includes(q) ||
        r.referrerPhone.includes(searchQuery) ||
        r.referralCode.toLowerCase().includes(q)
    );
  }, [allReferrers, searchQuery]);

  const filteredRewards = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return rewards.filter((rw) => {
      const matchesSearch =
        !q ||
        rw.id.toLowerCase().includes(q) ||
        rw.referrerName.toLowerCase().includes(q) ||
        rw.referrerPhone.includes(searchQuery) ||
        rw.referredCustomerName.toLowerCase().includes(q) ||
        rw.referredCustomerPhone.includes(searchQuery) ||
        rw.referralCode.toLowerCase().includes(q) ||
        String(rw.orderId).includes(searchQuery);
      const matchesStatus = rewardStatusFilter === 'All' || rw.status === rewardStatusFilter;
      const matchesDate = matchesCrmDateRange(rw.createdAt, datePreset, fromDate, toDate);
      return matchesSearch && matchesStatus && matchesDate;
    });
  }, [rewards, searchQuery, rewardStatusFilter, datePreset, fromDate, toDate]);

  const handleExportReferrers = (fmt: 'csv' | 'xlsx') => {
    const columns = [
      { key: 'name', label: 'Referrer Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'code', label: 'Referral Code' },
      { key: 'link', label: 'Referral Link' },
      { key: 'rewardPct', label: 'Reward %' },
      { key: 'status', label: 'Status' },
      { key: 'clicks', label: 'Total Clicks' },
      { key: 'successful', label: 'Successful' },
      { key: 'monthly', label: 'Monthly Used' },
      { key: 'earned', label: 'Earned (BDT)' },
      { key: 'used', label: 'Used (BDT)' },
      { key: 'available', label: 'Available (BDT)' },
    ];
    const rows = filteredReferrers.map((r) => ({
      name: r.referrerName,
      phone: r.referrerPhone,
      code: r.referralCode,
      link: r.referralLink,
      rewardPct: r.rewardPercent || config.discountPercentage || 5,
      status: r.status || 'Active',
      clicks: r.totalClicks,
      successful: r.successfulReferrals,
      monthly: `${getMonthlyRewardCount(r.referralCode)}/${r.usageLimit || monthlyLimit}`,
      earned: r.totalDiscountEarned,
      used: r.totalDiscountUsed,
      available: r.availableDiscount,
    }));
    const name = `alvina_referrers_${new Date().toISOString().slice(0, 10)}`;
    if (fmt === 'csv') exportRowsToCsv(`${name}.csv`, columns, rows);
    else exportRowsToXlsx(`${name}.xlsx`, 'Referrers', columns, rows);
  };

  const handleExportRewards = (fmt: 'csv' | 'xlsx') => {
    const columns = [
      { key: 'id', label: 'Referral / Reward ID' },
      { key: 'orderId', label: 'Order ID' },
      { key: 'code', label: 'Referral Code' },
      { key: 'referrerName', label: 'Referrer Name' },
      { key: 'referrerPhone', label: 'Referrer Phone' },
      { key: 'referredName', label: 'Referred Customer' },
      { key: 'referredPhone', label: 'Referred Phone' },
      { key: 'orderAmount', label: 'Order Amount' },
      { key: 'discountAmount', label: 'Reward Amount' },
      { key: 'status', label: 'Status' },
      { key: 'createdAt', label: 'Date' },
    ];
    const rows = filteredRewards.map((rw) => ({
      id: rw.id,
      orderId: rw.orderId,
      code: rw.referralCode,
      referrerName: rw.referrerName,
      referrerPhone: rw.referrerPhone,
      referredName: rw.referredCustomerName,
      referredPhone: rw.referredCustomerPhone,
      orderAmount: rw.orderAmount,
      discountAmount: rw.discountAmount,
      status: rw.status,
      createdAt: rw.createdAt || '',
    }));
    const name = `alvina_referral_rewards_${new Date().toISOString().slice(0, 10)}`;
    if (fmt === 'csv') exportRowsToCsv(`${name}.csv`, columns, rows);
    else exportRowsToXlsx(`${name}.xlsx`, 'Referral Rewards', columns, rows);
  };

  // Aggregated Analytics
  const totalClicks = allReferrers.reduce((sum, r) => sum + r.totalClicks, 0);
  const totalSuccessful = allReferrers.reduce((sum, r) => sum + r.successfulReferrals, 0);
  const totalPending = allReferrers.reduce((sum, r) => sum + r.pendingReferrals, 0);
  const totalDiscountGiven = allReferrers.reduce((sum, r) => sum + r.totalDiscountEarned, 0);
  const totalDiscountUsed = allReferrers.reduce((sum, r) => sum + r.totalDiscountUsed, 0);
  const totalActiveAvailable = allReferrers.reduce((sum, r) => sum + r.availableDiscount, 0);
  const conversionRate = totalClicks > 0 ? ((totalSuccessful / totalClicks) * 100).toFixed(1) : '0';

  const rewardKpis = useMemo(() => {
    const pending = rewards.filter((r) => r.status === 'Pending' || r.status === 'Qualified').length;
    const approved = rewards.filter((r) => r.status === 'Approved').length;
    const rewarded = rewards.filter((r) => r.status === 'Rewarded' || r.status === 'Completed').length;
    const totalAmount = rewards
      .filter((r) => r.status !== 'Rejected' && r.status !== 'Cancelled')
      .reduce((sum, r) => sum + Number(r.discountAmount || 0), 0);
    return { total: rewards.length, pending, approved, rewarded, totalAmount };
  }, [rewards]);

  const resetFilters = () => {
    setSearchQuery('');
    setRewardStatusFilter('All');
    setDatePreset('all');
    setFromDate('');
    setToDate('');
  };

  const renderRewardStatusBadge = (rw: ReferralOrderReward) => {
    if (rw.status === 'Completed' || rw.status === 'Rewarded') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
          {rw.status === 'Rewarded' ? (isBn ? 'রিওয়ার্ডেড' : 'Rewarded') : isBn ? 'ডিসবার্সড' : 'Disbursed'}
        </span>
      );
    }
    if (rw.status === 'Approved' || rw.status === 'Qualified') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FDF2F8] text-[#831843] border border-[#F9A8D4]">
          {rw.status === 'Qualified' ? (isBn ? 'যোগ্য' : 'Qualified') : isBn ? 'অনুমোদিত' : 'Approved'}
        </span>
      );
    }
    if (rw.status === 'Pending') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
          {isBn ? 'পেন্ডিং ডেলিভারি' : 'Pending Verification'}
        </span>
      );
    }
    return (
      <span
        className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30"
        title={rw.rejectionReason}
      >
        {rw.status === 'Cancelled' ? (isBn ? 'ক্যানসেলড' : 'Cancelled') : isBn ? 'বাতিল' : 'Rejected'}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[var(--admin-surface)] p-6 rounded-3xl border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-[#FDF2F8] border border-[#FBCFE8] text-[#EC4899]">
            <Gift className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-[var(--admin-text)] flex flex-wrap items-center gap-2">
              <span>{isBn ? 'কাস্টমার রেফারেল ও ডিসকাউন্ট হাব' : 'Customer Referral & 5% Discount Hub'}</span>
              {config.isEnabled ? (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                  {isBn ? 'সক্রিয়' : 'Active'}
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                  {isBn ? 'নিষ্ক্রিয়' : 'Disabled'}
                </span>
              )}
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? `ডেলিভার্ড অর্ডারে ${config.discountPercentage}% রেফারেল রিওয়ার্ড (মাসিক সর্বোচ্চ ${monthlyLimit}টি রেফারেল/গ্রাহক)`
                : `Unique referral links, ${config.discountPercentage}% reward unlocked on Delivered orders, max ${monthlyLimit}/month per customer`}
            </p>
          </div>
        </div>

        {/* Tab switchers — Deep Active Contrast */}
        <div className="flex items-center gap-1.5 bg-[var(--admin-surface-alt)] p-1.5 rounded-2xl border border-[var(--admin-border)] overflow-x-auto">
          {[
            { id: 'overview' as const, label: isBn ? 'রেফারেল তালিকা' : 'Referral List' },
            { id: 'referrers' as const, label: `${isBn ? 'রেফারেল কোডস' : 'Referral Codes'} (${allReferrers.length})` },
            { id: 'rewards' as const, label: `${isBn ? 'রিওয়ার্ডস' : 'Rewards'} (${rewards.length})` },
            { id: 'settings' as const, label: isBn ? 'ক্যাম্পেইন রুলস' : 'Rules & Settings' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs transition-all cursor-pointer whitespace-nowrap border ${
                activeTab === tab.id ? DEEP_TAB_ACTIVE : DEEP_TAB_INACTIVE
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {actionBanner && (
        <div
          className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between ${
            actionBanner.type === 'error'
              ? 'bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-200'
              : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-200'
          }`}
        >
          <span>{actionBanner.msg}</span>
          <button type="button" onClick={() => setActionBanner(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. REFERRAL LIST & ANALYTICS TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'মোট ক্লিক' : 'Total Clicks'}</span>
              <div className="text-2xl font-bold text-[var(--admin-text)] mt-1 tabular-nums">{totalClicks}</div>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 block">
                {isBn ? `কনভার্সন ${conversionRate}%` : `${conversionRate}% conversion`}
              </span>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'সফল রেফারেল' : 'Successful Referrals'}</span>
              <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">{totalSuccessful}</div>
              <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">{isBn ? 'ডেলিভার্ড অর্ডার' : 'Delivered orders'}</span>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'পেন্ডিং রিওয়ার্ড' : 'Pending Rewards'}</span>
              <div className="text-2xl font-bold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{totalPending}</div>
              <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">{isBn ? 'ডেলিভারির অপেক্ষায়' : 'Awaiting delivery'}</span>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'মোট ইস্যুকৃত ছাড়' : 'Total Issued'}</span>
              <div className="text-2xl font-bold text-[#831843] dark:text-[#F9A8D4] mt-1 font-mono tabular-nums">৳{totalDiscountGiven.toLocaleString()}</div>
              <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">{isBn ? `${config.discountPercentage}% নীতিমালা` : `At ${config.discountPercentage}% policy`}</span>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'ব্যবহৃত ছাড়' : 'Discounts Used'}</span>
              <div className="text-2xl font-bold text-[var(--admin-text)] mt-1 font-mono tabular-nums">৳{totalDiscountUsed.toLocaleString()}</div>
              <span className="text-[10px] text-[var(--admin-text-muted)] mt-1 block">{isBn ? 'অর্ডারে ব্যবহৃত' : 'Applied to orders'}</span>
            </div>
            <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
              <span className="text-[11px] text-[var(--admin-text-muted)] block font-medium">{isBn ? 'উপলব্ধ ব্যালেন্স' : 'Active Balance'}</span>
              <div className="text-2xl font-bold text-emerald-600 mt-1 font-mono tabular-nums">৳{totalActiveAvailable.toLocaleString()}</div>
              <span className="text-[10px] text-emerald-600/80 mt-1 block">{isBn ? 'পরবর্তী অর্ডারে প্রযোজ্য' : 'Ready to redeem'}</span>
            </div>
          </div>

          {/* Search & Date Filters for Referral List */}
          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  placeholder={isBn ? 'রেফারেল আইডি, রেফারার, ক্রেতা বা কোড খুঁজুন...' : 'Search referral ID, referrer, referred customer, code...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-2 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#831843]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Pending', 'Qualified', 'Approved', 'Rewarded', 'Rejected'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRewardStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] transition-all cursor-pointer ${
                      rewardStatusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleExportRewards('csv')}
                  className="px-2.5 py-1 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportRewards('xlsx')}
                  className="px-2.5 py-1 rounded-lg bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                </button>
              </div>
            </div>

            <CrmDateRangeBar
              preset={datePreset}
              onPresetChange={setDatePreset}
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onReset={resetFilters}
              isBn={isBn}
            />
          </div>

          {/* Paired Referral Records Table */}
          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="p-3.5 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
              <div className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'রেফারেল পেয়ারিং ও অর্ডার তালিকা' : 'Referral Records'} ({filteredRewards.length})
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('referrers')}
                className="text-xs font-bold text-[#831843] hover:underline cursor-pointer"
              >
                {isBn ? '+ নতুন রেফারেল কোড' : '+ Manage Referral Codes'} →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3">Referral ID</th>
                    <th className="p-3">Referrer</th>
                    <th className="p-3">Referred Customer</th>
                    <th className="p-3">Code</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">First Order</th>
                    <th className="p-3 text-right">Order Amount</th>
                    <th className="p-3">Reward Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredRewards.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No referral records match the active filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRewards.map((rw) => {
                      const linkedOrder = orders.find((o) => o.id === rw.orderId);
                      return (
                        <tr key={rw.id} className="hover:bg-[#FDF2F8]/35 transition-colors">
                          <td className="p-3 font-mono font-bold text-[#831843]">{rw.id}</td>
                          <td className="p-3">
                            <div className="font-bold text-[var(--admin-text)]">{rw.referrerName}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{rw.referrerPhone}</div>
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-[var(--admin-text)]">{rw.referredCustomerName}</div>
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)]">{rw.referredCustomerPhone}</div>
                          </td>
                          <td className="p-3 font-mono font-bold text-[#EC4899]">{rw.referralCode}</td>
                          <td className="p-3 font-mono text-[11px] text-[var(--admin-text-muted)]">
                            {(rw.createdAt || '').slice(0, 10) || '—'}
                          </td>
                          <td className="p-3">
                            <span className="font-mono font-bold">#{rw.orderId}</span>
                            {linkedOrder && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[10px]">
                                {linkedOrder.status}
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-right font-mono font-semibold tabular-nums">
                            ৳{Number(rw.orderAmount || 0).toLocaleString()}
                            <div className="text-[10px] text-emerald-600">+৳{rw.discountAmount}</div>
                          </td>
                          <td className="p-3">{renderRewardStatusBadge(rw)}</td>
                          <td className="p-3 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setViewingReward(rw)}
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                                title="View Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {(rw.status === 'Pending' || rw.status === 'Qualified') && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveWithValidation(rw)}
                                    className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectingRewardId(rw.id)}
                                    className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold cursor-pointer"
                                  >
                                    Reject
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Percent className="w-4 h-4 text-[#EC4899]" />
                <span>{isBn ? 'ডেলিভার্ড-অনলি রিওয়ার্ড আনলক' : 'Delivered-Only Reward Unlock'}</span>
              </h4>
              <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                {isBn
                  ? `রেফারকৃত অর্ডার সফলভাবে ডেলিভার্ড হলে তবেই মূল রেফারার ${config.discountPercentage}% রিওয়ার্ড ক্রেডিট পাবেন। ক্যানসেল বা রিটার্ন অর্ডারে কোনো ক্রেডিট যোগ হবে না।`
                  : `Referral credits (${config.discountPercentage}%) unlock only when the referred order status reaches Delivered. Cancelled or returned parcels stay blocked.`}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-500" />
                <span>{isBn ? `মাসিক সর্বোচ্চ ${monthlyLimit}টি রেফারেল সীমা` : `Max ${monthlyLimit} Referrals/Month Cap`}</span>
              </h4>
              <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                {isBn
                  ? `অপব্যবহার রোধে প্রতি গ্রাহক মাসে সর্বোচ্চ ${monthlyLimit}টি সফল রেফারেল রিওয়ার্ড পেতে পারবেন এবং একই ফোন নম্বরে স্ব-রেফারেল ব্লক করা থাকবে।`
                  : `Each customer can earn up to ${monthlyLimit} approved referral rewards per calendar month, and self-referrals on matching phones are automatically prevented.`}
              </p>
            </div>
            <div className="space-y-2">
              <h4 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-500" />
                <span>{isBn ? 'অডিট ও ব্যালেন্স নিয়ন্ত্রণ' : 'Manual Audit & Balance Control'}</span>
              </h4>
              <p className="text-xs text-[var(--admin-text-muted)] leading-relaxed">
                {isBn
                  ? 'অ্যাডমিনরা প্রতিটি রেফারার ও ক্রেতা পেয়ারিং যাচাই করে রিওয়ার্ড অনুমোদন, বাতিল অথবা ব্যালেন্স সংশোধন করতে পারেন।'
                  : 'Admins can audit referrer-to-referred pairs, enforce monthly limits, reject invalid claims with notes, or adjust credit balances.'}
              </p>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Award className="w-4 h-4 text-[#EC4899]" />
                <span>{isBn ? 'শীর্ষ রেফারার তালিকা' : 'Top Performing Referrers'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setActiveTab('referrers')}
                className="text-xs text-[#831843] hover:underline cursor-pointer font-bold"
              >
                {isBn ? 'সকল দেখুন' : 'View all'} →
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {allReferrers.slice(0, 4).map((r) => (
                <div key={r.id} className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-[var(--admin-text)]">{r.referrerName}</div>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">
                      {r.referrerPhone} • <span className="font-mono text-[#EC4899]">{r.referralCode}</span>
                    </div>
                    <div className="text-[10px] text-emerald-600 mt-1">
                      {isBn
                        ? `সফল: ${r.successfulReferrals} • এই মাস: ${getMonthlyRewardCount(r.referralCode)}/${r.usageLimit || monthlyLimit}`
                        : `Successful: ${r.successfulReferrals} • This month: ${getMonthlyRewardCount(r.referralCode)}/${r.usageLimit || monthlyLimit}`}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-[var(--admin-text-muted)] block">{isBn ? 'ব্যালেন্স' : 'Available'}</span>
                    <span className="text-sm font-bold text-emerald-600 font-mono tabular-nums">৳{r.availableDiscount}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. REFERRAL CODES & LINK GENERATOR TAB */}
      {activeTab === 'referrers' && (
        <div className="space-y-4">
          {/* Generate Unique Referral Link Card */}
          <form onSubmit={handleGenerateReferralLink} className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--admin-text)]">
              <Link2 className="w-4 h-4 text-[#EC4899]" />
              <span>{isBn ? 'নতুন ইউনিক রেফারেল আইডি ও লিংক তৈরি করুন' : 'Generate Unique Customer Referral ID & Website Link'}</span>
            </div>

            {createRefError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-700 dark:text-rose-200 text-xs font-semibold">
                {createRefError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-2.5 text-xs">
              <select
                value={selectedCrmId}
                onChange={(e) => handlePickCrmCustomer(e.target.value)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#831843]"
              >
                <option value="">{isBn ? 'গ্রাহক নির্বাচন (ঐচ্ছিক)' : 'Pick Customer (Optional)'}</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                placeholder={isBn ? 'গ্রাহকের নাম *' : 'Customer Name *'}
                value={newRefName}
                onChange={(e) => setNewRefName(e.target.value)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] outline-none focus:border-[#831843]"
              />

              <input
                type="text"
                required
                placeholder={isBn ? 'ফোন নম্বর *' : 'Phone Number *'}
                value={newRefPhone}
                onChange={(e) => setNewRefPhone(e.target.value)}
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono placeholder-[var(--admin-text-muted)] outline-none focus:border-[#831843]"
              />

              <input
                type="number"
                min={1}
                max={50}
                placeholder="Reward %"
                value={newRefRewardPct}
                onChange={(e) => setNewRefRewardPct(e.target.value)}
                title="Reward Percentage"
                className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none focus:border-[#831843]"
              />

              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="number"
                  min={1}
                  placeholder="Max Uses"
                  value={newRefUsageLimit}
                  onChange={(e) => setNewRefUsageLimit(e.target.value)}
                  className="px-2.5 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none focus:border-[#831843]"
                />
                <input
                  type="date"
                  value={newRefExpiryDate}
                  onChange={(e) => setNewRefExpiryDate(e.target.value)}
                  title="Expiry Date (Optional)"
                  className="px-2 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] font-mono outline-none focus:border-[#831843]"
                />
              </div>

              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'লিংক তৈরি' : 'Generate Link'}</span>
              </button>
            </div>
          </form>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)]">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
              <input
                type="text"
                placeholder={isBn ? 'নাম, ফোন বা কোড দিয়ে খুঁজুন...' : 'Search by name, phone or code...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#831843]"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--admin-text-muted)]">
              <span>
                {isBn ? 'মোট রেফারার:' : 'Registered Referrers:'}{' '}
                <span className="font-bold text-[var(--admin-text)] tabular-nums">{filteredReferrers.length}</span>
              </span>
              <button
                type="button"
                onClick={() => handleExportReferrers('csv')}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[#831843] hover:text-white font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => handleExportReferrers('xlsx')}
                className="px-2.5 py-1.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold flex items-center gap-1 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
              </button>
            </div>
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3.5">{isBn ? 'গ্রাহক' : 'Customer'}</th>
                    <th className="p-3.5">{isBn ? 'রেফারেল কোড ও লিংক' : 'Unique Code & Website Link'}</th>
                    <th className="p-3.5 text-center">{isBn ? 'রিওয়ার্ড %' : 'Reward %'}</th>
                    <th className="p-3.5 text-center">{isBn ? 'মাসিক সীমা' : 'Usage / Cap'}</th>
                    <th className="p-3.5 text-center">{isBn ? 'সফল' : 'Successful'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'অর্জিত / ব্যবহৃত' : 'Earned / Used'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'উপলব্ধ' : 'Available'}</th>
                    <th className="p-3.5 text-center">{isBn ? 'অবস্থা' : 'Status'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredReferrers.map((r) => {
                    const monthCount = getMonthlyRewardCount(r.referralCode);
                    const capVal = r.usageLimit || monthlyLimit;
                    const capReached = monthCount >= capVal;
                    const isActive = (r.status || 'Active') === 'Active';
                    return (
                      <tr key={r.id} className="hover:bg-[#FDF2F8]/35 transition-colors">
                        <td className="p-3.5">
                          <div className="font-bold text-[var(--admin-text)]">{r.referrerName}</div>
                          <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{r.referrerPhone}</div>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-bold text-[#831843] bg-[#FDF2F8] px-2 py-0.5 rounded border border-[#FBCFE8]">
                              {r.referralCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyLink(r.referralLink, r.id)}
                              className="p-1 rounded-md text-[var(--admin-text-muted)] hover:text-[#831843] transition-colors cursor-pointer"
                              title={isBn ? 'লিংক কপি করুন' : 'Copy referral link'}
                            >
                              {copiedCode === r.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                          <div className="text-[10px] text-[var(--admin-text-muted)] truncate max-w-[180px] mt-0.5">{r.referralLink}</div>
                        </td>
                        <td className="p-3.5 text-center font-mono font-bold">
                          {r.rewardPercent || config.discountPercentage || 5}%
                        </td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                              capReached
                                ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border border-rose-500/30'
                                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                            }`}
                          >
                            {monthCount} / {capVal}
                          </span>
                          {r.expiryDate && (
                            <div className="text-[10px] font-mono text-[var(--admin-text-muted)] mt-0.5">Exp: {r.expiryDate}</div>
                          )}
                        </td>
                        <td className="p-3.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 tabular-nums">
                            {r.successfulReferrals}
                          </span>
                        </td>
                        <td className="p-3.5 text-right font-mono tabular-nums">
                          <div className="font-semibold text-[var(--admin-text)]">৳{r.totalDiscountEarned}</div>
                          <div className="text-[10px] text-[var(--admin-text-muted)]">Used: ৳{r.totalDiscountUsed}</div>
                        </td>
                        <td className="p-3.5 text-right font-mono font-bold text-emerald-600 tabular-nums">৳{r.availableDiscount}</td>
                        <td className="p-3.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              isActive
                                ? 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-700 border-rose-500/30'
                            }`}
                          >
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="p-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setViewingReferrer(r)}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              title="View Referrer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleReferrerStatus(r)}
                              className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                              title={isActive ? 'Deactivate Code' : 'Activate Code'}
                            >
                              <Power className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setAdjustingReferrer(r);
                                setAdjustAmount(String(r.availableDiscount));
                              }}
                              className="px-2.5 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white text-[var(--admin-text)] text-xs font-semibold transition-colors cursor-pointer"
                            >
                              {isBn ? 'এডজাস্ট' : 'Adjust'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 3. ORDER REWARDS WORKFLOW TAB */}
      {activeTab === 'rewards' && (
        <div className="space-y-4">
          {/* Rewards KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: isBn ? 'মোট রিওয়ার্ড' : 'Total Rewards', val: rewardKpis.total, filter: 'All' as const, tone: 'text-[var(--admin-text)]' },
              { label: isBn ? 'পেন্ডিং' : 'Pending', val: rewardKpis.pending, filter: 'Pending' as const, tone: 'text-amber-600' },
              { label: isBn ? 'অনুমোদিত' : 'Approved', val: rewardKpis.approved, filter: 'Approved' as const, tone: 'text-[#831843]' },
              { label: isBn ? 'সম্পন্ন / রিওয়ার্ডেড' : 'Rewarded', val: rewardKpis.rewarded, filter: 'Rewarded' as const, tone: 'text-emerald-600' },
              { label: isBn ? 'মোট রিওয়ার্ড অর্থ' : 'Total Reward Amount', val: `৳${rewardKpis.totalAmount.toLocaleString()}`, filter: null, tone: 'text-[#EC4899]' },
            ].map((k) => (
              <button
                key={k.label}
                type="button"
                onClick={() => k.filter && setRewardStatusFilter(k.filter)}
                className={`p-3.5 rounded-2xl border text-left transition-all ${k.filter ? 'cursor-pointer' : 'cursor-default'} ${
                  k.filter && rewardStatusFilter === k.filter
                    ? 'bg-[#831843] border-[#831843] text-white shadow-sm'
                    : 'bg-[var(--admin-surface)] border-[var(--admin-border)] hover:border-[#831843]/50'
                }`}
              >
                <div className={`text-[11px] font-semibold uppercase ${k.filter && rewardStatusFilter === k.filter ? 'text-white/80' : 'text-[var(--admin-text-muted)]'}`}>
                  {k.label}
                </div>
                <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${k.filter && rewardStatusFilter === k.filter ? 'text-white' : k.tone}`}>
                  {k.val}
                </div>
              </button>
            ))}
          </div>

          <div className="bg-[var(--admin-surface)] p-4 rounded-2xl border border-[var(--admin-border)] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  placeholder={isBn ? 'অর্ডার আইডি, ক্রেতা বা রেফারার খুঁজুন...' : 'Search by order, customer or referrer...'}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-9 pr-3 py-1.5 text-xs text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] focus:outline-none focus:border-[#831843]"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', 'Pending', 'Qualified', 'Approved', 'Rewarded', 'Completed', 'Rejected', 'Cancelled'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setRewardStatusFilter(st)}
                    className={`px-3 py-1 rounded-xl text-xs transition-colors cursor-pointer border ${
                      rewardStatusFilter === st ? DEEP_ACTIVE_BTN : INACTIVE_BTN
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => handleExportRewards('csv')}
                  className="px-2.5 py-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] hover:bg-[#831843] hover:text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
                <button
                  type="button"
                  onClick={() => handleExportRewards('xlsx')}
                  className="px-2.5 py-1 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" /> Excel
                </button>
              </div>
            </div>

            <CrmDateRangeBar
              preset={datePreset}
              onPresetChange={setDatePreset}
              fromDate={fromDate}
              toDate={toDate}
              onFromDateChange={setFromDate}
              onToDateChange={setToDate}
              onReset={resetFilters}
              isBn={isBn}
            />
          </div>

          <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] tracking-wider font-bold">
                  <tr>
                    <th className="p-3.5">{isBn ? 'অর্ডার ও ডেলিভারি' : 'Order & Status'}</th>
                    <th className="p-3.5">{isBn ? 'রেফারার (লিংক শেয়ারকারী)' : 'Referrer Customer'}</th>
                    <th className="p-3.5">{isBn ? 'রেফারকৃত ক্রেতা' : 'Referred Customer'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'অর্ডার মূল্য' : 'Order Total'}</th>
                    <th className="p-3.5 text-right">{isBn ? `${config.discountPercentage}% রিওয়ার্ড` : `${config.discountPercentage}% Reward`}</th>
                    <th className="p-3.5">{isBn ? 'রিওয়ার্ড অবস্থা' : 'Reward Status'}</th>
                    <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredRewards.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                        No rewards match the active filter.
                      </td>
                    </tr>
                  ) : (
                    filteredRewards.map((rw) => {
                      const linkedOrder = orders.find((o) => o.id === rw.orderId);
                      const monthlyCount = getMonthlyRewardCount(rw.referralCode);
                      const blockedByDelivery = Boolean(
                        config.rewardAfterDelivery && linkedOrder && linkedOrder.status !== 'Delivered'
                      );
                      const blockedByCap = monthlyCount >= monthlyLimit;

                      return (
                        <tr key={rw.id} className="hover:bg-[#FDF2F8]/35 transition-colors">
                          <td className="p-3.5">
                            <div className="font-mono font-bold text-[var(--admin-text)]">#{rw.orderId}</div>
                            {linkedOrder && (
                              <span
                                className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                  linkedOrder.status === 'Delivered'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                }`}
                              >
                                {linkedOrder.status}
                              </span>
                            )}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-[var(--admin-text)]">{rw.referrerName}</div>
                            <div className="text-[11px] text-[var(--admin-text-muted)]">
                              {rw.referrerPhone} • <span className="font-mono text-[#EC4899]">{rw.referralCode}</span>
                            </div>
                            <div className="text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                              {isBn ? `মাসিক ব্যবহার: ${monthlyCount}/${monthlyLimit}` : `Monthly usage: ${monthlyCount}/${monthlyLimit}`}
                            </div>
                          </td>
                          <td className="p-3.5">
                            <div className="font-semibold text-[var(--admin-text)]">{rw.referredCustomerName}</div>
                            <div className="text-[11px] font-mono text-[var(--admin-text-muted)]">{rw.referredCustomerPhone}</div>
                          </td>
                          <td className="p-3.5 text-right font-mono font-medium text-[var(--admin-text)] tabular-nums">
                            ৳{rw.orderAmount.toLocaleString()}
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold text-emerald-600 tabular-nums">
                            +৳{rw.discountAmount}
                          </td>
                          <td className="p-3.5">{renderRewardStatusBadge(rw)}</td>
                          <td className="p-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingReward(rw)}
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] hover:bg-[#831843] hover:text-white cursor-pointer"
                                title="View Reward Details"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {(rw.status === 'Pending' || rw.status === 'Qualified') ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApproveWithValidation(rw)}
                                    title={
                                      blockedByDelivery
                                        ? isBn
                                          ? 'অর্ডার ডেলিভার্ড হলে তবেই অনুমোদনযোগ্য'
                                          : 'Order must be Delivered before reward unlock'
                                        : blockedByCap
                                        ? isBn
                                          ? 'মাসিক ৫টি সীমা পূর্ণ'
                                          : 'Monthly cap reached'
                                        : undefined
                                    }
                                    className={`px-2.5 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                      blockedByDelivery || blockedByCap
                                        ? 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    }`}
                                  >
                                    {isBn ? 'অনুমোদন' : 'Approve'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setRejectingRewardId(rw.id)}
                                    className="px-2.5 py-1 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                                  >
                                    {isBn ? 'বাতিল' : 'Reject'}
                                  </button>
                                </>
                              ) : (
                                <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'রেকর্ডেড' : 'Recorded'}</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 4. SETTINGS & CAMPAIGN RULES TAB */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] p-6 space-y-6">
          <div className="border-b border-[var(--admin-border)] pb-4 flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Sliders className="w-5 h-5 text-[#EC4899]" />
                <span>{isBn ? 'রেফারেল ক্যাম্পেইন রুলস ও সীমা' : 'Referral Rules & Monthly Cap Configuration'}</span>
              </h3>
              <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
                {isBn
                  ? 'ডিসকাউন্ট হার, মাসিক রেফারেল সীমা ও ডেলিভারি আনলক নিয়ম নির্ধারণ করুন'
                  : 'Configure percentage discount, monthly referral cap (max 5/month), and delivery unlock triggers'}
              </p>
            </div>
            {isSavedMsg && (
              <span className="px-3 py-1 rounded-xl bg-emerald-500/20 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                {isBn ? 'সংরক্ষিত!' : 'Saved'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <span className="text-xs font-bold text-[var(--admin-text)] block">
                  {isBn ? 'রেফারেল সিস্টেম চালু রাখুন' : 'Enable Referral Program'}
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)] block">
                  {isBn ? 'ওয়েবসাইট ও ড্যাশবোর্ডে ইউনিক লিংক কাজ করবে' : 'Enable unique customer links and auto credits'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={cfgState.isEnabled}
                onChange={(e) => setCfgState({ ...cfgState, isEnabled: e.target.checked })}
                className="w-5 h-5 accent-[#831843] rounded cursor-pointer"
              />
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? 'রেফারেল ডিসকাউন্ট হার (%)' : 'Default Referral Discount (%)'}
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={cfgState.discountPercentage}
                  onChange={(e) => setCfgState({ ...cfgState, discountPercentage: Number(e.target.value) || 5 })}
                  className="w-24 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-bold font-mono focus:outline-none focus:border-[#831843]"
                />
                <span className="text-xs text-[var(--admin-text-muted)]">{isBn ? '% (ডিফল্ট: ৫%)' : '% (Default: 5%)'}</span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? 'ন্যূনতম অর্ডার মূল্য (৳)' : 'Minimum Order Amount (৳)'}
              </label>
              <input
                type="number"
                value={cfgState.minimumOrderAmount}
                onChange={(e) => setCfgState({ ...cfgState, minimumOrderAmount: Number(e.target.value) || 0 })}
                className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-mono focus:outline-none focus:border-[#831843]"
              />
            </div>

            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="text-xs font-bold text-[var(--admin-text)] block">
                {isBn ? 'মাসিক সর্বোচ্চ রেফারেল / গ্রাহক (সর্বোচ্চ ৫)' : 'Max Referrals Per Customer / Month (Cap 5)'}
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={Math.min(5, cfgState.usageLimitPerCustomer || 5)}
                onChange={(e) =>
                  setCfgState({
                    ...cfgState,
                    usageLimitPerCustomer: Math.min(5, Math.max(1, Number(e.target.value) || 5)),
                  })
                }
                className="w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl px-3 py-1.5 text-xs text-[var(--admin-text)] font-mono focus:outline-none focus:border-[#831843]"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <span className="text-xs font-bold text-[var(--admin-text)] block">
                  {isBn ? 'ডেলিভার্ড হওয়ার পর রিওয়ার্ড আনলক' : 'Reward Unlocks Only After Delivery'}
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)] block">
                  {isBn ? 'অর্ডার Delivered হলে ক্রেডিট যুক্ত হবে' : 'Prevents discount payout on cancelled/returned orders'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={cfgState.rewardAfterDelivery}
                onChange={(e) => setCfgState({ ...cfgState, rewardAfterDelivery: e.target.checked })}
                className="w-5 h-5 accent-[#831843] rounded cursor-pointer"
              />
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
              <div>
                <span className="text-xs font-bold text-[var(--admin-text)] block">
                  {isBn ? 'কুপনের সাথে সমন্বয় অনুমোদন' : 'Allow Promo Coupon Combination'}
                </span>
                <span className="text-[11px] text-[var(--admin-text-muted)] block">
                  {isBn ? 'অতিরিক্ত প্রোমো কোডের সাথে ব্যবহারযোগ্য কি না' : 'Allow combining referral credit with promo vouchers'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={cfgState.allowCouponCombination}
                onChange={(e) => setCfgState({ ...cfgState, allowCouponCombination: e.target.checked })}
                className="w-5 h-5 accent-[#831843] rounded cursor-pointer"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4 border-t border-[var(--admin-border)]">
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#831843] hover:bg-[#6B1236] text-white font-bold text-xs transition-all cursor-pointer shadow-sm"
            >
              {isBn ? 'সেটিংস সংরক্ষণ করুন' : 'Save Referral Rules'}
            </button>
          </div>
        </form>
      )}

      {/* Confirm Reject Reward Modal */}
      <ConfirmActionModal
        open={Boolean(rejectingRewardId)}
        title={isBn ? 'রেফারেল রিওয়ার্ড বাতিল নিশ্চিত করুন' : 'Reject Referral Reward'}
        description={
          isBn
            ? 'এই রেফারেল রিওয়ার্ড দাবিটি বাতিল করার কারণ লিখুন।'
            : 'Provide an audit reason for rejecting this referral reward claim.'
        }
        confirmLabel={isBn ? 'বাতিল নিশ্চিত করুন' : 'Confirm Reject'}
        cancelLabel={isBn ? 'বন্ধ করুন' : 'Cancel'}
        tone="danger"
        requireReason
        reasonPlaceholder="e.g. Cancelled order or invalid self-referral"
        onConfirm={(reason) => {
          if (rejectingRewardId) {
            onRejectReward(rejectingRewardId, reason || 'Rejected by admin');
            setRejectingRewardId(null);
          }
        }}
        onCancel={() => setRejectingRewardId(null)}
      />

      {/* View Reward Modal */}
      {viewingReward && (
        <div
          onClick={() => setViewingReward(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h4 className="text-sm font-bold text-[#831843]">
                Referral Record — {viewingReward.id}
              </h4>
              <button type="button" onClick={() => setViewingReward(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Referrer</div>
                <div className="font-bold">{viewingReward.referrerName}</div>
                <div className="font-mono text-[var(--admin-text-muted)]">{viewingReward.referrerPhone}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Referred Customer</div>
                <div className="font-bold">{viewingReward.referredCustomerName}</div>
                <div className="font-mono text-[var(--admin-text-muted)]">{viewingReward.referredCustomerPhone}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Referral Code</div>
                <div className="font-mono font-bold text-[#831843]">{viewingReward.referralCode}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Order Reference</div>
                <div className="font-mono font-bold">#{viewingReward.orderId} (৳{viewingReward.orderAmount.toLocaleString()})</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Reward Amount</div>
                <div className="font-mono font-bold text-emerald-600">+৳{viewingReward.discountAmount}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase text-[var(--admin-text-muted)]">Status &amp; Date</div>
                <div className="flex items-center gap-2 mt-0.5">
                  {renderRewardStatusBadge(viewingReward)}
                  <span className="font-mono text-[10px] text-[var(--admin-text-muted)]">
                    {(viewingReward.createdAt || '').slice(0, 10)}
                  </span>
                </div>
              </div>
            </div>
            {viewingReward.rejectionReason && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300">
                <span className="font-bold">Rejection Note:</span> {viewingReward.rejectionReason}
              </div>
            )}
            <div className="flex justify-end pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setViewingReward(null)}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Referrer Modal */}
      {viewingReferrer && (
        <div
          onClick={() => setViewingReferrer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-xs shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h4 className="text-sm font-bold text-[#831843]">Referrer Code Details</h4>
              <button type="button" onClick={() => setViewingReferrer(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2">
              <div className="font-bold text-sm">{viewingReferrer.referrerName}</div>
              <div className="font-mono text-[var(--admin-text-muted)]">{viewingReferrer.referrerPhone}</div>
              <div className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] font-mono">
                <div>Code: <span className="font-bold text-[#831843]">{viewingReferrer.referralCode}</span></div>
                <div className="truncate text-[11px] mt-1">{viewingReferrer.referralLink}</div>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)] text-center">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Successful</div>
                  <div className="font-bold text-sm">{viewingReferrer.successfulReferrals}</div>
                </div>
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)] text-center">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Earned</div>
                  <div className="font-bold text-sm font-mono">৳{viewingReferrer.totalDiscountEarned}</div>
                </div>
                <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)] text-center">
                  <div className="text-[10px] text-[var(--admin-text-muted)]">Available</div>
                  <div className="font-bold text-sm font-mono text-emerald-600">৳{viewingReferrer.availableDiscount}</div>
                </div>
              </div>
            </div>
            <div className="flex justify-end pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setViewingReferrer(null)}
                className="px-4 py-1.5 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Balance Adjust Modal */}
      {adjustingReferrer && (
        <div
          onClick={() => setAdjustingReferrer(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 rounded-2xl space-y-4 text-[var(--admin-text)] shadow-xl"
          >
            <h4 className="text-base font-bold text-[#831843]">
              {isBn
                ? `${adjustingReferrer.referrerName}-এর ব্যালেন্স সংশোধন`
                : `Adjust Balance: ${adjustingReferrer.referrerName}`}
            </h4>
            <div>
              <label className="text-xs text-[var(--admin-text-muted)] block mb-1">
                {isBn ? 'নতুন উপলব্ধ ডিসকাউন্ট ব্যালেন্স (৳)' : 'New Available Discount Credit (৳)'}
              </label>
              <input
                type="number"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl p-3 text-xs text-[var(--admin-text)] font-bold font-mono focus:outline-none focus:border-[#831843]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdjustingReferrer(null)}
                className="px-4 py-2 rounded-xl text-xs bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onAdjustDiscount(adjustingReferrer.id, Number(adjustAmount) || 0);
                  setAdjustingReferrer(null);
                }}
                className="px-4 py-2 rounded-xl text-xs bg-[#831843] hover:bg-[#6B1236] text-white font-bold cursor-pointer"
              >
                {isBn ? 'ব্যালেন্স আপডেট করুন' : 'Update Balance'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
