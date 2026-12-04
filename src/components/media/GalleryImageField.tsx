import React, { useState } from 'react';
import { Image as ImageIcon, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Language, MediaRecord } from '../../types';
import { processAndValidateMediaFile } from '../../services/media/mediaService';
import { toastManager } from '../../services/notifications/toastManager';
import { MediaPickerModal } from './MediaPickerModal';

export interface GalleryImageFieldProps {
  label?: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: MediaRecord['folder'];
  placeholder?: string;
  lang?: Language;
  showUrlInput?: boolean;
  showUploadButton?: boolean;
  previewShape?: 'square' | 'landscape' | 'logo' | 'avatar';
  helperText?: string;
}

export const GalleryImageField: React.FC<GalleryImageFieldProps> = ({
  label,
  value,
  onChange,
  folder = 'Pages',
  placeholder,
  lang = 'en',
  showUrlInput = true,
  showUploadButton = true,
  previewShape = 'landscape',
  helperText,
}) => {
  const isBn = lang === 'bn';
  const [pickerOpen, setPickerOpen] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await processAndValidateMediaFile(file, folder, 'Alvina Admin', lang);
      if (res.error) {
        toastManager.error(res.error);
        return;
      }
      if (res.record) {
        onChange(res.record.storagePath);
        toastManager.success(
          isBn ? 'ছবি আপলোড হয়েছে এবং গ্যালারিতে সংরক্ষিত হয়েছে।' : 'Image uploaded and added to Gallery.'
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const previewClass =
    previewShape === 'avatar'
      ? 'w-14 h-14 rounded-full object-cover'
      : previewShape === 'logo'
        ? 'h-12 max-w-[160px] object-contain bg-white p-1 rounded-lg'
        : previewShape === 'square'
          ? 'w-16 h-16 rounded-xl object-cover'
          : 'w-28 h-16 rounded-xl object-cover';

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-semibold text-[var(--admin-text-muted)]">
          {label}
        </label>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {showUrlInput && (
          <input
            type="text"
            value={value || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder || (isBn ? 'ছবির URL লিখুন বা গ্যালারি থেকে বাছাই করুন' : 'Paste image URL or choose from Gallery')}
            className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-[var(--admin-surface)] border border-[var(--admin-border)] text-xs text-[var(--admin-text)] font-mono outline-none focus:border-[#A085AB]"
          />
        )}

        {showUploadButton && (
          <label className="px-3 py-2 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] text-xs font-semibold text-[var(--admin-text)] inline-flex items-center gap-1.5 cursor-pointer shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>{uploading ? (isBn ? 'আপলোড হচ্ছে...' : 'Uploading...') : (isBn ? 'আপলোড' : 'Upload')}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={(e) => {
                void handleFileUpload(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => setPickerOpen(true)}
          className="px-3 py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>{isBn ? 'গ্যালারি থেকে বাছাই' : 'Choose from Gallery'}</span>
        </button>
      </div>

      {helperText && (
        <p className="text-[11px] text-[var(--admin-text-muted)]">{helperText}</p>
      )}

      {value && (
        <div className="p-2 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={value}
              alt={label || 'Selected preview'}
              loading="lazy"
              decoding="async"
              className={`${previewClass} border border-[var(--admin-border)] shrink-0`}
            />
            <span className="text-[11px] text-[var(--admin-text-muted)] truncate font-mono">
              {value.startsWith('data:') ? (isBn ? 'গ্যালারি / আপলোড করা ছবি' : 'Uploaded / Gallery Image') : value}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="px-2.5 py-1 rounded-lg bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <RefreshCw className="w-3 h-3" />
              <span>{isBn ? 'পরিবর্তন' : 'Change'}</span>
            </button>
            <button
              type="button"
              onClick={() => onChange('')}
              className="px-2.5 py-1 rounded-lg border border-rose-500/40 text-rose-500 hover:bg-rose-500/10 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>{isBn ? 'সরান' : 'Remove'}</span>
            </button>
          </div>
        </div>
      )}

      <MediaPickerModal
        isOpen={pickerOpen}
        multiple={false}
        defaultFolder={folder}
        selectedUrls={value ? [value] : []}
        lang={lang}
        onClose={() => setPickerOpen(false)}
        onSelect={(picked) => {
          if (picked[0]) {
            onChange(picked[0].storagePath);
          }
        }}
      />
    </div>
  );
};
