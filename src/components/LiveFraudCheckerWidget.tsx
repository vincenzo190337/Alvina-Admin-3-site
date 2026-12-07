import React, { useState, useEffect } from 'react';
import { checkCustomerFraud, normalizeBdPhone } from '../utils/fraudChecker';
import { checkCustomerFraudOnServer } from '../services/api/backendSyncService';
import { isDemoModeActive } from '../utils/storage';
import { CourierFraudReport, CrmCustomer, Language } from '../types';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Search,
  CheckCircle2,
  XCircle,
} from 'lucide-react';

interface LiveFraudCheckerWidgetProps {
  initialPhone?: string;
  onSelectPhone?: (phone: string) => void;
  crmCustomers?: CrmCustomer[];
  lang?: Language;
  compact?: boolean;
}

export const LiveFraudCheckerWidget: React.FC<LiveFraudCheckerWidgetProps> = ({
  initialPhone = '',
  onSelectPhone,
  crmCustomers,
  lang = 'en',
  compact = false,
}) => {
  const [phoneNumber, setPhoneNumber] = useState(initialPhone);
  const [report, setReport] = useState<CourierFraudReport | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (initialPhone) {
      setPhoneNumber(initialPhone);
    }
  }, [initialPhone]);

  useEffect(() => {
    const clean = normalizeBdPhone(phoneNumber);
    if (isDemoModeActive()) {
      setLoading(false);
      if (clean.length >= 6) {
        setReport(checkCustomerFraud(clean, crmCustomers));
      } else {
        setReport(null);
      }
      return;
    }

    if (clean.length < 11) {
      setReport(null);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      void checkCustomerFraudOnServer(clean).then((res) => {
        if (cancelled) return;
        setLoading(false);
        if (res.ok && res.report) {
          setReport(res.report);
        } else {
          setReport(null);
        }
      });
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [phoneNumber, crmCustomers]);

  const isBn = lang === 'bn';
  const showReport = Boolean(report && normalizeBdPhone(phoneNumber).length >= (isDemoModeActive() ? 8 : 11));

  return (
    <div
      className={`rounded-2xl border transition-all ${
        report?.riskLevel === 'High'
          ? 'bg-[var(--admin-error-bg)] border-[var(--admin-error-border)]'
          : report?.riskLevel === 'Moderate'
          ? 'bg-[var(--admin-warning-bg)] border-[var(--admin-warning-border)]'
          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
      } ${compact ? 'p-3 space-y-2.5' : 'p-4 space-y-3'}`}
    >
      {/* Compact Header + Phone Search Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              report?.riskLevel === 'High'
                ? 'bg-[#ff4264]/15 text-[var(--admin-error-text)]'
                : report?.riskLevel === 'Moderate'
                ? 'bg-[#f59e0b]/15 text-[#fbbf24]'
                : 'bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]'
            }`}
          >
            {report?.riskLevel === 'High' ? (
              <ShieldAlert className="w-4 h-4 text-[var(--admin-error-text)]" />
            ) : report?.riskLevel === 'Moderate' ? (
              <AlertTriangle className="w-4 h-4 text-[#f59e0b]" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-[#36c98b]" />
            )}
          </div>
          <h3 className="text-xs sm:text-sm font-bold text-[var(--admin-text)] whitespace-nowrap">
            {isBn ? 'লাইভ কুরিয়ার ফ্রড চেকার' : 'Live Courier Fraud Checker'}
          </h3>
          {loading && (
            <span className="text-[10px] font-mono text-[var(--admin-text-muted)]">
              {isBn ? 'যাচাই চলছে...' : 'Checking...'}
            </span>
          )}
          {report && (
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${
                report.riskLevel === 'High'
                  ? 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border border-[var(--admin-error-border)]'
                  : report.riskLevel === 'Moderate'
                  ? 'bg-[var(--admin-warning-bg)] text-[#fcd34d] border border-[#f59e0b]/40'
                  : 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border border-[#10b981]/40'
              }`}
            >
              {report.riskLevel === 'High' && <XCircle className="w-3 h-3" />}
              {report.riskLevel === 'Moderate' && <AlertTriangle className="w-3 h-3" />}
              {report.riskLevel === 'Safe' && <CheckCircle2 className="w-3 h-3" />}
              <span>
                {report.riskLevel === 'High'
                  ? isBn ? 'উচ্চ ঝুঁকি' : 'High Risk'
                  : report.riskLevel === 'Moderate'
                  ? isBn ? 'মাঝারি ঝুঁকি' : 'Moderate Risk'
                  : isBn ? 'নিরাপদ' : 'Safe'}
              </span>
            </span>
          )}
        </div>

        {/* Compact Phone Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={phoneNumber}
            onChange={(e) => {
              setPhoneNumber(e.target.value);
              if (onSelectPhone) onSelectPhone(e.target.value);
            }}
            placeholder={isBn ? 'ফোন নম্বর লিখুন...' : 'Enter phone number...'}
            className="w-full pl-8 pr-14 py-1.5 bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-xl text-xs font-mono text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] outline-none"
          />
          {phoneNumber && (
            <button
              type="button"
              onClick={() => {
                setPhoneNumber('');
                if (onSelectPhone) onSelectPhone('');
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] bg-[var(--admin-surface-alt)] px-1.5 py-0.5 rounded cursor-pointer"
            >
              {isBn ? 'মুছুন' : 'Clear'}
            </button>
          )}
        </div>
      </div>

      {/* Compact Live Result Summary (No Courier Names) */}
      {showReport && report && (
        <div className="space-y-2 pt-2 border-t border-[var(--admin-border)]">
          <div className="grid grid-cols-4 gap-2">
            <div className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <span className="text-[10px] text-[var(--admin-text-muted)] block">
                {isBn ? 'মোট' : 'Total'}
              </span>
              <span className="text-sm font-bold font-mono text-[var(--admin-text)] tabular-nums">
                {report.totalParcels}
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <span className="text-[10px] text-[var(--admin-success-text)] block">
                {isBn ? 'সফল' : 'Delivered'}
              </span>
              <span className="text-sm font-bold font-mono text-[#36c98b] tabular-nums">
                {report.delivered}
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <span className="text-[10px] text-[var(--admin-error-text)] block">
                {isBn ? 'বাতিল' : 'Cancelled'}
              </span>
              <span className="text-sm font-bold font-mono text-[var(--admin-error-text)] tabular-nums">
                {report.cancelled}
              </span>
            </div>
            <div className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
              <span className="text-[10px] text-[var(--admin-text-muted)] block">
                {isBn ? 'রেট' : 'Success'}
              </span>
              <span
                className={`text-sm font-bold font-mono tabular-nums ${
                  report.deliveryRate >= 80
                    ? 'text-[#36c98b]'
                    : report.deliveryRate >= 60
                    ? 'text-[#f59e0b]'
                    : 'text-[var(--admin-error-text)]'
                }`}
              >
                {report.deliveryRate}%
              </span>
            </div>
          </div>

          <div className="h-1.5 w-full bg-[var(--admin-surface)] rounded-full overflow-hidden flex">
            <div
              style={{ width: `${report.deliveryRate}%` }}
              className={`h-full ${
                report.deliveryRate >= 80
                  ? 'bg-[#36c98b]'
                  : report.deliveryRate >= 60
                  ? 'bg-[#f59e0b]'
                  : 'bg-[#ff4264]'
              } transition-all duration-300`}
            />
            <div
              style={{ width: `${100 - report.deliveryRate}%` }}
              className="h-full bg-[#ff4264]/30"
            />
          </div>
        </div>
      )}
    </div>
  );
};
