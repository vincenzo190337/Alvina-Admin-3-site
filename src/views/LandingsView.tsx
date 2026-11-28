import React, { useState } from 'react';
import { LandingPage, Merchant, MerchantDocument } from '../types';
import {
  Layers,
  Plus,
  ExternalLink,
  Trash2,
  X,
  Send,
  CheckCircle2,
  FileText,
  Upload,
  Copy,
  Check,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface LandingsViewProps {
  landings: LandingPage[];
  merchants: Merchant[];
  onSaveLanding: (landing: LandingPage) => void;
  onDeleteLanding: (landingId: number) => void;
}

export const LandingsView: React.FC<LandingsViewProps> = ({
  landings,
  merchants,
  onSaveLanding,
  onDeleteLanding,
}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [merchantId, setMerchantId] = useState<number | ''>('');
  const [offer, setOffer] = useState('');
  const [status, setStatus] = useState<'Active' | 'Draft' | 'Inactive' | 'Published'>('Published');
  const [isVerified, setIsVerified] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSentMessage, setCodeSentMessage] = useState<string | null>(null);

  // Manual Document Attachment
  const [documents, setDocuments] = useState<MerchantDocument[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<MerchantDocument['type']>('Other');
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteLanding, setConfirmDeleteLanding] = useState<LandingPage | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteLanding) setConfirmDeleteLanding(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeleteLanding, isFormOpen]);

  const handleSendVerificationCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setVerificationCode(code);
    sounds.playBeep();
    setCodeSentMessage(
      `✓ 6-digit landing verification code [${code}] prepared.`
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
      fileSize: '1.2 MB',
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
    if (!name.trim() || !slug.trim()) {
      setFormError('Landing page title and URL Slug are required.');
      return;
    }
    setFormError(null);

    const cleanSlug = slug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');

    const newLanding: LandingPage = {
      id: Date.now(),
      name: name.trim(),
      slug: cleanSlug,
      merchantId: merchantId === '' ? null : Number(merchantId),
      offer: offer.trim(),
      status,
      isVerified,
      verificationCode,
      documents,
    };

    sounds.playCashRegister();
    onSaveLanding(newLanding);
    setName('');
    setSlug('');
    setMerchantId('');
    setOffer('');
    setStatus('Published');
    setDocuments([]);
    setIsFormOpen(false);
  };

  const handleCopyLink = (urlSlug: string) => {
    const fullUrl = `https://alvinadress.com/landing/${urlSlug}`;
    navigator.clipboard.writeText(fullUrl);
    setCopiedSlug(urlSlug);
    sounds.playCashRegister();
    setTimeout(() => setCopiedSlug(null), 2000);
  };

  return (
    <div className="space-y-5">
      {/* Top action */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Layers className="w-5 h-5 text-[#60A5FA]" />
            <h2 className="text-base font-bold text-[var(--admin-text)]">ল্যান্ডিং পেজ ও সেলস ফানেল ম্যানেজার</h2>
          </div>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">অফার পেজ ও বিজ্ঞাপনের ডেডিকেটেড হাই-কনভার্টিং সেলস ফানেল লিংক</p>
        </div>
        <button
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>+ নতুন ল্যান্ডিং পেজ যোগ করুন</span>
        </button>
      </div>

      {/* Form Card */}
      {isFormOpen && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Layers className="w-5 h-5 text-[#60A5FA]" />
              <span>ল্যান্ডিং পেজের তথ্য ও ভেরিফিকেশন</span>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="lg:col-span-2">
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">পেজ টাইটেল *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Eid Special Three Piece Offer"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">URL Slug *</label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="eid-special-offer"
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
                  <option value="">কোনো নির্দিষ্ট মার্চেন্ট নেই</option>
                  {merchants.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">ক্যাম্পেইন অফার</label>
                <input
                  type="text"
                  value={offer}
                  onChange={(e) => setOffer(e.target.value)}
                  placeholder="Flat 15% Off / 1+1 Free"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>
            </div>

            {/* Confirmation Code Box */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[var(--admin-text)] block">
                    ল্যান্ডিং পেজ পাবলিশ সিকিউরিটি কনফার্মেশন কোড:
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    মার্চেন্ট বা এডমিনকে কনফার্মেশন কোড পাঠিয়ে পেজটি লাইভ করুন
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSendVerificationCode}
                  className="px-3.5 py-1.5 rounded-xl font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[#2563EB]/50 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>SMS ও ইমেইল কোড পাঠান</span>
                </button>
              </div>

              {codeSentMessage && (
                <div className="p-2.5 rounded-xl bg-[var(--admin-success-bg)] border border-[#10b981]/40 text-[var(--admin-success-text)] text-xs flex items-center gap-2 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-[#34d399] shrink-0" />
                  <span>{codeSentMessage}</span>
                </div>
              )}
            </div>

            {/* Manual Document Attachment */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>ম্যানুয়াল ডকুমেন্ট যোগ করুন (Campaign Brief / Artwork Copy):</span>
              </span>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="ডকুমেন্টের নাম (যেমন: ক্যাম্পেইন ক্রিয়েটিভ আর্টওয়ার্ক কপি)"
                  className="flex-1 px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                />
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
                      <span>{d.title}</span>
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
                সেভ করুন (Save Landing Page)
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Landings Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-3 px-3 font-semibold">Page Title</th>
                <th className="py-3 px-3 font-semibold">Live Funnel Link</th>
                <th className="py-3 px-3 font-semibold">মার্চেন্ট (Merchant)</th>
                <th className="py-3 px-3 font-semibold">অফার (Offer)</th>
                <th className="py-3 px-3 font-semibold">ডকুমেন্টস</th>
                <th className="py-3 px-3 font-semibold">স্ট্যাটাস</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {landings.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--admin-text-muted)]">
                    কোনো ল্যান্ডিং পেজ নেই। উপরে বাটনে ক্লিক করে যোগ করুন।
                  </td>
                </tr>
              ) : (
                landings.map((l) => {
                  const merchant = merchants.find((m) => m.id === l.merchantId);
                  return (
                    <tr key={l.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                      <td className="py-3 px-3">
                        <div className="font-semibold text-[var(--admin-text)]">{l.name}</div>
                        {l.isVerified && (
                          <span className="text-[10px] text-[#34d399] flex items-center gap-1 mt-0.5">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Verified ✓</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5 font-mono">
                          <span className="text-[#60A5FA]">/landing/{l.slug}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(l.slug)}
                            className="p-1 rounded text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]"
                            title="কপি লিংক"
                          >
                            {copiedSlug === l.slug ? (
                              <Check className="w-3 h-3 text-[#34d399]" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-[var(--admin-soft-text)]">{merchant ? merchant.name : 'All Store'}</td>
                      <td className="py-3 px-3 font-semibold text-[#f59e0b]">{l.offer || '—'}</td>
                      <td className="py-3 px-3">
                        {l.documents && l.documents.length > 0 ? (
                          <span className="text-[#60A5FA] font-bold">{l.documents.length} টি ফাইল</span>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">নেই</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                            l.status === 'Published' || l.status === 'Active'
                              ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                              : 'bg-[var(--admin-soft-bg)] text-[#60A5FA]'
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteLanding(l)}
                          className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                          title="Delete Landing Page"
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

      {confirmDeleteLanding && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteLanding(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Landing Page</h3>
            <p className="text-xs text-[var(--admin-text)]">
              Are you sure you want to delete "{confirmDeleteLanding.name}"?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteLanding(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteLanding(confirmDeleteLanding.id);
                  setConfirmDeleteLanding(null);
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
