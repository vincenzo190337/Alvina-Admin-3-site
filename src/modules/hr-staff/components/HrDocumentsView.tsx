import React, { useState, useMemo } from 'react';
import {
  HrEmployeeDocument,
  HrDocumentCategory,
  StaffMember,
  MerchantDocument,
  Language,
} from '../../../types';
import {
  Folder,
  Plus,
  Upload,
  FileText,
  AlertTriangle,
  Phone,
  Download,
  Trash2,
  Search,
} from 'lucide-react';

interface HrDocumentsViewProps {
  documents: HrEmployeeDocument[];
  staff: StaffMember[];
  onSaveDocuments: (next: HrEmployeeDocument[]) => void;
  onSaveStaff: (member: StaffMember) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', message: string) => void;
  userName?: string;
  userRole?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

const CATEGORIES: HrDocumentCategory[] = [
  'Identity Document',
  'Appointment Letter',
  'Contract',
  'Certificate',
  'Emergency Contact',
  'Salary Document',
  'Other',
];

const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg', '.webp', '.doc', '.docx'];

export const HrDocumentsView: React.FC<HrDocumentsViewProps> = ({
  documents,
  staff,
  onSaveDocuments,
  onSaveStaff,
  onNotify,
  userName = 'Admin',
  userRole = 'Admin',
  staffGrantedPermissions = [],
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const todayStr = new Date().toISOString().slice(0, 10);

  const canManageDocs =
    userRole === 'Super Admin' ||
    userRole === 'Admin' ||
    userRole === 'Manager' ||
    userRole === 'Accounts Manager' ||
    staffGrantedPermissions.includes('staff.manage');

  const [showForm, setShowForm] = useState(false);
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | HrDocumentCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Form
  const [formStaffId, setFormStaffId] = useState<number>(staff[0]?.id || 0);
  const [formCategory, setFormCategory] = useState<HrDocumentCategory>('Identity Document');
  const [formTitle, setFormTitle] = useState('');
  const [formExpiry, setFormExpiry] = useState('');
  const [formEmName, setFormEmName] = useState('');
  const [formEmPhone, setFormEmPhone] = useState('');
  const [formEmRelation, setFormEmRelation] = useState('');
  const [formNotes, setFormNotes] = useState('');
  const [formFileName, setFormFileName] = useState('');
  const [formFileSize, setFormFileSize] = useState('');
  const [formFileDataUrl, setFormFileDataUrl] = useState('');

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      onNotify?.('error', isBn ? 'অনুমোদিত ফাইল: PDF, PNG, JPG, WEBP, DOC/DOCX' : 'Allowed files: PDF, PNG, JPG, WEBP, DOC/DOCX');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.('error', isBn ? 'ফাইলের সাইজ ২MB এর কম হতে হবে' : 'File size must be under 2 MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormFileName(file.name);
        setFormFileSize(`${Math.max(1, Math.round(file.size / 1024))} KB`);
        setFormFileDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageDocs) {
      onNotify?.('error', isBn ? 'ডকুমেন্ট যোগ করার অনুমতি নেই' : 'You do not have permission to upload HR documents');
      return;
    }
    const member = staff.find((s) => s.id === formStaffId) || staff[0];
    if (!member || !formTitle.trim()) return;

    const doc: HrEmployeeDocument = {
      id: `HRDOC-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      category: formCategory,
      title: formTitle.trim(),
      fileName: formFileName || undefined,
      fileDataUrl: formFileDataUrl || undefined,
      fileSizeLabel: formFileSize || undefined,
      expiryDate: formExpiry || undefined,
      emergencyContactName: formCategory === 'Emergency Contact' ? formEmName.trim() : undefined,
      emergencyContactPhone: formCategory === 'Emergency Contact' ? formEmPhone.trim() : undefined,
      emergencyRelation: formCategory === 'Emergency Contact' ? formEmRelation.trim() : undefined,
      notes: formNotes.trim() || undefined,
      uploadedBy: userName,
      uploadedAt: todayStr,
    };

    onSaveDocuments([doc, ...documents]);

    // Also mirror Identity/Salary/Other docs into StaffMember.documents so the primary staff record stays unified
    const mappedType: MerchantDocument['type'] =
      formCategory === 'Identity Document'
        ? 'NID/Passport'
        : formCategory === 'Salary Document'
        ? 'Bank Cheque'
        : 'Other';
    const legacyDoc: MerchantDocument = {
      id: Date.now(),
      title: `${formCategory}: ${formTitle.trim()}`,
      type: mappedType,
      date: todayStr,
      fileSize: formFileSize || undefined,
    };
    onSaveStaff({
      ...member,
      documents: [legacyDoc, ...(member.documents || [])],
    });

    setFormTitle('');
    setFormExpiry('');
    setFormEmName('');
    setFormEmPhone('');
    setFormEmRelation('');
    setFormNotes('');
    setFormFileName('');
    setFormFileSize('');
    setFormFileDataUrl('');
    setShowForm(false);
    onNotify?.('success', isBn ? 'ডকুমেন্ট সংরক্ষিত হয়েছে' : `Saved document for ${member.name}`);
  };

  const handleDeleteDocument = (docId: string) => {
    if (!canManageDocs) {
      onNotify?.('error', isBn ? 'মুছে ফেলার অনুমতি নেই' : 'Permission denied');
      return;
    }
    onSaveDocuments(documents.filter((d) => d.id !== docId));
    onNotify?.('info', isBn ? 'ডকুমেন্ট মুছে ফেলা হয়েছে' : 'Document removed');
  };

  const getExpiryBadge = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const diffDays = Math.ceil((new Date(expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return { label: `Expired (${expiryDate})`, cls: 'bg-rose-500/20 text-rose-300' };
    if (diffDays <= 30) return { label: `Expiring in ${diffDays}d`, cls: 'bg-amber-500/20 text-amber-300' };
    return { label: `Valid until ${expiryDate}`, cls: 'bg-emerald-500/20 text-emerald-300' };
  };

  // Merge legacy StaffMember.documents entries not already represented in HrEmployeeDocument
  const legacyCount = useMemo(() => {
    return staff.reduce((sum, s) => sum + (s.documents?.length || 0), 0);
  }, [staff]);

  const expiringCount = documents.filter((d) => {
    if (!d.expiryDate) return false;
    const diff = (new Date(d.expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24);
    return diff <= 30;
  }).length;

  const filteredDocs = documents.filter((d) => {
    if (staffFilter !== 'ALL' && String(d.staffId) !== staffFilter) return false;
    if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        d.title.toLowerCase().includes(q) ||
        d.staffName.toLowerCase().includes(q) ||
        (d.fileName || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Folder className="w-5 h-5 text-amber-400" />
            <span>{isBn ? 'কর্মী ডকুমেন্ট ও নথি ব্যবস্থাপনা' : 'Employee Document Management'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'পরিচয়পত্র, নিয়োগপত্র, চুক্তিপত্র, সার্টিফিকেট, জরুরি যোগাযোগ ও বেতনের নথি এবং মেয়াদ ট্র্যাকিং'
              : 'Manage identity docs, appointment letters, contracts, certificates, emergency contacts, salary records & expiry tracking'}
          </p>
        </div>
        {canManageDocs && (
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{isBn ? 'নতুন ডকুমেন্ট আপলোড' : 'Upload Document'}</span>
          </button>
        )}
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মোট নথি (HR Vault)' : 'HR Vault Files'}</div>
          <div className="text-2xl font-black text-[var(--admin-text)] font-mono tabular-nums mt-1">{documents.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'স্টাফ প্রোফাইল ফাইল' : 'Staff Profile Linked'}</div>
          <div className="text-2xl font-black text-[#2563EB] font-mono tabular-nums mt-1">{legacyCount}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'জরুরি যোগাযোগ' : 'Emergency Contacts'}</div>
          <div className="text-2xl font-black text-emerald-400 font-mono tabular-nums mt-1">
            {documents.filter((d) => d.category === 'Emergency Contact').length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
          <div className="text-xs text-[var(--admin-text-muted)]">{isBn ? 'মেয়াদোত্তীর্ণ / শীঘ্রই শেষ' : 'Expiring / Expired'}</div>
          <div className="text-2xl font-black text-amber-400 font-mono tabular-nums mt-1">{expiringCount}</div>
        </div>
      </div>

      {showForm && canManageDocs && (
        <form onSubmit={handleCreateDocument} className="bg-[var(--admin-surface-alt)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <select value={formStaffId || staff[0]?.id || 0} onChange={(e) => setFormStaffId(Number(e.target.value))} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              {staff.map((s) => (
                <option key={s.id} value={s.id}>{s.name} ({s.role})</option>
              ))}
            </select>
            <select value={formCategory} onChange={(e) => setFormCategory(e.target.value as HrDocumentCategory)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]">
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input type="text" required placeholder={isBn ? 'ডকুমেন্টের শিরোনাম *' : 'Document Title * (e.g. National ID Card)'} value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />

            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">{isBn ? 'মেয়াদ শেষের তারিখ (ঐচ্ছিক)' : 'Expiry Date (Optional)'}</label>
              <input type="date" value={formExpiry} onChange={(e) => setFormExpiry(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">{isBn ? 'ফাইল আপলোড' : 'Attach File (PDF/Image/DOC <2MB)'}</label>
              <label className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-dashed border-[var(--admin-border)] text-[var(--admin-text-muted)] flex items-center gap-2 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#2563EB]" />
                <span className="truncate">{formFileName ? `${formFileName} (${formFileSize})` : (isBn ? 'ফাইল নির্বাচন করুন' : 'Choose file...')}</span>
                <input type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx" onChange={handleFileSelect} className="hidden" />
              </label>
            </div>

            {formCategory === 'Emergency Contact' && (
              <>
                <input type="text" placeholder="Contact Person Name" value={formEmName} onChange={(e) => setFormEmName(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
                <input type="text" placeholder="Contact Phone" value={formEmPhone} onChange={(e) => setFormEmPhone(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
                <input type="text" placeholder="Relation (e.g. Spouse, Father)" value={formEmRelation} onChange={(e) => setFormEmRelation(e.target.value)} className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
              </>
            )}
            <input type="text" placeholder={isBn ? 'অতিরিক্ত নোট' : 'Notes (Optional)'} value={formNotes} onChange={(e) => setFormNotes(e.target.value)} className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]" />
          </div>
          <div className="flex justify-end gap-2 text-xs">
            <button type="button" onClick={() => setShowForm(false)} className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text-muted)] cursor-pointer">Cancel</button>
            <button type="submit" className="keep-white px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold cursor-pointer">Save Document</button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder={isBn ? 'ডকুমেন্ট বা স্টাফ খুঁজুন...' : 'Search documents...'}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
          />
        </div>
        <select value={staffFilter} onChange={(e) => setStaffFilter(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
          <option value="ALL">{isBn ? 'সকল স্টাফ' : 'All Staff'}</option>
          {staff.map((s) => (
            <option key={s.id} value={String(s.id)}>{s.name}</option>
          ))}
        </select>
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | HrDocumentCategory)} className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]">
          <option value="ALL">{isBn ? 'সব ক্যাটাগরি' : 'All Categories'}</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Document Table */}
      <div className="bg-[var(--admin-surface-alt)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--admin-surface)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">{isBn ? 'কর্মী' : 'Employee'}</th>
                <th className="p-3.5">{isBn ? 'ক্যাটাগরি' : 'Category'}</th>
                <th className="p-3.5">{isBn ? 'ডকুমেন্ট / বিবরণ' : 'Title & Details'}</th>
                <th className="p-3.5">{isBn ? 'মেয়াদ স্ট্যাটাস' : 'Expiry Status'}</th>
                <th className="p-3.5">{isBn ? 'ফাইল' : 'Attachment'}</th>
                <th className="p-3.5 text-right">{isBn ? 'অ্যাকশন' : 'Action'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {filteredDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো ডকুমেন্ট পাওয়া যায়নি।' : 'No HR documents stored yet.'}
                  </td>
                </tr>
              ) : (
                filteredDocs.map((d) => {
                  const exp = getExpiryBadge(d.expiryDate);
                  return (
                    <tr key={d.id} className="hover:bg-[var(--admin-soft-bg)]">
                      <td className="p-3.5 font-bold text-[var(--admin-text)]">{d.staffName}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--admin-surface)] text-[var(--admin-soft-text)]">
                          {d.category}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold text-[var(--admin-text)]">{d.title}</div>
                        {d.emergencyContactName && (
                          <div className="text-[11px] text-emerald-400 inline-flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" />
                            <span>{d.emergencyContactName} ({d.emergencyRelation || 'Contact'}) • {d.emergencyContactPhone}</span>
                          </div>
                        )}
                        {d.notes && <div className="text-[11px] text-[var(--admin-text-muted)]">{d.notes}</div>}
                      </td>
                      <td className="p-3.5">
                        {exp ? (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${exp.cls}`}>
                            <AlertTriangle className="w-3 h-3" />
                            <span>{exp.label}</span>
                          </span>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">No Expiry</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {d.fileDataUrl ? (
                          <a href={d.fileDataUrl} download={d.fileName || d.title} className="inline-flex items-center gap-1 text-[#2563EB] hover:underline font-semibold">
                            <Download className="w-3.5 h-3.5" />
                            <span>{d.fileName || 'Download'}</span>
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[var(--admin-text-muted)]">
                            <FileText className="w-3.5 h-3.5" />
                            <span>Record only</span>
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        {canManageDocs && (
                          <button type="button" onClick={() => handleDeleteDocument(d.id)} className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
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
  );
};
