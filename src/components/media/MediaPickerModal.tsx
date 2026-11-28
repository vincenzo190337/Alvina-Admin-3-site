import React, { useEffect, useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Search,
  Check,
  X,
  Folder,
  AlertTriangle,
} from 'lucide-react';
import { MediaRecord } from '../../types';
import {
  formatBytes,
  getMediaRecords,
  processAndValidateMediaFile,
  subscribeMediaLibrary,
} from '../../services/media/mediaService';
import { sounds } from '../../utils/soundEffects';

interface MediaPickerModalProps {
  isOpen: boolean;
  multiple?: boolean;
  defaultFolder?: MediaRecord['folder'];
  selectedUrls?: string[];
  onClose: () => void;
  onSelect: (records: MediaRecord[]) => void;
}

export const MediaPickerModal: React.FC<MediaPickerModalProps> = ({
  isOpen,
  multiple = false,
  defaultFolder = 'Products',
  selectedUrls = [],
  onClose,
  onSelect,
}) => {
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
    return subscribeMediaLibrary(refresh);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const preselected = records
        .filter((r) => selectedUrls.includes(r.storagePath))
        .map((r) => r.id);
      setSelectedIds(preselected);
      setUploadErrors([]);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const folders = ['All', 'Products', 'Banners', 'Pages', 'Logos', 'Landing Pages'];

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
      const res = await processAndValidateMediaFile(files[i], defaultFolder);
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
      className="fixed inset-0 z-[70] bg-[#070B12]/70 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-4xl w-full bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-[var(--admin-border)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#2563EB]/15 text-[#60A5FA]">
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[var(--admin-text)]">
                {multiple ? 'Select or Upload Multiple Images' : 'Select or Upload Image'}
              </h3>
              <p className="text-[11px] text-[var(--admin-text-muted)]">
                JPG, JPEG, PNG, WebP · Auto thumbnail & size validation
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex bg-[var(--admin-surface-alt)] p-1 rounded-xl border border-[var(--admin-border)]">
              <button
                type="button"
                onClick={() => setActiveTab('library')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  activeTab === 'library' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                Existing Media Library ({records.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('upload')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  activeTab === 'upload' ? 'bg-[#2563EB] text-white' : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                Upload from Device
              </button>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Upload Errors */}
        {uploadErrors.length > 0 && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 space-y-1">
            {uploadErrors.map((err, i) => (
              <div key={i} className="flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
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
                isDragOver ? 'border-[#2563EB] bg-[#2563EB]/10' : 'border-[var(--admin-border)] bg-[var(--admin-surface-alt)]'
              }`}
            >
              <Upload className="w-10 h-10 text-[#60A5FA] mb-3" />
              <div className="text-sm font-bold text-[var(--admin-text)]">
                {isUploading
                  ? 'ছবি ভ্যালিডেট ও থাম্বনেইল তৈরি হচ্ছে...'
                  : 'ড্র্যাগ অ্যান্ড ড্রপ করুন অথবা কম্পিউটার/মোবাইল গ্যালারি থেকে সিলেক্ট করুন'}
              </div>
              <p className="text-xs text-[var(--admin-text-muted)] mt-1 mb-4">
                সমর্থিত ফরম্যাট: JPG, JPEG, PNG, WebP (সর্বোচ্চ ১৫ মেগাবাইট প্রতি ফাইল)
              </p>

              <label className="px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs cursor-pointer inline-flex items-center gap-2 shadow-lg">
                <Upload className="w-4 h-4" />
                <span>{multiple ? 'Browse Files / Select Photos' : 'Browse File / Photo'}</span>
                <input
                  type="file"
                  multiple={multiple}
                  accept="image/jpeg,image/png,image/webp"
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
                      key={f}
                      type="button"
                      onClick={() => setFolderFilter(f)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                        folderFilter === f
                          ? 'bg-[#2563EB] text-white'
                          : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text-muted)] border border-[var(--admin-border)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      <Folder className="w-3 h-3" />
                      <span>{f}</span>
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
                      placeholder="Search filename..."
                      className="pl-8 pr-3 py-1.5 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded-xl text-xs text-[var(--admin-text)] outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <label className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-xs font-bold text-[var(--admin-soft-text)] border border-[var(--admin-border)] cursor-pointer whitespace-nowrap">
                    + Quick Upload
                    <input
                      type="file"
                      multiple={multiple}
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        handleFilesSelected(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Media Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {filtered.map((rec) => {
                  const selected = selectedIds.includes(rec.id);
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => toggleSelect(rec)}
                      className={`text-left rounded-xl bg-[var(--admin-surface)] border overflow-hidden transition-all cursor-pointer group ${
                        selected ? 'border-[#2563EB] ring-2 ring-[#2563EB]/60' : 'border-[var(--admin-border)] hover:border-[#2563EB]/50'
                      }`}
                    >
                      <div className="aspect-square relative bg-[var(--admin-surface-alt)] overflow-hidden">
                        <img
                          src={rec.thumbnailPath || rec.storagePath}
                          alt={rec.altText}
                          className="w-full h-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                        {selected && (
                          <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#2563EB] text-white flex items-center justify-center shadow">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                      </div>
                      <div className="p-2.5 text-[11px] space-y-0.5">
                        <div className="font-bold text-[var(--admin-text)] truncate">{rec.fileName}</div>
                        <div className="text-[var(--admin-text-muted)] font-mono tabular-nums truncate">
                          {rec.width}×{rec.height} · {formatBytes(rec.fileSize)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[var(--admin-border)] flex items-center justify-between text-xs">
          <span className="text-[var(--admin-text-muted)]">
            {multiple ? `${selectedIds.length} image(s) selected` : 'Click an image to select'}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[var(--admin-surface)] text-[var(--admin-text)] hover:text-[var(--admin-text)] cursor-pointer"
            >
              Cancel
            </button>
            {multiple && (
              <button
                type="button"
                onClick={handleConfirmMultiple}
                className="px-4 py-2 rounded-xl bg-[#2563EB] text-white font-bold hover:bg-[#1D4ED8] cursor-pointer"
              >
                Use Selected Images ({selectedIds.length})
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
