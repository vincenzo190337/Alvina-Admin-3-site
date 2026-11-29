import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Monitor,
  Moon,
  RotateCcw,
  Sun,
  X,
} from 'lucide-react';
import {
  AppearanceCorners,
  AppearanceDensity,
  AppearanceFont,
  AppearanceMode,
  AppearanceSettings,
  AppearanceTextSize,
  Language,
} from '../types';
import {
  ACCENT_SWATCHES,
  APPEARANCE_PRESETS,
  DARK_BG_PALETTES,
  LIGHT_BG_PALETTES,
} from '../utils/appearanceTheme';

interface CustomizeAppearanceDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppearanceSettings;
  onUpdate: (next: AppearanceSettings) => void;
  onReset: () => void;
  lang: Language;
}

export const CustomizeAppearanceDrawer: React.FC<CustomizeAppearanceDrawerProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdate,
  onReset,
  lang,
}) => {
  const isBn = lang === 'bn';
  const [activeTab, setActiveTab] = useState<'theme' | 'display'>('theme');
  const drawerRef = useRef<HTMLDivElement>(null);
  const customColorInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (drawerRef.current?.contains(target)) return;
      if (target.closest('[data-theme-drawer-trigger="true"]')) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const textSizeMeta: Record<AppearanceTextSize, { label: string; labelBn: string; sizeClass: string }> = {
    small: { label: 'Small', labelBn: 'ছোট', sizeClass: 'text-[11px]' },
    default: { label: 'Default', labelBn: 'ডিফল্ট', sizeClass: 'text-[14px]' },
    large: { label: 'Large', labelBn: 'বড়', sizeClass: 'text-[16px]' },
    xlarge: { label: 'Extra Large', labelBn: 'অতিরিক্ত বড়', sizeClass: 'text-[19px]' },
  };

  const renderToggle = (checked: boolean, onToggle: (next: boolean) => void, labelId: string) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      onClick={() => onToggle(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
        checked
          ? 'bg-[var(--admin-accent)] border-[var(--admin-accent)]'
          : 'bg-[var(--admin-surface-alt)] border-[var(--admin-border)]'
      }`}
    >
      <span
        className={`inline-block h-4.5 w-4.5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-5' : 'translate-x-0.5'
        }`}
      />
    </button>
  );

  return (
    <aside
      ref={drawerRef}
      role="dialog"
      aria-modal="false"
      aria-label={isBn ? 'অ্যাপিয়ারেন্স কাস্টমাইজ করুন' : 'Customize appearance'}
      className="alvina-drawer-panel fixed top-0 right-0 bottom-0 z-[80] w-full sm:w-[370px] flex flex-col bg-[var(--admin-surface)] text-[var(--admin-text)] border-l border-[var(--admin-border)]"
      style={{ boxShadow: '-12px 0 32px rgba(15, 23, 42, 0.10)' }}
    >
      {/* Header */}
      <div className="px-5 pt-4 pb-3 border-b border-[var(--admin-border)] shrink-0">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-bold text-[var(--admin-text)] leading-tight">
              {isBn ? 'অ্যাপিয়ারেন্স কাস্টমাইজ করুন' : 'Customize appearance'}
            </h2>
            <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5">
              {isBn
                ? 'এই ডিভাইসে সংরক্ষিত হয়। পরিবর্তন সাথে সাথেই কার্যকর হয়।'
                : 'Saved on this device. Changes apply instantly.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            className="p-1.5 rounded-lg text-[var(--admin-text-muted)] hover:text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Light / Dark / System Segmented Switch */}
        <div className="mt-3 p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-3 gap-1">
          {(
            [
              { id: 'light' as AppearanceMode, label: isBn ? 'লাইট' : 'Light', icon: Sun },
              { id: 'dark' as AppearanceMode, label: isBn ? 'ডার্ক' : 'Dark', icon: Moon },
              { id: 'system' as AppearanceMode, label: isBn ? 'সিস্টেম' : 'System', icon: Monitor },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = settings.mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onUpdate({ ...settings, mode: item.id })}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Theme / Display Tab Switcher */}
        <div className="mt-2.5 p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-2 gap-1">
          {(
            [
              { id: 'theme' as const, label: isBn ? 'থিম' : 'Theme' },
              { id: 'display' as const, label: isBn ? 'ডিসপ্লে' : 'Display' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1.5 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                    : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
        {activeTab === 'theme' ? (
          <>
            {/* Presets */}
            <section className="space-y-2.5">
              <div>
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'প্রিসেট থিম' : 'Presets'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'একটি লুক নির্বাচন করে নিচে থেকে নিজের মতো সাজান।'
                    : 'Start from a look, then fine-tune anything below.'}
                </p>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {APPEARANCE_PRESETS.map((preset) => {
                  const active = settings.preset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onUpdate({
                          ...settings,
                          preset: preset.id,
                          mode: preset.mode,
                          accent: preset.accent,
                          lightBg: preset.lightBg,
                          darkBg: preset.darkBg,
                        })
                      }
                      className={`group flex flex-col items-center p-1.5 rounded-xl border transition-all cursor-pointer ${
                        active
                          ? 'border-[var(--admin-accent)] bg-[var(--admin-accent-soft)] ring-1 ring-[var(--admin-accent)]'
                          : 'border-[var(--admin-border)] bg-[var(--admin-surface)] hover:border-[var(--admin-accent)]/60'
                      }`}
                    >
                      {/* Mini preview window matching screenshot */}
                      <div
                        className="w-full h-11 rounded-lg p-1 flex gap-1 border border-black/10 overflow-hidden"
                        style={{ backgroundColor: preset.previewBg }}
                      >
                        <div
                          className="w-3 rounded-sm h-full shrink-0"
                          style={{ backgroundColor: preset.previewSidebar }}
                        />
                        <div
                          className="flex-1 rounded-sm p-1 flex flex-col justify-center gap-1"
                          style={{ backgroundColor: preset.previewCard }}
                        >
                          <div
                            className="h-1.5 w-4/5 rounded-full"
                            style={{ backgroundColor: preset.previewBar1 }}
                          />
                          <div
                            className="h-1.5 w-3/5 rounded-full"
                            style={{ backgroundColor: preset.previewBar2 }}
                          />
                        </div>
                      </div>
                      <span className="mt-1 text-[10px] font-semibold text-[var(--admin-text)] truncate w-full text-center">
                        {isBn ? preset.labelBn : preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Accent colour */}
            <section className="space-y-2.5">
              <div>
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'অ্যাকসেন্ট কালার' : 'Accent colour'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'শুধুমাত্র লেখা, বাটন ও মেনুতে অ্যাকসেন্ট রঙ দেখাবে (পেজ সাদা/ডার্ক থাকবে)।'
                    : 'Applies to text, buttons, and menus only (pages stay White or Dark).'}
                </p>
              </div>
              <div className="grid grid-cols-6 gap-y-3 gap-x-1.5">
                {ACCENT_SWATCHES.map((swatch) => {
                  const active = settings.accent === swatch.id;
                  const bgStyle =
                    swatch.id === 'custom'
                      ? { background: swatch.gradient }
                      : swatch.gradient
                        ? { background: swatch.gradient }
                        : { backgroundColor: swatch.hex };

                  if (swatch.id === 'custom') {
                    return (
                      <div key={swatch.id} className="flex flex-col items-center gap-1">
                        <button
                          type="button"
                          onClick={() => customColorInputRef.current?.click()}
                          aria-label={isBn ? 'কাস্টম রঙ' : 'Custom accent colour'}
                          className={`relative w-8 h-8 rounded-full border border-black/15 flex items-center justify-center transition-transform cursor-pointer ${
                            active
                              ? 'ring-2 ring-[var(--admin-text)] ring-offset-2 ring-offset-[var(--admin-surface)] scale-105'
                              : 'hover:scale-105'
                          }`}
                          style={bgStyle}
                        >
                          {active && (
                            <Check className="w-3.5 h-3.5 text-white drop-shadow" />
                          )}
                        </button>
                        <input
                          ref={customColorInputRef}
                          type="color"
                          value={settings.customAccentHex || '#E11D48'}
                          onChange={(e) =>
                            onUpdate({
                              ...settings,
                              accent: 'custom',
                              customAccentHex: e.target.value,
                            })
                          }
                          className="sr-only"
                          aria-hidden="true"
                        />
                        <span className="text-[10px] font-medium text-[var(--admin-text-muted)]">
                          {isBn ? swatch.labelBn : swatch.label}
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div key={swatch.id} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdate({ ...settings, accent: swatch.id })}
                        aria-label={isBn ? swatch.labelBn : swatch.label}
                        className={`relative w-8 h-8 rounded-full border border-black/15 flex items-center justify-center transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[var(--admin-text)] ring-offset-2 ring-offset-[var(--admin-surface)] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={bgStyle}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                      </button>
                      <span className="text-[10px] font-medium text-[var(--admin-text-muted)] truncate max-w-full">
                        {isBn ? swatch.labelBn : swatch.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Light background */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'লাইট ব্যাকগ্রাউন্ড' : 'Light background'}
              </h3>
              <div className="flex items-center gap-4">
                {LIGHT_BG_PALETTES.map((bgOpt) => {
                  const active = settings.lightBg === bgOpt.id;
                  return (
                    <div key={bgOpt.id} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...settings,
                            lightBg: bgOpt.id,
                            mode: settings.mode === 'dark' ? 'light' : settings.mode,
                          })
                        }
                        aria-label={isBn ? bgOpt.labelBn : bgOpt.label}
                        className={`w-9 h-9 rounded-full border border-slate-300 flex items-center justify-center transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[var(--admin-text)] ring-offset-2 ring-offset-[var(--admin-surface)] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: bgOpt.swatchHex }}
                      >
                        {active && <Check className="w-4 h-4 text-slate-900" />}
                      </button>
                      <span className="text-[10px] font-medium text-[var(--admin-text-muted)]">
                        {isBn ? bgOpt.labelBn : bgOpt.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Dark background */}
            <section className="space-y-2.5">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'ডার্ক ব্যাকগ্রাউন্ড' : 'Dark background'}
              </h3>
              <div className="flex items-center gap-4">
                {DARK_BG_PALETTES.map((bgOpt) => {
                  const active = settings.darkBg === bgOpt.id;
                  return (
                    <div key={bgOpt.id} className="flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdate({
                            ...settings,
                            darkBg: bgOpt.id,
                            mode: settings.mode === 'light' ? 'dark' : settings.mode,
                          })
                        }
                        aria-label={isBn ? bgOpt.labelBn : bgOpt.label}
                        className={`w-9 h-9 rounded-full border border-slate-600 flex items-center justify-center transition-transform cursor-pointer ${
                          active
                            ? 'ring-2 ring-[var(--admin-text)] ring-offset-2 ring-offset-[var(--admin-surface)] scale-105'
                            : 'hover:scale-105'
                        }`}
                        style={{ backgroundColor: bgOpt.swatchHex }}
                      >
                        {active && <Check className="w-4 h-4 text-white" />}
                      </button>
                      <span className="text-[10px] font-medium text-[var(--admin-text-muted)]">
                        {isBn ? bgOpt.labelBn : bgOpt.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        ) : (
          <>
            {/* Text size */}
            <section className="space-y-2">
              <div>
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'লেখার আকার (Text size)' : 'Text size'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'পুরো অ্যাপের লেখা বড় বা ছোট করে; লেআউট ঠিক থাকে।'
                    : 'Scales text across the app; layouts keep their shape.'}
                </p>
              </div>
              <div className="p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-4 gap-1">
                {(['small', 'default', 'large', 'xlarge'] as AppearanceTextSize[]).map((sz) => {
                  const active = settings.textSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => onUpdate({ ...settings, textSize: sz })}
                      className={`h-10 rounded-lg font-semibold flex items-center justify-center transition-colors cursor-pointer ${textSizeMeta[sz].sizeClass} ${
                        active
                          ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                          : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      Aa
                    </button>
                  );
                })}
              </div>
              <div className="text-[11px] text-[var(--admin-text-muted)] font-medium">
                {isBn
                  ? textSizeMeta[settings.textSize].labelBn
                  : textSizeMeta[settings.textSize].label}
              </div>
            </section>

            {/* Density */}
            <section className="space-y-2">
              <div>
                <h3 className="text-xs font-bold text-[var(--admin-text)]">
                  {isBn ? 'ডেনসিটি (Density)' : 'Density'}
                </h3>
                <p className="text-[11px] text-[var(--admin-text-muted)]">
                  {isBn
                    ? 'বাটন, রো ও কার্ডের চারপাশের ফাঁকা জায়গা নিয়ন্ত্রণ করে।'
                    : 'How much space sits around buttons, rows and cards.'}
                </p>
              </div>
              <div className="p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'compact' as AppearanceDensity, label: isBn ? 'কমপ্যাক্ট' : 'Compact' },
                    { id: 'default' as AppearanceDensity, label: isBn ? 'ডিফল্ট' : 'Default' },
                    { id: 'roomy' as AppearanceDensity, label: isBn ? 'রুমী (খোলা)' : 'Roomy' },
                  ] as const
                ).map((item) => {
                  const active = settings.density === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdate({ ...settings, density: item.id })}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                          : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Corners */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'কর্নার স্টাইল (Corners)' : 'Corners'}
              </h3>
              <div className="p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'square' as AppearanceCorners, label: isBn ? 'স্কয়ার' : 'Square' },
                    { id: 'subtle' as AppearanceCorners, label: isBn ? 'হালকা' : 'Subtle' },
                    { id: 'default' as AppearanceCorners, label: isBn ? 'ডিফল্ট' : 'Default' },
                    { id: 'soft' as AppearanceCorners, label: isBn ? 'সফট' : 'Soft' },
                    { id: 'round' as AppearanceCorners, label: isBn ? 'রাউন্ড' : 'Round' },
                  ] as const
                ).map((item) => {
                  const active = settings.corners === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdate({ ...settings, corners: item.id })}
                      className={`py-2 px-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                          : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Font */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'ফন্ট (Font)' : 'Font'}
              </h3>
              <div className="p-1 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'default' as AppearanceFont, label: isBn ? 'অ্যাপ ডিফল্ট' : 'App default' },
                    { id: 'manrope' as AppearanceFont, label: 'Manrope' },
                    { id: 'system' as AppearanceFont, label: isBn ? 'সিস্টেম' : 'System' },
                  ] as const
                ).map((item) => {
                  const active = settings.font === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onUpdate({ ...settings, font: item.id })}
                      className={`py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--admin-surface)] text-[var(--admin-text)] shadow-sm border border-[var(--admin-border)]'
                          : 'text-[var(--admin-text-muted)] hover:text-[var(--admin-text)]'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Sidebar */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'সাইডবার (Sidebar)' : 'Sidebar'}
              </h3>
              <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                <div id="appearance-section-labels" className="min-w-0">
                  <div className="text-xs font-bold text-[var(--admin-text)]">
                    {isBn ? 'সেকশন লেবেল' : 'Section labels'}
                  </div>
                  <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-snug">
                    {isBn
                      ? 'সাইডবার মেনুকে Operations, Growth ও Business Control গ্রুপে ভাগ করুন।'
                      : 'Group sidebar items under Operations, Growth, and Business Control.'}
                  </p>
                </div>
                {renderToggle(
                  settings.sidebarSectionLabels,
                  (val) => onUpdate({ ...settings, sidebarSectionLabels: val }),
                  'appearance-section-labels'
                )}
              </div>
            </section>

            {/* Accessibility */}
            <section className="space-y-2">
              <h3 className="text-xs font-bold text-[var(--admin-text)]">
                {isBn ? 'অ্যাক্সেসিবিলিটি (Accessibility)' : 'Accessibility'}
              </h3>
              <div className="space-y-2">
                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                  <div id="appearance-high-contrast" className="min-w-0">
                    <div className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn ? 'হাই কনট্রাস্ট' : 'High contrast'}
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-snug">
                      {isBn
                        ? 'সেকেন্ডারি লেখা ও বর্ডার আরও স্পষ্ট করুন।'
                        : 'Darker secondary text and stronger borders.'}
                    </p>
                  </div>
                  {renderToggle(
                    settings.highContrast,
                    (val) => onUpdate({ ...settings, highContrast: val }),
                    'appearance-high-contrast'
                  )}
                </div>

                <div className="p-3 rounded-xl bg-[var(--admin-surface-alt)] border border-[var(--admin-border)] flex items-center justify-between gap-3">
                  <div id="appearance-reduce-motion" className="min-w-0">
                    <div className="text-xs font-bold text-[var(--admin-text)]">
                      {isBn ? 'রিডিউস মোশন' : 'Reduce motion'}
                    </div>
                    <p className="text-[11px] text-[var(--admin-text-muted)] mt-0.5 leading-snug">
                      {isBn
                        ? 'স্লাইড, ফেড ও অ্যানিমেশন বন্ধ রাখুন।'
                        : 'Turn off slides, fades and other animation.'}
                    </p>
                  </div>
                  {renderToggle(
                    settings.reduceMotion,
                    (val) => onUpdate({ ...settings, reduceMotion: val }),
                    'appearance-reduce-motion'
                  )}
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Footer */}
      <div className="px-5 py-3 border-t border-[var(--admin-border)] bg-[var(--admin-surface)] flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onReset()}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[var(--admin-text)] hover:bg-[var(--admin-surface-alt)] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{isBn ? 'রিসেট করুন' : 'Reset all'}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-opacity hover:opacity-90 cursor-pointer"
          style={{
            backgroundColor: 'var(--admin-accent)',
            color: 'var(--admin-accent-contrast, #FFFFFF)',
            borderColor: 'var(--admin-accent)',
          }}
        >
          {isBn ? 'সম্পন্ন' : 'Done'}
        </button>
      </div>
    </aside>
  );
};
