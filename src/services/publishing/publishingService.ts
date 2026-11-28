/**
 * ALVINA CMS - PUBLISHING, DRAFTS & VERSION CONTROL SERVICE
 * Enforces workflow states (Draft, In Review, Scheduled, Published, Unpublished, Archived),
 * pre-publish 7-point validation, autosave isolation, and structured version snapshots.
 */

import { ContentPublishStatus, LandingPage, Product } from '../../types';
import { sanitizeCss, sanitizeHtml, sanitizeUrl } from '../security/securityService';

export interface PublishCheckItem {
  id: 'slug' | 'content' | 'images' | 'mobile' | 'links' | 'seo' | 'products';
  labelEn: string;
  labelBn: string;
  passed: boolean;
  severity: 'error' | 'warning';
  detail: string;
}

export interface PublishValidationReport {
  canPublish: boolean;
  checks: PublishCheckItem[];
  score: number;
}

export interface StructuredProjectVersion {
  id: string;
  entityType: 'landing' | 'website_page' | 'homepage';
  entityId: string;
  entityName: string;
  slug: string;
  versionNumber: number;
  versionLabel: string;
  status: ContentPublishStatus;
  editorName: string;
  editorRole: string;
  summary: string;
  createdAt: string;
  snapshot: Record<string, any>;
}

const VERSION_STORAGE_KEY = 'alvina_structured_versions_v1';
const AUTOSAVE_STORAGE_KEY = 'alvina_editor_autosaves_v1';

export const WORKFLOW_STATUSES: ContentPublishStatus[] = [
  'Draft',
  'In Review',
  'Scheduled',
  'Published',
  'Unpublished',
  'Archived',
];

export function normalizeWorkflowStatus(status?: string): ContentPublishStatus {
  if (status === 'Active') return 'Published';
  if (status === 'Inactive') return 'Unpublished';
  if (
    status === 'Draft' ||
    status === 'In Review' ||
    status === 'Scheduled' ||
    status === 'Published' ||
    status === 'Unpublished' ||
    status === 'Archived'
  ) {
    return status;
  }
  return 'Draft';
}

export function sanitizeBuilderBlock(block: any, allowTrustedCode = false): any {
  if (!block || typeof block !== 'object') return block;
  const content = { ...(block.content || {}) };
  for (const key of Object.keys(content)) {
    const val = content[key];
    if (typeof val === 'string') {
      if (key.toLowerCase().includes('url') || key.toLowerCase().includes('link') || key.toLowerCase().includes('href')) {
        content[key] = sanitizeUrl(val);
      } else if (key.toLowerCase().includes('css')) {
        content[key] = sanitizeCss(val);
      } else {
        content[key] = sanitizeHtml(val, allowTrustedCode);
      }
    }
  }
  return {
    ...block,
    title: typeof block.title === 'string' ? sanitizeHtml(block.title, false) : block.title,
    content,
  };
}

export function validateBeforePublish(params: {
  entityType: 'landing' | 'website_page';
  title: string;
  slug: string;
  seoTitle?: string;
  seoDescription?: string;
  blocks?: any[];
  bodyText?: string;
  existingSlugs?: string[];
  products: Product[];
  validInternalRoutes?: string[];
}): PublishValidationReport {
  const {
    title,
    slug,
    seoTitle,
    seoDescription,
    blocks = [],
    bodyText = '',
    existingSlugs = [],
    products,
    validInternalRoutes = ['/', '/shop', '/cart', '/checkout', '/about', '/contact', '/faq'],
  } = params;

  const cleanSlug = (slug || '').trim().toLowerCase();
  const slugValidFormat = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(cleanSlug) && cleanSlug.length >= 2;
  const slugDuplicate = existingSlugs.some((s) => s.toLowerCase() === cleanSlug);
  const slugPassed = slugValidFormat && !slugDuplicate;

  const hasContent =
    Boolean(title?.trim()) &&
    (blocks.length > 0 || bodyText.trim().length >= 15);

  // Check images inside blocks
  const imageUrls: string[] = [];
  blocks.forEach((b) => {
    if (b?.content?.imageUrl) imageUrls.push(String(b.content.imageUrl));
    if (b?.content?.rightImage) imageUrls.push(String(b.content.rightImage));
    if (Array.isArray(b?.content?.images)) {
      b.content.images.forEach((img: string) => imageUrls.push(String(img)));
    }
  });
  const brokenImages = imageUrls.filter(
    (u) => !u.trim() || (!u.startsWith('/') && !u.startsWith('data:image/') && !u.startsWith('https://') && !u.startsWith('http://'))
  );
  const imagesPassed = brokenImages.length === 0;

  // Check mobile layout
  const visibleOnMobileCount =
    blocks.length === 0
      ? bodyText.trim().length > 0
        ? 1
        : 0
      : blocks.filter((b) => !b?.styles?.hideOnMobile).length;
  const mobilePassed = visibleOnMobileCount > 0;

  // Check internal links
  const links: string[] = [];
  blocks.forEach((b) => {
    if (b?.content?.buttonLink) links.push(String(b.content.buttonLink));
    if (b?.content?.linkUrl) links.push(String(b.content.linkUrl));
  });
  const badLinks = links.filter((lnk) => {
    const l = lnk.trim();
    if (!l) return true;
    if (l.startsWith('#') || l.startsWith('http://') || l.startsWith('https://')) return false;
    if (l.startsWith('/')) {
      return !validInternalRoutes.some((r) => l === r || l.startsWith('/landing/') || l.startsWith('/product/') || l.startsWith('/category/'));
    }
    return false;
  });
  const linksPassed = badLinks.length === 0;

  // Check SEO settings
  const seoPassed = Boolean(seoTitle?.trim() && seoTitle.trim().length >= 5 && seoDescription?.trim() && seoDescription.trim().length >= 10);

  // Check Product references
  const productIdsInDb = new Set(products.map((p) => Number(p.id)));
  const referencedIds: number[] = [];
  blocks.forEach((b) => {
    if (b?.type === 'single_product_spotlight' && b?.content?.productId) {
      referencedIds.push(Number(b.content.productId));
    }
    if (Array.isArray(b?.content?.manualProductIds)) {
      b.content.manualProductIds.forEach((id: any) => referencedIds.push(Number(id)));
    }
  });
  const missingProductRefs = referencedIds.filter((id) => !productIdsInDb.has(id));
  const productsPassed = missingProductRefs.length === 0;

  const checks: PublishCheckItem[] = [
    {
      id: 'slug',
      labelEn: 'Valid & Unique Page Slug',
      labelBn: 'সঠিক ও ইউনিক পেজ স্লাগ (URL)',
      passed: slugPassed,
      severity: 'error',
      detail: slugDuplicate
        ? `Slug "/${cleanSlug}" is already in use.`
        : slugValidFormat
        ? `URL slug "/${cleanSlug}" is valid.`
        : 'Slug must use lowercase letters, numbers, and hyphens (min 2 chars).',
    },
    {
      id: 'content',
      labelEn: 'Required Title & Content Blocks',
      labelBn: 'প্রয়োজনীয় শিরোনাম ও কনটেন্ট',
      passed: hasContent,
      severity: 'error',
      detail: hasContent ? `${blocks.length || 1} active content section(s) ready.` : 'Page must have a title and non-empty content.',
    },
    {
      id: 'images',
      labelEn: 'Images & Media Integrity',
      labelBn: 'ইমেজ ও মিডিয়া যাচাই',
      passed: imagesPassed,
      severity: 'warning',
      detail: imagesPassed
        ? imageUrls.length > 0
          ? `${imageUrls.length} image(s) verified.`
          : 'No broken images detected.'
        : `${brokenImages.length} invalid or empty image URL(s) detected.`,
    },
    {
      id: 'mobile',
      labelEn: 'Mobile Responsive Layout',
      labelBn: 'মোবাইল লেআউট সাপোর্ট',
      passed: mobilePassed,
      severity: 'error',
      detail: mobilePassed
        ? `${visibleOnMobileCount} block(s) visible on Mobile viewport.`
        : 'All sections are hidden on Mobile. At least 1 visible block is required.',
    },
    {
      id: 'links',
      labelEn: 'Internal Links Verification',
      labelBn: 'ইন্টার্নাল লিংক ভেরিফিকেশন',
      passed: linksPassed,
      severity: 'warning',
      detail: linksPassed
        ? `${links.length} CTA/anchor link(s) verified.`
        : `Unresolved internal link(s): ${badLinks.join(', ')}`,
    },
    {
      id: 'seo',
      labelEn: 'SEO Title & Meta Description',
      labelBn: 'এসইও টাইটেল ও মেটা ডিসক্রিপশন',
      passed: seoPassed,
      severity: 'warning',
      detail: seoPassed
        ? 'SEO title and meta description configured.'
        : 'Add an SEO Title (5+ chars) and Meta Description (10+ chars).',
    },
    {
      id: 'products',
      labelEn: 'Live Product Catalogue References',
      labelBn: 'ডাটাবেজ প্রোডাক্ট রেফারেন্স',
      passed: productsPassed,
      severity: 'error',
      detail: productsPassed
        ? products.length > 0
          ? 'All referenced products exist in shared catalogue.'
          : 'No broken product references.'
        : `Missing product ID(s): ${missingProductRefs.join(', ')}`,
    },
  ];

  const hasHardErrors = checks.some((c) => !c.passed && c.severity === 'error');
  const passedCount = checks.filter((c) => c.passed).length;

  return {
    canPublish: !hasHardErrors,
    checks,
    score: Math.round((passedCount / checks.length) * 100),
  };
}

export function getVersionHistory(entityId?: string): StructuredProjectVersion[] {
  try {
    const raw = localStorage.getItem(VERSION_STORAGE_KEY);
    const list: StructuredProjectVersion[] = raw ? JSON.parse(raw) : [];
    if (entityId) {
      return list.filter((v) => v.entityId === entityId);
    }
    return list;
  } catch {
    return [];
  }
}

export function recordStructuredVersion(
  entry: Omit<StructuredProjectVersion, 'id' | 'versionNumber' | 'versionLabel' | 'createdAt'>
): StructuredProjectVersion {
  const all = getVersionHistory();
  const sameEntity = all.filter((v) => v.entityId === entry.entityId);
  const nextNumber = sameEntity.length + 1;
  const full: StructuredProjectVersion = {
    ...entry,
    id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    versionNumber: nextNumber,
    versionLabel: `v${nextNumber}.0`,
    createdAt: new Date().toISOString(),
  };

  try {
    const next = [full, ...all].slice(0, 250);
    localStorage.setItem(VERSION_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return full;
}

export function saveAutosaveDraft(entityKey: string, payload: Record<string, any>): void {
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    map[entityKey] = {
      ...payload,
      savedAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function getAutosaveDraft(entityKey: string): (Record<string, any> & { savedAt: string }) | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    return map[entityKey] || null;
  } catch {
    return null;
  }
}

export function clearAutosaveDraft(entityKey: string): void {
  try {
    const raw = localStorage.getItem(AUTOSAVE_STORAGE_KEY);
    const map = raw ? JSON.parse(raw) : {};
    delete map[entityKey];
    localStorage.setItem(AUTOSAVE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export function buildPreviewUrl(type: 'landing' | 'website_page', slug: string): string {
  const token = btoa(`${type}:${slug}`).replace(/=+$/, '');
  return `#preview-${type === 'landing' ? 'landing' : 'page'}/${slug}?preview_token=${token}`;
}
