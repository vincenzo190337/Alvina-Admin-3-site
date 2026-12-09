import React, { useState, useEffect } from 'react';
import {
  User,
  Lock,
  ArrowRight,
  ShieldCheck,
  Eye,
  EyeOff,
  KeyRound,
  Unlock,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import { Language } from '../types';
import { ALVINA_BRAND_LOGO } from '../constants/brand';
import {
  checkPasswordResetStatus,
  completePasswordReset,
  requestPasswordReset,
} from '../services/api/backendSyncService';

type AuthAttemptResult = boolean | { ok: boolean; error?: string; setupRequired?: boolean };

interface LoginViewProps {
  onLogin: (user: string, pass: string) => Promise<AuthAttemptResult> | AuthAttemptResult;
  onSetupAdmin?: (user: string, pass: string) => Promise<AuthAttemptResult> | AuthAttemptResult;
  onEnterWithoutPassword?: () => Promise<AuthAttemptResult> | AuthAttemptResult;
  setupRequired?: boolean;
  passwordProtectionEnabled?: boolean;
  lang?: Language;
}

const PENDING_RESET_STORAGE_KEY = 'alvina_pending_pwd_reset';

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onSetupAdmin,
  onEnterWithoutPassword,
  setupRequired = false,
  passwordProtectionEnabled = false,
  lang = 'en',
}) => {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSetupMode, setIsSetupMode] = useState<boolean>(setupRequired);
  const [viewMode, setViewMode] = useState<'login' | 'forgot'>('login');
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  // Forgot / Admin-approved password reset state
  const [resetIdentifier, setResetIdentifier] = useState('');
  const [resetReason, setResetReason] = useState('');
  const [resetRequestId, setResetRequestId] = useState('');
  const [resetStatus, setResetStatus] = useState<'none' | 'Pending' | 'Approved' | 'Rejected' | 'Completed'>('none');
  const [resetDecisionNote, setResetDecisionNote] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [showResetNewPwd, setShowResetNewPwd] = useState(false);
  const [showResetConfirmPwd, setShowResetConfirmPwd] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const isBn = lang === 'bn';

  useEffect(() => {
    setIsSetupMode(setupRequired);
  }, [setupRequired]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PENDING_RESET_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed?.requestId) setResetRequestId(String(parsed.requestId));
        if (parsed?.identifier) setResetIdentifier(String(parsed.identifier));
        if (parsed?.status) setResetStatus(parsed.status);
      }
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  const handleEnterWithoutPassword = async () => {
    if (!onEnterWithoutPassword) return;
    setError('');
    setUnlocking(true);
    try {
      const res = await onEnterWithoutPassword();
      const ok = typeof res === 'boolean' ? res : res.ok;
      if (!ok) {
        setError(
          (typeof res === 'object' && res.error) ||
            (isBn ? 'ড্যাশবোর্ডে প্রবেশ করা যায়নি।' : 'Could not enter dashboard without password.')
        );
      }
    } finally {
      setUnlocking(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    if (isSetupMode && onSetupAdmin) {
      if (user.trim().length < 2) {
        setError(isBn ? 'কমপক্ষে ২ অক্ষরের ইউজার আইডি দিন।' : 'User ID must be at least 2 characters.');
        return;
      }
      if (password.length < 6) {
        setError(isBn ? 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড দিন।' : 'Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError(isBn ? 'দুটি পাসওয়ার্ড মিলছে না।' : 'Passwords do not match.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await onSetupAdmin(user.trim(), password);
        const ok = typeof res === 'boolean' ? res : res.ok;
        if (!ok) {
          const msg = typeof res === 'object' ? res.error : undefined;
          setError(msg || (isBn ? 'অ্যাডমিন অ্যাকাউন্ট তৈরি করা যায়নি।' : 'Unable to create admin account.'));
        }
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const res = await onLogin(user.trim(), password);
      const ok = typeof res === 'boolean' ? res : res.ok;
      if (!ok) {
        if (typeof res === 'object' && res.setupRequired && onSetupAdmin) {
          setIsSetupMode(true);
        }
        const msg = typeof res === 'object' ? res.error : undefined;
        setError(
          msg ||
            (isBn
              ? 'ইউজার আইডি / ইমেইল বা পাসওয়ার্ড সঠিক নয় অথবা অ্যাকাউন্ট নিষ্ক্রিয়।'
              : 'Invalid User ID / Email / Phone or password, or account is inactive.')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    const idClean = resetIdentifier.trim();
    if (!idClean) {
      setError(isBn ? 'আপনার ইউজার আইডি, ইমেইল বা মোবাইল নম্বর দিন।' : 'Enter your User ID, Email, or Phone Number.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await requestPasswordReset(idClean, resetReason.trim());
      if (!res.ok || !res.request) {
        setError(res.error || (isBn ? 'রিসেট রিকোয়েস্ট পাঠানো যায়নি।' : 'Could not send reset request.'));
        return;
      }
      setResetRequestId(res.request.id);
      setResetStatus(res.request.status);
      setResetDecisionNote(res.request.decisionNote || '');
      try {
        localStorage.setItem(
          PENDING_RESET_STORAGE_KEY,
          JSON.stringify({ requestId: res.request.id, identifier: idClean, status: res.request.status })
        );
      } catch {}
      setInfoMsg(
        isBn
          ? 'পাসওয়ার্ড রিসেট রিকোয়েস্ট অ্যাডমিনের কাছে পাঠানো হয়েছে। অ্যাডমিন অনুমতি দিলে নতুন পাসওয়ার্ড সেট করতে পারবেন।'
          : 'Reset request sent to Admin. Once Admin approves, you can set a new password here.'
      );
    } finally {
      setResetBusy(false);
    }
  };

  const handleCheckResetApproval = async () => {
    setError('');
    setInfoMsg('');
    setResetBusy(true);
    try {
      const res = await checkPasswordResetStatus({
        requestId: resetRequestId || undefined,
        identifier: resetIdentifier.trim() || undefined,
      });
      if (!res.ok || !res.request) {
        setError(res.error || (isBn ? 'রিকোয়েস্ট পাওয়া যায়নি।' : 'Reset request not found.'));
        return;
      }
      setResetRequestId(res.request.id);
      setResetStatus(res.request.status);
      setResetDecisionNote(res.request.decisionNote || '');
      try {
        localStorage.setItem(
          PENDING_RESET_STORAGE_KEY,
          JSON.stringify({
            requestId: res.request.id,
            identifier: resetIdentifier.trim(),
            status: res.request.status,
          })
        );
      } catch {}
      if (res.request.status === 'Pending') {
        setInfoMsg(
          isBn
            ? 'এখনো অ্যাডমিন অ্যাপ্রুভ করেননি। অ্যাডমিন স্টাফ প্যানেল থেকে অ্যাপ্রুভ করার পর আবার চেক করুন।'
            : 'Still waiting for Admin approval. Ask an Admin to approve it in Staff Management.'
        );
      } else if (res.request.status === 'Approved') {
        setInfoMsg(
          isBn
            ? 'অ্যাডমিন আপনার পাসওয়ার্ড রিসেট অনুমতি দিয়েছেন! এখন নতুন পাসওয়ার্ড দিন।'
            : 'Admin approved your password reset! Enter your new password below.'
        );
      } else if (res.request.status === 'Rejected') {
        setError(
          res.request.decisionNote ||
            (isBn ? 'অ্যাডমিন এই রিকোয়েস্ট বাতিল করেছেন।' : 'Admin rejected this reset request.')
        );
      }
    } finally {
      setResetBusy(false);
    }
  };

  const handleCompleteReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');
    if (resetNewPwd.length < 6) {
      setError(isBn ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'New password must be at least 6 characters.');
      return;
    }
    if (resetNewPwd !== resetConfirmPwd) {
      setError(isBn ? 'দুটি পাসওয়ার্ড মিলছে না।' : 'Passwords do not match.');
      return;
    }
    setResetBusy(true);
    try {
      const res = await completePasswordReset(resetRequestId, resetNewPwd);
      if (!res.ok) {
        setError(res.error || (isBn ? 'পাসওয়ার্ড পরিবর্তন করা যায়নি।' : 'Could not reset password.'));
        return;
      }
      try {
        localStorage.removeItem(PENDING_RESET_STORAGE_KEY);
      } catch {}
      setResetStatus('Completed');
      setResetNewPwd('');
      setResetConfirmPwd('');
      setViewMode('login');
      setInfoMsg(
        isBn
          ? 'পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।'
          : 'Password updated! Sign in now with your new password.'
      );
    } finally {
      setResetBusy(false);
    }
  };

  return (
    <div className="alvina-admin-root min-h-screen flex items-center justify-center p-4 bg-[var(--admin-bg)] text-[var(--admin-text)] select-none">
      {showSplash ? (
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-20 h-20 rounded-2xl bg-white flex items-center justify-center border border-[var(--admin-border)] p-1.5 shadow-sm">
            <img
              src={ALVINA_BRAND_LOGO}
              alt="ALVINA"
              className="w-full h-full object-contain rounded-xl"
            />
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold tracking-widest text-[var(--admin-text)] font-['Plus_Jakarta_Sans']">
              ALVINA
            </h1>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-7 sm:p-9 shadow-sm">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-[var(--admin-border)] mb-3.5 p-1 shadow-sm">
              {isSetupMode ? (
                <ShieldCheck className="w-6 h-6 text-[var(--admin-accent)]" />
              ) : (
                <img
                  src={ALVINA_BRAND_LOGO}
                  alt="ALVINA"
                  className="w-full h-full object-contain rounded-xl"
                />
              )}
            </div>

            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-bold tracking-tight text-[var(--admin-text)] font-['Plus_Jakarta_Sans']">
                ALVINA
              </span>
            </div>
            <p className="text-xs font-semibold text-[var(--admin-text-muted)] tracking-wider uppercase mt-1">
              {viewMode === 'forgot'
                ? isBn
                  ? 'অ্যাডমিন অনুমোদিত পাসওয়ার্ড রিসেট'
                  : 'Admin-Approved Password Reset'
                : isSetupMode
                ? isBn
                  ? 'প্রথমবার অ্যাডমিন সেটআপ'
                  : 'First-Time Admin Setup'
                : isBn
                ? 'স্টোর ও অ্যাডমিন পোর্টাল'
                : 'Store Management Portal'}
            </p>
          </div>

          {!passwordProtectionEnabled && !isSetupMode && viewMode === 'login' && onEnterWithoutPassword && (
            <div className="mb-5 p-3.5 rounded-xl bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] space-y-2.5 text-center">
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'ড্যাশবোর্ড লগইন পাসওয়ার্ড বর্তমানে বন্ধ আছে। সরাসরি প্রবেশ করুন — পরে Security Settings থেকে পাসওয়ার্ড সেট করতে পারবেন।'
                  : 'Dashboard password lock is currently OFF. Enter directly without a password, or set one later in Security Settings.'}
              </p>
              <button
                type="button"
                disabled={unlocking}
                onClick={handleEnterWithoutPassword}
                className="w-full py-2.5 px-4 rounded-xl font-bold text-xs bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <Unlock className="w-4 h-4" />
                <span>
                  {unlocking
                    ? isBn
                      ? 'ড্যাশবোর্ড খোলা হচ্ছে...'
                      : 'Opening Dashboard...'
                    : isBn
                    ? 'পাসওয়ার্ড ছাড়াই ড্যাশবোর্ডে ঢুকুন (পরে সেট করবেন)'
                    : 'Enter Dashboard Without Password (Set Later)'}
                </span>
              </button>
            </div>
          )}

          {isSetupMode && (
            <div className="mb-5 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] text-center">
              {isBn
                ? 'অনলাইন হোস্টিংয়ের জন্য এখনো কোনো পাসওয়ার্ড সেট করা হয়নি। নিচে আপনার ইউজার আইডি ও পাসওয়ার্ড তৈরি করুন।'
                : 'No online admin password is set yet. Create your User ID and password below to sign in.'}
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-xs text-[var(--admin-error-text)] font-medium text-center">
              {error}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 p-3 rounded-xl bg-[var(--admin-success-bg)] border border-[var(--admin-success-border)] text-xs text-[var(--admin-success-text)] font-medium text-center">
              {infoMsg}
            </div>
          )}

          {viewMode === 'forgot' ? (
            <div className="space-y-4">
              {resetStatus !== 'Approved' ? (
                <form onSubmit={handleRequestReset} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                      {isBn ? 'ইউজার আইডি / মোবাইল নম্বর / ইমেইল' : 'User ID / Phone Number / Email'}
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={resetIdentifier}
                        onChange={(e) => setResetIdentifier(e.target.value)}
                        placeholder={isBn ? 'আপনার আইডি, ইমেইল বা ফোন লিখুন...' : 'Enter your User ID, email, or phone...'}
                        className="w-full pl-10 pr-3.5 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                      {isBn ? 'রিসেট করার কারণ (ঐচ্ছিক)' : 'Reason / Note for Admin (Optional)'}
                    </label>
                    <input
                      type="text"
                      value={resetReason}
                      onChange={(e) => setResetReason(e.target.value)}
                      placeholder={isBn ? 'যেমন: পাসওয়ার্ড ভুলে গেছি' : 'e.g. Forgot password'}
                      className="w-full px-3.5 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>
                      {resetBusy
                        ? isBn
                          ? 'রিকোয়েস্ট পাঠানো হচ্ছে...'
                          : 'Sending Request...'
                        : isBn
                        ? 'অ্যাডমিনের কাছে রিসেট অনুমতি চান'
                        : 'Request Admin Approval'}
                    </span>
                  </button>

                  {resetRequestId && (
                    <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--admin-text-muted)]">
                          {isBn ? 'বর্তমান অবস্থা:' : 'Request Status:'}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded font-bold text-[11px] ${
                            resetStatus === 'Pending'
                              ? 'bg-amber-500/15 text-amber-500'
                              : resetStatus === 'Rejected'
                              ? 'bg-rose-500/15 text-rose-500'
                              : 'bg-emerald-500/15 text-emerald-500'
                          }`}
                        >
                          {resetStatus}
                        </span>
                      </div>
                      {resetDecisionNote && (
                        <div className="text-[11px] text-[var(--admin-text-muted)]">{resetDecisionNote}</div>
                      )}
                      <button
                        type="button"
                        disabled={resetBusy}
                        onClick={handleCheckResetApproval}
                        className="w-full py-2 px-3 rounded-lg border border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-accent)] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[var(--admin-accent)]" />
                        <span>{isBn ? 'অ্যাডমিন অ্যাপ্রুভ করেছে কি না দেখুন' : 'Check Admin Approval Status'}</span>
                      </button>
                    </div>
                  )}
                </form>
              ) : (
                <form onSubmit={handleCompleteReset} className="space-y-3.5">
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-600 flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isBn
                        ? 'অ্যাডমিন অনুমতি দিয়েছেন। নতুন পাসওয়ার্ড সেট করুন।'
                        : 'Admin approved! Enter your new password.'}
                    </span>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                      {isBn ? 'নতুন পাসওয়ার্ড' : 'New Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showResetNewPwd ? 'text' : 'password'}
                        required
                        value={resetNewPwd}
                        onChange={(e) => setResetNewPwd(e.target.value)}
                        placeholder={isBn ? 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড...' : 'Minimum 6 characters...'}
                        className="w-full pl-10 pr-10 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[var(--admin-accent)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetNewPwd((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                        aria-label={showResetNewPwd ? 'Hide password' : 'Show password'}
                      >
                        {showResetNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                      {isBn ? 'নতুন পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm New Password'}
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type={showResetConfirmPwd ? 'text' : 'password'}
                        required
                        value={resetConfirmPwd}
                        onChange={(e) => setResetConfirmPwd(e.target.value)}
                        placeholder={isBn ? 'আবার লিখুন...' : 'Re-enter new password...'}
                        className="w-full pl-10 pr-10 py-2.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[var(--admin-accent)] outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowResetConfirmPwd((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                        aria-label={showResetConfirmPwd ? 'Hide password' : 'Show password'}
                      >
                        {showResetConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={resetBusy}
                    className="w-full py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {resetBusy
                      ? isBn
                        ? 'আপডেট হচ্ছে...'
                        : 'Saving...'
                      : isBn
                      ? 'নতুন পাসওয়ার্ড সেভ করুন'
                      : 'Save New Password'}
                  </button>
                </form>
              )}

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMsg('');
                  setViewMode('login');
                }}
                className="w-full py-2 text-xs font-semibold text-[var(--admin-accent)] hover:underline cursor-pointer"
              >
                {isBn ? '← লগইন পেজে ফিরে যান' : '← Back to Sign In'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                  {isSetupMode
                    ? isBn
                      ? 'নতুন ইউজার আইডি'
                      : 'New Admin User ID'
                    : isBn
                    ? 'ইউজার আইডি / মোবাইল নম্বর / ইমেইল'
                    : 'User ID / Phone Number / Email'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    autoFocus
                    autoComplete="username"
                    value={user}
                    onChange={(e) => setUser(e.target.value)}
                    placeholder={
                      isSetupMode
                        ? 'admin'
                        : isBn
                        ? 'ইউজার আইডি, 01XXXXXXXXX অথবা ইমেইল...'
                        : 'User ID, 01XXXXXXXXX, or email'
                    }
                    className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-[var(--admin-text)]">
                    {isSetupMode ? (isBn ? 'নতুন পাসওয়ার্ড' : 'New Password') : isBn ? 'পাসওয়ার্ড' : 'Password'}
                  </label>
                  {!isSetupMode && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setInfoMsg('');
                        if (!resetIdentifier && user.trim()) {
                          setResetIdentifier(user.trim());
                        }
                        setViewMode('forgot');
                      }}
                      className="text-[11px] font-semibold text-[var(--admin-accent)] hover:underline cursor-pointer"
                    >
                      {isBn ? 'পাসওয়ার্ড ভুলে গেছেন / রিসেট?' : 'Forgot / Reset Password?'}
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isBn ? 'পাসওয়ার্ড লিখুন...' : 'Enter password...'}
                    className="w-full pl-10 pr-10 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] p-1 cursor-pointer"
                    title={showPassword ? (isBn ? 'পাসওয়ার্ড লুকান' : 'Hide password') : isBn ? 'পাসওয়ার্ড দেখুন' : 'Show password'}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isSetupMode && (
                <div>
                  <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                    {isBn ? 'পাসওয়ার্ড নিশ্চিত করুন' : 'Confirm Password'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder={isBn ? 'আবার পাসওয়ার্ড লিখুন...' : 'Re-enter password...'}
                      className="w-full pl-10 pr-10 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[var(--admin-accent)] outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] p-1 cursor-pointer"
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-[var(--admin-accent)] hover:bg-[var(--admin-accent-hover)] text-white keep-white transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
              >
                <span>
                  {submitting
                    ? isBn
                      ? 'যাচাই হচ্ছে...'
                      : 'Please wait...'
                    : isSetupMode
                    ? isBn
                      ? 'অ্যাডমিন তৈরি করে লগইন করুন'
                      : 'Create Admin & Sign In'
                    : isBn
                    ? 'লগইন করুন'
                    : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
};

