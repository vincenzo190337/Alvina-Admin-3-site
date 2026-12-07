import React, { useState, useEffect } from 'react';
import { User, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { Language } from '../types';

type AuthAttemptResult = boolean | { ok: boolean; error?: string; setupRequired?: boolean };

interface LoginViewProps {
  onLogin: (user: string, pass: string) => Promise<AuthAttemptResult> | AuthAttemptResult;
  onSetupAdmin?: (user: string, pass: string) => Promise<AuthAttemptResult> | AuthAttemptResult;
  setupRequired?: boolean;
  lang?: Language;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLogin,
  onSetupAdmin,
  setupRequired = false,
  lang = 'en',
}) => {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSetupMode, setIsSetupMode] = useState<boolean>(setupRequired);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const isBn = lang === 'bn';

  useEffect(() => {
    setIsSetupMode(setupRequired);
  }, [setupRequired]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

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
              ? 'ইউজার আইডি বা পাসওয়ার্ড সঠিক নয় অথবা অ্যাকাউন্ট নিষ্ক্রিয়।'
              : 'Invalid User ID or password, or account is inactive.')
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="alvina-admin-root min-h-screen flex items-center justify-center p-4 bg-[var(--admin-bg)] text-[var(--admin-text)] select-none">
      {showSplash ? (
        <div className="flex flex-col items-center justify-center space-y-4">
          <div className="w-20 h-20 rounded-2xl bg-[#0F2342] flex items-center justify-center border border-[#0A1830]">
            <span className="text-3xl font-extrabold text-white keep-white font-['Plus_Jakarta_Sans'] tracking-wider">
              A
            </span>
          </div>
          <div className="text-center space-y-1">
            <h1 className="text-2xl font-extrabold tracking-widest text-[var(--admin-text)] font-['Plus_Jakarta_Sans']">
              ALVINA
            </h1>
          </div>
        </div>
      ) : (
        <div className="w-full max-w-md bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-8 sm:p-9 shadow-sm">
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#0F2342] mb-3.5">
              {isSetupMode ? (
                <ShieldCheck className="w-6 h-6 text-white keep-white" />
              ) : (
                <span className="text-xl font-extrabold text-white keep-white font-['Plus_Jakarta_Sans']">A</span>
              )}
            </div>

            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-bold tracking-tight text-[var(--admin-text)] font-['Plus_Jakarta_Sans']">
                ALVINA
              </span>
            </div>
            <p className="text-xs font-semibold text-[var(--admin-text-muted)] tracking-wider uppercase mt-1">
              {isSetupMode
                ? isBn
                  ? 'প্রথমবার অ্যাডমিন সেটআপ'
                  : 'First-Time Admin Setup'
                : isBn
                ? 'স্টোর ও অ্যাডমিন পোর্টাল'
                : 'Store Management Portal'}
            </p>
          </div>

          {isSetupMode && (
            <div className="mb-5 p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs text-[var(--admin-text-muted)] text-center">
              {isBn
                ? 'অনলাইন হোস্টিংয়ের জন্য এখনো কোনো পাসওয়ার্ড সেট করা হয়নি। নিচে আপনার ইউজার আইডি ও পাসওয়ার্ড তৈরি করুন।'
                : 'No online admin password is set yet. Create your User ID and password below to sign in.'}
            </div>
          )}

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-xs text-[var(--admin-error-text)] font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                {isSetupMode
                  ? isBn
                    ? 'নতুন ইউজার আইডি'
                    : 'New Admin User ID'
                  : isBn
                  ? 'ইউজার আইডি / ইমেইল / ফোন'
                  : 'User ID / Email / Phone'}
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
                  placeholder={isSetupMode ? 'admin' : isBn ? 'admin অথবা স্টাফ ইমেইল...' : 'admin or staff email/phone'}
                  className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#0F2342] outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                {isSetupMode ? (isBn ? 'নতুন পাসওয়ার্ড' : 'New Password') : isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isBn ? 'পাসওয়ার্ড লিখুন...' : 'Enter password...'}
                  className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#0F2342] outline-none transition-colors"
                />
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
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={isBn ? 'আবার পাসওয়ার্ড লিখুন...' : 'Re-enter password...'}
                    className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#0F2342] outline-none transition-colors"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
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
        </div>
      )}
    </div>
  );
};
