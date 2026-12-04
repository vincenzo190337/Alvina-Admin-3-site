import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  Filter,
  Inbox,
  Layers,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  LandingFormDefinition,
  LandingFormField,
  LandingFormFieldType,
  LandingFormType,
  LandingLeadSettings,
  LandingLeadStatus,
  LandingLeadSubmission,
  LandingPage,
  Language,
  StaffMember,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import { toastManager } from '../../../services/notifications/toastManager';

export interface LandingFormsLeadsViewProps {
  landings: LandingPage[];
  landingForms: LandingFormDefinition[];
  landingLeads: LandingLeadSubmission[];
  landingLeadSettings?: LandingLeadSettings;
  staff?: StaffMember[];
  onSaveLandingForm?: (form: LandingFormDefinition) => void | Promise<void>;
  onDeleteLandingForm?: (id: string) => void | Promise<void>;
  onUpdateLandingLead?: (lead: LandingLeadSubmission) => void | Promise<void>;
  onSaveLandingLeadSettings?: (settings: LandingLeadSettings) => void | Promise<void>;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type HubTab = 'forms' | 'builder' | 'leads' | 'settings';

const FORM_TYPES: LandingFormType[] = [
  'Contact Form',
  'Newsletter Form',
  'Customer Registration',
  'Product Inquiry',
  'Preorder Form',
  'Beauty Appointment Form',
  'Campaign Form',
  'Custom Form',
];

const FIELD_TYPES: Array<{ value: LandingFormFieldType; en: string; bn: string }> = [
  { value: 'text', en: 'Text', bn: 'টেক্সট' },
  { value: 'phone', en: 'Phone', bn: 'ফোন' },
  { value: 'email', en: 'Email', bn: 'ইমেইল' },
  { value: 'dropdown', en: 'Dropdown', bn: 'ড্রপডাউন' },
  { value: 'checkbox', en: 'Checkbox', bn: 'চেকবক্স' },
  { value: 'radio', en: 'Radio', bn: 'রেডিও' },
  { value: 'textarea', en: 'Textarea', bn: 'টেক্সটএরিয়া' },
];

const SECTIONS: Array<'Dress' | 'Skincare' | 'Beauty Parlour' | 'General'> = [
  'Dress',
  'Skincare',
  'Beauty Parlour',
  'General',
];

const LEAD_STATUSES: LandingLeadStatus[] = ['New', 'Contacted', 'Qualified', 'Converted', 'Rejected'];

const DEFAULT_SETTINGS: LandingLeadSettings = {
  assignmentMode: 'manual',
  defaultStaffId: undefined,
  sectionAssignees: {
    Dress: undefined,
    Skincare: undefined,
    'Beauty Parlour': undefined,
    General: undefined,
  },
  notifyOnNewLead: true,
  notifyChannels: { inApp: true, email: false, whatsapp: false },
  duplicateDetection: {
    enabled: true,
    primaryKey: 'phone_then_email',
    mergeBehavior: 'link_existing_crm',
  },
  retentionDays: 365,
  consentRequiredByDefault: true,
  consentDefaultText: 'I agree to be contacted by ALVINA regarding my inquiry.',
  autoAddToCrm: true,
  spamProtectionEnabled: true,
  honeypotEnabled: true,
  defaultSuccessMessage: 'Thank you! Our team will contact you shortly.',
  defaultRedirectUrl: '',
};

function createEmptyForm(userName: string, defaultConsentText: string, consentReqDefault: boolean): LandingFormDefinition {
  const now = new Date().toISOString();
  return {
    id: `lform-${Date.now()}`,
    name: '',
    formType: 'Contact Form',
    websiteSection: 'General',
    linkedLandingPageIds: [],
    fields: [
      { id: `fld-${Date.now()}-1`, name: 'name', label: 'Full Name', type: 'text', placeholder: 'Your name', required: true },
      { id: `fld-${Date.now()}-2`, name: 'phone', label: 'Phone Number', type: 'phone', placeholder: '01XXXXXXXXX', required: true },
      { id: `fld-${Date.now()}-3`, name: 'email', label: 'Email Address', type: 'email', placeholder: 'name@example.com', required: false },
    ],
    consentEnabled: true,
    consentText: defaultConsentText || DEFAULT_SETTINGS.consentDefaultText,
    consentRequired: consentReqDefault,
    successMessage: 'Thank you! Our team will contact you shortly.',
    redirectUrl: '',
    spamProtection: {
      honeypotEnabled: true,
      rateLimitSeconds: 30,
      blockDisposableEmails: false,
    },
    status: 'Active',
    submissionsCount: 0,
    createdBy: userName,
    createdAt: now,
    updatedAt: now,
  };
}

export const LandingFormsLeadsView: React.FC<LandingFormsLeadsViewProps> = ({
  landings,
  landingForms,
  landingLeads,
  landingLeadSettings,
  staff = [],
  onSaveLandingForm,
  onDeleteLandingForm,
  onUpdateLandingLead,
  onSaveLandingLeadSettings,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canManage = permissionService.hasPermission(
    userRole,
    'landing_pages.forms.manage',
    staffGrantedPermissions
  );

  const [tab, setTab] = useState<HubTab>('forms');
  const [formSearch, setFormSearch] = useState('');
  const [formTypeFilter, setFormTypeFilter] = useState<string>('All');
  const [formSectionFilter, setFormSectionFilter] = useState<string>('All');
  const [confirmDeleteFormId, setConfirmDeleteFormId] = useState<string | null>(null);

  const mergedSettings = useMemo<LandingLeadSettings>(
    () => ({
      ...DEFAULT_SETTINGS,
      ...(landingLeadSettings || {}),
      sectionAssignees: {
        ...DEFAULT_SETTINGS.sectionAssignees,
        ...(landingLeadSettings?.sectionAssignees || {}),
      },
      notifyChannels: {
        ...DEFAULT_SETTINGS.notifyChannels,
        ...(landingLeadSettings?.notifyChannels || {}),
      },
      duplicateDetection: {
        ...DEFAULT_SETTINGS.duplicateDetection,
        ...(landingLeadSettings?.duplicateDetection || {}),
      },
    }),
    [landingLeadSettings]
  );

  const [draftForm, setDraftForm] = useState<LandingFormDefinition>(() =>
    createEmptyForm(userName, mergedSettings.consentDefaultText, mergedSettings.consentRequiredByDefault)
  );
  const [savingForm, setSavingForm] = useState(false);

  // Leads filters & drawer
  const [leadSearch, setLeadSearch] = useState('');
  const [leadStatusFilter, setLeadStatusFilter] = useState<string>('All');
  const [leadFormFilter, setLeadFormFilter] = useState<string>('All');
  const [leadSectionFilter, setLeadSectionFilter] = useState<string>('All');
  const [selectedLead, setSelectedLead] = useState<LandingLeadSubmission | null>(null);
  const [leadNoteDraft, setLeadNoteDraft] = useState('');

  // Settings draft
  const [settingsDraft, setSettingsDraft] = useState<LandingLeadSettings>(mergedSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const activeStaff = useMemo(() => staff.filter((s) => s.status !== 'Inactive'), [staff]);
  const activeLandings = useMemo(() => landings.filter((l) => !l.deletedAt), [landings]);

  const filteredForms = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    return landingForms.filter((f) => {
      if (formTypeFilter !== 'All' && f.formType !== formTypeFilter) return false;
      if (formSectionFilter !== 'All' && f.websiteSection !== formSectionFilter) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.formType.toLowerCase().includes(q) ||
        f.websiteSection.toLowerCase().includes(q)
      );
    });
  }, [landingForms, formSearch, formTypeFilter, formSectionFilter]);

  const filteredLeads = useMemo(() => {
    const q = leadSearch.trim().toLowerCase();
    return landingLeads.filter((l) => {
      if (leadStatusFilter !== 'All' && l.status !== leadStatusFilter) return false;
      if (leadFormFilter !== 'All' && l.formId !== leadFormFilter) return false;
      if (leadSectionFilter !== 'All' && l.websiteSection !== leadSectionFilter) return false;
      if (!q) return true;
      return (
        (l.name || '').toLowerCase().includes(q) ||
        (l.phone || '').toLowerCase().includes(q) ||
        (l.email || '').toLowerCase().includes(q) ||
        (l.sourcePageTitle || '').toLowerCase().includes(q) ||
        (l.formName || '').toLowerCase().includes(q)
      );
    });
  }, [landingLeads, leadSearch, leadStatusFilter, leadFormFilter, leadSectionFilter]);

  const startNewForm = () => {
    setDraftForm(createEmptyForm(userName, mergedSettings.consentDefaultText, mergedSettings.consentRequiredByDefault));
    setTab('builder');
  };

  const handleEditForm = (form: LandingFormDefinition) => {
    setDraftForm({
      ...form,
      fields: form.fields.map((f) => ({ ...f })),
      linkedLandingPageIds: [...(form.linkedLandingPageIds || [])],
      spamProtection: { ...form.spamProtection },
    });
    setTab('builder');
  };

  const handleDuplicateForm = async (form: LandingFormDefinition) => {
    if (!canManage || !onSaveLandingForm) return;
    const now = new Date().toISOString();
    const copy: LandingFormDefinition = {
      ...form,
      id: `lform-${Date.now()}`,
      name: `${form.name} (Copy)`,
      status: 'Draft',
      submissionsCount: 0,
      createdAt: now,
      updatedAt: now,
      createdBy: userName,
    };
    await onSaveLandingForm(copy);
  };

  const handleToggleFormStatus = async (form: LandingFormDefinition) => {
    if (!canManage || !onSaveLandingForm) return;
    const nextStatus: LandingFormDefinition['status'] = form.status === 'Active' ? 'Inactive' : 'Active';
    await onSaveLandingForm({ ...form, status: nextStatus, updatedAt: new Date().toISOString() });
  };

  const handleSaveBuilderForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !onSaveLandingForm) return;
    if (!draftForm.name.trim()) {
      toastManager.show('error', isBn ? 'ফর্মের নাম দিন।' : 'Please enter a form name.');
      return;
    }
    if (draftForm.fields.length === 0) {
      toastManager.show('error', isBn ? 'কমপক্ষে একটি ফিল্ড যোগ করুন।' : 'Please add at least one field.');
      return;
    }
    setSavingForm(true);
    try {
      await onSaveLandingForm({
        ...draftForm,
        name: draftForm.name.trim(),
        updatedAt: new Date().toISOString(),
      });
      setTab('forms');
    } finally {
      setSavingForm(false);
    }
  };

  const addField = (type: LandingFormFieldType = 'text') => {
    const idx = draftForm.fields.length + 1;
    const newField: LandingFormField = {
      id: `fld-${Date.now()}-${idx}`,
      name: `${type}_${idx}`,
      label: type === 'phone' ? 'Phone' : type === 'email' ? 'Email' : `Field ${idx}`,
      type,
      placeholder: '',
      required: false,
      options: type === 'dropdown' || type === 'radio' ? ['Option 1', 'Option 2'] : undefined,
    };
    setDraftForm((prev) => ({ ...prev, fields: [...prev.fields, newField] }));
  };

  const updateField = (id: string, patch: Partial<LandingFormField>) => {
    setDraftForm((prev) => ({
      ...prev,
      fields: prev.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= draftForm.fields.length) return;
    setDraftForm((prev) => {
      const copy = [...prev.fields];
      const [item] = copy.splice(idx, 1);
      copy.splice(target, 0, item);
      return { ...prev, fields: copy };
    });
  };

  const removeField = (id: string) => {
    setDraftForm((prev) => ({ ...prev, fields: prev.fields.filter((f) => f.id !== id) }));
  };

  const handleLeadStatusChange = async (lead: LandingLeadSubmission, status: LandingLeadStatus) => {
    if (!canManage || !onUpdateLandingLead) return;
    await onUpdateLandingLead({ ...lead, status, updatedAt: new Date().toISOString() });
  };

  const handleLeadStaffChange = async (lead: LandingLeadSubmission, staffIdStr: string) => {
    if (!canManage || !onUpdateLandingLead) return;
    const staffId = staffIdStr ? Number(staffIdStr) : undefined;
    const st = activeStaff.find((s) => Number(s.id) === staffId);
    await onUpdateLandingLead({
      ...lead,
      assignedStaffId: staffId,
      assignedStaffName: st?.name,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveLeadNote = async () => {
    if (!selectedLead || !canManage || !onUpdateLandingLead) return;
    const updated = { ...selectedLead, notes: leadNoteDraft, updatedAt: new Date().toISOString() };
    await onUpdateLandingLead(updated);
    setSelectedLead(updated);
  };

  const exportLeadsCsv = () => {
    const headers = [
      'Lead ID',
      'Date',
      'Name',
      'Phone',
      'Email',
      'Form',
      'Source Page',
      'Section',
      'Status',
      'Assigned Staff',
      'CRM Match',
      'UTM Source',
      'UTM Campaign',
    ];
    const rows = filteredLeads.map((l) => [
      l.id,
      l.createdAt.slice(0, 19).replace('T', ' '),
      `"${(l.name || '').replace(/"/g, '""')}"`,
      l.phone || '',
      l.email || '',
      `"${(l.formName || '').replace(/"/g, '""')}"`,
      `"${(l.sourcePageTitle || '').replace(/"/g, '""')}"`,
      l.websiteSection,
      l.status,
      l.assignedStaffName || '',
      l.matchedBy || 'created_new',
      l.utmSource || '',
      l.utmCampaign || '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alvina_landing_leads_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManage || !onSaveLandingLeadSettings) return;
    setSavingSettings(true);
    try {
      await onSaveLandingLeadSettings(settingsDraft);
    } finally {
      setSavingSettings(false);
    }
  };

  const tabItems: Array<{ id: HubTab; icon: React.ReactNode; en: string; bn: string; badge?: number }> = [
    { id: 'forms', icon: <FileText className="w-4 h-4" />, en: 'All Forms', bn: 'সকল ফর্ম', badge: landingForms.length },
    { id: 'builder', icon: <Layers className="w-4 h-4" />, en: 'Form Builder', bn: 'ফর্ম বিল্ডার' },
    { id: 'leads', icon: <Inbox className="w-4 h-4" />, en: 'Leads', bn: 'লিড তালিকা', badge: landingLeads.length },
    { id: 'settings', icon: <Settings className="w-4 h-4" />, en: 'Settings', bn: 'সেটিংস' },
  ];

  return (
    <div className="space-y-5">
      {/* Header + 4-tab bar */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#A085AB]/15 text-[#A085AB] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </span>
            <span>{isBn ? 'ফর্মস ও লিডস' : 'Forms & Leads'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'ফর্ম তৈরি করুন, লিড ট্র্যাক করুন এবং ফোন-প্রথম CRM ডুপ্লিকেট প্রতিরোধ পরিচালনা করুন।'
              : 'Build landing forms, manage leads, and link CRM contacts with Phone-first, Email-second deduplication.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabItems.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                if (t.id === 'settings') setSettingsDraft(mergedSettings);
                setTab(t.id);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border cursor-pointer transition-colors ${
                tab === t.id
                  ? 'bg-[#A085AB] hover:bg-[#C192D6] text-white border-[#A085AB]'
                  : 'bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-text)] border-[var(--admin-border)]'
              }`}
            >
              {t.icon}
              <span>{isBn ? t.bn : t.en}</span>
              {typeof t.badge === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                    tab === t.id ? 'bg-white/20 text-white' : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: ALL FORMS */}
      {tab === 'forms' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[220px] flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  value={formSearch}
                  onChange={(e) => setFormSearch(e.target.value)}
                  placeholder={isBn ? 'ফর্ম খুঁজুন...' : 'Search forms...'}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <select
                value={formTypeFilter}
                onChange={(e) => setFormTypeFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">{isBn ? 'সব ফর্মের ধরন' : 'All Form Types'}</option>
                {FORM_TYPES.map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
              <select
                value={formSectionFilter}
                onChange={(e) => setFormSectionFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">{isBn ? 'সব সেকশন' : 'All Sections'}</option>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {canManage && (
              <button
                type="button"
                onClick={startNewForm}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{isBn ? 'নতুন ফর্ম তৈরি করুন' : 'Create Form'}</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">{isBn ? 'ফর্মের নাম' : 'Form Name'}</th>
                    <th className="p-3">{isBn ? 'ধরন' : 'Form Type'}</th>
                    <th className="p-3">{isBn ? 'সেকশন' : 'Section'}</th>
                    <th className="p-3 text-center">{isBn ? 'ফিল্ড' : 'Fields'}</th>
                    <th className="p-3 text-center">{isBn ? 'সাবমিশন' : 'Submissions'}</th>
                    <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="p-3 text-right">{isBn ? 'অ্যাকশন' : 'Actions'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredForms.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো ফর্ম পাওয়া যায়নি।' : 'No forms found yet. Click "Create Form" to build one.'}
                      </td>
                    </tr>
                  ) : (
                    filteredForms.map((f) => (
                      <tr key={f.id} className="hover:bg-[var(--admin-surface-alt)]/60">
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{f.name}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            {(f.linkedLandingPageIds || []).length}{' '}
                            {isBn ? 'টি ল্যান্ডিং পেজ যুক্ত' : 'linked landing pages'}
                          </div>
                        </td>
                        <td className="p-3 text-[var(--admin-text)]">{f.formType}</td>
                        <td className="p-3 text-[var(--admin-text)]">{f.websiteSection}</td>
                        <td className="p-3 text-center font-mono">{f.fields.length}</td>
                        <td className="p-3 text-center font-mono font-bold text-[#A085AB]">
                          {f.submissionsCount || 0}
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            disabled={!canManage}
                            onClick={() => handleToggleFormStatus(f)}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                              f.status === 'Active'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : f.status === 'Draft'
                                  ? 'bg-amber-500/15 text-amber-600'
                                  : 'bg-slate-500/15 text-slate-500'
                            }`}
                          >
                            {f.status}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {canManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleEditForm(f)}
                                  className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                                  title={isBn ? 'এডিট' : 'Edit'}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateForm(f)}
                                  className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                                  title={isBn ? 'ডুপ্লিকেট' : 'Duplicate'}
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                                {confirmDeleteFormId === f.id ? (
                                  <div className="inline-flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onDeleteLandingForm?.(f.id);
                                        setConfirmDeleteFormId(null);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      {isBn ? 'নিশ্চিত' : 'Confirm'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteFormId(null)}
                                      className="px-2 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[11px] cursor-pointer"
                                    >
                                      {isBn ? 'বাতিল' : 'Cancel'}
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteFormId(f.id)}
                                    className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-rose-500/15 border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                                    title={isBn ? 'ডিলিট' : 'Delete'}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FORM BUILDER */}
      {tab === 'builder' && (
        <form onSubmit={handleSaveBuilderForm} className="grid grid-cols-1 lg:grid-cols-3 gap-5 text-xs">
          <div className="lg:col-span-2 space-y-4">
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--admin-text)]">
                  {isBn ? 'ফর্ম কনফিগারেশন' : 'Form Configuration'}
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('forms')}
                  className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'তালিকায় ফিরুন' : 'Back to All Forms'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'ফর্মের নাম' : 'Form Name'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={draftForm.name}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, name: e.target.value }))}
                    placeholder={isBn ? 'যেমন: ঈদ কালেকশন লিড ফর্ম' : 'e.g. Eid Dress Inquiry Form'}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'ফর্মের ধরন' : 'Form Type'}
                  </label>
                  <select
                    value={draftForm.formType}
                    onChange={(e) =>
                      setDraftForm((prev) => ({ ...prev, formType: e.target.value as LandingFormType }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    {FORM_TYPES.map((ft) => (
                      <option key={ft} value={ft}>
                        {ft}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'বিজনেস সেকশন' : 'Website Section'}
                  </label>
                  <select
                    value={draftForm.websiteSection}
                    onChange={(e) =>
                      setDraftForm((prev) => ({
                        ...prev,
                        websiteSection: e.target.value as LandingFormDefinition['websiteSection'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    {SECTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'স্ট্যাটাস' : 'Status'}
                  </label>
                  <select
                    value={draftForm.status}
                    onChange={(e) =>
                      setDraftForm((prev) => ({
                        ...prev,
                        status: e.target.value as LandingFormDefinition['status'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  >
                    <option value="Active">Active</option>
                    <option value="Draft">Draft</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              {/* Linked Landing Pages */}
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1.5">
                  {isBn ? 'সংযুক্ত ল্যান্ডিং পেজ' : 'Linked Landing Pages'}
                </label>
                {activeLandings.length === 0 ? (
                  <p className="text-[var(--admin-text-muted)]">
                    {isBn ? 'এখনো কোনো ল্যান্ডিং পেজ তৈরি হয়নি।' : 'No landing pages created yet.'}
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                    {activeLandings.map((lp) => {
                      const checked = draftForm.linkedLandingPageIds.includes(lp.id);
                      return (
                        <label
                          key={lp.id}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              setDraftForm((prev) => ({
                                ...prev,
                                linkedLandingPageIds: e.target.checked
                                  ? [...prev.linkedLandingPageIds, lp.id]
                                  : prev.linkedLandingPageIds.filter((x) => x !== lp.id),
                              }));
                            }}
                            className="accent-[#A085AB]"
                          />
                          <span className="text-[var(--admin-text)]">{lp.name}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Dynamic Fields Editor */}
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[var(--admin-text)]">
                  {isBn ? 'ফর্ম ফিল্ডসমূহ' : 'Form Fields'} ({draftForm.fields.length})
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {FIELD_TYPES.map((ft) => (
                    <button
                      key={ft.value}
                      type="button"
                      onClick={() => addField(ft.value)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] hover:bg-[#A085AB]/15 border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3 text-[#A085AB]" />
                      <span>{isBn ? ft.bn : ft.en}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {draftForm.fields.map((f, idx) => (
                  <div
                    key={f.id}
                    className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[var(--admin-text)]">
                        #{idx + 1} — {f.label || f.name}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveField(idx, -1)}
                          className="p-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveField(idx, 1)}
                          className="p-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeField(f.id)}
                          className="p-1 rounded bg-[var(--admin-surface)] border border-[var(--admin-border)] text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={f.label}
                        onChange={(e) => updateField(f.id, { label: e.target.value })}
                        placeholder={isBn ? 'লেবেল' : 'Label'}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      />
                      <input
                        type="text"
                        value={f.name}
                        onChange={(e) =>
                          updateField(f.id, { name: e.target.value.replace(/[^a-zA-Z0-9_]/g, '_') })
                        }
                        placeholder={isBn ? 'ফিল্ড কী' : 'Field key'}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                      />
                      <select
                        value={f.type}
                        onChange={(e) => updateField(f.id, { type: e.target.value as LandingFormFieldType })}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      >
                        {FIELD_TYPES.map((ft) => (
                          <option key={ft.value} value={ft.value}>
                            {isBn ? ft.bn : ft.en}
                          </option>
                        ))}
                      </select>
                      <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={f.required}
                          onChange={(e) => updateField(f.id, { required: e.target.checked })}
                          className="accent-[#A085AB]"
                        />
                        <span>{isBn ? 'আবশ্যক' : 'Required'}</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={f.placeholder || ''}
                        onChange={(e) => updateField(f.id, { placeholder: e.target.value })}
                        placeholder={isBn ? 'প্লেসহোল্ডার' : 'Placeholder'}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      />
                      <input
                        type="text"
                        value={f.validationRegex || ''}
                        onChange={(e) => updateField(f.id, { validationRegex: e.target.value })}
                        placeholder={isBn ? 'ভ্যালিডেশন Regex (ঐচ্ছিক)' : 'Validation Regex (optional)'}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                      />
                      <input
                        type="text"
                        value={f.validationHint || ''}
                        onChange={(e) => updateField(f.id, { validationHint: e.target.value })}
                        placeholder={isBn ? 'ভ্যালিডেশন এরর মেসেজ' : 'Validation hint'}
                        className="px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                      />
                    </div>

                    {(f.type === 'dropdown' || f.type === 'radio') && (
                      <div>
                        <label className="block text-[11px] text-[var(--admin-text-muted)] mb-1">
                          {isBn ? 'অপশনসমূহ (কমা দিয়ে আলাদা করুন)' : 'Options (comma separated)'}
                        </label>
                        <input
                          type="text"
                          value={(f.options || []).join(', ')}
                          onChange={(e) =>
                            updateField(f.id, {
                              options: e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean),
                            })
                          }
                          className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Consent, Confirmation & Spam Protection */}
            <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
              <h2 className="text-sm font-bold text-[var(--admin-text)]">
                {isBn ? 'সম্মতি, মেসেজ ও স্প্যাম সুরক্ষা' : 'Consent, Confirmation & Spam Protection'}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'সফল সাবমিশন মেসেজ' : 'Success Message'}
                  </label>
                  <input
                    type="text"
                    value={draftForm.successMessage}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, successMessage: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'রিডাইরেক্ট URL (ঐচ্ছিক)' : 'Redirect URL (optional)'}
                  </label>
                  <input
                    type="text"
                    value={draftForm.redirectUrl || ''}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, redirectUrl: e.target.value }))}
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftForm.consentEnabled}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, consentEnabled: e.target.checked }))}
                    className="accent-[#A085AB]"
                  />
                  <span>{isBn ? 'সম্মতি চেকবক্স দেখান' : 'Show Consent Checkbox'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftForm.consentRequired}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, consentRequired: e.target.checked }))}
                    className="accent-[#A085AB]"
                  />
                  <span>{isBn ? 'সম্মতি বাধ্যতামূলক' : 'Require Consent'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftForm.spamProtection.honeypotEnabled}
                    onChange={(e) =>
                      setDraftForm((prev) => ({
                        ...prev,
                        spamProtection: { ...prev.spamProtection, honeypotEnabled: e.target.checked },
                      }))
                    }
                    className="accent-[#A085AB]"
                  />
                  <span>{isBn ? 'হানিপট স্প্যাম সুরক্ষা' : 'Honeypot Spam Protection'}</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftForm.spamProtection.blockDisposableEmails}
                    onChange={(e) =>
                      setDraftForm((prev) => ({
                        ...prev,
                        spamProtection: { ...prev.spamProtection, blockDisposableEmails: e.target.checked },
                      }))
                    }
                    className="accent-[#A085AB]"
                  />
                  <span>{isBn ? 'ডিসপোজেবল ইমেইল ব্লক করুন' : 'Block Disposable Emails'}</span>
                </label>
              </div>

              {draftForm.consentEnabled && (
                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'সম্মতি টেক্সট' : 'Consent Text'}
                  </label>
                  <input
                    type="text"
                    value={draftForm.consentText}
                    onChange={(e) => setDraftForm((prev) => ({ ...prev, consentText: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setTab('forms')}
                  className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                >
                  {isBn ? 'বাতিল' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  disabled={!canManage || savingForm}
                  className="px-5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer disabled:opacity-50"
                >
                  {savingForm ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : isBn ? 'ফর্ম সংরক্ষণ করুন' : 'Save Form'}
                </button>
              </div>
            </div>
          </div>

          {/* Live Preview */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 h-fit">
            <div className="text-sm font-bold text-[var(--admin-text)]">
              {isBn ? 'ফর্ম প্রিভিউ' : 'Live Preview'}
            </div>
            <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
              <div className="font-bold text-sm text-[var(--admin-text)]">
                {draftForm.name || (isBn ? 'শিরোনামহীন ফর্ম' : 'Untitled Form')}
              </div>
              {draftForm.fields.map((f) => (
                <div key={f.id} className="space-y-1">
                  <label className="block font-semibold text-[var(--admin-text)]">
                    {f.label} {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  {f.type === 'textarea' ? (
                    <textarea
                      readOnly
                      placeholder={f.placeholder}
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                  ) : f.type === 'dropdown' ? (
                    <select className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]">
                      {(f.options || []).map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </select>
                  ) : f.type === 'checkbox' ? (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" readOnly className="accent-[#A085AB]" />
                      <span>{f.placeholder || f.label}</span>
                    </label>
                  ) : f.type === 'radio' ? (
                    <div className="space-y-1">
                      {(f.options || []).map((o) => (
                        <label key={o} className="flex items-center gap-2">
                          <input type="radio" name={`prev-${f.id}`} readOnly className="accent-[#A085AB]" />
                          <span>{o}</span>
                        </label>
                      ))}
                    </div>
                  ) : (
                    <input
                      type="text"
                      readOnly
                      placeholder={f.placeholder}
                      className="w-full px-3 py-1.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)]"
                    />
                  )}
                </div>
              ))}
              {draftForm.consentEnabled && (
                <label className="flex items-start gap-2 text-[11px] text-[var(--admin-text-muted)]">
                  <input type="checkbox" readOnly className="mt-0.5 accent-[#A085AB]" />
                  <span>{draftForm.consentText}</span>
                </label>
              )}
              <button
                type="button"
                className="w-full py-2 rounded-xl bg-[#A085AB] text-white font-semibold"
              >
                {isBn ? 'সাবমিট' : 'Submit'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 3: LEADS */}
      {tab === 'leads' && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
                <input
                  type="text"
                  value={leadSearch}
                  onChange={(e) => setLeadSearch(e.target.value)}
                  placeholder={isBn ? 'নাম, ফোন বা ইমেইল খুঁজুন...' : 'Search name, phone, email, page...'}
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                />
              </div>
              <select
                value={leadStatusFilter}
                onChange={(e) => setLeadStatusFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">{isBn ? 'সব স্ট্যাটাস' : 'All Statuses'}</option>
                {LEAD_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <select
                value={leadFormFilter}
                onChange={(e) => setLeadFormFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">{isBn ? 'সব ফর্ম' : 'All Forms'}</option>
                {landingForms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
              <select
                value={leadSectionFilter}
                onChange={(e) => setLeadSectionFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="All">{isBn ? 'সব সেকশন' : 'All Sections'}</option>
                {SECTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={exportLeadsCsv}
              className="px-3.5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isBn ? 'CSV এক্সপোর্ট' : 'Export CSV'}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                  <tr>
                    <th className="p-3">{isBn ? 'লিড তথ্য' : 'Lead Contact'}</th>
                    <th className="p-3">{isBn ? 'ফর্ম ও উৎস পেজ' : 'Form & Source Page'}</th>
                    <th className="p-3">{isBn ? 'CRM ম্যাচ' : 'CRM Dedup'}</th>
                    <th className="p-3">{isBn ? 'দায়িত্বপ্রাপ্ত স্টাফ' : 'Assigned Staff'}</th>
                    <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                    <th className="p-3 text-right">{isBn ? 'তারিখ / বিস্তারিত' : 'Date / Details'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--admin-border)]">
                  {filteredLeads.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-[var(--admin-text-muted)]">
                        {isBn ? 'এখনো কোনো লিড পাওয়া যায়নি।' : 'No leads captured yet.'}
                      </td>
                    </tr>
                  ) : (
                    filteredLeads.map((l) => (
                      <tr key={l.id} className="hover:bg-[var(--admin-surface-alt)]/60">
                        <td className="p-3">
                          <div className="font-bold text-[var(--admin-text)]">{l.name}</div>
                          <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                            {l.phone || '—'} {l.email ? `· ${l.email}` : ''}
                          </div>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-[var(--admin-text)]">{l.formName}</div>
                          <div className="text-[11px] text-[var(--admin-text-muted)]">
                            {l.sourcePageTitle} ({l.websiteSection})
                          </div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              l.matchedBy === 'phone' || l.matchedBy === 'email'
                                ? 'bg-amber-500/15 text-amber-600'
                                : 'bg-emerald-500/15 text-emerald-600'
                            }`}
                          >
                            {l.matchedBy === 'phone'
                              ? isBn
                                ? 'ফোন ম্যাচ'
                                : 'Matched Phone'
                              : l.matchedBy === 'email'
                                ? isBn
                                  ? 'ইমেইল ম্যাচ'
                                  : 'Matched Email'
                                : isBn
                                  ? 'নতুন CRM'
                                  : 'New CRM'}
                          </span>
                          {l.matchedCrmCustomerId && (
                            <span className="block font-mono text-[10px] text-[var(--admin-text-muted)] mt-0.5">
                              CRM #{l.matchedCrmCustomerId}
                            </span>
                          )}
                        </td>
                        <td className="p-3">
                          <select
                            disabled={!canManage}
                            value={l.assignedStaffId ? String(l.assignedStaffId) : ''}
                            onChange={(e) => handleLeadStaffChange(l, e.target.value)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          >
                            <option value="">{isBn ? 'অনির্ধারিত' : 'Unassigned'}</option>
                            {activeStaff.map((st) => (
                              <option key={st.id} value={st.id}>
                                {st.name}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3">
                          <select
                            disabled={!canManage}
                            value={l.status}
                            onChange={(e) => handleLeadStatusChange(l, e.target.value as LandingLeadStatus)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold"
                          >
                            {LEAD_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-right">
                          <div className="font-mono text-[11px] text-[var(--admin-text-muted)]">
                            {l.createdAt.slice(0, 16).replace('T', ' ')}
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedLead(l);
                              setLeadNoteDraft(l.notes || '');
                            }}
                            className="text-[#A085AB] hover:underline font-semibold mt-0.5 cursor-pointer"
                          >
                            {isBn ? 'বিস্তারিত দেখুন' : 'View Payload'}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {selectedLead && (
            <div
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
              onClick={() => setSelectedLead(null)}
            >
              <div
                className="max-w-lg w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--admin-text)]">
                    {selectedLead.name} — {selectedLead.formName}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setSelectedLead(null)}
                    className="p-1.5 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                  <div className="font-semibold text-[var(--admin-text)]">
                    {isBn ? 'ফর্মের জমা দেওয়া তথ্য' : 'Submitted Fields'}
                  </div>
                  {Object.keys(selectedLead.payload || {}).length === 0 ? (
                    <div className="text-[var(--admin-text-muted)]">
                      {selectedLead.phone} {selectedLead.email ? `· ${selectedLead.email}` : ''}
                    </div>
                  ) : (
                    Object.entries(selectedLead.payload).map(([k, v]) => (
                      <div key={k} className="flex justify-between gap-3 border-b border-[var(--admin-border)]/50 py-1 last:border-0">
                        <span className="font-mono text-[var(--admin-text-muted)]">{k}</span>
                        <span className="font-semibold text-[var(--admin-text)] text-right">{String(v ?? '')}</span>
                      </div>
                    ))
                  )}
                  {(selectedLead.utmSource || selectedLead.utmMedium || selectedLead.utmCampaign) && (
                    <div className="pt-2 text-[11px] text-[var(--admin-text-muted)] font-mono">
                      UTM: {[selectedLead.utmSource, selectedLead.utmMedium, selectedLead.utmCampaign].filter(Boolean).join(' / ')}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {isBn ? 'ফলো-আপ নোট' : 'Follow-up Notes'}
                  </label>
                  <textarea
                    rows={3}
                    value={leadNoteDraft}
                    onChange={(e) => setLeadNoteDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedLead(null)}
                    className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] cursor-pointer"
                  >
                    {isBn ? 'বন্ধ করুন' : 'Close'}
                  </button>
                  {canManage && (
                    <button
                      type="button"
                      onClick={handleSaveLeadNote}
                      className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold cursor-pointer"
                    >
                      {isBn ? 'নোট সেভ করুন' : 'Save Note'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: SETTINGS */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettingsSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-[#A085AB]" />
              <span>{isBn ? 'লিড অ্যাসাইনমেন্ট নিয়ম' : 'Lead Assignment Rules'}</span>
            </h2>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'অ্যাসাইনমেন্ট মোড' : 'Assignment Mode'}
              </label>
              <select
                value={settingsDraft.assignmentMode}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    assignmentMode: e.target.value as LandingLeadSettings['assignmentMode'],
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="manual">{isBn ? 'ম্যানুয়াল / ডিফল্ট স্টাফ' : 'Manual / Default Staff'}</option>
                <option value="round_robin">{isBn ? 'রাউন্ড রবিন (অটো বণ্টন)' : 'Round Robin (Auto Rotate)'}</option>
                <option value="section_owner">{isBn ? 'সেকশন অনুযায়ী দায়িত্ব' : 'By Website Section'}</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1">
                {isBn ? 'ডিফল্ট স্টাফ' : 'Default Assignee'}
              </label>
              <select
                value={settingsDraft.defaultStaffId ? String(settingsDraft.defaultStaffId) : ''}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({
                    ...prev,
                    defaultStaffId: e.target.value ? Number(e.target.value) : undefined,
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              >
                <option value="">{isBn ? 'নির্ধারিত নয়' : 'None'}</option>
                {activeStaff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.role})
                  </option>
                ))}
              </select>
            </div>

            {settingsDraft.assignmentMode === 'section_owner' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {SECTIONS.map((sec) => (
                  <div key={sec}>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">{sec}</label>
                    <select
                      value={settingsDraft.sectionAssignees[sec] ? String(settingsDraft.sectionAssignees[sec]) : ''}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          sectionAssignees: {
                            ...prev.sectionAssignees,
                            [sec]: e.target.value ? Number(e.target.value) : undefined,
                          },
                        }))
                      }
                      className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="">{isBn ? 'ডিফল্ট স্টাফ ব্যবহার করুন' : 'Use Default'}</option>
                      {activeStaff.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[var(--admin-border)] space-y-2">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={settingsDraft.notifyOnNewLead}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, notifyOnNewLead: e.target.checked }))
                  }
                  className="accent-[#A085AB]"
                />
                <span>{isBn ? 'নতুন লিড এলে নোটিফিকেশন পাঠান' : 'Notify on New Lead'}</span>
              </label>
              <div className="flex flex-wrap gap-4 pl-6">
                {(['inApp', 'email', 'whatsapp'] as const).map((ch) => (
                  <label key={ch} className="flex items-center gap-1.5 cursor-pointer capitalize">
                    <input
                      type="checkbox"
                      checked={settingsDraft.notifyChannels[ch]}
                      onChange={(e) =>
                        setSettingsDraft((prev) => ({
                          ...prev,
                          notifyChannels: { ...prev.notifyChannels, [ch]: e.target.checked },
                        }))
                      }
                      className="accent-[#A085AB]"
                    />
                    <span>{ch === 'inApp' ? 'In-App' : ch === 'email' ? 'Email' : 'WhatsApp'}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4">
            <h2 className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#A085AB]" />
              <span>{isBn ? 'CRM ডুপ্লিকেট প্রতিরোধ ও গোপনীয়তা' : 'CRM Deduplication & Compliance'}</span>
            </h2>

            <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--admin-text)]">
                <input
                  type="checkbox"
                  checked={settingsDraft.duplicateDetection.enabled}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      duplicateDetection: { ...prev.duplicateDetection, enabled: e.target.checked },
                    }))
                  }
                  className="accent-[#A085AB]"
                />
                <span>
                  {isBn
                    ? 'ফোন নম্বর (প্রথমে) ও ইমেইল (দ্বিতীয়তে) দিয়ে CRM ডুপ্লিকেট প্রতিরোধ করুন'
                    : 'Enable CRM Duplicate Prevention (Check Phone first, then Email)'}
                </span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsDraft.autoAddToCrm !== false}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, autoAddToCrm: e.target.checked }))
                  }
                  className="accent-[#A085AB]"
                />
                <span>{isBn ? 'নতুন লিড অটোমেটিক CRM-এ যোগ করুন' : 'Auto-create CRM Customer for new leads'}</span>
              </label>

              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ডুপ্লিকেট পাওয়া গেলে অ্যাকশন' : 'On Duplicate Match'}
                </label>
                <select
                  value={settingsDraft.duplicateDetection.mergeBehavior}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({
                      ...prev,
                      duplicateDetection: {
                        ...prev.duplicateDetection,
                        mergeBehavior: e.target.value as 'link_existing_crm' | 'flag_duplicate',
                      },
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="link_existing_crm">
                    {isBn ? 'বিদ্যমান CRM প্রোফাইলের সাথে যুক্ত করুন' : 'Link & enrich existing CRM profile'}
                  </option>
                  <option value="flag_duplicate">
                    {isBn ? 'শুধু ডুপ্লিকেট হিসেবে চিহ্নিত করুন' : 'Flag duplicate only (do not modify CRM)'}
                  </option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ডেটা সংরক্ষণ মেয়াদ (দিন)' : 'Retention Days'}
                </label>
                <input
                  type="number"
                  min={30}
                  max={3650}
                  value={settingsDraft.retentionDays}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, retentionDays: Number(e.target.value || 365) }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">
                  {isBn ? 'ডিফল্ট সফল মেসেজ' : 'Default Success Message'}
                </label>
                <input
                  type="text"
                  value={settingsDraft.defaultSuccessMessage || ''}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, defaultSuccessMessage: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--admin-text)] mb-1.5">
                <input
                  type="checkbox"
                  checked={settingsDraft.consentRequiredByDefault}
                  onChange={(e) =>
                    setSettingsDraft((prev) => ({ ...prev, consentRequiredByDefault: e.target.checked }))
                  }
                  className="accent-[#A085AB]"
                />
                <span>{isBn ? 'নতুন ফর্মে সম্মতি বাধ্যতামূলক রাখুন' : 'Require consent checkbox by default'}</span>
              </label>
              <input
                type="text"
                value={settingsDraft.consentDefaultText}
                onChange={(e) =>
                  setSettingsDraft((prev) => ({ ...prev, consentDefaultText: e.target.value }))
                }
                className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={!canManage || savingSettings}
                className="px-5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white font-semibold flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {savingSettings
                    ? isBn
                      ? 'সংরক্ষণ হচ্ছে...'
                      : 'Saving...'
                    : isBn
                      ? 'সেটিংস সংরক্ষণ করুন'
                      : 'Save Settings'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
