import React, { useEffect, useMemo, useState } from 'react';
import JSZip from 'jszip';
import {
  AlertTriangle,
  Code2,
  Eye,
  FileArchive,
  FolderOpen,
  History,
  Layers,
  Save,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  LandingImportRecord,
  LandingPage,
  Language,
  MarketingCampaign,
} from '../../../types';
import { permissionService } from '../../../services/permissions/permissionsService';
import { landingV2Service } from '../../../services/api/landingService';
import { toSafeSlug, isUnsafeZipPath } from '../services/landingSecurityService';
import { GalleryImageField } from '../../../components/media/GalleryImageField';
import { LANDING_PAGE_CATEGORIES } from './LandingAllPagesView';
import { toastManager } from '../../../services/notifications/toastManager';

interface LandingImportPageViewProps {
  landings: LandingPage[];
  initialEditingPage?: LandingPage | null;
  campaigns?: MarketingCampaign[];
  importHistory?: LandingImportRecord[];
  onRecordLandingImport?: (record: LandingImportRecord, page?: LandingPage) => void | Promise<void>;
  onSaveLanding?: (landing: LandingPage) => void;
  onOpenBuilder?: (landing: LandingPage) => void;
  onNavigate?: (pageId: string) => void;
  userRole?: string;
  userName?: string;
  staffGrantedPermissions?: string[];
  lang?: Language;
}

type EditorTab = 'html' | 'css' | 'js' | 'assets' | 'preview';

const DANGEROUS_JS_PATTERNS: Array<{ re: RegExp; label: string }> = [
  { re: /document\.cookie/gi, label: 'document.cookie access blocked' },
  { re: /localStorage/gi, label: 'localStorage access blocked' },
  { re: /sessionStorage/gi, label: 'sessionStorage access blocked' },
  { re: /\b(?:window\.)?(?:parent|top)\b/gi, label: 'parent/top frame access blocked' },
  { re: /fetch\s*\(\s*['"]\/api/gi, label: 'Direct /api fetch blocked' },
  { re: /\beval\s*\(/gi, label: 'eval() blocked' },
  { re: /new\s+Function/gi, label: 'new Function() blocked' },
];

function splitCombinedHtml(raw: string): { html: string; css: string; js: string } {
  const styles: string[] = [];
  const scripts: string[] = [];
  let working = String(raw || '');

  working = working.replace(/<style[^>]*>([\s\S]*?)<\/style>/gi, (_m, inner) => {
    if (inner?.trim()) styles.push(inner.trim());
    return '';
  });
  working = working.replace(/<script\b(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi, (_m, inner) => {
    if (inner?.trim()) scripts.push(inner.trim());
    return '';
  });

  const bodyMatch = working.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch?.[1]
    ? bodyMatch[1].trim()
    : working
        .replace(/<!doctype[^>]*>/gi, '')
        .replace(/<\/?(?:html|head|title|meta|link)[^>]*>/gi, '')
        .trim();

  return {
    html: bodyHtml,
    css: styles.join('\n\n'),
    js: scripts.join('\n\n'),
  };
}

export const LandingImportPageView: React.FC<LandingImportPageViewProps> = ({
  landings,
  initialEditingPage = null,
  importHistory = [],
  onRecordLandingImport,
  userRole = 'Admin',
  staffGrantedPermissions,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canImport = permissionService.hasPermission(userRole, 'landing_pages.import', staffGrantedPermissions);

  const importedPages = useMemo(
    () => landings.filter((l) => !l.deletedAt && l.renderMode === 'imported_code'),
    [landings]
  );

  const [editingPageId, setEditingPageId] = useState<number | undefined>(initialEditingPage?.id);
  const [pageName, setPageName] = useState(initialEditingPage?.name || '');
  const [pageSlug, setPageSlug] = useState(initialEditingPage?.slug || '');
  const [pageCategory, setPageCategory] = useState<NonNullable<LandingPage['pageCategory']>>(
    initialEditingPage?.pageCategory || 'General / Brand'
  );
  const [websiteSection, setWebsiteSection] = useState<'dress' | 'skincare' | 'beauty_parlour' | 'general'>(() => {
    const ws = String(initialEditingPage?.websiteSection || 'General').toLowerCase();
    if (ws.includes('dress')) return 'dress';
    if (ws.includes('skincare')) return 'skincare';
    if (ws.includes('beauty')) return 'beauty_parlour';
    return 'general';
  });

  const [pasteMode, setPasteMode] = useState<'combined' | 'split'>('split');
  const [combinedRaw, setCombinedRaw] = useState(initialEditingPage?.importedCode?.fullHtml || '');
  const [htmlCode, setHtmlCode] = useState(initialEditingPage?.importedCode?.html || '');
  const [cssCode, setCssCode] = useState(initialEditingPage?.importedCode?.css || '');
  const [jsCode, setJsCode] = useState(initialEditingPage?.importedCode?.js || '');
  const [sourceType, setSourceType] = useState<'paste' | 'html' | 'zip'>('paste');
  const [fileName, setFileName] = useState('custom-landing.html');
  const [uploadedZipAssets, setUploadedZipAssets] = useState<
    Array<{ id: string; name: string; type: string; url: string; size?: number }>
  >([]);

  const [editorTab, setEditorTab] = useState<EditorTab>('html');
  const [showHistory, setShowHistory] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!initialEditingPage) return;
    setEditingPageId(initialEditingPage.id);
    setPageName(initialEditingPage.name);
    setPageSlug(initialEditingPage.slug);
    setPageCategory(initialEditingPage.pageCategory || 'General / Brand');
    setHtmlCode(initialEditingPage.importedCode?.html || '');
    setCssCode(initialEditingPage.importedCode?.css || '');
    setJsCode(initialEditingPage.importedCode?.js || '');
  }, [initialEditingPage]);

  const loadExistingImportedPage = (idStr: string) => {
    if (!idStr) {
      setEditingPageId(undefined);
      setPageName('');
      setPageSlug('');
      setHtmlCode('');
      setCssCode('');
      setJsCode('');
      return;
    }
    const found = importedPages.find((l) => l.id === Number(idStr));
    if (!found) return;
    setEditingPageId(found.id);
    setPageName(found.name);
    setPageSlug(found.slug);
    setPageCategory(found.pageCategory || 'General / Brand');
    setHtmlCode(found.importedCode?.html || '');
    setCssCode(found.importedCode?.css || '');
    setJsCode(found.importedCode?.js || '');
  };

  // Compatibility, Asset & Security Audit
  const auditReport = useMemo(() => {
    const assetRefs: Array<{ ref: string; status: 'Ready' | 'Missing' | 'External' }> = [];
    const seen = new Set<string>();
    const imgRegex = /<img[^>]+src=["']([^"']+)["']/gi;
    let m: RegExpExecArray | null;
    while ((m = imgRegex.exec(htmlCode)) !== null) {
      const ref = m[1].trim();
      if (!ref || seen.has(ref)) continue;
      seen.add(ref);
      if (ref.startsWith('/media/') || ref.startsWith('data:image/')) {
        assetRefs.push({ ref, status: 'Ready' });
      } else if (ref.startsWith('https://') || ref.startsWith('http://')) {
        assetRefs.push({ ref, status: 'External' });
      } else {
        assetRefs.push({ ref, status: 'Missing' });
      }
    }

    const cssUrlRegex = /url\(["']?([^"')]+)["']?\)/gi;
    while ((m = cssUrlRegex.exec(cssCode)) !== null) {
      const ref = m[1].trim();
      if (!ref || seen.has(ref)) continue;
      seen.add(ref);
      if (ref.startsWith('/media/') || ref.startsWith('data:')) {
        assetRefs.push({ ref, status: 'Ready' });
      } else if (ref.startsWith('https://') || ref.startsWith('http://')) {
        assetRefs.push({ ref, status: 'External' });
      } else {
        assetRefs.push({ ref, status: 'Missing' });
      }
    }

    const externalDeps: string[] = [];
    const linkMatches = htmlCode.match(/https?:\/\/[^\s"'<>)]+/gi) || [];
    linkMatches.forEach((u) => {
      if (!externalDeps.includes(u)) externalDeps.push(u);
    });

    const jsWarnings: string[] = [];
    DANGEROUS_JS_PATTERNS.forEach((pat) => {
      if (pat.re.test(jsCode)) jsWarnings.push(pat.label);
      pat.re.lastIndex = 0;
    });

    const missingAssets = assetRefs.filter((a) => a.status === 'Missing');
    return { assetRefs, externalDeps, jsWarnings, missingAssets };
  }, [htmlCode, cssCode, jsCode]);

  const handleApplyCombinedPaste = (raw: string) => {
    setCombinedRaw(raw);
    const split = splitCombinedHtml(raw);
    setHtmlCode(split.html);
    setCssCode(split.css);
    setJsCode(split.js);
    setSourceType('paste');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    setFileName(file.name);

    if (ext === 'html' || ext === 'htm') {
      const text = await file.text();
      const split = splitCombinedHtml(text);
      setCombinedRaw(text);
      setHtmlCode(split.html);
      setCssCode(split.css);
      setJsCode(split.js);
      setSourceType('html');
      if (!pageName) setPageName(file.name.replace(/\.(html|htm)$/i, ''));
      toastManager.show('success', isBn ? 'HTML লোড হয়েছে।' : `Loaded ${file.name}`);
      return;
    }

    if (ext === 'css') {
      setCssCode(await file.text());
      setEditorTab('css');
      toastManager.show('success', isBn ? 'CSS লোড হয়েছে।' : `Loaded ${file.name}`);
      return;
    }

    if (ext === 'js') {
      setJsCode(await file.text());
      setEditorTab('js');
      toastManager.show('success', isBn ? 'JS লোড হয়েছে।' : `Loaded ${file.name}`);
      return;
    }

    if (ext === 'zip') {
      try {
        const zip = await JSZip.loadAsync(await file.arrayBuffer());
        let entryHtml = '';
        const cssParts: string[] = [];
        const jsParts: string[] = [];
        const imgMap: Record<string, string> = {};
        const zipAssets: Array<{ id: string; name: string; type: string; url: string; size?: number }> = [];

        for (const p of Object.keys(zip.files)) {
          if (isUnsafeZipPath(p)) continue;
          const entry = zip.files[p];
          if (entry.dir) continue;
          const lower = p.toLowerCase();
          const bytes = await entry.async('uint8array');

          if (lower.endsWith('index.html') || (!entryHtml && (lower.endsWith('.html') || lower.endsWith('.htm')))) {
            entryHtml = new TextDecoder('utf-8').decode(bytes);
          } else if (lower.endsWith('.css')) {
            cssParts.push(new TextDecoder('utf-8').decode(bytes));
          } else if (lower.endsWith('.js')) {
            jsParts.push(new TextDecoder('utf-8').decode(bytes));
          } else if (/\.(png|jpe?g|webp|gif)$/i.test(lower)) {
            let bin = '';
            for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
            const mime = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : lower.endsWith('.gif') ? 'image/gif' : 'image/jpeg';
            const dataUrl = `data:${mime};base64,${btoa(bin)}`;
            imgMap[p] = dataUrl;
            imgMap[p.split('/').pop() || p] = dataUrl;
            zipAssets.push({ id: `zip-${zipAssets.length}`, name: p, type: 'image', url: dataUrl, size: bytes.byteLength });
          }
        }

        const split = splitCombinedHtml(entryHtml);
        let mappedHtml = split.html;
        Object.entries(imgMap).forEach(([ref, url]) => {
          mappedHtml = mappedHtml.split(ref).join(url).split(`./${ref}`).join(url);
        });

        setHtmlCode(mappedHtml);
        setCssCode([split.css, ...cssParts].filter(Boolean).join('\n\n'));
        setJsCode([split.js, ...jsParts].filter(Boolean).join('\n\n'));
        setUploadedZipAssets(zipAssets);
        setSourceType('zip');
        if (!pageName) setPageName(file.name.replace(/\.zip$/i, ''));
        toastManager.show('success', isBn ? 'ZIP প্যাকেজ ইম্পোর্ট হয়েছে।' : `Extracted ${file.name}`);
      } catch (err: any) {
        toastManager.show('error', err?.message || (isBn ? 'ZIP পড়া যায়নি।' : 'Failed to extract ZIP.'));
      }
      return;
    }

    toastManager.show('error', isBn ? 'শুধু .html, .css, .js বা .zip সমর্থিত।' : 'Only .html, .css, .js, or .zip files supported.');
  };

  const remapAssetRef = (oldRef: string, newUrl: string) => {
    if (!newUrl) return;
    setHtmlCode((prev) => prev.split(oldRef).join(newUrl));
    setCssCode((prev) => prev.split(oldRef).join(newUrl));
    toastManager.show('success', isBn ? 'অ্যাসেট লিংক আপডেট হয়েছে।' : `Replaced "${oldRef}" with Gallery image.`);
  };

  const handleSaveImport = async () => {
    if (!canImport) {
      toastManager.show('error', isBn ? 'অনুমতি নেই।' : 'Permission denied.');
      return;
    }
    if (!htmlCode.trim()) {
      toastManager.show('error', isBn ? 'HTML কোড দিন।' : 'HTML code is required.');
      return;
    }
    setSaving(true);
    try {
      const cleanTitle = pageName.trim() || 'Imported Landing Page';
      const cleanSlug = toSafeSlug(pageSlug || cleanTitle);
      const res = await landingV2Service.importLandingCode({
        name: cleanTitle,
        slug: cleanSlug,
        pageCategory,
        websiteSection,
        html: htmlCode,
        css: cssCode,
        js: jsCode,
        assets: uploadedZipAssets,
        sourceType,
        fileName,
        targetPageId: editingPageId,
      });

      if (res.ok && res.landing) {
        setEditingPageId(res.landing.id);
        await onRecordLandingImport?.(res.importRecord, res.landing);
        toastManager.show(
          'success',
          isBn ? 'কোড নিরাপদ ড্রাফট হিসেবে সংরক্ষিত হয়েছে।' : `Saved "${res.landing.name}" as Draft (imported_code).`
        );
      }
    } catch (err: any) {
      toastManager.show('error', err?.message || (isBn ? 'সংরক্ষণ ব্যর্থ হয়েছে।' : 'Failed to save imported code.'));
    } finally {
      setSaving(false);
    }
  };

  const sandboxedPreviewDoc = useMemo(
    () =>
      `<!doctype html><html><head><meta charset="utf-8" /><style>body{margin:0;padding:16px;font-family:system-ui,sans-serif;background:#fff;color:#111;}${cssCode}</style></head><body>${htmlCode}</body></html>`,
    [htmlCode, cssCode]
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[var(--admin-text)] flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#A085AB]/15 text-[#A085AB] flex items-center justify-center">
              <Code2 className="w-5 h-5" />
            </span>
            <span>{isBn ? 'কোড ইম্পোর্টার (HTML / CSS / JS)' : 'Code Importer (Same-to-Same Paste)'}</span>
          </h1>
          <p className="text-xs text-[var(--admin-text-muted)] mt-1">
            {isBn
              ? 'সরাসরি HTML, CSS ও JS পেস্ট করুন বা ZIP আপলোড করুন। বিল্ডার থেকে সম্পূর্ণ আলাদা ড্রাফট হিসেবে সংরক্ষিত হবে।'
              : 'Paste combined or split HTML, CSS & JS or upload a ZIP package. Isolated from Page Builder and always saved as Draft.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] flex items-center gap-1.5 cursor-pointer"
          >
            <History className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>{isBn ? `ইতিহাস (${importHistory.length})` : `History (${importHistory.length})`}</span>
          </button>
          <button
            type="button"
            disabled={saving || !canImport}
            onClick={handleSaveImport}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#A085AB] hover:bg-[#C192D6] disabled:opacity-40 text-white keep-white flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? (isBn ? 'সংরক্ষণ হচ্ছে...' : 'Saving...') : isBn ? 'ড্রাফট সংরক্ষণ' : 'Save as Draft'}</span>
          </button>
        </div>
      </div>

      {!canImport && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500 font-semibold flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{isBn ? 'কোড ইম্পোর্ট করার অনুমতি নেই।' : 'Permission `landing_pages.import` required.'}</span>
        </div>
      )}

      {/* Metadata & Upload Bar */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">
              {isBn ? 'বিদ্যমান পেজ লোড (ঐচ্ছিক)' : 'Load Imported Page'}
            </label>
            <select
              value={editingPageId || ''}
              onChange={(e) => loadExistingImportedPage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="">{isBn ? 'নতুন কোড ইম্পোর্ট' : '+ New Imported Page'}</option>
              {importedPages.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (/{p.slug})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'পেজের নাম *' : 'Page Name *'}</label>
            <input
              type="text"
              value={pageName}
              onChange={(e) => {
                setPageName(e.target.value);
                if (!editingPageId && !pageSlug) setPageSlug(toSafeSlug(e.target.value));
              }}
              placeholder={isBn ? 'ক্যাম্পেইন পেজের নাম' : 'Imported Landing Name'}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'URL স্লাগ' : 'URL Slug'}</label>
            <input
              type="text"
              value={pageSlug}
              onChange={(e) => setPageSlug(e.target.value)}
              placeholder="imported-page"
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono"
            />
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'ক্যাটাগরি' : 'Category'}</label>
            <select
              value={pageCategory}
              onChange={(e) => setPageCategory(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              {LANDING_PAGE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[var(--admin-text)] mb-1">{isBn ? 'সেকশন' : 'Website Section'}</label>
            <select
              value={websiteSection}
              onChange={(e) => setWebsiteSection(e.target.value as any)}
              className="w-full px-3 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)]"
            >
              <option value="dress">Dress</option>
              <option value="skincare">Skincare</option>
              <option value="beauty_parlour">Beauty Parlour</option>
              <option value="general">General</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--admin-border)]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPasteMode('split')}
              className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                pasteMode === 'split'
                  ? 'bg-[#A085AB] text-white keep-white border-[#A085AB]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
              }`}
            >
              {isBn ? 'আলাদা এডিটর মোড' : '5-Tab Code Workspace'}
            </button>
            <button
              type="button"
              onClick={() => setPasteMode('combined')}
              className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                pasteMode === 'combined'
                  ? 'bg-[#A085AB] text-white keep-white border-[#A085AB]'
                  : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border-[var(--admin-border)]'
              }`}
            >
              {isBn ? 'কম্বাইন্ড HTML পেস্ট' : 'Combined HTML Paste'}
            </button>
          </div>

          <label className="px-3.5 py-1.5 rounded-xl bg-[var(--admin-surface-alt)] hover:border-[#A085AB] border border-[var(--admin-border)] font-semibold text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#A085AB]" />
            <span>{isBn ? 'ফাইল / ZIP আপলোড (.html, .css, .js, .zip)' : 'Upload .html, .css, .js, or .zip'}</span>
            <input type="file" accept=".html,.htm,.css,.js,.zip" onChange={handleFileUpload} className="hidden" />
          </label>
        </div>

        {pasteMode === 'combined' && (
          <div className="space-y-2">
            <label className="block font-semibold text-[var(--admin-text)]">
              {isBn ? 'সম্পূর্ণ HTML (<style> ও <script> সহ) পেস্ট করুন — স্বয়ংক্রিয়ভাবে আলাদা হয়ে যাবে:' : 'Paste Complete HTML (auto-splits <style>, <body>, and <script> into editors):'}
            </label>
            <textarea
              rows={7}
              value={combinedRaw}
              onChange={(e) => handleApplyCombinedPaste(e.target.value)}
              placeholder="<!doctype html><html><head><style>...</style></head><body>...</body><script>...</script></html>"
              className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
            />
          </div>
        )}
      </div>

      {/* 5-Tab Code Workspace */}
      <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
        <div className="p-2 border-b border-[var(--admin-border)] bg-[var(--admin-surface-alt)] flex flex-wrap gap-1.5">
          {([
            { id: 'html', label: isBn ? 'HTML এডিটর' : 'HTML Editor', icon: Code2 },
            { id: 'css', label: isBn ? 'CSS এডিটর' : 'CSS Editor', icon: Layers },
            { id: 'js', label: isBn ? 'JavaScript এডিটর' : 'JavaScript Editor', icon: FileArchive },
            {
              id: 'assets',
              label: `${isBn ? 'অ্যাসেট ও রিপোর্ট' : 'Assets Manager'} (${auditReport.assetRefs.length})`,
              icon: FolderOpen,
            },
            { id: 'preview', label: isBn ? 'লাইভ প্রিভিউ' : 'Live Preview', icon: Eye },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setEditorTab(t.id)}
              className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                editorTab === t.id
                  ? 'bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white'
                  : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] bg-[var(--admin-surface)] border border-[var(--admin-border)]'
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div className="p-4">
          {editorTab === 'html' && (
            <textarea
              rows={16}
              value={htmlCode}
              onChange={(e) => setHtmlCode(e.target.value)}
              placeholder="<section><h1>ALVINA Exclusive</h1></section>"
              className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
            />
          )}

          {editorTab === 'css' && (
            <textarea
              rows={16}
              value={cssCode}
              onChange={(e) => setCssCode(e.target.value)}
              placeholder="body { font-family: sans-serif; }"
              className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
            />
          )}

          {editorTab === 'js' && (
            <div className="space-y-3">
              {auditReport.jsWarnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-300 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    <span>{isBn ? 'নিরাপত্তা সতর্কতা' : 'Security Sanitization Notice'}</span>
                  </div>
                  {auditReport.jsWarnings.map((w, i) => (
                    <div key={i}>• {w}</div>
                  ))}
                </div>
              )}
              <textarea
                rows={15}
                value={jsCode}
                onChange={(e) => setJsCode(e.target.value)}
                placeholder="// Optional safe storefront interaction script"
                className="w-full p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
              />
            </div>
          )}

          {editorTab === 'assets' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div className="font-bold text-[var(--admin-text)]">
                  {isBn ? 'শনাক্তকৃত ছবি ও অ্যাসেট (গ্যালারি দিয়ে রিপ্লেস করুন)' : 'Detected Assets (Replace Missing Paths from Gallery)'}
                </div>
                {auditReport.assetRefs.length === 0 ? (
                  <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text-muted)]">
                    {isBn ? 'কোনো ছবি/অ্যাসেট পাওয়া যায়নি।' : 'No image or CSS url() assets detected.'}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {auditReport.assetRefs.map((ast, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] truncate text-[var(--admin-text)]">{ast.ref}</span>
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              ast.status === 'Ready'
                                ? 'bg-emerald-500/15 text-emerald-600'
                                : ast.status === 'External'
                                ? 'bg-sky-500/15 text-sky-600'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            {ast.status}
                          </span>
                        </div>
                        <GalleryImageField
                          value=""
                          onChange={(url) => remapAssetRef(ast.ref, url)}
                          folder="Landing Pages"
                          showUrlInput={false}
                          lang={lang}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#A085AB]" />
                  <span>{isBn ? 'বাহ্যিক নির্ভরতা ও সামঞ্জস্য রিপোর্ট' : 'External Dependencies & Compatibility Report'}</span>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-2">
                  <div>
                    <span className="font-bold">{isBn ? 'অনুপস্থিত অ্যাসেট:' : 'Missing Assets:'}</span>{' '}
                    <span className="font-mono">{auditReport.missingAssets.length}</span>
                  </div>
                  <div>
                    <span className="font-bold">{isBn ? 'বাহ্যিক URL / CDN:' : 'External URLs / CDNs:'}</span>{' '}
                    <span className="font-mono">{auditReport.externalDeps.length}</span>
                  </div>
                  <div>
                    <span className="font-bold">{isBn ? 'সিকিউরিটি ফ্ল্যাগ:' : 'Blocked JS Patterns:'}</span>{' '}
                    <span className="font-mono">{auditReport.jsWarnings.length}</span>
                  </div>
                  {auditReport.externalDeps.length > 0 && (
                    <div className="pt-2 border-t border-[var(--admin-border)] space-y-1 max-h-40 overflow-y-auto">
                      {auditReport.externalDeps.map((u, i) => (
                        <div key={i} className="font-mono text-[10px] truncate text-[var(--admin-text-muted)]">
                          • {u}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {editorTab === 'preview' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] text-[var(--admin-text-muted)]">
                <span>
                  {isBn
                    ? 'অ্যাডমিন প্যানেলে সম্পূর্ণ নিরাপদ স্যান্ডবক্স প্রিভিউ (স্ক্রিপ্ট নিষ্ক্রিয়)'
                    : 'Isolated Admin Preview (all scripts disabled inside Admin)'}
                </span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 font-mono font-bold">
                  sandbox=""
                </span>
              </div>
              <iframe
                title="Admin Code Preview"
                sandbox=""
                srcDoc={sandboxedPreviewDoc}
                className="w-full h-[460px] rounded-xl border border-[var(--admin-border)] bg-white"
              />
            </div>
          )}
        </div>
      </div>

      {/* Optional History Panel */}
      {showHistory && (
        <div className="rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] overflow-hidden text-xs">
          <div className="px-4 py-3 border-b border-[var(--admin-border)] font-bold text-[var(--admin-text)]">
            {isBn ? 'ইম্পোর্ট ইতিহাস' : 'Import History'}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border-b border-[var(--admin-border)]">
                <tr>
                  <th className="p-3">{isBn ? 'ফাইল' : 'File'}</th>
                  <th className="p-3">{isBn ? 'ধরন' : 'Type'}</th>
                  <th className="p-3">{isBn ? 'ইম্পোর্টকারী' : 'By'}</th>
                  <th className="p-3">{isBn ? 'তারিখ' : 'Date'}</th>
                  <th className="p-3">{isBn ? 'স্ট্যাটাস' : 'Status'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--admin-border)]">
                {importHistory.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-[var(--admin-text-muted)]">
                      {isBn ? 'এখনো কোনো ইম্পোর্ট রেকর্ড নেই।' : 'No records yet.'}
                    </td>
                  </tr>
                ) : (
                  importHistory.map((item: any) => (
                    <tr key={item.id}>
                      <td className="p-3 font-semibold">{item.fileName}</td>
                      <td className="p-3 font-mono">{item.fileType || item.importType}</td>
                      <td className="p-3">{item.importedBy}</td>
                      <td className="p-3 font-mono text-[var(--admin-text-muted)]">
                        {new Date(item.importDate).toLocaleString()}
                      </td>
                      <td className="p-3">{item.sanitizationStatus || item.status}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
