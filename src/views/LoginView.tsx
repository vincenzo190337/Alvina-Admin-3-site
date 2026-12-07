import React, { useState, useEffect } from 'react';
import { User, Lock, ArrowRight } from 'lucide-react';
import { Language } from '../types';

interface LoginViewProps {
  onLogin: (user: string, pass: string) => Promise<boolean> | boolean;
  lang?: Language;
}

export const LoginView: React.FC<LoginViewProps> = ({ onLogin, lang = 'en' }) => {
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showSplash, setShowSplash] = useState(true);
  const isBn = lang === 'bn';

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 550);
    return () => clearTimeout(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const success = await onLogin(user.trim(), password);
      if (!success) {
        setError(
          isBn
            ? 'ইউজার আইডি বা পাসওয়ার্ড সঠিক নয় অথবা অ্যাকাউন্ট নিষ্ক্রিয়।'
            : 'Invalid User ID or password, or account is inactive.'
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
              <span className="text-xl font-extrabold text-white keep-white font-['Plus_Jakarta_Sans']">A</span>
            </div>

            <div className="flex items-center justify-center gap-2">
              <span className="text-2xl font-bold tracking-tight text-[var(--admin-text)] font-['Plus_Jakarta_Sans']">
                ALVINA
              </span>
            </div>
            <p className="text-xs font-semibold text-[var(--admin-text-muted)] tracking-wider uppercase mt-1">
              {isBn ? 'স্টোর ও অ্যাডমিন পোর্টাল' : 'Store Management Portal'}
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] text-xs text-[var(--admin-error-text)] font-medium text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                {isBn ? 'ইউজার আইডি / ইমেইল / ফোন' : 'User ID / Email / Phone'}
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
                  placeholder={isBn ? 'admin অথবা স্টাফ ইমেইল...' : 'admin or staff email/phone'}
                  className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#0F2342] outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--admin-text)] mb-1.5">
                {isBn ? 'পাসওয়ার্ড' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isBn ? 'পাসওয়ার্ড লিখুন...' : 'Enter password...'}
                  className="w-full pl-10 pr-3.5 py-3 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] placeholder:text-[var(--admin-text-muted)] focus:border-[#0F2342] outline-none transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-[#0F2342] hover:bg-[#173461] active:bg-[#0A1830] text-white keep-white transition-colors flex items-center justify-center gap-2 cursor-pointer mt-2 disabled:opacity-60"
            >
              <span>{submitting ? (isBn ? 'যাচাই হচ্ছে...' : 'Signing In...') : isBn ? 'লগইন করুন' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
