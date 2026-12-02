import React, { useMemo, useState } from 'react';
import {
  HrDocumentCategory,
  HrEmployeeDocument,
  Language,
  MerchantDocument,
  StaffMember,
} from '../../../types';
import {
  AlertTriangle,
  Download,
  Edit3,
  Eye,
  FileText,
  Folder,
  Phone,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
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
  'CV/Resume',
  'Certificate',
  'Training Certificate',
  'Policy Document',
  'Staff ID',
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
    ['Founder', 'Super Admin', 'Admin', 'HR Manager', 'Manager', 'Accounts Manager'].includes(
      userRole
    ) || staffGrantedPermissions.includes('staff.manage');

  const [showForm, setShowForm] = useState(false);
  const [editingDoc, setEditingDoc] = useState<HrEmployeeDocument | null>(null);
  const [previewDoc, setPreviewDoc] = useState<HrEmployeeDocument | null>(null);
  const [staffFilter, setStaffFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | HrDocumentCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);

  // Form
  const [formStaffId, setFormStaffId] = useState<number>(staff[0]?.id || 0);
  const [formCategory, setFormCategory] = useState<HrDocumentCategory>('Identity Document');
  const [formTitle, setFormTitle] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formIssueDate, setFormIssueDate] = useState(todayStr);
  const [formExpiry, setFormExpiry] = useState('');
  const [formVisibility, setFormVisibility] = useState<'HR Only' | 'Employee Visible'>(
    'Employee Visible'
  );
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
      onNotify?.('error', 'Allowed files: PDF, PNG, JPG, WEBP, DOC/DOCX');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      onNotify?.('error', 'File size must be under 2 MB');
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

  const openEditDoc = (d: HrEmployeeDocument) => {
    setEditingDoc(d);
    setFormStaffId(d.staffId);
    setFormCategory(d.category);
    setFormTitle(d.title);
    setFormDesc(d.description || '');
    setFormIssueDate(d.issueDate || todayStr);
    setFormExpiry(d.expiryDate || '');
    setFormVisibility(d.visibility || 'Employee Visible');
    setFormEmName(d.emergencyContactName || '');
    setFormEmPhone(d.emergencyContactPhone || '');
    setFormEmRelation(d.emergencyRelation || '');
    setFormNotes(d.notes || '');
    setFormFileName(d.fileName || '');
    setFormFileSize(d.fileSizeLabel || '');
    setFormFileDataUrl(d.fileDataUrl || '');
    setShowForm(true);
  };

  const handleSaveDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageDocs) {
      onNotify?.('error', 'You do not have permission to manage HR documents');
      return;
    }
    const member = staff.find((s) => s.id === formStaffId) || staff[0];
    if (!member || !formTitle.trim()) return;

    const doc: HrEmployeeDocument = {
      id: editingDoc?.id || `HRDOC-${Date.now().toString().slice(-6)}`,
      staffId: member.id,
      staffName: member.name,
      category: formCategory,
      title: formTitle.trim(),
      description: formDesc.trim() || undefined,
      issueDate: formIssueDate || undefined,
      expiryDate: formExpiry || undefined,
      visibility: formVisibility,
      fileName: formFileName || editingDoc?.fileName || undefined,
      fileDataUrl: formFileDataUrl || editingDoc?.fileDataUrl || undefined,
      fileSizeLabel: formFileSize || editingDoc?.fileSizeLabel || undefined,
      emergencyContactName: formCategory === 'Emergency Contact' ? formEmName.trim() : undefined,
      emergencyContactPhone: formCategory === 'Emergency Contact' ? formEmPhone.trim() : undefined,
      emergencyRelation: formCategory === 'Emergency Contact' ? formEmRelation.trim() : undefined,
      notes: formNotes.trim() || undefined,
      uploadedBy: editingDoc?.uploadedBy || userName,
      uploadedAt: editingDoc?.uploadedAt || todayStr,
    };

    if (editingDoc) {
      onSaveDocuments(documents.map((x) => (x.id === doc.id ? doc : x)));
      onNotify?.('success', `Updated document "${doc.title}"`);
    } else {
      onSaveDocuments([doc, ...documents]);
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
      onNotify?.('success', `Saved document for ${member.name}`);
    }

    setEditingDoc(null);
    setFormTitle('');
    setFormDesc('');
    setFormExpiry('');
    setFormEmName('');
    setFormEmPhone('');
    setFormEmRelation('');
    setFormNotes('');
    setFormFileName('');
    setFormFileSize('');
    setFormFileDataUrl('');
    setShowForm(false);
  };

  const handleDeleteDocument = (docId: string) => {
    if (!canManageDocs) {
      onNotify?.('error', 'Permission denied');
      return;
    }
    onSaveDocuments(documents.filter((d) => d.id !== docId));
    onNotify?.('info', 'Document removed');
  };

  const getExpiryBadge = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const diffDays = Math.ceil(
      (new Date(expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24)
    );
    if (diffDays < 0)
      return { label: `Expired (${expiryDate})`, cls: 'bg-rose-500/20 text-rose-500' };
    if (diffDays <= 30)
      return { label: `Expiring in ${diffDays}d`, cls: 'bg-amber-500/20 text-amber-500' };
    return { label: `Valid until ${expiryDate}`, cls: 'bg-emerald-500/20 text-emerald-500' };
  };

  const legacyCount = useMemo(
    () => staff.reduce((sum, s) => sum + (s.documents?.length || 0), 0),
    [staff]
  );

  const expiringDocs = useMemo(
    () =>
      documents.filter((d) => {
        if (!d.expiryDate) return false;
        const diff =
          (new Date(d.expiryDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24);
        return diff <= 30;
      }),
    [documents, todayStr]
  );

  const filteredDocs = useMemo(
    () =>
      documents.filter((d) => {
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
      }),
    [documents, staffFilter, categoryFilter, searchQuery]
  );

  const pageSize = 15;
  const totalPages = Math.max(1, Math.ceil(filteredDocs.length / pageSize));
  const pagedDocs = filteredDocs.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div className="space-y-6 text-xs">
      <div className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2">
            <Folder className="w-5 h-5 text-[#831843]" />
            <span>{isBn ? 'কর্মী ডকুমেন্ট ও নথি ব্যবস্থাপনা' : 'Employee Document Vault'}</span>
          </h3>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            Manage Appointment Letters, Contracts, NID/Passport, CVs, Certificates, Policy Documents, Visibility &amp; Expiry Alerts.
          </p>
        </div>
        {canManageDocs && (
          <button
            type="button"
            onClick={() => {
              setEditingDoc(null);
              setFormTitle('');
              setShowForm((v) => !v);
            }}
            className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Upload Document</span>
          </button>
        )}
      </div>

      {expiringDocs.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-amber-500 font-bold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              Expiry Alert: {expiringDocs.length} document(s) expired or expiring within 30 days (
              {expiringDocs
                .slice(0, 3)
                .map((d) => `${d.staffName}: ${d.title}`)
                .join(', ')}
              ).
            </span>
          </div>
        </div>
      )}

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">HR Vault Files</div>
          <div className="text-2xl font-black font-mono tabular-nums mt-1">{documents.length}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Staff Profile Linked</div>
          <div className="text-2xl font-black text-[#831843] font-mono tabular-nums mt-1">
            {legacyCount}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Emergency Contacts</div>
          <div className="text-2xl font-black text-emerald-500 font-mono tabular-nums mt-1">
            {documents.filter((d) => d.category === 'Emergency Contact').length}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)]">
          <div className="text-[var(--admin-text-muted)]">Expiring / Expired</div>
          <div className="text-2xl font-black text-amber-500 font-mono tabular-nums mt-1">
            {expiringDocs.length}
          </div>
        </div>
      </div>

      {showForm && canManageDocs && (
        <form
          onSubmit={handleSaveDocument}
          className="bg-[var(--admin-surface)] p-5 rounded-2xl border border-[var(--admin-border)] space-y-4"
        >
          <div className="flex justify-between items-center">
            <h4 className="font-bold text-sm">
              {editingDoc ? `Edit Document (${editingDoc.title})` : 'Upload New Document'}
            </h4>
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingDoc(null);
              }}
              className="cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <select
              value={formStaffId || staff[0]?.id || 0}
              onChange={(e) => setFormStaffId(Number(e.target.value))}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {staff.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.role})
                </option>
              ))}
            </select>
            <select
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value as HrDocumentCategory)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Document Title *"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />

            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={formIssueDate}
                onChange={(e) => setFormIssueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Expiry Date (Optional)
              </label>
              <input
                type="date"
                value={formExpiry}
                onChange={(e) => setFormExpiry(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              />
            </div>

            <div>
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Visibility
              </label>
              <select
                value={formVisibility}
                onChange={(e) =>
                  setFormVisibility(e.target.value as 'HR Only' | 'Employee Visible')
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
              >
                <option value="Employee Visible">Employee Visible (ESS)</option>
                <option value="HR Only">HR Only (Confidential)</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] text-[var(--admin-text-muted)] mb-1">
                Attach / Replace File (PDF/Image/DOC &lt;2MB)
              </label>
              <label className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-dashed border-[var(--admin-border)] flex items-center gap-2 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#831843]" />
                <span className="truncate">
                  {formFileName ? `${formFileName} (${formFileSize})` : 'Choose file...'}
                </span>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </div>

            <input
              type="text"
              placeholder="Description (Optional)"
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />

            {formCategory === 'Emergency Contact' && (
              <>
                <input
                  type="text"
                  placeholder="Contact Person Name"
                  value={formEmName}
                  onChange={(e) => setFormEmName(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="text"
                  placeholder="Contact Phone"
                  value={formEmPhone}
                  onChange={(e) => setFormEmPhone(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
                <input
                  type="text"
                  placeholder="Relation (e.g. Spouse, Father)"
                  value={formEmRelation}
                  onChange={(e) => setFormEmRelation(e.target.value)}
                  className="px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
                />
              </>
            )}
            <input
              type="text"
              placeholder="Internal Notes (Optional)"
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="md:col-span-3 px-3 py-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowForm(false);
                setEditingDoc(null);
              }}
              className="px-3.5 py-2 rounded-xl border border-[var(--admin-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold cursor-pointer"
            >
              {editingDoc ? 'Update Document' : 'Save Document'}
            </button>
          </div>
        </form>
      )}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
          <input
            type="text"
            placeholder="Search documents..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
          />
        </div>
        <select
          value={staffFilter}
          onChange={(e) => {
            setStaffFilter(e.target.value);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
        >
          <option value="ALL">All Staff</option>
          {staff.map((s) => (
            <option key={s.id} value={String(s.id)}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value as 'ALL' | HrDocumentCategory);
            setPage(1);
          }}
          className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)]"
        >
          <option value="ALL">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Document Table */}
      <div className="bg-[var(--admin-surface)] rounded-2xl border border-[var(--admin-border)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)] uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Employee</th>
                <th className="p-3.5">Category &amp; Visibility</th>
                <th className="p-3.5">Title &amp; Details</th>
                <th className="p-3.5">Expiry Status</th>
                <th className="p-3.5">Attachment</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {pagedDocs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-[var(--admin-text-muted)]">
                    No HR documents stored yet.
                  </td>
                </tr>
              ) : (
                pagedDocs.map((d) => {
                  const exp = getExpiryBadge(d.expiryDate);
                  return (
                    <tr key={d.id}>
                      <td className="p-3.5 font-bold">{d.staffName}</td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--admin-surface-alt)]">
                          {d.category}
                        </span>
                        <div className="text-[10px] text-[var(--admin-text-muted)] mt-1">
                          {d.visibility || 'Employee Visible'}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-semibold">{d.title}</div>
                        {d.description && (
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            {d.description}
                          </div>
                        )}
                        {d.emergencyContactName && (
                          <div className="text-[11px] text-emerald-500 inline-flex items-center gap-1 mt-0.5">
                            <Phone className="w-3 h-3" />
                            <span>
                              {d.emergencyContactName} ({d.emergencyRelation || 'Contact'}) •{' '}
                              {d.emergencyContactPhone}
                            </span>
                          </div>
                        )}
                      </td>
                      <td className="p-3.5">
                        {exp ? (
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 ${exp.cls}`}
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>{exp.label}</span>
                          </span>
                        ) : (
                          <span className="text-[var(--admin-text-muted)]">No Expiry</span>
                        )}
                      </td>
                      <td className="p-3.5">
                        {d.fileDataUrl ? (
                          <a
                            href={d.fileDataUrl}
                            download={d.fileName || d.title}
                            className="inline-flex items-center gap-1 text-[#831843] font-semibold"
                          >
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
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(d)}
                            className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                            title="Preview"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canManageDocs && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditDoc(d)}
                                className="p-1.5 rounded-lg border border-[var(--admin-border)] cursor-pointer"
                                title="Edit / Replace"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteDocument(d.id)}
                                className="p-1.5 text-rose-500 cursor-pointer"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <span className="text-[var(--admin-text-muted)]">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1 rounded-lg border border-[var(--admin-border)] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-6 space-y-4"
          >
            <div className="flex justify-between items-center border-b border-[var(--admin-border)] pb-2">
              <div>
                <div className="text-[10px] font-mono text-[#831843] font-bold">
                  {previewDoc.category} · {previewDoc.visibility || 'Employee Visible'}
                </div>
                <h4 className="font-bold text-base">{previewDoc.title}</h4>
              </div>
              <button type="button" onClick={() => setPreviewDoc(null)} className="cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5">
              <div>
                <strong>Staff:</strong> {previewDoc.staffName}
              </div>
              <div>
                <strong>Issue Date:</strong> {previewDoc.issueDate || previewDoc.uploadedAt}
              </div>
              {previewDoc.expiryDate && (
                <div>
                  <strong>Expiry Date:</strong> {previewDoc.expiryDate}
                </div>
              )}
              {previewDoc.description && <p>{previewDoc.description}</p>}
              {previewDoc.notes && (
                <p className="text-[var(--admin-text-muted)]">Notes: {previewDoc.notes}</p>
              )}
            </div>
            {previewDoc.fileDataUrl && previewDoc.fileDataUrl.startsWith('data:image/') && (
              <img
                src={previewDoc.fileDataUrl}
                alt={previewDoc.title}
                className="max-h-72 rounded-xl border border-[var(--admin-border)] mx-auto"
              />
            )}
            {previewDoc.fileDataUrl && (
              <div className="flex justify-end">
                <a
                  href={previewDoc.fileDataUrl}
                  download={previewDoc.fileName || previewDoc.title}
                  className="keep-white px-4 py-2 rounded-xl bg-[#831843] text-white font-bold inline-flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" /> Download File
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
