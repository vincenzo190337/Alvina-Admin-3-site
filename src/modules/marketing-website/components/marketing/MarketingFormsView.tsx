import React, { useMemo, useState } from 'react';
import {
  Language,
  MarketingAudience,
  MarketingForm,
  NewsletterSubscriber,
  PromoCode,
  WebsiteLead,
} from '../../../../types';
import { Eye, FormInput, Plus, Trash2, X } from 'lucide-react';

const FORM_TYPES: MarketingForm['formType'][] = [
  'Newsletter Signup',
  'Popup Discount Form',
  'Welcome Offer Form',
  'Lead Capture Form',
  'Exit Intent Offer',
  'Eid / Sale Waitlist',
  'Pre-order Interest Form',
  'VIP Club Registration',
  'Back-in-Stock Notify Form',
];

const DISPLAY_PAGES: ('Homepage' | 'Product Page' | 'Category Page' | 'Landing Page')[] = [
  'Homepage',
  'Product Page',
  'Category Page',
  'Landing Page',
];

interface MarketingFormsViewProps {
  forms: MarketingForm[];
  onSaveForms: (next: MarketingForm[]) => void;
  audiences: MarketingAudience[];
  coupons: PromoCode[];
  storeId?: string;
  onNewsletterSubscribed?: (sub: NewsletterSubscriber) => void;
  onSaveWebsiteLead?: (lead: WebsiteLead) => void;
  onNotify?: (type: 'success' | 'error' | 'info' | 'warning', msg: string) => void;
  lang: Language;
}

export const MarketingFormsView: React.FC<MarketingFormsViewProps> = ({
  forms,
  onSaveForms,
  audiences,
  coupons,
  storeId,
  onNewsletterSubscribed,
  onSaveWebsiteLead,
  onNotify,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [statusTab, setStatusTab] = useState<'All' | 'Active' | 'Draft' | 'Disabled'>('All');
  const [editing, setEditing] = useState<MarketingForm | null>(null);
  const [liveTestForm, setLiveTestForm] = useState<MarketingForm | null>(null);
  const [testInput, setTestInput] = useState({ name: '', phone: '', email: '', custom: '', consent: true });

  const filtered = useMemo(() => {
    if (statusTab === 'All') return forms;
    return forms.filter((f) => f.status === statusTab);
  }, [forms, statusTab]);

  const openCreate = () => {
    const now = new Date().toISOString();
    setEditing({
      id: `frm-${Date.now()}`,
      name: '',
      formType: 'Popup Discount Form',
      title: 'Unlock 10% Off Your First ALVINA Order',
      description: 'Join our boutique inner circle for early Eid drops & private offers.',
      fields: [
        { id: 'f-name', key: 'name', label: 'Full Name', placeholder: 'e.g. Ayesha Rahman', required: true, enabled: true },
        { id: 'f-phone', key: 'phone', label: 'Mobile Number', placeholder: '01XXXXXXXXX', required: true, enabled: true },
        { id: 'f-email', key: 'email', label: 'Email Address', placeholder: 'you@example.com', required: false, enabled: true },
        { id: 'f-custom', key: 'custom', label: 'Style Preference', placeholder: 'Kurti / Three Piece / Skincare', required: false, enabled: false },
      ],
      consentLabel: 'I agree to receive promotional updates & exclusive ALVINA offers.',
      requireConsent: true,
      submitButtonText: 'Claim Offer',
      successMessage: 'Welcome to ALVINA! Your offer details have been saved.',
      displayMode: 'Popup',
      displayPages: ['Homepage', 'Product Page'],
      delaySeconds: 6,
      triggerExitIntent: true,
      scrollTriggerPercent: 40,
      deviceTarget: 'Both',
      promoCodeToReveal: '',
      linkedAudienceId: audiences[0]?.id,
      status: 'Draft',
      viewsCount: 0,
      submissionsCount: 0,
      createdAt: now,
      updatedAt: now,
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !editing.name.trim()) return;
    const saved = { ...editing, name: editing.name.trim(), updatedAt: new Date().toISOString() };
    const exists = forms.some((f) => f.id === saved.id);
    const next = exists ? forms.map((f) => (f.id === saved.id ? saved : f)) : [saved, ...forms];
    onSaveForms(next);
    setEditing(null);
    onNotify?.('success', `Marketing form "${saved.name}" saved.`);
  };

  const handleTestSubmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveTestForm) return;
    if (liveTestForm.requireConsent && !testInput.consent) {
      onNotify?.('error', 'Consent checkbox must be checked before submitting.');
      return;
    }

    // 1. Sync email into unified NewsletterSubscriber when email provided
    if (testInput.email.trim()) {
      try {
        const res = await fetch('/api/storefront/newsletter', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: testInput.email.trim(),
            name: testInput.name.trim() || 'Form Lead',
            source: 'website',
            slug: liveTestForm.id,
            storeId,
          }),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json?.subscriber) {
          onNewsletterSubscribed?.(json.subscriber);
        } else {
          onNewsletterSubscribed?.({
            id: `nl-${Date.now()}`,
            email: testInput.email.trim(),
            name: testInput.name.trim() || 'Form Lead',
            source: 'website',
            subscribedAt: new Date().toISOString().slice(0, 10),
          });
        }
      } catch {
        onNewsletterSubscribed?.({
          id: `nl-${Date.now()}`,
          email: testInput.email.trim(),
          name: testInput.name.trim() || 'Form Lead',
          source: 'website',
          subscribedAt: new Date().toISOString().slice(0, 10),
        });
      }
    }

    // 2. Sync phone/name lead into unified WebsiteLead (CRM & Leads pipeline)
    onSaveWebsiteLead?.({
      id: Date.now(),
      name: testInput.name.trim() || testInput.email.trim() || 'Form Subscriber',
      phone: testInput.phone.trim() || '—',
      viewedDress: liveTestForm.name,
      cartItems: [],
      cartTotal: 0,
      timestamp: new Date().toISOString(),
      activityType: 'Viewed Product',
      status: 'New Lead',
      notes: `Marketing Form: ${liveTestForm.name} (${liveTestForm.formType})${testInput.email ? ` · ${testInput.email}` : ''}${testInput.custom ? ` · ${testInput.custom}` : ''}`,
    });

    // 3. Increment genuine submission count on the form record
    onSaveForms(
      forms.map((f) =>
        f.id === liveTestForm.id ? { ...f, submissionsCount: f.submissionsCount + 1, viewsCount: Math.max(f.viewsCount, f.submissionsCount + 1) } : f
      )
    );
    onNotify?.('success', `${liveTestForm.successMessage} Synced to Subscribers & Leads.`);
    setTestInput({ name: '', phone: '', email: '', custom: '', consent: true });
    setLiveTestForm(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-[var(--admin-text)] flex items-center gap-2">
            <FormInput className="w-5 h-5 text-[#EC4899]" />
            <span>{isBn ? 'সাইনআপ ও লিড ফর্ম' : 'Marketing Signup & Lead Forms'}</span>
          </h2>
          <p className="text-xs text-[var(--admin-text-muted)] mt-0.5">
            Capture leads, newsletter opt-ins, VIP club signups, and back-in-stock waitlists directly into shared CRM Leads & Email Subscribers.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white keep-white text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Create Form</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 text-xs">
        {(['All', 'Active', 'Draft', 'Disabled'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setStatusTab(t)}
            className={`px-3.5 py-1.5 rounded-xl font-semibold cursor-pointer ${
              statusTab === t
                ? 'bg-[#EC4899] text-white keep-white'
                : 'bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]'
            }`}
          >
            {t} ({t === 'All' ? forms.length : forms.filter((f) => f.status === t).length})
          </button>
        ))}
      </div>

      {/* Forms List */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-center space-y-3 text-xs">
          <p className="text-[var(--admin-text-muted)]">No marketing forms created yet.</p>
          <button type="button" onClick={openCreate} className="px-4 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
            Create First Form
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          {filtered.map((frm) => {
            const convRate = frm.viewsCount > 0 ? Math.round((frm.submissionsCount / frm.viewsCount) * 100) : 0;
            return (
              <div key={frm.id} className="p-5 rounded-2xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="px-2 py-0.5 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[10px] font-semibold text-[var(--admin-text)]">
                      {frm.formType} · {frm.displayMode}
                    </span>
                    <h3 className="text-sm font-bold text-[var(--admin-text)] mt-1">{frm.name}</h3>
                    <div className="text-[11px] text-[var(--admin-text-muted)]">{frm.title}</div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      frm.status === 'Active'
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : frm.status === 'Disabled'
                        ? 'bg-rose-500/15 text-rose-500'
                        : 'bg-[var(--admin-surface)] text-[var(--admin-text-muted)]'
                    }`}
                  >
                    {frm.status}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] font-mono text-[11px]">
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Views</div>
                    <div className="font-bold text-[var(--admin-text)] tabular-nums">{frm.viewsCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Submissions</div>
                    <div className="font-bold text-emerald-500 tabular-nums">{frm.submissionsCount}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[var(--admin-text-muted)]">Conv. Rate</div>
                    <div className="font-bold text-[#EC4899] tabular-nums">{convRate}%</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 text-[10px] text-[var(--admin-text-muted)]">
                  <span>Pages: {frm.displayPages.join(', ')}</span> · <span>Device: {frm.deviceTarget}</span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[var(--admin-border)]">
                  <button
                    type="button"
                    onClick={() => setLiveTestForm(frm)}
                    className="px-3 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#EC4899]" /> Preview & Test Submit
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        onSaveForms(
                          forms.map((f) =>
                            f.id === frm.id ? { ...f, status: f.status === 'Active' ? 'Disabled' : 'Active' } : f
                          )
                        )
                      }
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                    >
                      {frm.status === 'Active' ? 'Disable' : 'Activate'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(frm)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onSaveForms(forms.filter((f) => f.id !== frm.id))}
                      className="p-1.5 text-rose-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Live Preview & Real Submission Test Modal */}
      {liveTestForm && (
        <div onClick={() => setLiveTestForm(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleTestSubmission}
            className="w-full max-w-md rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-6 space-y-4 text-xs shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-pink-500/15 text-[#EC4899] font-bold text-[10px]">
                {liveTestForm.displayMode} Preview
              </span>
              <button type="button" onClick={() => setLiveTestForm(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-base font-bold text-[var(--admin-text)]">{liveTestForm.title}</h3>
              <p className="text-[var(--admin-text-muted)] mt-1">{liveTestForm.description}</p>
            </div>
            {liveTestForm.fields
              .filter((f) => f.enabled)
              .map((fld) => (
                <div key={fld.id}>
                  <label className="block font-semibold text-[var(--admin-text)] mb-1">
                    {fld.label} {fld.required && '*'}
                  </label>
                  <input
                    required={fld.required}
                    type={fld.key === 'email' ? 'email' : 'text'}
                    value={(testInput as any)[fld.key] || ''}
                    onChange={(e) => setTestInput({ ...testInput, [fld.key]: e.target.value })}
                    placeholder={fld.placeholder}
                    className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none"
                  />
                </div>
              ))}
            {liveTestForm.requireConsent && (
              <label className="flex items-start gap-2 text-[11px] text-[var(--admin-text-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={testInput.consent}
                  onChange={(e) => setTestInput({ ...testInput, consent: e.target.checked })}
                />
                <span>{liveTestForm.consentLabel}</span>
              </label>
            )}
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
              {liveTestForm.submitButtonText}
            </button>
          </form>
        </div>
      )}

      {/* Form Builder Modal */}
      {editing && (
        <div onClick={() => setEditing(null)} className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSave}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[var(--admin-border)] pb-3">
              <h3 className="text-base font-bold text-[var(--admin-text)]">Form Builder & Display Rules</h3>
              <button type="button" onClick={() => setEditing(null)} className="cursor-pointer text-[var(--admin-text-muted)]">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Internal Form Name *</label>
                <input
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  placeholder="e.g. Eid Popup Discount 2026"
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Form Type</label>
                <select
                  value={editing.formType}
                  onChange={(e) => setEditing({ ...editing, formType: e.target.value as MarketingForm['formType'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  {FORM_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Form Title *</label>
                <input
                  value={editing.title}
                  onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Display Mode</label>
                <select
                  value={editing.displayMode}
                  onChange={(e) => setEditing({ ...editing, displayMode: e.target.value as MarketingForm['displayMode'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Popup">Popup</option>
                  <option value="Inline">Inline</option>
                  <option value="Slide-in">Slide-in</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Description</label>
                <input
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
            </div>

            {/* Fields Selection */}
            <div className="space-y-2">
              <div className="font-bold text-[var(--admin-text)]">Form Fields</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {editing.fields.map((fld) => (
                  <div key={fld.id} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 cursor-pointer text-[var(--admin-text)] font-semibold">
                      <input
                        type="checkbox"
                        checked={fld.enabled}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            fields: editing.fields.map((x) => (x.id === fld.id ? { ...x, enabled: e.target.checked } : x)),
                          })
                        }
                      />
                      <span>{fld.label}</span>
                    </label>
                    <label className="flex items-center gap-1 text-[10px] text-[var(--admin-text-muted)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fld.required}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            fields: editing.fields.map((x) => (x.id === fld.id ? { ...x, required: e.target.checked } : x)),
                          })
                        }
                      />
                      <span>Required</span>
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Display Rules */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Delay (Seconds)</label>
                <input
                  type="number"
                  min={0}
                  value={editing.delaySeconds}
                  onChange={(e) => setEditing({ ...editing, delaySeconds: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Scroll Trigger (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editing.scrollTriggerPercent}
                  onChange={(e) => setEditing({ ...editing, scrollTriggerPercent: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Device Target</label>
                <select
                  value={editing.deviceTarget}
                  onChange={(e) => setEditing({ ...editing, deviceTarget: e.target.value as MarketingForm['deviceTarget'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Both">Both Desktop & Mobile</option>
                  <option value="Desktop">Desktop Only</option>
                  <option value="Mobile">Mobile Only</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold text-[var(--admin-text)] mb-1.5">Show on Pages</label>
              <div className="flex flex-wrap gap-2">
                {DISPLAY_PAGES.map((pg) => {
                  const active = editing.displayPages.includes(pg);
                  return (
                    <button
                      key={pg}
                      type="button"
                      onClick={() =>
                        setEditing({
                          ...editing,
                          displayPages: active ? editing.displayPages.filter((x) => x !== pg) : [...editing.displayPages, pg],
                        })
                      }
                      className={`px-3 py-1 rounded-lg border font-semibold cursor-pointer ${
                        active
                          ? 'bg-[#EC4899] border-[#EC4899] text-white keep-white'
                          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                      }`}
                    >
                      {pg}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Submit Button Text</label>
                <input
                  value={editing.submitButtonText}
                  onChange={(e) => setEditing({ ...editing, submitButtonText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                />
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Reveal Promo Code</label>
                <select
                  value={editing.promoCodeToReveal || ''}
                  onChange={(e) => setEditing({ ...editing, promoCodeToReveal: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="">None</option>
                  {coupons.map((c) => (
                    <option key={c.id} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[var(--admin-text)] mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) => setEditing({ ...editing, status: e.target.value as MarketingForm['status'] })}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                >
                  <option value="Draft">Draft</option>
                  <option value="Active">Active</option>
                  <option value="Disabled">Disabled</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#EC4899] text-white keep-white font-bold cursor-pointer">
                Save Form
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
