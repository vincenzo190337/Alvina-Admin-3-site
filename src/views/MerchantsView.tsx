import React, { useState } from 'react';
import { Merchant, MerchantDocument } from '../types';
import {
  Store,
  Plus,
  Search,
  Edit2,
  Trash2,
  X,
  Phone,
  Mail,
  Send,
  CheckCircle2,
  FileText,
  Upload,
  ShieldCheck,
  Check,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface MerchantsViewProps {
  merchants: Merchant[];
  onSaveMerchant: (merchant: Merchant) => void;
  onDeleteMerchant: (merchantId: number) => void;
}

export const MerchantsView: React.FC<MerchantsViewProps> = ({
  merchants,
  onSaveMerchant,
  onDeleteMerchant,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [owner, setOwner] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'Active' | 'Inactive'>('Active');
  const [address, setAddress] = useState('');
  const [isVerified, setIsVerified] = useState(true);
  const [verificationCode, setVerificationCode] = useState('');
  const [codeSentMessage, setCodeSentMessage] = useState<string | null>(null);

  // Manual Documents
  const [documents, setDocuments] = useState<MerchantDocument[]>([]);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<MerchantDocument['type']>('Trade License');
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteMerchant, setConfirmDeleteMerchant] = useState<Merchant | null>(null);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteMerchant) setConfirmDeleteMerchant(null);
        else if (isFormOpen) setIsFormOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmDeleteMerchant, isFormOpen]);

  const filteredMerchants = merchants.filter(
    (m) =>
      m.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.owner.toLowerCase().includes(searchTerm.toLowerCase()) ||
      m.phone.includes(searchTerm)
  );

  const openAddForm = () => {
    setEditingId(null);
    setName('');
    setOwner('');
    setPhone('');
    setEmail('');
    setStatus('Active');
    setAddress('');
    setIsVerified(true);
    setVerificationCode('');
    setCodeSentMessage(null);
    setFormError(null);
    setDocuments([]);
    setIsFormOpen(true);
  };

  const openEditForm = (m: Merchant) => {
    setEditingId(m.id);
    setName(m.name);
    setOwner(m.owner);
    setPhone(m.phone);
    setEmail(m.email);
    setStatus(m.status);
    setAddress(m.address || '');
    setIsVerified(m.isVerified ?? true);
    setVerificationCode(m.verificationCode || '');
    setCodeSentMessage(null);
    setFormError(null);
    setDocuments(m.documents ? [...m.documents] : []);
    setIsFormOpen(true);
  };

  const handleSendVerificationCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setVerificationCode(code);
    sounds.playBeep();
    setCodeSentMessage(
      `✓ 6-digit confirmation code [${code}] prepared.`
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
      fileSize: '2.1 MB',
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
    if (!name.trim()) {
      setFormError('Store Name is required.');
      return;
    }
    setFormError(null);

    const merchantData: Merchant = {
      id: editingId ? editingId : Date.now(),
      name: name.trim(),
      owner: owner.trim(),
      phone: phone.trim(),
      email: email.trim(),
      status,
      address: address.trim(),
      isVerified,
      verificationCode,
      documents,
    };

    sounds.playCashRegister();
    onSaveMerchant(merchantData);
    setIsFormOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Search and Action Bar */}
      <div className="p-4 sm:p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex-1 max-w-md relative">
          <Search className="w-4 h-4 text-[var(--admin-text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="মার্চেন্ট / দোকানের নাম বা ফোন খুঁজুন..."
            className="w-full pl-9 pr-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs sm:text-sm text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
          />
        </div>

        <button
          onClick={openAddForm}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors self-start sm:self-auto shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>+ নতুন মার্চেন্ট যুক্ত করুন</span>
        </button>
      </div>

      {/* Form Card */}
      {isFormOpen && (
        <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-xl space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--admin-border)]">
            <h3 className="text-base font-bold text-[var(--admin-text)] flex items-center gap-2">
              <Store className="w-5 h-5 text-[#60A5FA]" />
              <span>{editingId ? 'মার্চেন্ট তথ্য পরিবর্তন' : 'নতুন মার্চেন্ট ও শোরুম অনবোর্ডিং'}</span>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                  দোকানের নাম (Store Name) *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="ALVINA Women Wear"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                  মালিকের নাম (Owner Name)
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="মালিকের নাম লিখুন"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">
                  মোবাইল নম্বর (SMS ভেরিফিকেশনের জন্য)
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">ইমেইল ঠিকানা</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="merchant@alvinawomen.com"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">ঠিকানা ও শোরুম লোকেশন</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="যেমন: ব্লক বি, বনশ্রী, ঢাকা"
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none"
                />
              </div>

              <div>
                <label className="block text-[var(--admin-text)] mb-1.5 font-medium">স্ট্যাটাস</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] focus:border-[#2563EB] outline-none cursor-pointer"
                >
                  <option value="Active">সক্রিয় (Active)</option>
                  <option value="Inactive">নিষ্ক্রিয় (Inactive)</option>
                </select>
              </div>
            </div>

            {/* Mobile / Email SMS Confirmation Dispatch Box */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-[var(--admin-text)] block">
                    মোবাইল ও ইমেইল ভেরিফিকেশন কোড (SMS & Email Code Confirmation):
                  </span>
                  <span className="text-[11px] text-[var(--admin-text-muted)]">
                    মার্চেন্ট যুক্ত করার সময় কনফার্মেশনের জন্য ওটিপি কোড পাঠান
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSendVerificationCode}
                  className="px-3.5 py-1.5 rounded-xl font-bold bg-[var(--admin-surface)] text-[var(--admin-soft-text)] hover:bg-[var(--admin-soft-bg)] border border-[#2563EB]/50 flex items-center justify-center gap-1.5 transition-colors self-start sm:self-auto"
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

            {/* Manual Document Attachment (Trade License, NID, Bank Cheque) */}
            <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <span className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#60A5FA]" />
                <span>ম্যানুয়াল ডকুমেন্ট যোগ করুন (Trade License & NID Proof):</span>
              </span>

              <div className="flex flex-col sm:flex-row items-center gap-2">
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  placeholder="ডকুমেন্টের নাম (যেমন: দোকানের ট্রেড লাইসেন্স ২০২৬)"
                  className="flex-1 px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                />
                <select
                  value={newDocType}
                  onChange={(e) => setNewDocType(e.target.value as any)}
                  className="px-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-lg text-[var(--admin-text)] outline-none"
                >
                  <option value="Trade License">Trade License</option>
                  <option value="NID/Passport">NID / Passport</option>
                  <option value="Bank Cheque">Bank Cheque</option>
                  <option value="TIN/BIN">TIN / BIN</option>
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

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] transition-colors"
              >
                বাতিল
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white transition-colors shadow-lg"
              >
                {editingId ? 'পরিবর্তন সংরক্ষণ করুন' : 'মার্চেন্ট সংরক্ষণ করুন'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Merchants Table */}
      <div className="rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-[var(--admin-surface-alt)] border-b border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                <th className="py-3 px-3 font-semibold">দোকানের নাম (Store Name)</th>
                <th className="py-3 px-3 font-semibold">মালিক (Owner)</th>
                <th className="py-3 px-3 font-semibold">মোবাইল ও ভেরিফিকেশন</th>
                <th className="py-3 px-3 font-semibold">ইমেইল ও ঠিকানা</th>
                <th className="py-3 px-3 font-semibold">সংযুক্ত ডকুমেন্টস</th>
                <th className="py-3 px-3 font-semibold">স্ট্যাটাস</th>
                <th className="py-3 px-3 font-semibold text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredMerchants.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--admin-text-muted)]">
                    কোনো মার্চেন্ট নেই। "+ নতুন মার্চেন্ট" বাটনে ক্লিক করুন।
                  </td>
                </tr>
              ) : (
                filteredMerchants.map((m) => (
                  <tr key={m.id} className="hover:bg-[var(--admin-soft-bg)] transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-[var(--admin-text)] text-sm">{m.name}</div>
                      <div className="text-[11px] text-[var(--admin-text-muted)]">ID: #{m.id}</div>
                    </td>

                    <td className="py-3 px-3 text-[var(--admin-soft-text)]">{m.owner || '—'}</td>

                    <td className="py-3 px-3 font-mono text-[var(--admin-text)]">
                      {m.phone ? (
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1">
                            <Phone className="w-3 h-3 text-[#60A5FA]" />
                            <span>{m.phone}</span>
                          </div>
                          {m.isVerified && (
                            <span className="text-[10px] text-[#34d399] flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>Verified ✓</span>
                            </span>
                          )}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>

                    <td className="py-3 px-3 text-[var(--admin-text-muted)]">
                      <div>{m.email || '—'}</div>
                      {m.address && <div className="text-[11px] text-[var(--admin-text)]">{m.address}</div>}
                    </td>

                    <td className="py-3 px-3">
                      {m.documents && m.documents.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {m.documents.map((d) => (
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
                          m.status === 'Active'
                            ? 'bg-[var(--admin-success-bg)] text-[var(--admin-success-text)]'
                            : 'bg-[var(--admin-error-bg)] text-[var(--admin-error-text)]'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          onClick={() => openEditForm(m)}
                          className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[#60A5FA] hover:bg-[var(--admin-soft-bg)] transition-colors"
                          title="Edit Merchant"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteMerchant(m)}
                          className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-error-text)] hover:bg-[var(--admin-error-bg)] transition-colors cursor-pointer"
                          title="Delete Merchant"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {confirmDeleteMerchant && (
        <div
          className="fixed inset-0 z-50 bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setConfirmDeleteMerchant(null)}
        >
          <div
            className="w-full max-w-md p-5 rounded-2xl bg-[var(--admin-surface)] border border-rose-500/40 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-sm font-bold text-[var(--admin-text)]">Delete Merchant / Showroom</h3>
            <p className="text-xs text-[var(--admin-text)]">
              Are you sure you want to remove "{confirmDeleteMerchant.name}"?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteMerchant(null)}
                className="px-3.5 py-2 rounded-xl text-xs bg-[var(--admin-surface)] text-[var(--admin-text)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  sounds.playBeep();
                  onDeleteMerchant(confirmDeleteMerchant.id);
                  setConfirmDeleteMerchant(null);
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
