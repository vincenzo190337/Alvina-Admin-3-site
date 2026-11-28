import { LandingPage, MediaRecord, Product } from '../../types';

const MEDIA_STORAGE_KEY = 'alvina_media_library_v2';
const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB per file
const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

const DEFAULT_MEDIA_RECORDS: MediaRecord[] = [
  {
    id: 'med-organza-2026',
    fileName: 'fashion_organza_dress_1791729125639.jpg',
    originalFileName: 'luxury-organza-three-piece-pink.jpg',
    storagePath: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    thumbnailPath: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    optimizedPath: '/src/assets/images/fashion_organza_dress_1791729125639.jpg',
    mimeType: 'image/jpeg',
    fileSize: 1245184,
    width: 1024,
    height: 1024,
    altText: 'ALVINA Luxury Organza Embroidered Three Piece Pastel Pink',
    caption: 'Eid 2026 Organza Signature Collection',
    folder: 'Products',
    uploadedBy: 'Alvina Admin',
    createdAt: '2026-11-10T10:15:00Z',
  },
  {
    id: 'med-kurti-2026',
    fileName: 'fashion_cotton_kurti_1791729138136.jpg',
    originalFileName: 'handblock-cotton-kurti-edition.jpg',
    storagePath: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    thumbnailPath: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    optimizedPath: '/src/assets/images/fashion_cotton_kurti_1791729138136.jpg',
    mimeType: 'image/jpeg',
    fileSize: 998400,
    width: 1024,
    height: 1024,
    altText: 'Handblock Printed Pure Cotton Summer Kurti',
    caption: 'Breathable Daily Wear Block Print',
    folder: 'Products',
    uploadedBy: 'Alvina Admin',
    createdAt: '2026-11-11T14:20:00Z',
  },
  {
    id: 'med-silk-coord-2026',
    fileName: 'fashion_silk_coord_1791729152610.jpg',
    originalFileName: 'emerald-festive-silk-coord-set.jpg',
    storagePath: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    thumbnailPath: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    optimizedPath: '/src/assets/images/fashion_silk_coord_1791729152610.jpg',
    mimeType: 'image/jpeg',
    fileSize: 1433600,
    width: 1024,
    height: 1024,
    altText: 'Emerald Festive Silk Co-ord Two-Piece Set',
    caption: 'Silk Festive Co-ord Collection',
    folder: 'Banners',
    uploadedBy: 'Studio Admin Desk',
    createdAt: '2026-11-11T17:05:00Z',
  },
  {
    id: 'med-anarkali-2026',
    fileName: 'fashion_anarkali_gown_1791729166627.jpg',
    originalFileName: 'royal-flared-anarkali-festive-gown.jpg',
    storagePath: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    thumbnailPath: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    optimizedPath: '/src/assets/images/fashion_anarkali_gown_1791729166627.jpg',
    mimeType: 'image/jpeg',
    fileSize: 1843200,
    width: 1024,
    height: 1024,
    altText: 'Royal Flared Anarkali Festive Party Gown',
    caption: 'Bridal & Festive Anarkali',
    folder: 'Landing Pages',
    uploadedBy: 'Alvina Admin',
    createdAt: '2026-11-12T09:30:00Z',
  },
];

type MediaListener = () => void;
const listeners = new Set<MediaListener>();

export const subscribeMediaLibrary = (listener: MediaListener): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const notifyMediaListeners = () => {
  listeners.forEach((fn) => fn());
};

export const getMediaRecords = (): MediaRecord[] => {
  try {
    const raw = localStorage.getItem(MEDIA_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(DEFAULT_MEDIA_RECORDS));
      return DEFAULT_MEDIA_RECORDS;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_MEDIA_RECORDS;
  } catch {
    return DEFAULT_MEDIA_RECORDS;
  }
};

export const saveMediaRecords = (records: MediaRecord[]) => {
  try {
    localStorage.setItem(MEDIA_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Handle storage quota gracefully
  }
  notifyMediaListeners();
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
  uploadedBy = 'Alvina Admin'
): Promise<ValidatedUploadResult> => {
  const mime = file.type.toLowerCase();
  const isImage = ALLOWED_IMAGE_MIME.includes(mime) || /\.(jpe?g|png|webp)$/i.test(file.name);

  if (!isImage) {
    return { error: `অবৈধ ফরম্যাট (${file.name}): শুধু JPG, JPEG, PNG বা WebP সমর্থিত।` };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { error: `ফাইল সাইজ সীমা অতিক্রম করেছে (${file.name}): সর্বোচ্চ 15 MB অনুমোদিত।` };
  }

  try {
    const rawDataUrl = await readFileAsDataUrl(file);
    const img = await loadHtmlImage(rawDataUrl);
    if (img.width < 100 || img.height < 100) {
      return { error: `রেজ্যুলেশন অত্যন্ত কম (${img.width}×${img.height}): ন্যূনতম 100×100 px প্রয়োজন।` };
    }

    const optimizedPath =
      Math.max(img.width, img.height) > 1600
        ? createResizedVariant(img, 1600, mime === 'image/png' ? 'image/png' : 'image/webp', 0.88)
        : rawDataUrl;
    const thumbnailPath = createResizedVariant(img, 360, 'image/webp', 0.8);

    const record: MediaRecord = {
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

    const current = getMediaRecords();
    saveMediaRecords([record, ...current]);
    return { record };
  } catch {
    return { error: `ছবি প্রসেস করতে ব্যর্থ (${file.name})।` };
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
