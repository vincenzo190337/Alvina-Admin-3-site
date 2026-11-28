import React, { useState } from 'react';
import { Website, Merchant, MerchantDocument } from '../types';
import {
  Globe,
  Plus,
  ExternalLink,
  Trash2,
  X,
  Send,
  CheckCircle2,
  FileText,
  Upload,
  ShieldCheck,
  Check,
  Download,
  Copy,
  Sparkles,
  Code,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';
import { CodeExportModal } from '../components/CodeExportModal';

interface WebsitesViewProps {
  websites: Website[];
  merchants: Merchant[];
  onSaveWebsite: (website: Website) => void;
  onDeleteWebsite: (websiteId: number) => void;
}

export const WebsitesView: React.FC<WebsitesViewProps> = ({
  websites,
  merchants,
  onSaveWebsite,
  onDeleteWebsite,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [merchantId, setMerchantId] = useState<number | ''>('');
  const [status, setStatus] = useState<'Active' | 'Draft' | 'Inactive'>('Active');
  const [phoneOrEmail, setPhoneOrEmail] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSentMessage, setCodeSentMessage] = useState<string | null>(null);

  // Manual Document Attachment
  const [documents, setDocuments] = useState<MerchantDocument[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<MerchantDocument['type']>('Domain SSL');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteWebsite, setConfirmDeleteWebsite] = useState<Website | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteWebsite) setConfirmDeleteWebsite(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeleteWebsite, isFormOpen]);

  const handleSendVerificationCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setVerificationCode(code);
    sounds.playBeep();
    setCodeSentMessage(
      `✓ 6-digit domain verification code [${code}] prepared.`
    );
    setTimeout(() => setCodeSentMessage(null), 8000);
  };

  const handleAddDocument = () => {
    if (!newDocTitle.trim()) {
      setFormError('Please enter a document title.');
      return;
    }
    setFormError(null);
    const newDoc: MerchantDocument = {
      id: Date.now(),
      title: newDocTitle.trim(),
      type: newDocType,
      date: new Date().toISOString().slice(0, 10),
      fileSize: '1.8 MB',
    };
    setDocuments((prev) => [...prev, newDoc]);
    setNewDocTitle('');
    sounds.playCashRegister();
  };

  const handleRemoveDocument = (id: number) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !url.trim()) {
      setFormError('Website name and URL are required.');
      return;
    }
    setFormError(null);

    const cleanUrl = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;

    const newWebsite: Website = {
      id: Date.now(),
      name: name.trim(),
      url: cleanUrl,
      merchantId: merchantId === '' ? null : Number(merchantId),
      status,
      isVerified,
      verificationCode,
      documents,
    };

    sounds.playCashRegister();
    onSaveWebsite(newWebsite);
    setName('');
    setUrl('');
    setMerchantId('');
    setStatus('Active');
    setDocuments([]);
    setIsFormOpen(false);
  };

  const [isWpModalOpen, setIsWpModalOpen] = useState(false);

  return (
    <div className="space-y-5">
      {/* WordPress Export Modal */}
      {isWpModalOpen && <CodeExportModal onClose={() => setIsWpModalOpen(false)} />}

      {/* Top action */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Globe className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-base font-bold text-[var(--admin-text)]">ওয়েবসাইট ও ডোমেইন পোর্টাল তালিকা</h2>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">মার্চেন্টদের সাথে যুক্ত ই-কমার্স ডোমেইন ও কাস্টম স্টোরফ্রন্ট</p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsWpModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] transition-colors shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-[#60A5FA]" />
            <span>WordPress HTML কোড</span>
          </button>
          <button
            onClick={() => setIsFormOpen(!isFormOpen)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>+ নতুন ওয়েবসাইট যোগ করুন</span>
          </button>
        </div>
      </div>

      {/* WordPress Integration Featured Banner */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[var(--admin-surface)] via-[var(--admin-soft-bg)] to-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
            <h3 className="text-sm font-bold text-[var(--admin-text)]">
              WordPress-এ সম্পূর্ণ আলভিনা স্টোর ও ক্যাশ অন ডেলিভারি ফর্ম যুক্ত করুন
            </h3>
          </div>
          <p className="text-xs text-[var(--admin-text)] leading-relaxed max-w-2xl">
            কোনো প্লাগইন ছাড়া যেকোনো ওয়ার্ডপ্রেস পেইজে <strong>Custom HTML</strong> বা <strong>Elementor HTML</strong> উইজেটে ১-ক্লিকে যোগ করুন। প্রোডাক্ট ক্যাটালগ ও অর্ডার সরাসরি সুপাবেজ ডাটাবেজের সাথে লাইভ সিঙ্ক থাকবে।
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setIsWpModalOpen(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Code className="w-4 h-4" />
            <span>WordPress কোড ও ফাইল দেখুন</span>
          </button>
          <a
            href="/alvina-wordpress-store.html"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-2.5 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] text-[var(--admin-text)] hover:text-[var(--admin-text)] border border-[var(--admin-border)] flex items-center gap-1"
          >
            <ExternalLink className="w-4 h-4" />
            <span>প্রিভিউ</span>
          </a>
        </div>
      </div>

      {/* Form Card */}
      {isFormOpen && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Globe className="w-5 h-5 text-[#60A5FA]" />
              <span>ওয়েবসাইটের তথ্য ও ভেরিফিকেশন সেটআপ</span>
            </h3>
            <button
              onClick={() => setIsFormOpen(false)}
              className="p-1 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
              <span>{formError}</span>
              <button type="button" onClick={() => setFormError(null)} className="text-rose-300 hover:text-[var(--admin-text)] cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">ওয়েবসাইটের নাম *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ALVINA Main Store"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">ওয়েবসাইট URL *</label>
                <input
                  type="url"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://alvinawomen.com"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">মার্চেন্ট</label>
                <select
                  value={merchantId}
                  onChange={(e) => setMerchantId(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none cursor-pointer"
                >
                  <option value="">কোনো মার্চেন্ট নেই</option>
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">স্ট্যাটাস</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none cursor-pointer"
                >
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            {/* Mobile / Email Confirmation SMS Code Box */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[var(--admin-text)] block">
                    ডোমেইন ভেরিফিকেশন ও সিকিউরিটি কনফার্মেশন কোড:
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    ওয়েবসাইট যুক্ত করার সময় মালিকের মোবাইল বা ইমেইলে কনফার্মেশন কোড পাঠানো
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSendVerificationCode}
                  className="px-3.5 py-1.5 rounded-xl font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[#2563EB]/50 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>কনফার্মেশন কোড পাঠান</span>
                </button>
              </div>

              {codeSentMessage && (
                <div className="p-2.5 rounded-xl bg-[var(--admin-success-bg)] border border-[#10b981]/40 text-[var(--admin-success-text)] text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                  <span>{codeSentMessage}</span>
                </div>
              )}
            </div>

            {/* Manual Document Attachment (Domain Invoice, SSL Cert) */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>ম্যানুয়াল ডকুমেন্ট যোগ করুন (Domain Invoice / SSL Cert / DNS Proof):</span>
              </span>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="ডকুমেন্টের নাম (যেমন: ডোমেইন ইনভয়েস ও SSL সার্টিফিকেট)"
                  className="flex-1 px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                />
                <select
                  value={newDocType}
                  onChange={(e) => setNewDocType(e.target.value as any)}
                  className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                >
                  <option value="Domain SSL">Domain SSL Certificate</option>
                  <option value="Trade License">Trade License</option>
                  <option value="Other">অন্যান্য ডকুমেন্ট</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddDocument}
                  className="px-3 py-1.5 rounded-lg font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-all flex items-center gap-1"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>ডকুমেন্ট যোগ</span>
                </button>
              </div>

              {documents.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {documents.map((d) => (
                    <div
                      key={d.id}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-2 text-[11px]"
                    >
                      <FileText className="w-3 h-3 text-[#60A5FA]" />
                      <span>{d.title} ({d.type})</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveDocument(d.id)}
                        className="text-rose-400 hover:text-[var(--admin-text)]"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-[var(--admin-border)] justify-end">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-lg"
              >
                সেভ করুন (Save Website)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Websites Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-3 px-3 font-semibold">Website Name</th>
                <th className="py-3 px-3 font-semibold">URL Link</th>
                <th className="py-3 px-3 font-semibold">মার্চেন্ট (Merchant)</th>
                <th className="py-3 px-3 font-semibold">সংযুক্ত ডকুমেন্টস</th>
                <th className="py-3 px-3 font-semibold">স্ট্যাটাস</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {websites.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[var(--admin-text-muted)]">
                    কোনো ওয়েবসাইট নেই। উপরে বাটনে ক্লিক করে যোগ করুন।
                  </td>
                </tr>
              ) : (
                websites.map((w) => {
                  const merchant = merchants.find((m) => m.id === w.merchantId);
                  return (
                    <tr key={w.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--admin-text)]">{w.name}</div>
                        {w.isVerified && (
                          <span className="text-[10px] text-[#34d399] flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Verified ✓</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <a
                          href={w.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#60A5FA] hover:underline inline-flex items-center gap-1 font-mono"
                        >
                          <span>{w.url}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="py-3 px-3 text-[var(--admin-soft-text)]">{merchant ? merchant.name : '—'}</td>
                      <td className="py-3 px-3">
                        {w.documents && w.documents.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {w.documents.map((d) => (
                              <span
                                key={d.id}
                                className="px-1.5 py-0.5 rounded bg-[var(--admin-surface)] text-[#60A5FA] text-[10px] border border-[var(--admin-border)]"
                              >
                                {d.type}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[var(--admin-text-muted)] text-[11px]">নেই</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            w.status === 'Active'
                              ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                              : 'bg-[var(--admin-soft-bg)] text-[#60A5FA]'
                          }`}
                        >
                          {w.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteWebsite(w)}
                          className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                          title="Delete Website"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDeleteWebsite && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteWebsite(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Website</h3>
            <p className="text-xs text-[var(--admin-text)]">
              Are you sure you want to remove "{confirmDeleteWebsite.name}"?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteWebsite(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteWebsite(confirmDeleteWebsite.id);
                  setConfirmDeleteWebsite(null);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
