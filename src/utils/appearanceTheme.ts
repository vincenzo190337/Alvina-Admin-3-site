import {
  AppearanceAccentId,
  AppearanceCorners,
  AppearanceDarkBgId,
  AppearanceDensity,
  AppearanceFont,
  AppearanceLightBgId,
  AppearancePresetId,
  AppearanceSettings,
  AppearanceTextSize,
} from '../types';

export const APPEARANCE_STORAGE_KEY = 'alvina_appearance_settings';

export const DEFAULT_APPEARANCE_SETTINGS: AppearanceSettings = {
  mode: 'system',
  preset: 'default',
  accent: 'rose',
  customAccentHex: '#E11D48',
  lightBg: 'clean',
  darkBg: 'dim',
  textSize: 'default',
  density: 'default',
  corners: 'default',
  font: 'default',
  sidebarSectionLabels: false,
  highContrast: false,
  reduceMotion: false,
};

export interface AppearancePresetMeta {
  id: AppearancePresetId;
  label: string;
  labelBn: string;
  mode: 'light' | 'dark';
  accent: AppearanceAccentId;
  lightBg: AppearanceLightBgId;
  darkBg: AppearanceDarkBgId;
  previewBg: string;
  previewSidebar: string;
  previewCard: string;
  previewBar1: string;
  previewBar2: string;
}

export const APPEARANCE_PRESETS: AppearancePresetMeta[] = [
  {
    id: 'default',
    label: 'Default',
    labelBn: 'ডিফল্ট',
    mode: 'light',
    accent: 'brand',
    lightBg: 'clean',
    darkBg: 'black',
    previewBg: '#FFFFFF',
    previewSidebar: '#FFFFFF',
    previewCard: '#FFFFFF',
    previewBar1: '#4C1D95',
    previewBar2: '#C4B5FD',
  },
  {
    id: 'classic',
    label: 'Classic',
    labelBn: 'ক্ল্যাসিক',
    mode: 'light',
    accent: 'mono',
    lightBg: 'clean',
    darkBg: 'dark',
    previewBg: '#F8FAFC',
    previewSidebar: '#FFFFFF',
    previewCard: '#FFFFFF',
    previewBar1: '#0F172A',
    previewBar2: '#CBD5E1',
  },
  {
    id: 'ocean',
    label: 'Ocean',
    labelBn: 'ওশান',
    mode: 'light',
    accent: 'blue',
    lightBg: 'clean',
    darkBg: 'dim',
    previewBg: '#FFFFFF',
    previewSidebar: '#FFFFFF',
    previewCard: '#FFFFFF',
    previewBar1: '#2563EB',
    previewBar2: '#93C5FD',
  },
  {
    id: 'forest',
    label: 'Forest',
    labelBn: 'ফরেস্ট',
    mode: 'light',
    accent: 'green',
    lightBg: 'clean',
    darkBg: 'dark',
    previewBg: '#FFFFFF',
    previewSidebar: '#FFFFFF',
    previewCard: '#FFFFFF',
    previewBar1: '#15803D',
    previewBar2: '#86EFAC',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    labelBn: 'সানসেট',
    mode: 'light',
    accent: 'orange',
    lightBg: 'clean',
    darkBg: 'dark',
    previewBg: '#FFFFFF',
    previewSidebar: '#FFFFFF',
    previewCard: '#FFFFFF',
    previewBar1: '#EA580C',
    previewBar2: '#FDBA74',
  },
  {
    id: 'dusk',
    label: 'Dusk',
    labelBn: 'ডাস্ক',
    mode: 'dark',
    accent: 'indigo',
    lightBg: 'cool',
    darkBg: 'dim',
    previewBg: '#162032',
    previewSidebar: '#0F172A',
    previewCard: '#1E293B',
    previewBar1: '#818CF8',
    previewBar2: '#475569',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    labelBn: 'মিডনাইট',
    mode: 'dark',
    accent: 'teal',
    lightBg: 'neutral',
    darkBg: 'black',
    previewBg: '#050507',
    previewSidebar: '#0A0A0D',
    previewCard: '#111116',
    previewBar1: '#2DD4BF',
    previewBar2: '#1F2937',
  },
];

export interface AccentSwatchMeta {
  id: AppearanceAccentId;
  label: string;
  labelBn: string;
  hex: string;
  darkHex: string;
  hoverHex: string;
  gradient?: string;
}

export const ACCENT_SWATCHES: AccentSwatchMeta[] = [
  {
    id: 'brand',
    label: 'Brand',
    labelBn: 'ব্র্যান্ড',
    hex: '#0F766E',
    darkHex: '#2DD4BF',
    hoverHex: '#115E59',
    gradient: 'linear-gradient(135deg, #0F766E 0%, #312E81 65%, #701A75 100%)',
  },
  { id: 'mono', label: 'Mono', labelBn: 'মনো', hex: '#0F172A', darkHex: '#E2E8F0', hoverHex: '#1E293B' },
  { id: 'blue', label: 'Blue', labelBn: 'নীল', hex: '#2563EB', darkHex: '#60A5FA', hoverHex: '#1D4ED8' },
  { id: 'indigo', label: 'Indigo', labelBn: 'ইন্ডিগো', hex: '#4F46E5', darkHex: '#818CF8', hoverHex: '#4338CA' },
  { id: 'violet', label: 'Violet', labelBn: 'ভায়োলেট', hex: '#7C3AED', darkHex: '#A78BFA', hoverHex: '#6D28D9' },
  { id: 'rose', label: 'Rose', labelBn: 'রোজ', hex: '#E11D48', darkHex: '#FB7185', hoverHex: '#BE123C' },
  { id: 'orange', label: 'Orange', labelBn: 'অরেঞ্জ', hex: '#EA580C', darkHex: '#FB923C', hoverHex: '#C2410C' },
  { id: 'amber', label: 'Amber', labelBn: 'অ্যাম্বার', hex: '#B45309', darkHex: '#FBBF24', hoverHex: '#92400E' },
  { id: 'green', label: 'Green', labelBn: 'সবুজ', hex: '#15803D', darkHex: '#4ADE80', hoverHex: '#166534' },
  { id: 'teal', label: 'Teal', labelBn: 'টিল', hex: '#0F766E', darkHex: '#2DD4BF', hoverHex: '#115E59' },
  { id: 'graphite', label: 'Graphite', labelBn: 'গ্রাফাইট', hex: '#334155', darkHex: '#94A3B8', hoverHex: '#1E293B' },
  {
    id: 'custom',
    label: 'Custom',
    labelBn: 'কাস্টম',
    hex: '#E11D48',
    darkHex: '#FB7185',
    hoverHex: '#BE123C',
    gradient: 'conic-gradient(#EF4444, #F59E0B, #10B981, #3B82F6, #8B5CF6, #EC4899, #EF4444)',
  },
];

export interface BackgroundSwatchMeta<T extends string> {
  id: T;
  label: string;
  labelBn: string;
  swatchHex: string;
  bg: string;
  surface: string;
  surfaceAlt: string;
  sidebar: string;
  header: string;
  border: string;
  borderStrong: string;
  text: string;
  textMuted: string;
  textMutedStrong: string;
}

export const LIGHT_BG_PALETTES: BackgroundSwatchMeta<AppearanceLightBgId>[] = [
  {
    id: 'clean',
    label: 'Clean',
    labelBn: 'ক্লিন',
    swatchHex: '#FFFFFF',
    bg: '#FFFFFF',
    surface: '#FFFFFF',
    surfaceAlt: '#F8FAFC',
    sidebar: '#FFFFFF',
    header: '#FFFFFF',
    border: '#E2E8F0',
    borderStrong: '#94A3B8',
    text: '#0F172A',
    textMuted: '#64748B',
    textMutedStrong: '#334155',
  },
  {
    id: 'neutral',
    label: 'Neutral',
    labelBn: 'নিউট্রাল',
    swatchHex: '#F3F4F6',
    bg: '#F8FAFC',
    surface: '#FFFFFF',
    surfaceAlt: '#F1F5F9',
    sidebar: '#FFFFFF',
    header: '#FFFFFF',
    border: '#E2E8F0',
    borderStrong: '#94A3B8',
    text: '#0F172A',
    textMuted: '#64748B',
    textMutedStrong: '#334155',
  },
  {
    id: 'warm',
    label: 'Warm',
    labelBn: 'ওয়ার্ম',
    swatchHex: '#F7F3EA',
    bg: '#FAF7F0',
    surface: '#FFFDF8',
    surfaceAlt: '#F3EEE3',
    sidebar: '#FFFDF9',
    header: '#FFFDF9',
    border: '#E7E0D0',
    borderStrong: '#B5A88F',
    text: '#1C1917',
    textMuted: '#78716C',
    textMutedStrong: '#44403C',
  },
  {
    id: 'cool',
    label: 'Cool',
    labelBn: 'কুল',
    swatchHex: '#EDF2FB',
    bg: '#EFF4FC',
    surface: '#FFFFFF',
    surfaceAlt: '#E6EEFA',
    sidebar: '#F8FAFF',
    header: '#F8FAFF',
    border: '#D5E1F2',
    borderStrong: '#8FA8CC',
    text: '#0F172A',
    textMuted: '#5B6E8C',
    textMutedStrong: '#334155',
  },
];

export const DARK_BG_PALETTES: BackgroundSwatchMeta<AppearanceDarkBgId>[] = [
  {
    id: 'dark',
    label: 'Dark',
    labelBn: 'ডার্ক',
    swatchHex: '#18181B',
    bg: '#121316',
    surface: '#1C1D22',
    surfaceAlt: '#17181C',
    sidebar: '#17181C',
    header: '#17181C',
    border: '#2D2F38',
    borderStrong: '#525866',
    text: '#F8FAFC',
    textMuted: '#9CA3AF',
    textMutedStrong: '#CBD5E1',
  },
  {
    id: 'dim',
    label: 'Dim',
    labelBn: 'ডিম',
    swatchHex: '#162032',
    bg: '#0F172A',
    surface: '#1E293B',
    surfaceAlt: '#162032',
    sidebar: '#162032',
    header: '#162032',
    border: '#334155',
    borderStrong: '#64748B',
    text: '#F8FAFC',
    textMuted: '#94A3B8',
    textMutedStrong: '#CBD5E1',
  },
  {
    id: 'black',
    label: 'Black',
    labelBn: 'ব্ল্যাক',
    swatchHex: '#050507',
    bg: '#050507',
    surface: '#0D0E12',
    surfaceAlt: '#14151B',
    sidebar: '#08090C',
    header: '#08090C',
    border: '#262830',
    borderStrong: '#52525B',
    text: '#FAFAFA',
    textMuted: '#A1A1AA',
    textMutedStrong: '#D4D4D8',
  },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const norm =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(norm, 16);
  if (Number.isNaN(num)) return { r: 225, g: 29, b: 72 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function getLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function loadStoredAppearanceSettings(fallbackMode?: 'light' | 'dark' | 'system'): AppearanceSettings {
  try {
    const raw = localStorage.getItem(APPEARANCE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        return {
          ...DEFAULT_APPEARANCE_SETTINGS,
          ...parsed,
        };
      }
    }
  } catch {}
  return {
    ...DEFAULT_APPEARANCE_SETTINGS,
    mode: fallbackMode || DEFAULT_APPEARANCE_SETTINGS.mode,
  };
}

export function saveStoredAppearanceSettings(settings: AppearanceSettings): void {
  try {
    localStorage.setItem(APPEARANCE_STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

export function applyAppearanceToDocument(settings: AppearanceSettings, osPrefersDark: boolean): boolean {
  const root = document.documentElement;
  const body = document.body;
  const isDark =
    settings.mode === 'dark' ? true : settings.mode === 'light' ? false : osPrefersDark;

  const swatch = ACCENT_SWATCHES.find((s) => s.id === settings.accent) || ACCENT_SWATCHES[5];
  const rawHex =
    settings.accent === 'custom' && settings.customAccentHex
      ? settings.customAccentHex
      : isDark
        ? swatch.darkHex
        : swatch.hex;

  const isLightAccent = getLuminance(rawHex) > 0.62;
  const contrastText = isLightAccent ? '#0F172A' : '#FFFFFF';
  const softBg = rgba(rawHex, isDark ? 0.16 : 0.1);
  const clickBg = rgba(rawHex, isDark ? 0.28 : 0.18);
  const borderAccent = rgba(rawHex, isDark ? 0.48 : 0.38);
  const hoverBg = rgba(rawHex, isDark ? 0.2 : 0.12);
  const neutralSurfaceBg = isDark ? '#1E293B' : '#F8FAFC';
  const neutralSurfaceAltBg = isDark ? '#162032' : '#F1F5F9';

  const surfacePalette = isDark
    ? DARK_BG_PALETTES.find((p) => p.id === settings.darkBg) || DARK_BG_PALETTES[1]
    : LIGHT_BG_PALETTES.find((p) => p.id === settings.lightBg) || LIGHT_BG_PALETTES[0];

  const resolvedBorder = settings.highContrast ? surfacePalette.borderStrong : surfacePalette.border;
  const resolvedMuted = settings.highContrast ? surfacePalette.textMutedStrong : surfacePalette.textMuted;

  const themeClasses = [
    'theme-white',
    'theme-system',
    'theme-cream',
    'theme-alvina-neutral',
    'theme-alvina-plum',
    'theme-sapphire-night',
    'theme-emerald-boutique',
    'theme-obsidian-gold',
    'theme-rose-daylight',
    'theme-clean-white',
    'theme-light',
    'theme-dark',
  ];

  root.classList.remove(...themeClasses);
  body.classList.remove(...themeClasses);

  const modeClass = settings.mode === 'system' ? 'theme-system' : isDark ? 'theme-dark' : 'theme-white';
  const polarityClass = isDark ? 'theme-dark' : 'theme-light';
  root.classList.add(modeClass, polarityClass);
  body.classList.add(modeClass, polarityClass);

  const setVar = (name: string, val: string) => {
    root.style.setProperty(name, val);
    body.style.setProperty(name, val);
  };

  setVar('--admin-accent', rawHex);
  setVar('--admin-accent-hover', isDark ? rgba(rawHex, 0.85) : swatch.hoverHex || rawHex);
  setVar('--admin-accent-pressed', clickBg);
  setVar('--admin-accent-soft', softBg);
  setVar('--admin-accent-contrast', contrastText);

  // Page/container soft surfaces stay neutral White/Dark so Accent color NEVER colors dashboard pages;
  // Accent color applies strictly to text, buttons, and menus.
  setVar('--admin-pink-soft', neutralSurfaceBg);
  setVar('--admin-pink-click', clickBg);
  setVar('--admin-pink-border', borderAccent);
  setVar('--admin-pink-text', rawHex);
  setVar('--admin-soft-navy-bg', neutralSurfaceBg);
  setVar('--admin-soft-navy-pressed', neutralSurfaceAltBg);
  setVar('--admin-pressed-neutral', neutralSurfaceAltBg);
  setVar('--admin-info-bg', neutralSurfaceBg);
  setVar('--admin-info-text', rawHex);
  setVar('--admin-info-border', resolvedBorder);

  // Sidebar & Menu Highlights follow Accent Color
  setVar('--admin-menu-hover-bg', hoverBg);
  setVar('--admin-menu-hover-border', borderAccent);
  setVar('--admin-menu-hover-text', isDark ? '#FFFFFF' : rawHex);
  setVar('--admin-menu-active-bg', clickBg);
  setVar('--admin-menu-active-border', rawHex);
  setVar('--admin-menu-active-text', isDark ? '#FFFFFF' : rawHex);

  // Pure White or Clean Dark Page Canvas & Surfaces
  setVar('--admin-bg', surfacePalette.bg);
  setVar('--admin-surface', surfacePalette.surface);
  setVar('--admin-surface-alt', surfacePalette.surfaceAlt);
  setVar('--admin-sidebar', surfacePalette.sidebar);
  setVar('--admin-header', surfacePalette.header);
  setVar('--admin-border', resolvedBorder);
  setVar('--admin-text', surfacePalette.text);
  setVar('--admin-text-muted', resolvedMuted);
  setVar('--admin-soft-bg', neutralSurfaceBg);
  setVar('--admin-soft-text', rawHex);

  setVar('--alv-accent', rawHex);
  setVar('--alv-bg', surfacePalette.bg);
  setVar('--alv-surface', surfacePalette.surface);
  setVar('--alv-sidebar', surfacePalette.sidebar);
  setVar('--alv-header', surfacePalette.header);

  const textScaleMap: Record<AppearanceTextSize, string> = {
    small: '14.5px',
    default: '16px',
    large: '17.2px',
    xlarge: '18.5px',
  };
  root.style.fontSize = textScaleMap[settings.textSize] || '16px';

  const fontMap: Record<AppearanceFont, string> = {
    default: "'Plus Jakarta Sans', 'Hind Siliguri', system-ui, sans-serif",
    manrope: "'Manrope', 'Hind Siliguri', system-ui, sans-serif",
    system: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
  };
  setVar('--alvina-font-family', fontMap[settings.font] || fontMap.default);

  const cornerCardMap: Record<AppearanceCorners, string> = {
    square: '2px',
    subtle: '6px',
    default: '14px',
    soft: '20px',
    round: '26px',
  };
  const cornerCtrlMap: Record<AppearanceCorners, string> = {
    square: '2px',
    subtle: '5px',
    default: '10px',
    soft: '14px',
    round: '9999px',
  };
  setVar('--alvina-radius-card', cornerCardMap[settings.corners] || '14px');
  setVar('--alvina-radius-control', cornerCtrlMap[settings.corners] || '10px');

  const densityPadMap: Record<AppearanceDensity, string> = {
    compact: '0.5rem',
    default: '0.875rem',
    roomy: '1.35rem',
  };
  setVar('--alvina-density-pad', densityPadMap[settings.density] || '0.875rem');

  root.setAttribute('data-density', settings.density);
  root.setAttribute('data-corners', settings.corners);
  root.setAttribute('data-high-contrast', String(Boolean(settings.highContrast)));
  root.setAttribute('data-reduce-motion', String(Boolean(settings.reduceMotion)));

  return isDark;
}
