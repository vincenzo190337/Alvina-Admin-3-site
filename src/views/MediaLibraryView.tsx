import React, { useEffect, useMemo, useState } from 'react';
import { toastManager } from '../services/notifications/toastManager';
import {
  Image as ImageIcon,
  Upload,
  Copy,
  Check,
  Eye,
  Trash2,
  Search,
  Folder,
  RefreshCw,
  AlertTriangle,
  X,
  Calendar,
} from 'lucide-react';
import { LandingPage, Language, MediaRecord, Product } from '../types';
import {
  deleteMediaRecordWithServer,
  formatBytes,
  getMediaRecords,
  getMediaUsages,
  processAndValidateMediaFile,
  saveMediaRecords,
  subscribeMediaLibrary,
  syncMediaLibraryFromServer,
} from '../services/media/mediaService';
import { getWebsiteCmsState, saveWebsiteCmsState } from '../services/website/websiteCmsService';
import { permissionService } from '../services/permissions/permissionsService';
import { validateSafeImageUpload } from '../services/security/securityService';
import { sounds } from '../utils/soundEffects';

interface MediaLibraryViewProps {
  products: Product[];
  landings?: LandingPage[];
  onSaveProduct?: (product: Product) => Promise<any> | void;
  onUploadImage?: (dataUrl: string, name: string) => void;
  userRole?: string;
  lang?: Language;
}

export const MediaLibraryView: React.FC<MediaLibraryViewProps> = ({
  products,
  landings = [],
  onSaveProduct,
  onUploadImage,
  userRole = 'Admin',
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const canUploadMedia = permissionService.hasPermission(userRole, 'upload_media');
  const canDeleteMedia = permissionService.hasPermission(userRole, 'delete_media');

  const [records, setRecords] = useState<MediaRecord[]>(() => getMediaRecords());
  const [searchQuery, setSearchQuery] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'jpeg' | 'png' | 'webp'>('All');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7d'>('all');

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewAsset, setPreviewAsset] = useState<MediaRecord | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [blockedWarning, setBlockedWarning] = useState<{ record: MediaRecord; usages: string[] } | null>(null);

  useEffect(() => {
    const sync = () => setRecords(getMediaRecords());
    sync();
    void syncMediaLibraryFromServer();
    return subscribeMediaLibrary(sync);
  }, []);

  const showToast = (msg: string, isError = false) => {
    if (isError) {
      toastManager.error(msg);
    } else {
      toastManager.success(msg);
    }
  };

  const cmsUsedUrls = useMemo(() => {
    const cms = getWebsiteCmsState();
    const urls: string[] = [
      cms.header.logoUrl,
      cms.footer.logoUrl,
      cms.categoryDesign.bannerImage,
      cms.seo.ogImage,
    ];
    cms.banners.forEach((b) => {
      if (b.desktopImage) urls.push(b.desktopImage);
      if (b.mobileImage) urls.push(b.mobileImage);
    });
    cms.homepagePublishedSections.forEach((s) => {
      if (s.bannerImage) urls.push(s.bannerImage);
    });
    return urls.filter(Boolean);
  }, [records]);

  const folders: ('All' | MediaRecord['folder'])[] = [
    'All',
    'Products',
    'Banners',
    'Pages',
    'Logos',
    'Landing Pages',
    'Uncategorized',
  ];

  const folderLabel = (folder: string): string => {
    if (!isBn) return folder;
    const map: Record<string, string> = {
      All: 'সকল',
      Products: 'পণ্য',
      Banners: 'ব্যানার',
      Pages: 'পেজ',
      Logos: 'লোগো',
      'Landing Pages': 'ল্যান্ডিং পেজ',
      Uncategorized: 'অন্যান্য',
    };
    return map[folder] || folder;
  };

  const filteredRecords = useMemo(() => {
    const now = Date.now();
    return records.filter((rec) => {
      const q = searchQuery.trim().toLowerCase();
      const matchSearch =
        !q ||
        rec.fileName.toLowerCase().includes(q) ||
        rec.originalFileName.toLowerCase().includes(q) ||
        rec.altText.toLowerCase().includes(q);
      const matchFolder = folderFilter === 'All' || rec.folder === folderFilter;
      const matchType =
        typeFilter === 'All' ||
        (typeFilter === 'jpeg' && /jpe?g/i.test(rec.mimeType)) ||
        (typeFilter === 'png' && /png/i.test(rec.mimeType)) ||
        (typeFilter === 'webp' && /webp/i.test(rec.mimeType));

      let matchDate = true;
      if (dateFilter !== 'all') {
        const createdMs = Date.parse(rec.createdAt) || 0;
        const diffDays = (now - createdMs) / (1000 * 60 * 60 * 24);
        matchDate = dateFilter === 'today' ? diffDays <= 1.2 : diffDays <= 7;
      }

      return matchSearch && matchFolder && matchType && matchDate;
    });
  }, [records, searchQuery, folderFilter, typeFilter, dateFilter]);

  const handleCopyUrl = (rec: MediaRecord) => {
    navigator.clipboard?.writeText(rec.storagePath);
    setCopiedId(rec.id);
    sounds.playCashRegister();
    showToast(isBn ? 'ইমেজ URL কপি হয়েছে!' : 'Image URL copied!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleProcessFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    if (!canUploadMedia) {
      setUploadErrors([
        isBn
          ? `অনুমতি নেই: "${userRole}" রোল মিডিয়া আপলোড করতে পারবে না।`
          : `Access Denied: Role "${userRole}" does not have upload_media permission.`,
      ]);
      return;
    }
    setUploadErrors([]);
    const errors: string[] = [];
    let successCount = 0;

    const targetFolder = folderFilter !== 'All' ? (folderFilter as MediaRecord['folder']) : 'Products';

    for (let i = 0; i < files.length; i++) {
      const safetyCheck = validateSafeImageUpload(files[i]);
      if (!safetyCheck.valid) {
        errors.push(safetyCheck.error || (isBn ? 'অনিরাপদ ফাইল প্রত্যাখ্যাত হয়েছে।' : 'Unsafe file upload rejected.'));
        continue;
      }
      const res = await processAndValidateMediaFile(files[i], targetFolder, 'Alvina Admin', lang);
      if (res.error) {
        errors.push(res.error);
      } else if (res.record) {
        successCount++;
        if (onUploadImage) {
          onUploadImage(res.record.storagePath, res.record.originalFileName);
        }
      }
    }

    setUploadErrors(errors);
    if (successCount > 0) {
      setRecords(getMediaRecords());
      sounds.playCashRegister();
      showToast(
        isBn
          ? `${successCount} টি ছবি অপটিমাইজ ও গ্যালারিতে যুক্ত হয়েছে।`
          : `${successCount} image(s) optimized and added to Gallery.`
      );
    }
  };

  const handleReplaceAssetFile = async (oldRecord: MediaRecord, file: File | undefined) => {
    if (!file) return;
    if (!canUploadMedia) {
      setUploadErrors([
        isBn
          ? `অনুমতি নেই: "${userRole}" রোল মিডিয়া পরিবর্তন করতে পারবে না।`
          : `Access Denied: Role "${userRole}" cannot replace or upload media.`,
      ]);
      return;
    }
    const safetyCheck = validateSafeImageUpload(file);
    if (!safetyCheck.valid) {
      setUploadErrors([safetyCheck.error || (isBn ? 'অনিরাপদ ফাইল প্রত্যাখ্যাত হয়েছে।' : 'Unsafe file rejected.')]);
      return;
    }
    const res = await processAndValidateMediaFile(file, oldRecord.folder, oldRecord.uploadedBy, lang);
    if (res.error || !res.record) {
      setUploadErrors([res.error || (isBn ? 'ছবি পরিবর্তন ব্যর্থ হয়েছে।' : 'Failed to replace image.')]);
      return;
    }

    const oldUrl = oldRecord.storagePath;
    const newUrl = res.record.storagePath;

    if (onSaveProduct) {
      for (const p of products) {
        const usesMain = p.image === oldUrl;
        const usesGallery = (p.galleryImages || []).includes(oldUrl);
        if (usesMain || usesGallery) {
          await onSaveProduct({
            ...p,
            image: usesMain ? newUrl : p.image,
            galleryImages: (p.galleryImages || []).map((g) => (g === oldUrl ? newUrl : g)),
            galleryMeta: (p.galleryMeta || []).map((gm) =>
              gm.url === oldUrl ? { ...gm, url: newUrl, mediaId: oldRecord.id } : gm
            ),
          });
        }
      }
    }

    const cms = getWebsiteCmsState();
    let cmsTouched = false;
    if (cms.header.logoUrl === oldUrl) {
      cms.header.logoUrl = newUrl;
      cmsTouched = true;
    }
    if (cms.footer.logoUrl === oldUrl) {
      cms.footer.logoUrl = newUrl;
      cmsTouched = true;
    }
    cms.banners = cms.banners.map((b) => {
      if (b.desktopImage === oldUrl || b.mobileImage === oldUrl) {
        cmsTouched = true;
        return {
          ...b,
          desktopImage: b.desktopImage === oldUrl ? newUrl : b.desktopImage,
          mobileImage: b.mobileImage === oldUrl ? newUrl : b.mobileImage,
        };
      }
      return b;
    });
    if (cmsTouched) {
      saveWebsiteCmsState(cms);
    }

    const updatedRecord: MediaRecord = {
      ...res.record,
      id: oldRecord.id,
      altText: oldRecord.altText || res.record.altText,
    };
    const nextList = getMediaRecords()
      .filter((r) => r.id !== res.record!.id)
      .map((r) => (r.id === oldRecord.id ? updatedRecord : r));
    saveMediaRecords(nextList);
    setRecords(nextList);
    setPreviewAsset(updatedRecord);
    sounds.playCashRegister();
    showToast(
      isBn
        ? `মিডিয়া নিরাপদে পরিবর্তন করা হয়েছে (${updatedRecord.originalFileName})`
        : `Media safely replaced (${updatedRecord.originalFileName})`
    );
  };

  const handleUpdateRecordMeta = (id: string, patch: Partial<MediaRecord>) => {
    const next = records.map((r) => (r.id === id ? { ...r, ...patch } : r));
    saveMediaRecords(next);
    setRecords(next);
    if (previewAsset?.id === id) {
      setPreviewAsset({ ...previewAsset, ...patch });
    }
  };

  const handleSafeDelete = async (rec: MediaRecord) => {
    if (!canDeleteMedia) {
      showToast(
        isBn
          ? `অনুমতি নেই: "${userRole}" রোল মিডিয়া ডিলিট করতে পারবে না।`
          : `Access Denied: Role "${userRole}" cannot delete media.`,
        true
      );
      return;
    }
    const usages = getMediaUsages(rec.storagePath, products, landings, cmsUsedUrls);
    if (usages.length > 0) {
      setBlockedWarning({
        record: rec,
        usages: usages.map((u) => `${u.type}: ${u.label}`),
      });
      return;
    }
    await deleteMediaRecordWithServer(rec.id);
    setRecords(getMediaRecords());
    setSelectedIds((prev) => prev.filter((id) => id !== rec.id));
    if (previewAsset?.id === rec.id) setPreviewAsset(null);
    sounds.playBeep();
    showToast(isBn ? `অব্যবহৃত মিডিয়া ডিলিট হয়েছে: ${rec.fileName}` : `Unused media deleted: ${rec.fileName}`);
  };

  const handleBatchDeleteUnused = async () => {
    if (!canDeleteMedia) {
      showToast(
        isBn
          ? `অনুমতি নেই: "${userRole}" রোল মিডিয়া ডিলিট করতে পারবে না।`
          : `Access Denied: Role "${userRole}" cannot delete media.`,
        true
      );
      return;
    }
    let deleted = 0;
    let skipped = 0;
    const toDeleteIds: string[] = [];
    records.forEach((rec) => {
      if (selectedIds.includes(rec.id)) {
        const usages = getMediaUsages(rec.storagePath, products, landings, cmsUsedUrls);
        if (usages.length === 0) {
          deleted++;
          toDeleteIds.push(rec.id);
          return;
        }
        skipped++;
      }
    });
    for (const id of toDeleteIds) {
      await deleteMediaRecordWithServer(id);
    }
    setRecords(getMediaRecords());
    setSelectedIds([]);
    if (deleted > 0) sounds.playBeep();
    showToast(
      skipped > 0
        ? isBn
          ? `${deleted} টি ডিলিট হয়েছে; ${skipped} টি ব্যবহৃত থাকায় সুরক্ষিত রাখা হয়েছে।`
          : `${deleted} deleted; ${skipped} protected because they are in use.`
        : isBn
          ? `${deleted} টি অব্যবহৃত ছবি ডিলিট হয়েছে।`
          : `${deleted} unused image(s) deleted.`
    );
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="p-5 sm:p-6 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="p-2 rounded-xl bg-[#A085AB]/15 text-[#A085AB]">
            <ImageIcon className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--admin-text)]">
              {isBn ? 'মিডিয়া গ্যালারি' : 'Media Gallery'}
            </h2>
            <p className="text-xs text-[var(--admin-text-muted)]">
              {isBn
                ? 'শুধুমাত্র আপনার আপলোড করা আসল ছবিগুলো এখানে সংরক্ষিত থাকে'
                : 'Central library of your real uploaded images across the dashboard'}
            </p>
          </div>
        </div>

        {canUploadMedia ? (
          <label className="px-4 py-2.5 rounded-xl text-xs font-bold bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white transition-colors shadow-sm flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0">
            <Upload className="w-4 h-4" />
            <span>{isBn ? 'একাধিক ছবি আপলোড করুন' : 'Upload Images'}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                void handleProcessFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        ) : (
          <span className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)]">
            {isBn ? `শুধুমাত্র দেখার অনুমতি (${userRole})` : `Read-Only Media View (${userRole})`}
          </span>
        )}
      </div>

      {/* Validation Errors */}
      {uploadErrors.length > 0 && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 space-y-1">
          {uploadErrors.map((err, i) => (
            <div key={i} className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-500 shrink-0" />
              <span>{err}</span>
            </div>
          ))}
        </div>
      )}

      {/* Protected Delete Warning Banner */}
      {blockedWarning && (
        <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200 flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="font-bold text-[var(--admin-text)] flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <span>
                {isBn
                  ? `ডিলিট সুরক্ষিত: "${blockedWarning.record.fileName}" বর্তমানে ব্যবহৃত হচ্ছে!`
                  : `Delete Protected: "${blockedWarning.record.fileName}" is currently in use!`}
              </span>
            </div>
            <p className="text-[var(--admin-text-muted)]">
              {isBn
                ? 'সক্রিয় প্রোডাক্ট বা পেজে ব্যবহৃত ছবি সরাসরি ডিলিট করা যাবে না। প্রথমে ডিটেইলস থেকে ছবিটি পরিবর্তন করুন।'
                : 'Images used in active products or pages cannot be deleted directly. Use Replace File safely from details.'}
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[11px] font-mono text-[var(--admin-text)]">
              {blockedWarning.usages.map((u, idx) => (
                <span key={idx} className="px-2 py-0.5 rounded bg-[var(--admin-surface)] border border-amber-500/30">
                  {u}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setPreviewAsset(blockedWarning.record);
                setBlockedWarning(null);
              }}
              className="px-3 py-1.5 rounded-lg bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer"
            >
              {isBn ? 'ছবি পরিবর্তন করুন' : 'Replace Safely'}
            </button>
            <button
              type="button"
              onClick={() => setBlockedWarning(null)}
              className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragOver(true);
        }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragOver(false);
          void handleProcessFiles(e.dataTransfer.files);
        }}
        className={`p-5 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center ${
          isDragOver
            ? 'border-[#A085AB] bg-[#A085AB]/10'
            : 'border-[var(--admin-border)] bg-[var(--admin-surface)]'
        }`}
      >
        <Upload className="w-7 h-7 text-[#A085AB] mb-1.5" />
        <span className="text-xs font-bold text-[var(--admin-text)]">
          {isBn
            ? 'এক বা একাধিক ছবি ড্র্যাগ করে এখানে ছাড়ুন — অপটিমাইজ ও থাম্বনেইল স্বয়ংক্রিয়ভাবে তৈরি হবে'
            : 'Drag and drop single or multiple images — automatic optimization & thumbnail generation'}
        </span>
        <span className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
          {isBn ? 'সমর্থিত: JPG, JPEG, PNG, WebP, GIF · সর্বোচ্চ ১৫ মেগাবাইট' : 'JPG, JPEG, PNG, WebP, GIF · Max 15 MB per file'}
        </span>
      </div>

      {/* Filters Toolbar */}
      <div className="p-4 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {folders.map((folder) => (
              <button
                key={folder}
                type="button"
                onClick={() => setFolderFilter(folder)}
                className={`px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  folderFilter === folder
                    ? 'bg-[#A085AB] text-white keep-white'
                    : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Folder className="w-3.5 h-3.5" />
                <span>{folderLabel(folder)}</span>
              </button>
            ))}
          </div>

          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={() => void handleBatchDeleteUnused()}
              className="px-3 py-1.5 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-500/30 hover:bg-rose-500 hover:text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{isBn ? `অব্যবহৃত ডিলিট (${selectedIds.length})` : `Delete Unused (${selectedIds.length})`}</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--admin-text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isBn ? 'ছবির নাম দিয়ে খুঁজুন...' : 'Search by image name...'}
              className="w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl pl-8 pr-3 py-2 text-[var(--admin-text)] placeholder-[var(--admin-text-muted)] outline-none focus:border-[#A085AB]"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as any)}
            className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
          >
            <option value="All">{isBn ? 'ফরম্যাট: সকল' : 'File Type: All (JPG, PNG, WebP)'}</option>
            <option value="jpeg">{isBn ? 'JPEG / JPG ছবি' : 'JPEG / JPG Images'}</option>
            <option value="png">{isBn ? 'PNG ছবি' : 'PNG Images'}</option>
            <option value="webp">{isBn ? 'WebP ছবি' : 'WebP Images'}</option>
          </select>

          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value as any)}
            className="px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
          >
            <option value="all">{isBn ? 'আপলোডের তারিখ: সকল সময়' : 'Upload Date: All Time'}</option>
            <option value="today">{isBn ? 'আজ' : 'Today'}</option>
            <option value="7d">{isBn ? 'গত ৭ দিন' : 'Last 7 Days'}</option>
          </select>
        </div>
      </div>

      {/* Media Grid */}
      {filteredRecords.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-center text-xs text-[var(--admin-text-muted)]">
          {records.length === 0
            ? isBn
              ? 'গ্যালারিতে এখনো কোনো ছবি আপলোড করা হয়নি। উপরে আপলোড বাটনে ক্লিক করে প্রথম ছবি যোগ করুন।'
              : 'No uploaded images in the Gallery yet. Upload an image above to populate your library.'
            : isBn
              ? 'আপনার খোঁজা বা ফিল্টার অনুযায়ী কোনো ছবি পাওয়া যায়নি।'
              : 'No matching images found for your search or filter.'}
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-3">
          {filteredRecords.map((rec) => {
            const isSelected = selectedIds.includes(rec.id);
            const usages = getMediaUsages(rec.storagePath, products, landings, cmsUsedUrls);

            return (
              <div
                key={rec.id}
                className={`rounded-xl bg-[var(--admin-surface)] border overflow-hidden flex flex-col justify-between group transition-all shadow-sm ${
                  isSelected
                    ? 'border-[#A085AB] ring-2 ring-[#A085AB]/60'
                    : 'border-[var(--admin-border)] hover:border-[#A085AB]/70'
                }`}
              >
                <div className="relative h-24 w-full bg-[var(--admin-surface-alt)] overflow-hidden">
                  <img
                    src={rec.thumbnailPath || rec.storagePath}
                    alt={rec.altText}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedIds((prev) =>
                        prev.includes(rec.id) ? prev.filter((id) => id !== rec.id) : [...prev, rec.id]
                      )
                    }
                    className={`absolute top-1.5 left-1.5 w-5 h-5 rounded-md border flex items-center justify-center cursor-pointer ${
                      isSelected
                        ? 'bg-[#A085AB] border-[#A085AB] text-white'
                        : 'bg-black/50 border-white/50 text-transparent hover:border-white'
                    }`}
                  >
                    <Check className="w-3 h-3" />
                  </button>

                  <div className="absolute inset-0 bg-black/55 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                    <button
                      type="button"
                      onClick={() => setPreviewAsset(rec)}
                      className="p-1.5 rounded-lg bg-white/25 text-white hover:bg-white/35 cursor-pointer"
                      title={isBn ? 'বিস্তারিত দেখুন' : 'Preview & Details'}
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(rec)}
                      className="p-1.5 rounded-lg bg-white/25 text-white hover:bg-white/35 cursor-pointer"
                      title={isBn ? 'URL কপি' : 'Copy Image URL'}
                    >
                      {copiedId === rec.id ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSafeDelete(rec)}
                      className="p-1.5 rounded-lg bg-rose-500/70 text-white hover:bg-rose-600 cursor-pointer"
                      title={isBn ? 'ডিলিট' : 'Delete Unused'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-2 space-y-0.5 text-[11px]">
                  <div className="font-bold text-[var(--admin-text)] truncate" title={rec.originalFileName || rec.fileName}>
                    {rec.originalFileName || rec.fileName}
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-[var(--admin-text-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="w-2.5 h-2.5" />
                      {rec.createdAt.slice(0, 10)}
                    </span>
                    <span className="font-mono tabular-nums">{formatBytes(rec.fileSize)}</span>
                  </div>
                  <div className="text-[10px] text-[var(--admin-text-muted)] pt-1 border-t border-[var(--admin-border)] flex items-center justify-between">
                    <span className="truncate">{folderLabel(rec.folder)}</span>
                    <span className={usages.length > 0 ? 'text-emerald-600 dark:text-emerald-400 font-semibold shrink-0' : 'text-[var(--admin-text-muted)] shrink-0'}>
                      {usages.length > 0
                        ? isBn ? `${usages.length} স্থানে ব্যবহৃত` : `${usages.length} Used`
                        : isBn ? 'অব্যবহৃত' : 'Unused'}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Asset Preview, Metadata Editor & Safe Replace Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewAsset(null)}
        >
          <div
            className="max-w-4xl w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="md:w-1/2 aspect-square bg-[var(--admin-surface-alt)] flex items-center justify-center p-4">
              <img
                src={previewAsset.storagePath}
                alt={previewAsset.altText}
                className="w-full h-full object-contain rounded-xl"
                referrerPolicy="no-referrer"
              />
            </div>

            <div className="md:w-1/2 p-5 overflow-y-auto space-y-4 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--admin-border)]">
                <div>
                  <span className="text-[11px] font-bold text-[#A085AB] block">
                    {isBn ? 'মিডিয়া ডিটেইলস' : 'Media Record Details'}
                  </span>
                  <span className="font-mono text-[var(--admin-text-muted)]">{previewAsset.id}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewAsset(null)}
                  className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between py-1 border-b border-[var(--admin-border)]">
                  <span className="text-[var(--admin-text-muted)]">{isBn ? 'ছবির নাম' : 'Image Name'}</span>
                  <span className="font-mono text-[var(--admin-text)] truncate max-w-[210px]">{previewAsset.originalFileName || previewAsset.fileName}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--admin-border)]">
                  <span className="text-[var(--admin-text-muted)]">{isBn ? 'ফাইল ফরম্যাট' : 'MIME Type'}</span>
                  <span className="font-mono text-[var(--admin-text)]">{previewAsset.mimeType}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--admin-border)]">
                  <span className="text-[var(--admin-text-muted)]">{isBn ? 'সাইজ ও ডাইমেনশন' : 'Dimensions & Size'}</span>
                  <span className="font-mono text-[var(--admin-text)]">
                    {previewAsset.width}×{previewAsset.height} px · {formatBytes(previewAsset.fileSize)}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[var(--admin-border)]">
                  <span className="text-[var(--admin-text-muted)]">{isBn ? 'আপলোডের তারিখ' : 'Uploaded'}</span>
                  <span className="text-[var(--admin-text)]">
                    {previewAsset.uploadedBy} · {previewAsset.createdAt.slice(0, 10)}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'অল্ট টেক্সট (Alt Text)' : 'Alt Text'}
                  </label>
                  <input
                    type="text"
                    value={previewAsset.altText}
                    onChange={(e) => handleUpdateRecordMeta(previewAsset.id, { altText: e.target.value })}
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                  />
                </div>

                <div>
                  <label className="block text-[var(--admin-text)] mb-1 font-semibold">
                    {isBn ? 'ফোল্ডার' : 'Folder'}
                  </label>
                  <select
                    value={previewAsset.folder}
                    onChange={(e) =>
                      handleUpdateRecordMeta(previewAsset.id, { folder: e.target.value as MediaRecord['folder'] })
                    }
                    className="w-full px-3 py-2 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                  >
                    {folders
                      .filter((f) => f !== 'All')
                      .map((f) => (
                        <option key={f} value={f}>
                          {folderLabel(f)}
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              {/* Active References */}
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-1.5">
                <span className="font-bold text-[var(--admin-text)] block">
                  {isBn ? 'সক্রিয় ব্যবহারের তালিকা:' : 'Active Usage References:'}
                </span>
                {(() => {
                  const usages = getMediaUsages(previewAsset.storagePath, products, landings, cmsUsedUrls);
                  if (usages.length === 0) {
                    return (
                      <span className="text-[var(--admin-text-muted)]">
                        {isBn ? 'কোনো পণ্য বা পেজে ব্যবহৃত হচ্ছে না।' : 'Not currently used in any product or page.'}
                      </span>
                    );
                  }
                  return usages.map((u, idx) => (
                    <div key={idx} className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      • {u.type}: {u.label}
                    </div>
                  ));
                })()}
              </div>

              <div className="pt-2 border-t border-[var(--admin-border)] flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyUrl(previewAsset)}
                  className="px-3.5 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copiedId === previewAsset.id ? (isBn ? 'কপি হয়েছে' : 'Copied') : (isBn ? 'URL কপি করুন' : 'Copy Image URL')}</span>
                </button>

                <label className="px-3.5 py-2 rounded-xl bg-[var(--admin-surface-alt)] hover:bg-[var(--admin-soft-bg)] border border-[var(--admin-border)] text-[var(--admin-text)] font-bold flex items-center gap-1.5 cursor-pointer">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>{isBn ? 'নিরাপদে ফাইল পরিবর্তন' : 'Replace File Safely'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => {
                      void handleReplaceAssetFile(previewAsset, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => void handleSafeDelete(previewAsset)}
                  className="px-3.5 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500 text-rose-600 dark:text-rose-300 hover:text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isBn ? 'অব্যবহৃত ডিলিট' : 'Delete Unused'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
