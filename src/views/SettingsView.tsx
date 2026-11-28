import React, { useState, useEffect } from 'react';
import { SystemConfig, Language } from '../types';
import { KeyRound, Database, Download, Upload, Trash2, AlertTriangle, Check, Globe, X } from 'lucide-react';

interface SettingsViewProps {
  config: SystemConfig;
  onUpdateCredentials: (newUser: string, newPass: string) => boolean;
  onExportCSV: () => void;
  onClearAllData: () => void;
  onBackupJSON: () => void;
  onRestoreJSON: (file: File) => void;
  onOpenCodeExport?: () => void;
  onOpenDomainWizard?: () => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  lang?: Language;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  config,
  onUpdateCredentials,
  onExportCSV,
  onClearAllData,
  onBackupJSON,
  onRestoreJSON,
  onOpenDomainWizard,
  onNotify,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';

  const [currentUser, setCurrentUser] = useState(config.user);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newUser, setNewUser] = useState(config.user);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [pendingRestoreFile, setPendingRestoreFile] = useState<File | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingRestoreFile) setPendingRestoreFile(null);
        if (confirmClearOpen) setConfirmClearOpen(false);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pendingRestoreFile, confirmClearOpen]);

  const handleCredentialsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentUser !== config.user || currentPassword !== config.password) {
      setStatusMsg({
        type: 'error',
        text: isBn ? 'বর্তমান User ID বা Password সঠিক নয়।' : 'Current User ID or Password is incorrect.',
      });
      return;
    }

    if (newPassword.length < 6) {
      setStatusMsg({
        type: 'error',
        text: isBn ? 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।' : 'New password must be at least 6 characters.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setStatusMsg({
        type: 'error',
        text: isBn ? 'নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মিলছে না।' : 'New password and confirmation do not match.',
      });
      return;
    }

    const ok = onUpdateCredentials(newUser.trim(), newPassword);
    if (ok) {
      setStatusMsg({
        type: 'success',
        text: isBn
          ? 'লগইন তথ্য সফলভাবে আপডেট হয়েছে।'
          : 'Login credentials updated successfully.',
      });
      onNotify?.('success', isBn ? 'লগইন তথ্য আপডেট হয়েছে' : 'Credentials updated');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  };

  const handleFileRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingRestoreFile(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6">
      {/* Restore JSON Confirmation Modal */}
      {pendingRestoreFile && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPendingRestoreFile(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[#2563EB]/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#2563EB]" />
                <span>{isBn ? 'ব্যাকআপ ফাইল রিস্টোর নিশ্চিত করুন' : 'Confirm Backup Restore'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setPendingRestoreFile(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--admin-text)]">
              {isBn
                ? `"${pendingRestoreFile.name}" ফাইলটি রিস্টোর করলে বর্তমান ডাটা প্রতিস্থাপিত হবে। এগিয়ে যেতে চান?`
                : `Restoring "${pendingRestoreFile.name}" will overwrite existing records. Continue?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingRestoreFile(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const file = pendingRestoreFile;
                  setPendingRestoreFile(null);
                  onRestoreJSON(file);
                  onNotify?.('success', isBn ? 'ডাটা রিস্টোর সম্পন্ন হয়েছে' : 'Backup restored successfully');
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white cursor-pointer"
              >
                {isBn ? 'রিস্টোর করুন' : 'Confirm Restore'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Clear All Data Confirmation Modal */}
      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                <span>{isBn ? 'সমস্ত বিজনেস ডাটা মুছে ফেলুন' : 'Clear All Business Data'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--admin-error-text)]">
              {isBn
                ? 'সতর্কতা: এই কাজটি করলে সমস্ত অর্ডার, প্রোডাক্ট ও রেকর্ড মুছে যাবে এবং ফিরিয়ে আনা যাবে না।'
                : 'Warning: This permanently deletes local business orders, products, and records. This cannot be undone.'}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                {isBn ? 'বাতিল' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmClearOpen(false);
                  onClearAllData();
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                {isBn ? 'হ্যাঁ, সব মুছে ফেলুন' : 'Confirm Clear All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Login Credentials */}
      <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-5">
        <div className="pb-4 border-b border-[var(--admin-border)]">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'অ্যাডমিন লগইন ক্রেডেনশিয়াল ও সিকিউরিটি' : 'Admin Login Credentials & Security'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'সুরক্ষিত অ্যাডমিন এক্সেসের জন্য নিয়মিত পাসওয়ার্ড পরিবর্তন করুন।'
              : 'Update your administrator login ID and password for secure access.'}
          </p>
        </div>

        {statusMsg && (
          <div
            className={`p-3 rounded-xl text-xs font-medium border flex items-center gap-2 ${
              statusMsg.type === 'success'
                ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)] border-[var(--admin-success-border)]'
                : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)] border-[var(--admin-error-border)]'
            }`}
          >
            {statusMsg.type === 'success' ? (
              <Check className="w-4 h-4 text-[#36c98b] shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-[var(--admin-error-text)] shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        )}

        <form onSubmit={handleCredentialsSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--admin-text)] mb-1.5">
                {isBn ? 'বর্তমান User ID *' : 'Current User ID *'}
              </label>
              <input
                type="text"
                required
                value={currentUser}
                onChange={(e) => setCurrentUser(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--admin-text)] mb-1.5">
                {isBn ? 'বর্তমান Password *' : 'Current Password *'}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--admin-text)] mb-1.5">
                {isBn ? 'নতুন User ID *' : 'New User ID *'}
              </label>
              <input
                type="text"
                required
                value={newUser}
                onChange={(e) => setNewUser(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--admin-text)] mb-1.5">
                {isBn ? 'নতুন Password (কমপক্ষে ৬ অক্ষর) *' : 'New Password (min 6 chars) *'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--admin-text)] mb-1.5">
                {isBn ? 'নতুন Password কনফার্ম করুন *' : 'Confirm New Password *'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
              />
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors cursor-pointer"
            >
              {isBn ? 'লগইন তথ্য আপডেট করুন' : 'Update Login Credentials'}
            </button>
          </div>
        </form>
      </div>

      {/* Data Management & Backup */}
      <div className="p-6 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm space-y-5">
        <div className="pb-4 border-b border-[var(--admin-border)]">
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Database className="w-5 h-5 text-[#2563EB]" />
            <span>{isBn ? 'ডাটা ব্যাকআপ ও রিস্টোর' : 'Data Backup & Export'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'সকল অর্ডার, প্রোডাক্ট ও বিজনেস রেকর্ড এক্সপোর্ট বা রিস্টোর করুন।'
              : 'Export CSV sheets, download full JSON backups, or restore saved snapshots.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-semibold text-[var(--admin-text)] text-sm">
              {isBn ? 'অর্ডার এক্সপোর্ট (CSV)' : 'Orders CSV Export'}
            </div>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'সব অর্ডার এক্সেল/সিএসভি ফরম্যাটে ডাউনলোড করুন।'
                : 'Download all orders in Excel-compatible CSV format.'}
            </p>
            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[#1D4ED8] text-[var(--admin-soft-text)] hover:text-white border border-[var(--admin-border)] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isBn ? 'CSV ডাউনলোড' : 'Export Orders CSV'}</span>
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
            <div className="font-semibold text-[var(--admin-text)] text-sm">
              {isBn ? 'পূর্ণ সিস্টেম ব্যাকআপ (JSON)' : 'Full System Backup (JSON)'}
            </div>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'প্রোডাক্ট, অর্ডার ও সেটিংসসহ সম্পূর্ণ ব্যাকআপ ফাইল সংরক্ষণ করুন।'
                : 'Save a complete JSON snapshot of products, orders, and configuration.'}
            </p>
            <button
              type="button"
              onClick={onBackupJSON}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[#1D4ED8] text-[var(--admin-soft-text)] hover:text-white border border-[var(--admin-border)] transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isBn ? 'ব্যাকআপ ডাউনলোড' : 'Download Backup JSON'}</span>
            </button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-[var(--admin-text)] text-sm">
              {isBn ? 'ডাটা রিস্টোর (JSON)' : 'Restore from JSON'}
            </div>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn ? 'আগের সেভ করা JSON ব্যাকআপ আপলোড করুন।' : 'Upload a previously saved JSON backup snapshot.'}
            </p>
          </div>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] cursor-pointer self-start sm:self-auto">
            <Upload className="w-4 h-4 text-[#2563EB]" />
            <span>{isBn ? 'ফাইল নির্বাচন করুন' : 'Choose Backup File'}</span>
            <input type="file" accept=".json" onChange={handleFileRestore} className="hidden" />
          </label>
        </div>

        {onOpenDomainWizard && (
          <div className="p-4 rounded-xl bg-gradient-to-r from-[var(--admin-surface)] to-[var(--admin-surface)] border border-[#2563EB]/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-bold text-[var(--admin-text)] text-sm">
                  <Globe className="w-4 h-4 text-[#2563EB]" />
                  <span>{isBn ? 'ডোমেইন ও হোস্টিং সেটআপ উইজার্ড' : 'Domain & Hosting Deployment Wizard'}</span>
                </div>
                <p className="text-xs text-[var(--admin-text)] mt-1 leading-relaxed">
                  {isBn
                    ? 'কাস্টম ডোমেইন, Cloudflare ও VPS হোস্টিং গাইড'
                    : 'Guided setup for custom domains, SSL, and production server deployment.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDomainWizard}
                className="shrink-0 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] shadow-md transition-all cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>{isBn ? 'উইজার্ড খুলুন' : 'Open Wizard'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Danger Zone */}
        <div className="p-4 rounded-xl bg-[var(--admin-error-bg)] border border-[var(--admin-error-border)] space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[var(--admin-error-text)]">
            <AlertTriangle className="w-4 h-4" />
            <span>{isBn ? 'ডেঞ্জার জোন - ডাটা ক্লিয়ার' : 'Danger Zone - Clear Data'}</span>
          </div>
          <p className="text-xs text-[var(--admin-error-text)]/80 leading-relaxed">
            {isBn
              ? 'সতর্কতা: এখানে ক্লিক করলে সমস্ত লোকাল অর্ডার, প্রোডাক্ট ও রেকর্ড মুছে যাবে।'
              : 'Warning: Clearing deletes all local orders, products, and records permanently.'}
          </p>
          <button
            type="button"
            onClick={() => setConfirmClearOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-error-bg)] hover:bg-[#ff6b83] text-[var(--admin-error-text)] hover:text-[var(--admin-error-text)] border border-[var(--admin-error-border)] transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>{isBn ? 'সব বিজনেস ডাটা মুছে ফেলুন' : 'Clear All Business Data'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
