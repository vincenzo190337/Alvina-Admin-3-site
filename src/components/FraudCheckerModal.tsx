import React, { useState, useEffect } from 'react';
import { Order, CrmCustomer, CourierFraudReport } from '../types';
import { Language, t } from '../utils/i18n';
import { checkCustomerFraudOnServer } from '../services/api/backendSyncService';
import { normalizeBdPhone } from '../utils/fraudChecker';
import { isDemoModeActive } from '../utils/storage';
import {
  ShieldAlert,
  Search,
  CheckCircle2,
  XCircle,
  Truck,
  AlertTriangle,
  X,
  Phone,
  Loader2,
} from 'lucide-react';

interface FraudCheckerModalProps {
  orders: Order[];
  customers: CrmCustomer[];
  language: Language;
  onClose: () => void;
  onToggleBlacklist: (customerId: number) => void;
}

export const FraudCheckerModal: React.FC<FraudCheckerModalProps> = ({
  orders,
  customers,
  language,
  onClose,
  onToggleBlacklist,
}) => {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [serverReport, setServerReport] = useState<CourierFraudReport | null>(null);
  const [loadingServer, setLoadingServer] = useState(false);
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const demoMode = isDemoModeActive();

  // Normalize phone digits
  const cleanPhone = normalizeBdPhone(phoneNumber);

  // Search matching in CRM & Orders
  const matchedCustomer = customers.find(
    (c) => c.phone.replace(/\D/g, '').includes(cleanPhone) && cleanPhone.length >= 6
  );

  const matchedOrders = orders.filter((o) =>
    o.phone.replace(/\D/g, '').includes(cleanPhone) && cleanPhone.length >= 6
  );

  // Calculate live parcel statistics
  const localDelivered = matchedOrders.filter((o) => o.status === 'Delivered').length;
  const localCancelled = matchedOrders.filter((o) => ['Cancelled', 'Returned'].includes(o.status)).length;

  useEffect(() => {
    if (demoMode) {
      setServerReport(null);
      setServerError('');
      setLoadingServer(false);
      return;
    }
    if (cleanPhone.length < 11) {
      setServerReport(null);
      setServerError('');
      setLoadingServer(false);
      return;
    }
    let cancelled = false;
    setLoadingServer(true);
    setServerError('');
    const timer = setTimeout(() => {
      void checkCustomerFraudOnServer(cleanPhone).then((res) => {
        if (cancelled) return;
        setLoadingServer(false);
        if (res.ok && res.report) {
          setServerReport(res.report);
        } else {
          setServerReport(null);
          setServerError(res.error || 'Could not retrieve fraud check record.');
        }
      });
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanPhone, demoMode]);

  // Simulate historical BD courier statistics strictly in Demo Mode
  const getDemoCourierStats = () => {
    if (!demoMode || !cleanPhone || cleanPhone.length < 6) return null;

    const seed = cleanPhone.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    const isBadCustomer = cleanPhone.endsWith('22') || cleanPhone.endsWith('00') || Boolean(matchedCustomer?.isBlacklisted);

    const steadfastDelivered = isBadCustomer ? 0 : (seed % 5) + (localDelivered > 0 ? localDelivered : 1);
    const steadfastCancelled = isBadCustomer ? 3 : (seed % 3 === 0 ? 1 : 0);

    const pathaoDelivered = isBadCustomer ? 1 : (seed % 4) + 1;
    const pathaoCancelled = isBadCustomer ? 2 : (seed % 4 === 0 ? 1 : 0);

    const redxDelivered = isBadCustomer ? 0 : seed % 3;
    const redxCancelled = isBadCustomer ? 2 : (seed % 5 === 0 ? 1 : 0);

    const ecourierDelivered = isBadCustomer ? 0 : 1;
    const ecourierCancelled = isBadCustomer ? 1 : 0;

    const totalDelivered = steadfastDelivered + pathaoDelivered + redxDelivered + ecourierDelivered;
    const totalCancelled = steadfastCancelled + pathaoCancelled + redxCancelled + ecourierCancelled;
    const totalParcels = totalDelivered + totalCancelled;
    const successRate = totalParcels > 0 ? Math.round((totalDelivered / totalParcels) * 100) : 0;

    let riskLevel: 'Safe' | 'Moderate' | 'High Risk' = 'Safe';
    if (successRate < 60 || totalCancelled >= 3 || Boolean(matchedCustomer?.isBlacklisted)) {
      riskLevel = 'High Risk';
    } else if (successRate < 85 || totalCancelled >= 1) {
      riskLevel = 'Moderate';
    }

    return {
      totalParcels,
      totalDelivered,
      totalCancelled,
      successRate,
      riskLevel,
      couriers: [
        { name: 'Steadfast Courier', delivered: steadfastDelivered, cancelled: steadfastCancelled },
        { name: 'Pathao Courier', delivered: pathaoDelivered, cancelled: pathaoCancelled },
        { name: 'RedX Logistics', delivered: redxDelivered, cancelled: redxCancelled },
        { name: 'eCourier BD', delivered: ecourierDelivered, cancelled: ecourierCancelled },
      ],
    };
  };

  const stats = demoMode
    ? getDemoCourierStats()
    : serverReport
    ? {
        totalParcels: serverReport.totalParcels,
        totalDelivered: serverReport.delivered,
        totalCancelled: serverReport.cancelled,
        successRate: Math.round(serverReport.deliveryRate),
        riskLevel: (serverReport.riskLevel === 'High' ? 'High Risk' : serverReport.riskLevel) as
          | 'Safe'
          | 'Moderate'
          | 'High Risk',
        couriers: [
          { name: 'Steadfast Courier', ...serverReport.courierBreakdown.steadfast },
          { name: 'Pathao Courier', ...serverReport.courierBreakdown.pathao },
          { name: 'RedX Logistics', ...serverReport.courierBreakdown.redx },
          { name: 'Paperfly', ...serverReport.courierBreakdown.paperfly },
          { name: 'eCourier BD', ...serverReport.courierBreakdown.ecourier },
        ],
      }
    : null;

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);
    if (!demoMode && cleanPhone.length >= 8) {
      setLoadingServer(true);
      setServerError('');
      const res = await checkCustomerFraudOnServer(cleanPhone);
      setLoadingServer(false);
      if (res.ok && res.report) {
        setServerReport(res.report);
      } else {
        setServerReport(null);
        setServerError(res.error || 'Could not retrieve fraud check record.');
      }
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#070B12]/70 backdrop-blur-sm animate-in fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#60A5FA]" />
            <h3 className="font-bold text-[var(--admin-text)] text-base">
              {t('fraudTitle', language)}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Box */}
        <div className="p-5 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] space-y-2">
          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <div className="relative flex-1">
              <Phone className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={phoneNumber}
                onChange={(e) => {
                  setPhoneNumber(e.target.value);
                  setHasSearched(true);
                }}
                placeholder={t('fraudInputPlaceholder', language)}
                className="w-full pl-9 pr-3 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] text-sm focus:border-[#2563EB] outline-none font-mono"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors flex items-center gap-1.5 shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>{t('checkNow', language)}</span>
            </button>
          </form>
          {demoMode && (
            <div className="flex items-center gap-2 text-[11px] text-[var(--admin-text-muted)]">
              <span>{language === 'bn' ? 'ডেমো পরীক্ষা করতে লিখুন:' : 'Try demo numbers:'}</span>
              <button
                type="button"
                onClick={() => {
                  setPhoneNumber('01711987654');
                  setHasSearched(true);
                }}
                className="text-[#36c98b] underline font-mono"
              >
                01711987654 (Safe)
              </button>
              <span>·</span>
              <button
                type="button"
                onClick={() => {
                  setPhoneNumber('01988001122');
                  setHasSearched(true);
                }}
                className="text-[var(--admin-error-text)] underline font-mono"
              >
                01988001122 (Fraud)
              </button>
            </div>
          )}
        </div>

        {/* Results Area */}
        <div className="p-5 flex-1 overflow-y-auto space-y-5">
          {loadingServer ? (
            <div className="py-12 flex flex-col items-center justify-center gap-2 text-xs text-[var(--admin-text-muted)] border border-dashed border-[var(--admin-border)] rounded-2xl">
              <Loader2 className="w-5 h-5 animate-spin text-[#60A5FA]" />
              <span>{language === 'bn' ? 'কুরিয়ার ও স্টোর রেকর্ড যাচাই করা হচ্ছে...' : 'Checking live courier & store order history...'}</span>
            </div>
          ) : serverError ? (
            <div className="py-10 px-4 text-center text-xs text-[var(--admin-error-text)] border border-[var(--admin-error-border)] bg-[var(--admin-error-bg)] rounded-2xl">
              {serverError}
            </div>
          ) : !stats ? (
            <div className="py-12 text-center text-xs text-[var(--admin-text-muted)] border border-dashed border-[var(--admin-border)] rounded-2xl">
              {language === 'bn'
                ? 'উপরের বক্সে ১১ ডিজিটের মোবাইল নম্বর লিখলে কুরিয়ার ডেলিভারি ও ক্যান্সেলেশন হিস্ট্রি প্রদর্শিত হবে।'
                : 'Enter an 11-digit mobile number above to inspect delivery success and courier return history.'}
            </div>
          ) : (
            <>
              {/* Risk Banner */}
              <div
                className={`p-4 rounded-xl border flex items-center justify-between gap-3 ${
                  stats.riskLevel === 'Safe'
                    ? 'bg-[var(--admin-success-bg)] border-[var(--admin-success-border)] text-[var(--admin-success-text)]'
                    : stats.riskLevel === 'Moderate'
                    ? 'bg-[var(--admin-warning-bg)] border-[var(--admin-warning-border)] text-[var(--admin-warning-text)]'
                    : 'bg-[var(--admin-error-bg)] border-[var(--admin-error-border)] text-[var(--admin-error-text)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {stats.riskLevel === 'Safe' && <CheckCircle2 className="w-6 h-6 text-[#36c98b] shrink-0" />}
                  {stats.riskLevel === 'Moderate' && <AlertTriangle className="w-6 h-6 text-[#eab308] shrink-0" />}
                  {stats.riskLevel === 'High Risk' && <XCircle className="w-6 h-6 text-[var(--admin-error-text)] shrink-0" />}
                  <div>
                    <div className="font-bold text-sm">
                      {stats.riskLevel === 'Safe'
                        ? t('riskSafe', language)
                        : stats.riskLevel === 'Moderate'
                        ? t('riskModerate', language)
                        : t('riskHigh', language)}
                    </div>
                    <div className="text-xs opacity-90 mt-0.5">
                      {language === 'bn'
                        ? `এই নম্বরে সার্বিক সাকসেস রেট: ${stats.successRate}%`
                        : `Overall delivery success rate: ${stats.successRate}%`}
                    </div>
                  </div>
                </div>

                {matchedCustomer && (
                  <button
                    onClick={() => onToggleBlacklist(matchedCustomer.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold shrink-0 transition-colors ${
                      matchedCustomer.isBlacklisted
                        ? 'bg-[#ff6b83] text-black'
                        : 'bg-black/30 hover:bg-[#070B12]/70 text-[var(--admin-text)]'
                    }`}
                  >
                    {matchedCustomer.isBlacklisted
                      ? language === 'bn'
                        ? 'ব্লকলিস্টেড'
                        : 'Blacklisted'
                      : language === 'bn'
                      ? 'ব্লক করুন'
                      : 'Block Number'}
                  </button>
                )}
              </div>

              {/* 3 Metric Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center">
                  <span className="text-[11px] text-[var(--admin-text-muted)] block">{t('totalParcels', language)}</span>
                  <span className="text-xl font-bold text-[var(--admin-text)] font-mono mt-1 block tabular-nums">
                    {stats.totalParcels}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center">
                  <span className="text-[11px] text-[#36c98b] block">{t('receivedParcels', language)}</span>
                  <span className="text-xl font-bold text-[#36c98b] font-mono mt-1 block tabular-nums">
                    {stats.totalDelivered}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center">
                  <span className="text-[11px] text-[var(--admin-error-text)] block">{t('cancelledParcels', language)}</span>
                  <span className="text-xl font-bold text-[var(--admin-error-text)] font-mono mt-1 block tabular-nums">
                    {stats.totalCancelled}
                  </span>
                </div>
              </div>

              {/* Courier Breakdown Table */}
              <div className="rounded-xl border border-[var(--admin-border)] bg-[var(--admin-surface-alt)] overflow-hidden">
                <div className="p-3 border-b border-[var(--admin-border)] font-semibold text-[var(--admin-text)] text-xs flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#60A5FA]" />
                  <span>{t('courierBreakdown', language)}</span>
                </div>
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                      <th className="py-2 px-3">Courier Partner</th>
                      <th className="py-2 px-3 text-center">Received (ডেলিভার্ড)</th>
                      <th className="py-2 px-3 text-center">Cancelled (বাতিল/রিটার্ন)</th>
                      <th className="py-2 px-3 text-right">Return Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--admin-border)]">
                    {stats.couriers.map((cr, idx) => {
                      const totalC = cr.delivered + cr.cancelled;
                      const returnRate = totalC > 0 ? Math.round((cr.cancelled / totalC) * 100) : 0;
                      return (
                        <tr key={idx} className="hover:bg-[var(--admin-soft-bg)]">
                          <td className="py-2.5 px-3 font-medium text-[var(--admin-text)]">{cr.name}</td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-[#36c98b] tabular-nums">
                            {cr.delivered}
                          </td>
                          <td className="py-2.5 px-3 text-center font-mono font-bold text-[var(--admin-error-text)] tabular-nums">
                            {cr.cancelled}
                          </td>
                          <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                returnRate > 30
                                  ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                                  : 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                              }`}
                            >
                              {returnRate}%
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Internal Store Orders Link */}
              {matchedOrders.length > 0 && (
                <div className="p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs">
                  <span className="font-bold text-[var(--admin-soft-text)] block mb-1">
                    আমাদের স্টোরে পূর্ববর্তী অর্ডার ({matchedOrders.length} টি):
                  </span>
                  <div className="space-y-1 text-[var(--admin-text)]">
                    {matchedOrders.map((o) => (
                      <div key={o.id} className="flex justify-between items-center text-[11px]">
                        <span>
                          #{o.id} · {o.items.map((i) => i.name).join(', ')}
                        </span>
                        <span
                          className={`font-semibold ${
                            o.status === 'Delivered'
                              ? 'text-[#36c98b]'
                              : o.status === 'Cancelled'
                              ? 'text-[var(--admin-error-text)]'
                              : 'text-[#60A5FA]'
                          }`}
                        >
                          {o.status} (৳{o.total})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-text)] hover:bg-[var(--admin-soft-bg)]"
          >
            {t('cancel', language)}
          </button>
        </div>
      </div>
    </div>
  );
};
