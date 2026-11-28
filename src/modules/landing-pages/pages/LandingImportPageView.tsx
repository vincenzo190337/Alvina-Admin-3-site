import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Code2,
  Eye,
  FileArchive,
  FileCode,
  FileJson,
  History,
  Link2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  LandingImportRecord,
  LandingPage,
  Language,
  MarketingCampaign,
} from '../../../types';
import {
  inspectLandingImportFile,
  inspectRawLandingPayload,
  LandingImportInspectionResult,
  toSafeSlug,
} from '../services/landingSecurityService';
import { permissionService } from '../../../services/permissions/permissionsService';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingImportPageViewProps {
  landings: LandingPage[];
  campaigns?: MarketingCampaign[];
  importHistory?: LandingImportRecord[];
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onOpenBuilder: (landing: LandingPage) => void;
  onNavigate: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

export const LandingImportPageView: React.FC<LandingImportPageViewProps> = ({
  landings,
  campaigns = [],
  importHistory = [],
  onRecordLandingImport,
  onOpenBuilder,
  onNavigate,
  userRole = 'Admin',
  userName = 'Admin Staff',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canImport = permissionService.hasPermission(userRole, 'landing_pages.import', staffGrantedPermissions);

  const [activeTab, setActiveTab] = useState<'upload' | 'history'>('upload');
  const [sourceFormat, setSourceFormat] = useState<'file' | 'paste'>('file');
  const [pasteType, setPasteType] = useState<'HTML' | 'JSON'>('HTML');
  const [rawCode, setRawCode] = useState('');
  const [rawFileName, setRawFileName] = useState('custom-campaign.html');

  const [inspection, setInspection] = useState<LandingImportInspectionResult | null>(null);
  const [isScanning, setIsScanning] = useState(false);

  // Remap fields before saving
  const [targetTitle, setTargetTitle] = useState('');
  const [targetSlug, setTargetSlug] = useState('');
  const [targetCampaign, setTargetCampaign] = useState('');
  const [selectedHistoryItem, setSelectedHistoryItem] = useState<LandingImportRecord | null>(null);

  const applyInspection = (res: LandingImportInspectionResult) => {
    setInspection(res);
    if (res.valid) {
      setTargetTitle(res.title);
      setTargetSlug(res.suggestedSlug);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsScanning(true);
    try {
      const res = await inspectLandingImportFile(file, landings.filter((l) => !l.deletedAt));
      applyInspection(res);
      if (!res.valid) {
        toastManager.show('error', res.errors[0] || 'Import validation failed.');
      } else {
        toastManager.show('success', `Scanned "${file.name}" — ready for review.`);
      }
    } finally {
      setIsScanning(false);
    }
  };

  const handleScanRaw = () => {
    if (!rawCode.trim()) {
      toastManager.show('error', 'Paste HTML or JSON content before scanning.');
      return;
    }
    const res = inspectRawLandingPayload(
      rawCode,
      rawFileName || (pasteType === 'JSON' ? 'import.json' : 'import.html'),
      pasteType,
      landings.filter((l) => !l.deletedAt)
    );
    applyInspection(res);
    if (!res.valid) {
      toastManager.show('error', res.errors[0] || 'Invalid code structure.');
    } else {
      toastManager.show('success', 'Security scan & link check complete.');
    }
  };

  const handleConfirmImport = async (openInBuilder: boolean) => {
    if (!canImport) {
      toastManager.show('error', 'Permission denied: Landing Page Import permission required.');
      return;
    }
    if (!inspection || !inspection.valid) return;

    const cleanSlug = toSafeSlug(targetSlug || inspection.suggestedSlug);
    const conflict = landings.some((l) => !l.deletedAt && l.slug.toLowerCase() === cleanSlug.toLowerCase());
    const finalSlug = conflict ? `${cleanSlug}-${Math.floor(10 + Math.random() * 89)}` : cleanSlug;
    const finalTitle = targetTitle.trim() || inspection.title || 'Imported Campaign Page';

    const newDraft: LandingPage = {
      id: Date.now(),
      name: finalTitle,
      pageTitle: finalTitle,
      slug: finalSlug,
      merchantId: null,
      offer: targetCampaign || 'Imported Layout',
      status: 'Draft', // Strictly force Draft on import
      isVerified: true,
      documents: [],
      campaign: targetCampaign || undefined,
      pageType: 'Custom',
      blocks: inspection.blocks,
      seoTitle: `${finalTitle} | ALVINA`,
      seoDescription: `Imported landing page "${finalTitle}" — pending review in Page Builder.`,
      createdBy: userName,
      createdAt: new Date().toISOString().slice(0, 10),
      updatedBy: userName,
      updatedAt: new Date().toISOString().slice(0, 10),
      version: 1,
    };

    const readyCount = inspection.assets.filter((a) => a.status === 'Ready' || a.status === 'Mapped').length;
    const failedCount = inspection.assets.filter((a) => a.status === 'Blocked' || a.status === 'Missing').length;

    const record: LandingImportRecord = {
      id: `imp-${Date.now()}`,
      fileName: inspection.fileName,
      importType: inspection.importType,
      importedBy: userName,
      importDate: new Date().toISOString(),
      totalAssets: inspection.assets.length,
      successfulAssets: readyCount,
      failedAssets: failedCount,
      status: inspection.warnings.length > 0 || failedCount > 0 ? 'With Warnings' : 'Success',
      targetPageId: newDraft.id,
      targetSlug: newDraft.slug,
      warnings: inspection.warnings,
      errorDetails: inspection.errors,
    };

    await onRecordLandingImport?.(record, newDraft);
    toastManager.show('success', `Imported "${newDraft.name}" safely as Draft.`);
    if (openInBuilder) {
      onOpenBuilder(newDraft);
    } else {
      setInspection(null);
      setActiveTab('history');
    }
  };

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#EC4899]/15 text-[#EC4899] flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </span>
            <span>{isBn ? 'ল্যান্ডিং পেজ ইম্পোর্ট (সিকিউরিটি স্ক্যান সহ)' : 'Import Landing Page'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'HTML, ZIP বা JSON ফাইল আপলোড করুন — XSS/স্ক্রিপ্ট স্ক্যান করে নিরাপদে ড্রাফট হিসেবে সংরক্ষণ হবে।'
              : 'Upload HTML, ZIP archive, or JSON layout. All scripts/events/unsafe paths are stripped and saved strictly as Draft.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('upload')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border cursor-pointer ${
              activeTab === 'upload'
                ? 'bg-[#EC4899] text-white border-[#EC4899]'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
            }`}
          >
            Import Package
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border flex items-center gap-1.5 cursor-pointer ${
              activeTab === 'history'
                ? 'bg-[#EC4899] text-white border-[#EC4899]'
                : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Import History ({importHistory.length})</span>
          </button>
        </div>
      </div>

      {!canImport && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>You do not have permission (`landing_pages.import`) to import external landing pages.</span>
        </div>
      )}

      {activeTab === 'upload' && (
        <div className="space-y-5">
          {/* Source Upload / Code Paste */}
          <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSourceFormat('file')}
                className={`px-3.5 py-2 rounded-xl font-semibold border cursor-pointer flex items-center gap-1.5 ${
                  sourceFormat === 'file'
                    ? 'bg-[#EC4899]/15 border-[#EC4899] text-[#EC4899]'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                <FileArchive className="w-4 h-4" />
                <span>Upload File (.html, .zip, .json)</span>
              </button>
              <button
                type="button"
                onClick={() => setSourceFormat('paste')}
                className={`px-3.5 py-2 rounded-xl font-semibold border cursor-pointer flex items-center gap-1.5 ${
                  sourceFormat === 'paste'
                    ? 'bg-[#EC4899]/15 border-[#EC4899] text-[#EC4899]'
                    : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)] text-[var(--admin-text-muted)]'
                }`}
              >
                <Code2 className="w-4 h-4" />
                <span>Paste Raw HTML or JSON</span>
              </button>
            </div>

            {sourceFormat === 'file' ? (
              <label className="block border-2 border-dashed border-[var(--admin-border)] hover:border-[#EC4899]/60 rounded-2xl p-8 text-center cursor-pointer bg-[var(--admin-surface-alt)]/60 transition-colors">
                <Upload className="w-8 h-8 text-[#EC4899] mx-auto mb-2" />
                <div className="font-bold text-sm text-[var(--admin-text)]">
                  {isScanning ? 'Scanning archive & sanitizing HTML...' : 'Click to choose .html, .htm, .zip, or .json package'}
                </div>
                <p className="text-[11px] text-[var(--admin-text-muted)] mt-1">
                  Max 10 MB • ZIP traversal protection • Executable & &lt;script&gt; auto-blocked
                </p>
                <input
                  type="file"
                  accept=".html,.htm,.zip,.json,text/html,application/zip,application/json"
                  onChange={handleFileChange}
                  disabled={!canImport || isScanning}
                  className="hidden"
                />
              </label>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">Payload Type</label>
                    <select
                      value={pasteType}
                      onChange={(e) => setPasteType(e.target.value as 'HTML' | 'JSON')}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                    >
                      <option value="HTML">HTML / CSS Landing Snippet</option>
                      <option value="JSON">ALVINA Builder JSON Schema</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[var(--admin-text)] mb-1">Reference Name</label>
                    <input
                      type="text"
                      value={rawFileName}
                      onChange={(e) => setRawFileName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
                    />
                  </div>
                </div>
                <textarea
                  rows={8}
                  value={rawCode}
                  onChange={(e) => setRawCode(e.target.value)}
                  placeholder={pasteType === 'JSON' ? '{"name":"Campaign","blocks":[...]}' : '<section><h1>ALVINA Eid Sale</h1>...</section>'}
                  className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#EC4899]"
                />
                <div className="flex justify-end">
                  <button
                    type="button"
                    disabled={!canImport}
                    onClick={handleScanRaw}
                    className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] disabled:opacity-40 text-white font-bold cursor-pointer"
                  >
                    Scan & Preview Content
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Security Inspection & Preview Result */}
          {inspection && (
            <div className="space-y-5">
              {/* Validation Errors / Warnings */}
              {inspection.errors.length > 0 && (
                <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/35 text-xs space-y-1">
                  <div className="font-bold text-rose-500 flex items-center gap-1.5">
                    <XCircle className="w-4 h-4" />
                    <span>Import Blocked — Validation Errors</span>
                  </div>
                  {inspection.errors.map((err, i) => (
                    <div key={i} className="text-rose-400">
                      • {err}
                    </div>
                  ))}
                </div>
              )}

              {inspection.valid && (
                <>
                  {/* Security Summary & Remap Controls */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                    <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                      <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-500" />
                        <span>Security & Sanitization Report</span>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {[
                          { label: 'Scripts/Embeds Stripped', val: inspection.securitySummary.scriptsRemoved },
                          { label: 'Inline Events Stripped', val: inspection.securitySummary.inlineEventsRemoved },
                          { label: 'Unsafe URIs Blocked', val: inspection.securitySummary.unsafeProtocolsRemoved },
                          { label: 'ZIP Traversal Blocked', val: inspection.securitySummary.unsafeZipEntriesBlocked },
                          { label: 'CSS Rules Sanitized', val: inspection.securitySummary.cssRulesSanitized },
                          { label: 'Blocks Extracted', val: inspection.blocks.length },
                        ].map((m) => (
                          <div key={m.label} className="p-2.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)]">
                            <div className="text-[10px] text-[var(--admin-text-muted)]">{m.label}</div>
                            <div className="text-base font-bold font-mono text-[var(--admin-text)] mt-0.5">{m.val}</div>
                          </div>
                        ))}
                      </div>

                      {inspection.warnings.length > 0 && (
                        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1 text-amber-600 dark:text-amber-300">
                          {inspection.warnings.map((w, i) => (
                            <div key={i} className="flex items-start gap-1.5 text-[11px]">
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>{w}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Remap Before Saving */}
                    <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                      <div className="text-sm font-bold text-[var(--admin-text)] flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#EC4899]" />
                        <span>Remap Page Title, URL Slug & Campaign</span>
                      </div>
                      <div>
                        <label className="block font-semibold text-[var(--admin-text)] mb-1">Draft Page Name *</label>
                        <input
                          type="text"
                          value={targetTitle}
                          onChange={(e) => setTargetTitle(e.target.value)}
                          className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] outline-none focus:border-[#EC4899]"
                        />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-semibold text-[var(--admin-text)] mb-1">URL Slug *</label>
                          <input
                            type="text"
                            value={targetSlug}
                            onChange={(e) => setTargetSlug(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#EC4899]"
                          />
                        </div>
                        <div>
                          <label className="block font-semibold text-[var(--admin-text)] mb-1">Link Campaign (Optional)</label>
                          <select
                            value={targetCampaign}
                            onChange={(e) => setTargetCampaign(e.target.value)}
                            className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
                          >
                            <option value="">None</option>
                            {campaigns.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-wrap justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmImport(false)}
                          className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold cursor-pointer"
                        >
                          Save as Draft
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmImport(true)}
                          className="px-4 py-2 rounded-xl bg-[#EC4899] hover:bg-[#DB2777] text-white font-bold cursor-pointer"
                        >
                          Save Draft & Open in Page Builder
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Sandboxed Safe Preview + Assets & Links Audit */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
                    <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-2">
                      <div className="font-bold text-[var(--admin-text)] flex items-center justify-between">
                        <span className="flex items-center gap-1.5">
                          <Eye className="w-4 h-4 text-[#EC4899]" />
                          <span>Sandboxed Sanitized Preview (Zero Script Execution)</span>
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-mono">
                          sandbox=""
                        </span>
                      </div>
                      <iframe
                        title="Sanitized Import Preview"
                        sandbox=""
                        srcDoc={`<!doctype html><html><head><style>body{font-family:system-ui,sans-serif;margin:0;padding:16px;background:#fff;color:#111;}${inspection.extractedCss}</style></head><body>${inspection.sanitizedHtmlPreview}</body></html>`}
                        className="w-full h-72 rounded-xl border border-[var(--admin-border)] bg-white"
                      />
                    </div>

                    <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3">
                      <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                        <Link2 className="w-4 h-4 text-[#EC4899]" />
                        <span>Assets ({inspection.assets.length}) & Links ({inspection.links.length}) Inspection</span>
                      </div>

                      <div className="max-h-36 overflow-y-auto border border-[var(--admin-border)] rounded-xl divide-y divide-[var(--admin-border)]">
                        {inspection.assets.length === 0 ? (
                          <div className="p-3 text-center text-[var(--admin-text-muted)]">No external/embedded assets detected.</div>
                        ) : (
                          inspection.assets.map((ast) => (
                            <div key={ast.id} className="p-2 flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-[11px] text-[var(--admin-text)]">{ast.originalRef}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                  ast.status === 'Mapped' || ast.status === 'Ready'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : 'bg-rose-500/15 text-rose-500'
                                }`}
                              >
                                {ast.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>

                      <div className="max-h-32 overflow-y-auto border border-[var(--admin-border)] rounded-xl divide-y divide-[var(--admin-border)]">
                        {inspection.links.length === 0 ? (
                          <div className="p-3 text-center text-[var(--admin-text-muted)]">No anchor links detected.</div>
                        ) : (
                          inspection.links.map((lnk, idx) => (
                            <div key={idx} className="p-2 flex items-center justify-between gap-2">
                              <span className="truncate font-mono text-[11px] text-[var(--admin-text)]">{lnk.url}</span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                                  lnk.status === 'Valid'
                                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                    : lnk.status === 'Warning'
                                    ? 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                                    : 'bg-rose-500/15 text-rose-500'
                                }`}
                              >
                                {lnk.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}

      {/* Import History Table */}
      {activeTab === 'history' && (
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3.5">Import ID</th>
                  <th className="p-3.5">File Name</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Imported By</th>
                  <th className="p-3.5">Date</th>
                  <th className="p-3.5 text-right">Assets (Total / OK / Blocked)</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {importHistory.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-[var(--admin-text-muted)]">
                      No landing page imports recorded yet.
                    </td>
                  </tr>
                ) : (
                  importHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-[var(--admin-surface-alt)]/70">
                      <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">{item.id}</td>
                      <td className="p-3.5 font-semibold text-[var(--admin-text)]">{item.fileName}</td>
                      <td className="p-3.5 font-mono">{item.importType}</td>
                      <td className="p-3.5">{item.importedBy}</td>
                      <td className="p-3.5 font-mono text-[11px] text-[var(--admin-text-muted)]">
                        {new Date(item.importDate).toLocaleString()}
                      </td>
                      <td className="p-3.5 text-right font-mono">
                        {item.totalAssets} / <span className="text-emerald-500">{item.successfulAssets}</span> /{' '}
                        <span className="text-rose-500">{item.failedAssets}</span>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.status === 'Success'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : item.status === 'With Warnings'
                              ? 'bg-amber-500/15 text-amber-500'
                              : 'bg-rose-500/15 text-rose-500'
                          }`}
                        >
                          {item.status}
                        </span>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedHistoryItem(item)}
                          className="px-2.5 py-1 rounded-lg bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
                        >
                          View Log
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedHistoryItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setSelectedHistoryItem(null)}>
          <div className="max-w-lg w-full rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] p-5 space-y-3 text-xs" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
              <h3 className="text-sm font-bold text-[var(--admin-text)]">Import Log — {selectedHistoryItem.fileName}</h3>
              <button type="button" onClick={() => setSelectedHistoryItem(null)} className="text-[var(--admin-text-muted)] cursor-pointer">
                ✕
              </button>
            </div>
            <div className="text-[var(--admin-text-muted)]">
              Target Slug: <code className="font-mono text-[var(--admin-text)]">/landing/{selectedHistoryItem.targetSlug || '—'}</code>
            </div>
            {(selectedHistoryItem.warnings || []).length > 0 && (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-1 text-amber-500">
                {(selectedHistoryItem.warnings || []).map((w, idx) => (
                  <div key={idx}>• {w}</div>
                ))}
              </div>
            )}
            {(selectedHistoryItem.errorDetails || []).length > 0 && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-1 text-rose-500">
                {(selectedHistoryItem.errorDetails || []).map((err, idx) => (
                  <div key={idx}>• {err}</div>
                ))}
              </div>
            )}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedHistoryItem(null)}
                className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
