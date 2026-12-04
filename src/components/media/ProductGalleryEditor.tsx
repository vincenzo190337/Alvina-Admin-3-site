import React, { useState } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Star,
  Trash2,
  RotateCw,
  RotateCcw,
  Crop,
  RefreshCw,
  GripVertical,
  ArrowLeft,
  ArrowRight,
  FolderOpen,
  X,
} from 'lucide-react';
import { Language, MediaRecord, ProductGalleryItem } from '../../types';
import {
  cropImageDataUrl,
  processAndValidateMediaFile,
  rotateImageDataUrl,
} from '../../services/media/mediaService';
import { MediaPickerModal } from './MediaPickerModal';
import { sounds } from '../../utils/soundEffects';

interface ProductGalleryEditorProps {
  items: ProductGalleryItem[];
  onChange: (items: ProductGalleryItem[]) => void;
  lang?: Language;
}

export const ProductGalleryEditor: React.FC<ProductGalleryEditorProps> = ({
  items,
  onChange,
  lang = 'en',
}) => {
  const isBn = lang === 'bn';
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [replacingIndex, setReplacingIndex] = useState<number | null>(null);
  const [croppingIndex, setCroppingIndex] = useState<number | null>(null);
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ensureMain = (list: ProductGalleryItem[]): ProductGalleryItem[] => {
    if (list.length === 0) return [];
    const hasMain = list.some((i) => i.isMain);
    if (!hasMain) {
      return list.map((i, idx) => ({ ...i, isMain: idx === 0 }));
    }
    return list;
  };

  const handleDirectFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setErrorMsg(null);
    const added: ProductGalleryItem[] = [];
    for (let i = 0; i < files.length; i++) {
      const res = await processAndValidateMediaFile(files[i], 'Products', 'Alvina Admin', lang);
      if (res.error) {
        setErrorMsg(res.error);
      } else if (res.record) {
        added.push({
          id: `pgi-${Date.now()}-${i}`,
          mediaId: res.record.id,
          url: res.record.storagePath,
          altText: res.record.altText,
          caption: '',
          isMain: items.length === 0 && added.length === 0,
        });
      }
    }
    if (added.length > 0) {
      onChange(ensureMain([...items, ...added]));
      sounds.playCashRegister();
    }
  };

  const handlePickerSelect = (records: MediaRecord[]) => {
    if (replacingIndex !== null && records[0]) {
      const rec = records[0];
      const next = items.map((item, idx) =>
        idx === replacingIndex
          ? { ...item, mediaId: rec.id, url: rec.storagePath, altText: item.altText || rec.altText }
          : item
      );
      onChange(ensureMain(next));
      setReplacingIndex(null);
      return;
    }

    const existingUrls = new Set(items.map((i) => i.url));
    const additions: ProductGalleryItem[] = records
      .filter((r) => !existingUrls.has(r.storagePath))
      .map((r, i) => ({
        id: `pgi-${Date.now()}-${i}`,
        mediaId: r.id,
        url: r.storagePath,
        altText: r.altText,
        caption: r.caption || '',
        isMain: items.length === 0 && i === 0,
      }));
    if (additions.length > 0) {
      onChange(ensureMain([...items, ...additions]));
    }
  };

  const handleSetMain = (index: number) => {
    const chosen = items[index];
    if (!chosen) return;
    const reordered = [
      { ...chosen, isMain: true },
      ...items.filter((_, idx) => idx !== index).map((it) => ({ ...it, isMain: false })),
    ];
    onChange(reordered);
    sounds.playBeep();
  };

  const handleMove = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onChange(ensureMain(next));
  };

  const handleRotate = async (index: number, deg: 90 | -90) => {
    const target = items[index];
    if (!target) return;
    try {
      const rotatedUrl = await rotateImageDataUrl(target.url, deg);
      const next = items.map((it, idx) => (idx === index ? { ...it, url: rotatedUrl } : it));
      onChange(next);
      sounds.playBeep();
    } catch {
      setErrorMsg(
        isBn
          ? 'রিমোট ইমেজ রোটেট করা যায়নি — ডিভাইস থেকে আপলোড করা ছবি ব্যবহার করুন।'
          : 'Could not rotate remote image — please use an uploaded image.'
      );
    }
  };

  const handleCrop = async (index: number, ratio: '1:1' | '4:5' | '16:9') => {
    const target = items[index];
    if (!target) return;
    try {
      const croppedUrl = await cropImageDataUrl(target.url, ratio);
      const next = items.map((it, idx) => (idx === index ? { ...it, url: croppedUrl } : it));
      onChange(next);
      setCroppingIndex(null);
      sounds.playCashRegister();
    } catch {
      setErrorMsg(isBn ? 'ক্রপ অপারেশন ব্যর্থ হয়েছে।' : 'Crop operation failed.');
    }
  };

  const handleRemove = (index: number) => {
    const next = items.filter((_, idx) => idx !== index);
    onChange(ensureMain(next));
  };

  return (
    <div className="p-4 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <label className="text-xs font-bold text-[var(--admin-text)] flex items-center gap-1.5">
            <ImageIcon className="w-4 h-4 text-[#A085AB]" />
            <span>{isBn ? 'প্রোডাক্ট ইমেজ গ্যালারি ও এডিটর' : 'Product Image Gallery & Editor'}</span>
          </label>
          <p className="text-[11px] text-[var(--admin-text-muted)]">
            {isBn
              ? 'ডিভাইস থেকে আপলোড করুন অথবা গ্যালারি থেকে একাধিক ছবি বাছাই, ক্রপ ও সাজান'
              : 'Upload from device or choose multiple images from Gallery, crop, rotate and reorder'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setReplacingIndex(null);
              setIsPickerOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{isBn ? 'গ্যালারি থেকে বাছাই' : 'Choose from Gallery'}</span>
          </button>

          <label className="px-3 py-1.5 rounded-xl bg-[var(--admin-surface)] hover:bg-[var(--admin-soft-bg)] text-[var(--admin-soft-text)] border border-[var(--admin-border)] text-xs font-bold flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>{isBn ? 'আপলোড' : 'Upload'}</span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                void handleDirectFiles(e.target.files);
                e.target.value = '';
              }}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            void handleDirectFiles(e.dataTransfer.files);
          }
        }}
        className="rounded-xl border border-dashed border-[var(--admin-border)] bg-[var(--admin-surface)] p-3"
      >
        {items.length === 0 ? (
          <div className="py-6 text-center text-xs text-[var(--admin-text-muted)]">
            {isBn
              ? 'এখানে ছবি ড্র্যাগ করে ছাড়ুন অথবা উপরের গ্যালারি বাটনে ক্লিক করুন'
              : 'Drag and drop images here or click Choose from Gallery above (JPG, PNG, WebP)'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {items.map((item, idx) => (
              <div
                key={item.id}
                draggable
                onDragStart={() => setDragIdx(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.stopPropagation();
                  if (dragIdx !== null && dragIdx !== idx) {
                    handleMove(dragIdx, idx);
                  }
                  setDragIdx(null);
                }}
                className={`p-2.5 rounded-xl bg-[var(--admin-surface)] border space-y-2 transition-all ${
                  item.isMain ? 'border-[#A085AB]' : 'border-[var(--admin-border)]'
                }`}
              >
                <div className="relative aspect-square rounded-lg overflow-hidden bg-[var(--admin-surface-alt)]">
                  <img
                    src={item.url}
                    alt={item.altText || `Product preview ${idx + 1}`}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute top-1.5 left-1.5 flex items-center gap-1">
                    <span
                      className="p-1 rounded bg-black/60 text-white cursor-grab"
                      title={isBn ? 'সাজাতে টেনে নিন' : 'Drag to reorder'}
                    >
                      <GripVertical className="w-3 h-3" />
                    </span>
                    {item.isMain && (
                      <span className="px-1.5 py-0.5 rounded bg-[#A085AB] text-white keep-white text-[10px] font-bold">
                        {isBn ? 'মূল ছবি' : 'Main Image'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(idx)}
                    className="absolute top-1.5 right-1.5 p-1 rounded bg-black/60 hover:bg-rose-600 text-white cursor-pointer"
                    title={isBn ? 'ছবি সরান' : 'Remove Image'}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {/* Action Strip */}
                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => handleSetMain(idx)}
                    className={`px-2 py-1 rounded font-bold flex items-center gap-1 cursor-pointer ${
                      item.isMain
                        ? 'bg-[#A085AB] text-white keep-white'
                        : 'bg-[var(--admin-surface-alt)] text-[var(--admin-text)] border border-[var(--admin-border)]'
                    }`}
                    title={isBn ? 'মূল ছবি নির্বাচন করুন' : 'Select Main Image'}
                  >
                    <Star className="w-3 h-3" />
                    <span>{item.isMain ? (isBn ? 'মূল' : 'Main') : (isBn ? 'মূল করুন' : 'Set Main')}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] disabled:opacity-30 cursor-pointer"
                      title={isBn ? 'বামে নিন' : 'Move Left'}
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(idx, idx + 1)}
                      disabled={idx === items.length - 1}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] disabled:opacity-30 cursor-pointer"
                      title={isBn ? 'ডানে নিন' : 'Move Right'}
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRotate(idx, -90)}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                      title={isBn ? 'বামে ঘোরান' : 'Rotate Left 90°'}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleRotate(idx, 90)}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                      title={isBn ? 'ডানে ঘোরান' : 'Rotate Right 90°'}
                    >
                      <RotateCw className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCroppingIndex(idx)}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                      title={isBn ? 'ক্রপ' : 'Crop Aspect Ratio'}
                    >
                      <Crop className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReplacingIndex(idx);
                        setIsPickerOpen(true);
                      }}
                      className="p-1 rounded bg-[var(--admin-surface-alt)] text-[var(--admin-text)] cursor-pointer"
                      title={isBn ? 'পরিবর্তন করুন' : 'Change from Gallery'}
                    >
                      <RefreshCw className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* Alt Text & Caption */}
                <div className="space-y-1 text-[11px]">
                  <input
                    type="text"
                    value={item.altText || ''}
                    onChange={(e) =>
                      onChange(items.map((it, i) => (i === idx ? { ...it, altText: e.target.value } : it)))
                    }
                    placeholder={isBn ? 'অল্ট টেক্সট...' : 'Alt text...'}
                    className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                  />
                  <input
                    type="text"
                    value={item.caption || ''}
                    onChange={(e) =>
                      onChange(items.map((it, i) => (i === idx ? { ...it, caption: e.target.value } : it)))
                    }
                    placeholder={isBn ? 'ছবির ক্যাপশন...' : 'Image caption...'}
                    className="w-full px-2 py-1 bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] rounded text-[var(--admin-text)] outline-none focus:border-[#A085AB]"
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Crop Aspect Ratio Modal */}
      {croppingIndex !== null && items[croppingIndex] && (
        <div
          className="fixed inset-0 z-[75] bg-black/60 flex items-center justify-center p-4"
          onClick={() => setCroppingIndex(null)}
        >
          <div
            className="max-w-sm w-full bg-[var(--admin-surface)] border border-[var(--admin-border)] rounded-2xl p-5 space-y-4 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-[var(--admin-text)] text-sm">
                {isBn ? 'ছবির অনুপাত ক্রপ করুন' : 'Crop Image Aspect Ratio'}
              </h4>
              <button
                type="button"
                onClick={() => setCroppingIndex(null)}
                className="text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img
              src={items[croppingIndex].url}
              alt={isBn ? 'ক্রপ প্রিভিউ' : 'Crop Preview'}
              className="w-full h-44 object-contain bg-[var(--admin-surface-alt)] rounded-xl"
            />
            <div className="grid grid-cols-3 gap-2">
              {(['1:1', '4:5', '16:9'] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => void handleCrop(croppingIndex, ratio)}
                  className="py-2 rounded-xl bg-[#A085AB] hover:bg-[#C192D6] text-white keep-white font-bold cursor-pointer transition-colors"
                >
                  {ratio}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Central Media Picker Modal */}
      <MediaPickerModal
        isOpen={isPickerOpen}
        multiple={replacingIndex === null}
        defaultFolder="Products"
        selectedUrls={items.map((i) => i.url)}
        lang={lang}
        onClose={() => {
          setIsPickerOpen(false);
          setReplacingIndex(null);
        }}
        onSelect={handlePickerSelect}
      />
    </div>
  );
};
