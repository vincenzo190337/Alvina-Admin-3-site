import { LandingPage, Language, MediaRecord, Product } from '../../types';
import { getCsrfToken, resetCsrfToken } from '../security/securityService';

const MEDIA_STORAGE_KEY = 'alvina_media_library_v3';
const LEGACY_MEDIA_KEY = 'alvina_media_library_v2';
const LEGACY_DEMO_IDS = new Set([
  'med-organza-2026',
  'med-kurti-2026',
  'med-silk-coord-2026',
  'med-anarkali-2026',
]);
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per file
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];

type MediaListener = () => void;
const listeners = new Set<MediaListener>();
let serverSyncInFlight = false;

export const subscribeMediaLibrary = (listener: MediaListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notifyMediaListeners = () => {
  listeners.forEach((fn) => fn());
};

function readLocalRecords(): MediaRecord[] {
  try {
    const raw = localStorage.getItem(MEDIA_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((r) => r && !LEGACY_DEMO_IDS.has(r.id));
      }
    }
    // Migrate only genuine user-uploaded items from v2 (never legacy hardcoded demo items)
    const legacyRaw = localStorage.getItem(LEGACY_MEDIA_KEY);
    if (legacyRaw) {
      const legacyParsed = JSON.parse(legacyRaw);
      if (Array.isArray(legacyParsed)) {
        const realOnly = legacyParsed.filter((r) => r && !LEGACY_DEMO_IDS.has(r.id));
        localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(realOnly));
        return realOnly;
      }
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export const getMediaRecords = (): MediaRecord[] => {
  return readLocalRecords();
};

export const saveMediaRecords = (records: MediaRecord[]) => {
  const realOnly = records.filter((r) => r && !LEGACY_DEMO_IDS.has(r.id));
  try {
    localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(realOnly));
  } catch {
    // Handle storage quota gracefully
  }
  notifyMediaListeners();
};

export const syncMediaLibraryFromServer = async (): Promise<MediaRecord[]> => {
  if (serverSyncInFlight) return readLocalRecords();
  serverSyncInFlight = true;
  try {
    const token = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alvina_session_token') || '' : '';
    const res = await fetch('/api/media', {
      credentials: 'same-origin',
      headers: token ? { 'x-alvina-session': token } : {},
    });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data?.media)) {
        const serverRecords: MediaRecord[] = data.media.filter((r: any) => r && !LEGACY_DEMO_IDS.has(r.id));
        saveMediaRecords(serverRecords);
        return serverRecords;
      }
    }
  } catch {
    // offline or unauthenticated fallback
  } finally {
    serverSyncInFlight = false;
  }
  return readLocalRecords();
};

async function persistMediaRecordToServer(record: MediaRecord): Promise<MediaRecord> {
  try {
    const token = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alvina_session_token') || '' : '';
    let csrf = await getCsrfToken();
    const doPost = (tok: string) =>
      fetch('/api/media/upload', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': tok,
          ...(token ? { 'x-alvina-session': token } : {}),
        },
        body: JSON.stringify({ record }),
      });
    let res = await doPost(csrf);
    if (res.status === 403) {
      resetCsrfToken();
      csrf = await getCsrfToken();
      res = await doPost(csrf);
    }
    if (res.ok) {
      const data = await res.json().catch(() => null);
      if (data?.record) {
        return data.record as MediaRecord;
      }
    }
  } catch {
    // Fallback cleanly to local record if server upload fails
  }
  return record;
}

export const deleteMediaRecordWithServer = async (id: string): Promise<void> => {
  const current = readLocalRecords().filter((r) => r.id !== id);
  saveMediaRecords(current);
  try {
    const token = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('alvina_session_token') || '' : '';
    const csrf = await getCsrfToken();
    await fetch('/api/media/delete', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrf,
        ...(token ? { 'x-alvina-session': token } : {}),
      },
      body: JSON.stringify({ id }),
    });
  } catch {
    // ignore network failure
  }
};

export const formatBytes = (bytes: number): string => {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const loadHtmlImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });

const createResizedVariant = (
  img: HTMLImageElement,
  maxDim: number,
  mime = 'image/webp',
  quality = 0.85
): string => {
  const ratio = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const w = Math.max(1, Math.round(img.width * ratio));
  const h = Math.max(1, Math.round(img.height * ratio));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(img, 0, 0, w, h);
  try {
    return canvas.toDataURL(mime, quality);
  } catch {
    return canvas.toDataURL('image/jpeg', 0.86);
  }
};

export interface ValidatedUploadResult {
  record?: MediaRecord;
  error?: string;
}

export const processAndValidateMediaFile = async (
  file: File,
  folder: MediaRecord['folder'] = 'Products',
  uploadedBy = 'Alvina Admin',
  lang: Language = 'en'
): Promise<ValidatedUploadResult> => {
  const isBn = lang === 'bn';
  const mime = file.type.toLowerCase();
  const isImage = ALLOWED_IMAGE_MIME.includes(mime) || /\.(jpe?g|png|webp|gif)$/i.test(file.name);

  if (!isImage) {
    return {
      error: isBn
        ? `অবৈধ ফরম্যাট (${file.name}): শুধুমাত্র JPG, JPEG, PNG, GIF বা WebP সমর্থিত।`
        : `Invalid format (${file.name}): Only JPG, JPEG, PNG, GIF, or WebP supported.`,
    };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      error: isBn
        ? `ফাইল সাইজ সীমা অতিক্রম করেছে (${file.name}): সর্বোচ্চ ১৫ মেগাবাইট অনুমোদিত।`
        : `File size limit exceeded (${file.name}): Maximum 15 MB allowed.`,
    };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadHtmlImage(rawDataUrl);
    if (img.width < 16 || img.height < 16) {
      return {
        error: isBn
          ? `ছবির রেজ্যুলেশন অত্যন্ত কম (${img.width}×${img.height})।`
          : `Image resolution is too small (${img.width}×${img.height}).`,
      };
    }

    const optimizedPath =
      Math.max(img.width, img.height) > 1600
        ? createResizedVariant(img, 1600, mime === 'image/png' ? 'image/png' : 'image/webp', 0.88)
        : rawDataUrl;
    const thumbnailPath = createResizedVariant(img, 360, mime === 'image/png' ? 'image/png' : 'image/webp', 0.8);

    const draftRecord: MediaRecord = {
      id: `med-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      fileName: file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-'),
      originalFileName: file.name,
      storagePath: optimizedPath || rawDataUrl,
      thumbnailPath: thumbnailPath || optimizedPath || rawDataUrl,
      optimizedPath: optimizedPath || rawDataUrl,
      mimeType: mime || 'image/jpeg',
      fileSize: file.size,
      width: img.width,
      height: img.height,
      altText: file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '),
      caption: '',
      folder,
      uploadedBy,
      createdAt: new Date().toISOString(),
    };

    const persisted = await persistMediaRecordToServer(draftRecord);
    const current = readLocalRecords();
    saveMediaRecords([persisted, ...current.filter((r) => r.id !== persisted.id)]);
    return { record: persisted };
  } catch {
    return {
      error: isBn ? `ছবি প্রসেস করতে ব্যর্থ (${file.name})।` : `Failed to process image (${file.name}).`,
    };
  }
};

export const rotateImageDataUrl = async (src: string, degrees: 90 | -90): Promise<string> => {
  const img = await loadHtmlImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.height;
  canvas.height = img.width;
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((degrees * Math.PI) / 180);
  ctx.drawImage(img, -img.width / 2, -img.height / 2);
  return canvas.toDataURL('image/jpeg', 0.9);
};

export const cropImageDataUrl = async (
  src: string,
  aspect: '1:1' | '4:5' | '16:9'
): Promise<string> => {
  const img = await loadHtmlImage(src);
  const targetRatio = aspect === '1:1' ? 1 : aspect === '4:5' ? 4 / 5 : 16 / 9;
  const srcRatio = img.width / img.height;

  let cropW = img.width;
  let cropH = img.height;
  if (srcRatio > targetRatio) {
    cropW = Math.round(img.height * targetRatio);
  } else {
    cropH = Math.round(img.width / targetRatio);
  }

  const startX = Math.round((img.width - cropW) / 2);
  const startY = Math.round((img.height - cropH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.min(1200, cropW);
  canvas.height = Math.round(canvas.width / targetRatio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return src;
  ctx.drawImage(img, startX, startY, cropW, cropH, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.9);
};

export interface MediaUsageDetail {
  type: 'Product' | 'Landing Page' | 'Website CMS';
  label: string;
}

export const getMediaUsages = (
  storagePath: string,
  products: Product[],
  landings: LandingPage[] = [],
  cmsUrls: string[] = []
): MediaUsageDetail[] => {
  const usages: MediaUsageDetail[] = [];

  products.forEach((p) => {
    const matchedMain = p.image === storagePath;
    const matchedGallery = (p.galleryImages || []).includes(storagePath) || (p.galleryMeta || []).some((g) => g.url === storagePath);
    if (matchedMain || matchedGallery) {
      usages.push({ type: 'Product', label: `${p.name} (${p.status})` });
    }
  });

  landings.forEach((l) => {
    if (l.thumbnail === storagePath || l.ogImage === storagePath) {
      usages.push({ type: 'Landing Page', label: `${l.name} (/landing/${l.slug})` });
    }
  });

  cmsUrls.forEach((u, idx) => {
    if (u === storagePath) {
      usages.push({ type: 'Website CMS', label: `Active Website Banner / Asset #${idx + 1}` });
    }
  });

  return usages;
};
