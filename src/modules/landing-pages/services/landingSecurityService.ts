/**
 * ALVINA ERP - LANDING PAGE SECURITY & IMPORT VALIDATION SERVICE
 * Validates HTML, ZIP, JSON, and Template imports:
 * - MIME type, extension & byte size limits
 * - ZIP path traversal & zip-bomb cap protection (using jszip)
 * - Script, event-handler, iframe, unsafe CSS, and javascript: URI stripping
 * - Asset & internal/external link inspection + duplicate slug/content detection
 * - Converts imported content into safe ALVINA BuilderBlock[] structures
 */

import JSZip from 'jszip';
import { LandingPage } from '../../../types';
import { sanitizeCss, sanitizeHtml, sanitizeUrl } from '../../../services/security/securityService';
import type { BuilderBlock } from '../../../views/LandingPageBuilderView';

export interface ImportAssetItem {
  id: string;
  originalRef: string;
  mappedUrl: string;
  assetType: 'image' | 'stylesheet' | 'script' | 'other';
  status: 'Ready' | 'Mapped' | 'Blocked' | 'Missing';
  note?: string;
}

export interface ImportLinkCheckItem {
  url: string;
  kind: 'internal' | 'external' | 'anchor';
  status: 'Valid' | 'Warning' | 'Blocked';
  note: string;
}

export interface LandingImportInspectionResult {
  valid: boolean;
  importType: 'HTML' | 'ZIP' | 'JSON';
  fileName: string;
  title: string;
  suggestedSlug: string;
  blocks: BuilderBlock[];
  sanitizedHtmlPreview: string;
  extractedCss: string;
  assets: ImportAssetItem[];
  links: ImportLinkCheckItem[];
  duplicateSlugMatch?: LandingPage | null;
  duplicateTitleMatch?: LandingPage | null;
  warnings: string[];
  errors: string[];
  securitySummary: {
    scriptsRemoved: number;
    inlineEventsRemoved: number;
    unsafeProtocolsRemoved: number;
    unsafeZipEntriesBlocked: number;
    cssRulesSanitized: number;
  };
}

const MAX_IMPORT_BYTES = 10 * 1024 * 1024; // 10MB
const MAX_ZIP_ENTRIES = 80;
const MAX_ZIP_UNCOMPRESSED_BYTES = 20 * 1024 * 1024; // 20MB

const KNOWN_INTERNAL_PREFIXES = ['/', '/shop', '/cart', '/checkout', '/about', '/contact', '/faq', '/landing/', '/product/', '/category/'];

export function toSafeSlug(input: string): string {
  return (
    String(input || '')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || `imported-page-${Math.floor(100 + Math.random() * 899)}`
  );
}

export function isUnsafeZipPath(entryPath: string): boolean {
  if (!entryPath) return true;
  if (entryPath.includes('\0')) return true;
  if (entryPath.startsWith('/') || entryPath.startsWith('\\')) return true;
  if (entryPath.includes('\\')) return true;
  const parts = entryPath.split('/');
  if (parts.some((p) => p === '..')) return true;
  if (/^[a-zA-Z]:/.test(entryPath)) return true;
  return false;
}

function scanAndSanitizeHtmlSnippet(rawHtml: string) {
  let scriptsRemoved = 0;
  let inlineEventsRemoved = 0;
  let unsafeProtocolsRemoved = 0;

  const scriptMatches = rawHtml.match(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi);
  if (scriptMatches) scriptsRemoved += scriptMatches.length;

  const embedMatches = rawHtml.match(/<\s*(iframe|object|embed|applet|base|meta)[^>]*>/gi);
  if (embedMatches) scriptsRemoved += embedMatches.length;

  const eventMatches = rawHtml.match(/\son[a-z]+\s*=/gi);
  if (eventMatches) inlineEventsRemoved += eventMatches.length;

  const protoMatches = rawHtml.match(/(?:javascript|vbscript|data:text\/html)\s*:/gi);
  if (protoMatches) unsafeProtocolsRemoved += protoMatches.length;

  const clean = sanitizeHtml(rawHtml, false);
  return {
    clean,
    scriptsRemoved,
    inlineEventsRemoved,
    unsafeProtocolsRemoved,
  };
}

function extractCssFromHtml(rawHtml: string): { css: string; cssRulesSanitized: number } {
  const styleBlocks: string[] = [];
  const regex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(rawHtml)) !== null) {
    if (match[1]) styleBlocks.push(match[1]);
  }
  const combined = styleBlocks.join('\n');
  const unsafeHits = (combined.match(/expression\s*\(|@import|behavior\s*:|-moz-binding|javascript:/gi) || []).length;
  return {
    css: sanitizeCss(combined),
    cssRulesSanitized: unsafeHits,
  };
}

function convertHtmlToBuilderBlocks(
  cleanHtml: string,
  title: string,
  imageMap: Record<string, string>
): { blocks: BuilderBlock[]; links: ImportLinkCheckItem[]; assets: ImportAssetItem[] } {
  const assets: ImportAssetItem[] = [];
  const links: ImportLinkCheckItem[] = [];
  const seenAssets = new Set<string>();
  const seenLinks = new Set<string>();

  let titleExtracted = title;
  const h1Match = cleanHtml.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  if (h1Match?.[1]) {
    const plainH1 = h1Match[1].replace(/<[^>]+>/g, '').trim();
    if (plainH1) titleExtracted = plainH1;
  }

  // Replace relative ZIP image srcs with mapped base64/data URLs and audit external images
  let resolvedHtml = cleanHtml.replace(/<img([^>]*?)src\s*=\s*(['"])([^'"]+)\2([^>]*)>/gi, (full, pre, quote, src, post) => {
    const normalizedRef = src.replace(/^\.\//, '');
    const mapped = imageMap[normalizedRef] || imageMap[src] || imageMap[normalizedRef.split('/').pop() || ''];
    const finalUrl = mapped || sanitizeUrl(src);
    if (!seenAssets.has(src)) {
      seenAssets.add(src);
      const isValid = finalUrl.startsWith('data:image/') || finalUrl.startsWith('https://') || finalUrl.startsWith('http://') || finalUrl.startsWith('/');
      assets.push({
        id: `ast-${assets.length + 1}`,
        originalRef: src,
        mappedUrl: finalUrl,
        assetType: 'image',
        status: mapped ? 'Mapped' : isValid ? 'Ready' : 'Missing',
        note: mapped ? 'Loaded safely from ZIP archive' : isValid ? 'External/local URL verified' : 'Invalid or unresolvable asset path',
      });
    }
    return `<img${pre}src=${quote}${finalUrl}${quote}${post}>`;
  });

  // Audit anchor links
  const hrefRegex = /<a[^>]*?href\s*=\s*(['"])([^'"]+)\1/gi;
  let hrefMatch: RegExpExecArray | null;
  while ((hrefMatch = hrefRegex.exec(resolvedHtml)) !== null) {
    const rawHref = hrefMatch[2];
    if (seenLinks.has(rawHref)) continue;
    seenLinks.add(rawHref);
    const sanitized = sanitizeUrl(rawHref);
    if (sanitized === '#' && rawHref !== '#') {
      links.push({ url: rawHref, kind: 'external', status: 'Blocked', note: 'Unsafe URI scheme blocked' });
    } else if (sanitized.startsWith('#')) {
      links.push({ url: sanitized, kind: 'anchor', status: 'Valid', note: 'In-page anchor' });
    } else if (sanitized.startsWith('/')) {
      const okInternal = KNOWN_INTERNAL_PREFIXES.some((p) => sanitized === p || sanitized.startsWith(p));
      links.push({
        url: sanitized,
        kind: 'internal',
        status: okInternal ? 'Valid' : 'Warning',
        note: okInternal ? 'Valid ALVINA internal route' : 'Unrecognized internal route — verify before publishing',
      });
    } else {
      links.push({ url: sanitized, kind: 'external', status: 'Valid', note: 'External link' });
    }
  }

  // Strip wrapper html/head/body tags while preserving inner body markup
  const bodyMatch = resolvedHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch?.[1]) {
    resolvedHtml = bodyMatch[1].trim();
  } else {
    resolvedHtml = resolvedHtml
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?(?:html|head|title|meta)[^>]*>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .trim();
  }

  const firstImg = assets.find((a) => a.status === 'Mapped' || a.status === 'Ready')?.mappedUrl;
  const blocks: BuilderBlock[] = [
    {
      id: `blk-hero-${Date.now()}`,
      type: 'hero_banner',
      title: 'Imported Hero Header',
      content: {
        badge: 'IMPORTED DRAFT',
        headline: titleExtracted || 'ALVINA Campaign',
        subheadline: 'Imported and sanitized layout — review typography and bind live ALVINA products before publishing.',
        ctaText: 'Shop Collection',
        buttonLink: '#products',
        imageUrl: firstImg || '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
      },
      styles: {
        bgColor: '#FFFFFF',
        textColor: '#111827',
        paddingY: 32,
        textAlign: 'center',
      },
    },
    {
      id: `blk-html-${Date.now() + 1}`,
      type: 'custom_html',
      title: 'Sanitized Imported Layout',
      content: {
        title: titleExtracted,
        html: resolvedHtml,
      },
      styles: {
        bgColor: '#FFFFFF',
        textColor: '#1F2937',
        paddingY: 24,
        textAlign: 'left',
      },
    },
  ];

  return { blocks, links, assets };
}

export async function inspectLandingImportFile(
  file: File,
  existingLandings: LandingPage[]
): Promise<LandingImportInspectionResult> {
  const warnings: string[] = [];
  const errors: string[] = [];

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!['html', 'htm', 'zip', 'json'].includes(ext)) {
    errors.push(`Unsupported file extension ".${ext}". Only .html, .htm, .zip, and .json files are permitted.`);
    return {
      valid: false,
      importType: 'HTML',
      fileName: file.name,
      title: '',
      suggestedSlug: '',
      blocks: [],
      sanitizedHtmlPreview: '',
      extractedCss: '',
      assets: [],
      links: [],
      warnings,
      errors,
      securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
    };
  }

  if (file.size > MAX_IMPORT_BYTES) {
    errors.push(`File exceeds 10 MB security size limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`);
    return {
      valid: false,
      importType: ext === 'zip' ? 'ZIP' : ext === 'json' ? 'JSON' : 'HTML',
      fileName: file.name,
      title: '',
      suggestedSlug: '',
      blocks: [],
      sanitizedHtmlPreview: '',
      extractedCss: '',
      assets: [],
      links: [],
      warnings,
      errors,
      securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
    };
  }

  if (ext === 'json') {
    const text = await file.text();
    return inspectRawLandingPayload(text, file.name, 'JSON', existingLandings);
  }

  if (ext === 'html' || ext === 'htm') {
    const text = await file.text();
    return inspectRawLandingPayload(text, file.name, 'HTML', existingLandings);
  }

  // Secure ZIP handling
  try {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);
    const entries = Object.keys(zip.files);

    if (entries.length > MAX_ZIP_ENTRIES) {
      errors.push(`ZIP archive contains ${entries.length} files (limit: ${MAX_ZIP_ENTRIES}).`);
      return {
        valid: false,
        importType: 'ZIP',
        fileName: file.name,
        title: '',
        suggestedSlug: '',
        blocks: [],
        sanitizedHtmlPreview: '',
        extractedCss: '',
        assets: [],
        links: [],
        warnings,
        errors,
        securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
      };
    }

    let unsafeZipEntriesBlocked = 0;
    let totalBytes = 0;
    let htmlEntryText = '';
    let htmlEntryName = '';
    const cssParts: string[] = [];
    const imageMap: Record<string, string> = {};
    const zipAssets: ImportAssetItem[] = [];

    for (const path of entries) {
      const entry = zip.files[path];
      if (isUnsafeZipPath(path)) {
        unsafeZipEntriesBlocked += 1;
        warnings.push(`Blocked unsafe ZIP entry path (path traversal detected): ${path}`);
        continue;
      }
      if (entry.dir) continue;

      const lower = path.toLowerCase();
      if (lower.endsWith('.js') || lower.endsWith('.php') || lower.endsWith('.exe') || lower.endsWith('.sh')) {
        zipAssets.push({
          id: `zip-ast-${zipAssets.length + 1}`,
          originalRef: path,
          mappedUrl: '',
          assetType: 'script',
          status: 'Blocked',
          note: 'Executable/script files are stripped during ZIP import for ERP security.',
        });
        warnings.push(`Blocked executable/script file inside ZIP: ${path}`);
        continue;
      }

      const contentBytes = await entry.async('uint8array');
      totalBytes += contentBytes.byteLength;
      if (totalBytes > MAX_ZIP_UNCOMPRESSED_BYTES) {
        errors.push('ZIP uncompressed size exceeds 20 MB safety threshold.');
        return {
          valid: false,
          importType: 'ZIP',
          fileName: file.name,
          title: '',
          suggestedSlug: '',
          blocks: [],
          sanitizedHtmlPreview: '',
          extractedCss: '',
          assets: zipAssets,
          links: [],
          warnings,
          errors,
          securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked, cssRulesSanitized: 0 },
        };
      }

      if (lower.endsWith('index.html') || (!htmlEntryText && (lower.endsWith('.html') || lower.endsWith('.htm')))) {
        htmlEntryName = path;
        htmlEntryText = new TextDecoder('utf-8').decode(contentBytes);
      } else if (lower.endsWith('.css')) {
        cssParts.push(new TextDecoder('utf-8').decode(contentBytes));
        zipAssets.push({
          id: `zip-ast-${zipAssets.length + 1}`,
          originalRef: path,
          mappedUrl: 'inline-sanitized-css',
          assetType: 'stylesheet',
          status: 'Ready',
          note: 'CSS sanitized and isolated',
        });
      } else if (/\.(png|jpe?g|webp|gif|svg)$/i.test(lower)) {
        if (lower.endsWith('.svg')) {
          // Strip <script> inside SVG before embedding
          const rawSvg = sanitizeHtml(new TextDecoder('utf-8').decode(contentBytes), false);
          const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rawSvg)}`;
          imageMap[path] = dataUrl;
          imageMap[path.split('/').pop() || path] = dataUrl;
        } else {
          const mime = lower.endsWith('.png') ? 'image/png' : lower.endsWith('.webp') ? 'image/webp' : lower.endsWith('.gif') ? 'image/gif' : 'image/jpeg';
          let bin = '';
          for (let i = 0; i < contentBytes.length; i++) bin += String.fromCharCode(contentBytes[i]);
          const dataUrl = `data:${mime};base64,${btoa(bin)}`;
          imageMap[path] = dataUrl;
          imageMap[path.split('/').pop() || path] = dataUrl;
        }
      }
    }

    if (!htmlEntryText) {
      errors.push('No .html or index.html entrypoint found inside the ZIP archive.');
      return {
        valid: false,
        importType: 'ZIP',
        fileName: file.name,
        title: '',
        suggestedSlug: '',
        blocks: [],
        sanitizedHtmlPreview: '',
        extractedCss: '',
        assets: zipAssets,
        links: [],
        warnings,
        errors,
        securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked, cssRulesSanitized: 0 },
      };
    }

    const res = inspectRawLandingPayload(htmlEntryText, htmlEntryName || file.name, 'ZIP', existingLandings, imageMap, cssParts.join('\n'));
    res.assets = [...zipAssets, ...res.assets];
    res.warnings = [...warnings, ...res.warnings];
    res.securitySummary.unsafeZipEntriesBlocked += unsafeZipEntriesBlocked;
    return res;
  } catch (err: any) {
    errors.push(`Corrupted or unreadable ZIP file: ${err?.message || 'Invalid archive'}`);
    return {
      valid: false,
      importType: 'ZIP',
      fileName: file.name,
      title: '',
      suggestedSlug: '',
      blocks: [],
      sanitizedHtmlPreview: '',
      extractedCss: '',
      assets: [],
      links: [],
      warnings,
      errors,
      securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
    };
  }
}

export function inspectRawLandingPayload(
  rawText: string,
  fileName: string,
  importType: 'HTML' | 'ZIP' | 'JSON',
  existingLandings: LandingPage[],
  imageMap: Record<string, string> = {},
  externalCss = ''
): LandingImportInspectionResult {
  const warnings: string[] = [];
  const errors: string[] = [];
  const baseName = fileName.replace(/\.(json|html|htm|zip)$/i, '').trim() || 'Imported Landing Page';

  if (!rawText || !rawText.trim()) {
    errors.push('Import content is empty.');
    return {
      valid: false,
      importType,
      fileName,
      title: baseName,
      suggestedSlug: toSafeSlug(baseName),
      blocks: [],
      sanitizedHtmlPreview: '',
      extractedCss: '',
      assets: [],
      links: [],
      warnings,
      errors,
      securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
    };
  }

  const trimmed = rawText.trim();
  if (importType === 'JSON' || trimmed.startsWith('{') || trimmed.startsWith('[')) {
    try {
      const parsed = JSON.parse(trimmed);
      const rawBlocks = Array.isArray(parsed) ? parsed : Array.isArray(parsed.blocks) ? parsed.blocks : null;
      if (!rawBlocks || rawBlocks.length === 0) {
        errors.push('JSON must be a non-empty blocks array or an object containing blocks[].');
        return {
          valid: false,
          importType: 'JSON',
          fileName,
          title: baseName,
          suggestedSlug: toSafeSlug(baseName),
          blocks: [],
          sanitizedHtmlPreview: '',
          extractedCss: '',
          assets: [],
          links: [],
          warnings,
          errors,
          securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
        };
      }

      let scriptsRemoved = 0;
      let inlineEventsRemoved = 0;
      let unsafeProtocolsRemoved = 0;
      const assets: ImportAssetItem[] = [];
      const links: ImportLinkCheckItem[] = [];

      const safeBlocks: BuilderBlock[] = rawBlocks
        .filter((b: any) => b && typeof b === 'object')
        .map((b: any, idx: number) => {
          const content: Record<string, any> = { ...(b.content || b.data || {}) };
          Object.keys(content).forEach((k) => {
            if (typeof content[k] === 'string') {
              if (k.toLowerCase().includes('url') || k.toLowerCase().includes('link')) {
                const orig = content[k];
                const safeU = sanitizeUrl(orig);
                if (safeU !== orig) unsafeProtocolsRemoved += 1;
                content[k] = safeU;
                if (k.toLowerCase().includes('image')) {
                  assets.push({ id: `json-ast-${idx}`, originalRef: orig, mappedUrl: safeU, assetType: 'image', status: safeU ? 'Ready' : 'Missing' });
                } else {
                  links.push({ url: safeU, kind: safeU.startsWith('/') ? 'internal' : safeU.startsWith('#') ? 'anchor' : 'external', status: safeU === '#' && orig !== '#' ? 'Blocked' : 'Valid', note: 'JSON CTA link' });
                }
              } else {
                const scan = scanAndSanitizeHtmlSnippet(content[k]);
                scriptsRemoved += scan.scriptsRemoved;
                inlineEventsRemoved += scan.inlineEventsRemoved;
                unsafeProtocolsRemoved += scan.unsafeProtocolsRemoved;
                content[k] = scan.clean;
              }
            }
          });
          return {
            id: String(b.id || `blk-imp-${Date.now()}-${idx}`),
            type: b.type === 'custom-code' ? 'custom_html' : (b.type || 'hero_banner'),
            title: sanitizeHtml(String(b.title || `Section ${idx + 1}`), false),
            content,
            styles: {
              bgColor: b.styles?.bgColor || '#FFFFFF',
              textColor: b.styles?.textColor || '#111827',
              paddingY: Number(b.styles?.paddingY ?? 28),
              textAlign: b.styles?.textAlign || 'left',
              containerWidth: b.styles?.containerWidth || 'contained',
              hideOnMobile: Boolean(b.styles?.hideOnMobile),
            },
          };
        });

      const title = (!Array.isArray(parsed) && parsed.name ? String(parsed.name) : baseName).trim();
      const rawSlug = (!Array.isArray(parsed) && parsed.slug ? String(parsed.slug) : toSafeSlug(title)).toLowerCase();
      const duplicateSlugMatch = existingLandings.find((l) => l.slug.toLowerCase() === rawSlug) || null;
      const duplicateTitleMatch = existingLandings.find((l) => l.name.toLowerCase() === title.toLowerCase()) || null;
      if (duplicateSlugMatch) warnings.push(`URL slug "/${rawSlug}" already exists on "${duplicateSlugMatch.name}". A unique suffix will be added on save unless remapped.`);
      if (scriptsRemoved > 0) warnings.push(`Stripped ${scriptsRemoved} script/embed tag(s) during JSON sanitization.`);

      return {
        valid: true,
        importType: 'JSON',
        fileName,
        title,
        suggestedSlug: duplicateSlugMatch ? `${rawSlug}-${Math.floor(10 + Math.random() * 89)}` : rawSlug,
        blocks: safeBlocks,
        sanitizedHtmlPreview: safeBlocks.map((b) => `<div style="padding:12px;border-bottom:1px solid #eee"><strong>${b.title}</strong> (${b.type})</div>`).join(''),
        extractedCss: '',
        assets,
        links,
        duplicateSlugMatch,
        duplicateTitleMatch,
        warnings,
        errors,
        securitySummary: { scriptsRemoved, inlineEventsRemoved, unsafeProtocolsRemoved, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
      };
    } catch (err: any) {
      errors.push(`Invalid JSON file structure: ${err?.message || 'Parse error'}`);
      return {
        valid: false,
        importType: 'JSON',
        fileName,
        title: baseName,
        suggestedSlug: toSafeSlug(baseName),
        blocks: [],
        sanitizedHtmlPreview: '',
        extractedCss: '',
        assets: [],
        links: [],
        warnings,
        errors,
        securitySummary: { scriptsRemoved: 0, inlineEventsRemoved: 0, unsafeProtocolsRemoved: 0, unsafeZipEntriesBlocked: 0, cssRulesSanitized: 0 },
      };
    }
  }

  // HTML / ZIP entrypoint processing
  const titleMatch = rawText.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const resolvedTitle = titleMatch?.[1]?.replace(/<[^>]+>/g, '').trim() || baseName;
  const scan = scanAndSanitizeHtmlSnippet(rawText);
  const inlineCssRes = extractCssFromHtml(rawText);
  const extraCssSanitized = sanitizeCss(externalCss);
  const { blocks, links, assets } = convertHtmlToBuilderBlocks(scan.clean, resolvedTitle, imageMap);

  const rawSlug = toSafeSlug(resolvedTitle);
  const duplicateSlugMatch = existingLandings.find((l) => l.slug.toLowerCase() === rawSlug) || null;
  const duplicateTitleMatch = existingLandings.find((l) => l.name.toLowerCase() === resolvedTitle.toLowerCase()) || null;

  if (scan.scriptsRemoved > 0) warnings.push(`Security sanitizer removed ${scan.scriptsRemoved} <script>/<iframe>/<embed> tag(s).`);
  if (scan.inlineEventsRemoved > 0) warnings.push(`Stripped ${scan.inlineEventsRemoved} inline JS event handler(s) (onclick/onload/onerror).`);
  if (scan.unsafeProtocolsRemoved > 0) warnings.push(`Neutralized ${scan.unsafeProtocolsRemoved} unsafe javascript:/vbscript: URI(s).`);
  if (inlineCssRes.cssRulesSanitized > 0) warnings.push(`Cleaned ${inlineCssRes.cssRulesSanitized} unsafe CSS directive(s) (@import/expression).`);
  if (duplicateSlugMatch) warnings.push(`Duplicate URL "/${rawSlug}" detected (matches "${duplicateSlugMatch.name}"). Remap slug before saving.`);
  if (links.some((l) => l.status === 'Warning' || l.status === 'Blocked')) warnings.push('One or more imported links require review before publishing.');

  return {
    valid: true,
    importType,
    fileName,
    title: resolvedTitle,
    suggestedSlug: duplicateSlugMatch ? `${rawSlug}-${Math.floor(10 + Math.random() * 89)}` : rawSlug,
    blocks,
    sanitizedHtmlPreview: String(blocks[blocks.length - 1]?.content?.html || ''),
    extractedCss: [inlineCssRes.css, extraCssSanitized].filter(Boolean).join('\n'),
    assets,
    links,
    duplicateSlugMatch,
    duplicateTitleMatch,
    warnings,
    errors,
    securitySummary: {
      scriptsRemoved: scan.scriptsRemoved,
      inlineEventsRemoved: scan.inlineEventsRemoved,
      unsafeProtocolsRemoved: scan.unsafeProtocolsRemoved,
      unsafeZipEntriesBlocked: 0,
      cssRulesSanitized: inlineCssRes.cssRulesSanitized,
    },
  };
}
