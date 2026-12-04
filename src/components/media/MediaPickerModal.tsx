import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Search,
  Check,
  X,
  Folder,
  AlertTriangle,
  Calendar,
} from 'lucide-react';
import { Language, MediaRecord } from '../../types';
import {
  formatBytes,
  getMediaRecords,
  processAndValidateMediaFile,
  subscribeMediaLibrary,
  syncMediaLibraryFromServer,
} from '../../services/media/mediaService';
import { sounds } from '../../utils/soundEffects';

interface MediaPickerModalProps {
  isOpen: boolean;
  multiple?: boolean;
  defaultFolder?: MediaRecord['folder'];
  selectedUrls?: string[];
  lang?: Language;
  onClose: () => void;
  onSelect: (records: MediaRecord[]) => void;
}

function formatUploadDate(iso: string, isBn: boolean): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  multiple = false,
  defaultFolder = 'Products',
  selectedUrls = [],
  lang = 'en',
  onClose,
  onSelect,
}) => {
  const isBn = lang === 'bn';
  const [records, setRecords] = useState<MediaRecord[]>(() => getMediaRecords());
  const [activeTab, setActiveTab] = useState<'library' | 'upload'>('library');
  const [search, setSearch] = useState('');
  const [folderFilter, setFolderFilter] = useState<string>('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadErrors, setUploadErrors] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    const refresh = () => setRecords(getMediaRecords());
    refresh();
    if (isOpen) {
      void syncMediaLibraryFromServer();
    }
    return subscribeMediaLibrary(refresh);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const preselected = records
        .filter((r) => selectedUrls.includes(r.storagePath))
        .map((r) => r.id);
      setSelectedIds(preselected);
      setUploadErrors([]);
      setActiveTab('library');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const folders: { id: string; label: string }[] = [
    { id: 'All', label: isBn ? 'সকল' : 'All' },
    { id: 'Products', label: isBn ? 'পণ্য' : 'Products' },
    { id: 'Banners', label: isBn ? 'ব্যানার' : 'Banners' },
    { id: 'Pages', label: isBn ? 'পেজ' : 'Pages' },
    { id: 'Logos', label: isBn ? 'লোগো' : 'Logos' },
    { id: 'Landing Pages', label: isBn ? 'ল্যান্ডিং পেজ' : 'Landing Pages' },
  ];

  const filtered = records.filter((r) => {
    const matchFolder = folderFilter === 'All' || r.folder === folderFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.fileName.toLowerCase().includes(q) ||
      r.originalFileName.toLowerCase().includes(q) ||
      r.altText.toLowerCase().includes(q);
    return matchFolder && matchSearch;
  });

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsUploading(true);
    setUploadErrors([]);
    const newErrors: string[] = [];
    const addedIds: string[] = [];

    for (let i = 0; i < files.length; i++) {
      const res = await processAndValidateMediaFile(files[i], defaultFolder, 'Alvina Admin', lang);
      if (res.error) {
        newErrors.push(res.error);
      } else if (res.record) {
        addedIds.push(res.record.id);
      }
    }

    setUploadErrors(newErrors);
    setIsUploading(false);

    if (addedIds.length > 0) {
      sounds.playCashRegister();
      const latest = getMediaRecords();
      setRecords(latest);
      if (!multiple) {
        const picked = latest.find((r) => r.id === addedIds[0]);
        if (picked) {
          onSelect([picked]);
          onClose();
          return;
        }
      } else {
        setSelectedIds((prev) => Array.from(new Set([...prev, ...addedIds])));
        setActiveTab('library');
      }
    }
  };

  const toggleSelect = (record: MediaRecord) => {
    if (!multiple) {
      onSelect([record]);
      onClose();
      return;
    }
    setSelectedIds((prev) =>
      prev.includes(record.id) ? prev.filter((id) => id !== record.id) : [...prev, record.id]
    );
  };

  const handleConfirmMultiple = () => {
    const chosen = records.filter((r) => selectedIds.includes(r.id));
    onSelect(chosen);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[80] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-4xl w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#A085AB]/15 text-[#A085AB]">
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {multiple
                  ? isBn ? 'গ্যালারি থেকে একাধিক ছবি বাছাই করুন' : 'Choose Images from Gallery'
                  : isBn ? 'গ্যালারি থেকে ছবি বাছাই করুন' : 'Choose Image from Gallery'}
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                {isBn
                  ? 'শুধুমাত্র আপনার আপলোড করা আসল ছবিগুলো এখানে দেখানো হচ্ছে'
                  : 'Only your uploaded images appear here · JPG, PNG, WebP supported'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  activeTab === 'library'
                    ? 'bg-[#A085AB] text-white keep-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? `গ্যালারি (${records.length})` : `Gallery (${records.length})`}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  activeTab === 'upload'
                    ? 'bg-[#A085AB] text-white keep-white'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {isBn ? 'নতুন ছবি আপলোড' : 'Upload New'}
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upload Errors */}
        {uploadErrors.length > 0 && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300 space-y-1">
            {uploadErrors.map((err, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                <span>{err}</span>
              </div>
            ))}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeTab === 'upload' ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragOver(false);
                handleFilesSelected(e.dataTransfer.files);
              }}
              className={`p-10 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center transition-colors ${
                isDragOver
                  ? 'border-[#A085AB] bg-[#A085AB]/10'
                  : 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
              }`}
            >
              <Upload className="w-10 h-10 text-[#A085AB] mb-3" />
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {isUploading
                  ? isBn ? 'ছবি আপলোড ও অপটিমাইজ হচ্ছে...' : 'Uploading and optimizing image...'
                  : isBn
                    ? 'ছবি এখানে ড্রপ করুন অথবা ডিভাইস থেকে নির্বাচন করুন'
                    : 'Drag and drop images here or select from your device'}
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1 mb-4">
                {isBn
                  ? 'সমর্থিত ফরম্যাট: JPG, JPEG, PNG, WebP (সর্বোচ্চ ১৫ মেগাবাইট)'
                  : 'Supported formats: JPG, JPEG, PNG, WebP (Max 15 MB per file)'}
              </p>

              <label className="px-5 py-2.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold text-xs cursor-pointer inline-flex items-center gap-2 shadow-sm transition-colors">
                <Upload className="w-4 h-4" />
                <span>
                  {multiple
                    ? isBn ? 'ছবি নির্বাচন করুন' : 'Select Images'
                    : isBn ? 'ছবি আপলোড করুন' : 'Upload Image'}
                </span>
                <input
                  type="file"
                  multiple={multiple}
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={(e) => {
                    handleFilesSelected(e.target.files);
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Filter Bar + Quick Upload */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFolderFilter(f.id)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                        folderFilter === f.id
                          ? 'bg-[#A085AB] text-white keep-white'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      <Folder className="w-3 h-3" />
                      <span>{f.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[var(--admin-text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={isBn ? 'ছবির নাম দিয়ে খুঁজুন...' : 'Search by image name...'}
                      className="pl-8 pr-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                    />
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-xs font-bold cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5 transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isBn ? 'আপলোড' : 'Upload'}</span>
                    <input
                      type="file"
                      multiple={multiple}
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={(e) => {
                        handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Media Grid / Empty State */}
              {filtered.length === 0 ? (
                <div className="p-10 rounded-2xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface-alt)] text-center space-y-3">
                  <ImageIcon className="w-10 h-10 text-[var(--admin-text-muted)] mx-auto" />
                  <div className="text-sm font-bold text-[var(--admin-text)]">
                    {records.length === 0
                      ? isBn ? 'গ্যালারিতে এখনো কোনো ছবি নেই' : 'No uploaded images in the Gallery yet'
                      : isBn ? 'আপনার খোঁজা অনুযায়ী কোনো ছবি পাওয়া যায়নি' : 'No matching images found'}
                  </div>
                  <p className="text-xs text-[var(--admin-text-muted)] max-w-md mx-auto">
                    {isBn
                      ? 'প্রথম ছবি আপলোড করলে তা গ্যালারিতে সংরক্ষিত হবে এবং সব জায়গা থেকে ব্যবহার করা যাবে।'
                      : 'Upload your first image and it will be saved in the Gallery for instant reuse across all pages.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('upload')}
                    className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ছবি আপলোড করুন' : 'Upload Image Now'}</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filtered.map((rec) => {
                    const selected = selectedIds.includes(rec.id);
                    return (
                      <button
                        key={rec.id}
                        type="button"
                        onClick={() => toggleSelect(rec)}
                        className={`text-left rounded-xl bg-[var(--admin-surface-alt)] border overflow-hidden transition-all cursor-pointer group ${
                          selected
                            ? 'border-[#A085AB] ring-2 ring-[#A085AB]/60'
                            : 'border-[var(--admin-border)] hover:border-[#A085AB]'
                        }`}
                      >
                        <div className="aspect-square relative bg-[var(--admin-surface)] overflow-hidden">
                          <img
                            src={rec.thumbnailPath || rec.storagePath}
                            alt={rec.altText || rec.originalFileName}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {selected && (
                            <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#A085AB] text-white flex items-center justify-center shadow">
                              <Check className="w-3.5 h-3.5" />
                            </div>
                          )}
                        </div>
                        <div className="p-2.5 text-[11px] space-y-1">
                          <div className="font-bold text-[var(--admin-text)] truncate" title={rec.originalFileName || rec.fileName}>
                            {rec.originalFileName || rec.fileName}
                          </div>
                          <div className="flex items-center justify-between gap-1 text-[10px] text-[var(--admin-text-muted)]">
                            <span className="inline-flex items-center gap-1 truncate">
                              <Calendar className="w-3 h-3 shrink-0" />
                              {formatUploadDate(rec.createdAt, isBn)}
                            </span>
                            <span className="font-mono tabular-nums shrink-0">{formatBytes(rec.fileSize)}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
          <span className="text-[var(--admin-text-muted)]">
            {multiple
              ? isBn ? `${selectedIds.length}টি ছবি নির্বাচিত` : `${selectedIds.length} image(s) selected`
              : isBn ? 'নির্বাচন করতে যেকোনো ছবিতে ক্লিক করুন' : 'Click any image to insert it immediately'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-[var(--admin-text)] cursor-pointer"
            >
              {isBn ? 'বাতিল' : 'Cancel'}
            </button>
            {multiple && (
              <button
                type="button"
                onClick={handleConfirmMultiple}
                className="px-4 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
              >
                {isBn ? `নির্বাচিত ছবি ব্যবহার (${selectedIds.length})` : `Use Selected (${selectedIds.length})`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
