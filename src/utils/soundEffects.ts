import { notificationService } from '../services/notifications/notificationsService';

export type NotificationSoundId = 'chime' | 'bell' | 'pop' | 'harp' | 'pulse';

export interface NotificationSoundPreset {
  id: NotificationSoundId;
  labelEn: string;
  labelBn: string;
  descEn: string;
  descBn: string;
}

export const NOTIFICATION_SOUND_PRESETS: NotificationSoundPreset[] = [
  {
    id: 'chime',
    labelEn: 'Crystal Chime',
    labelBn: 'ক্রিস্টাল চাইম',
    descEn: 'Soft ascending chime',
    descBn: 'মসৃণ মৃদু চাইম সাউন্ড',
  },
  {
    id: 'bell',
    labelEn: 'Classic Bell',
    labelBn: 'ক্ল্যাসিক বেল',
    descEn: 'Crisp boutique desk bell',
    descBn: 'স্পষ্ট বুটিক ডেস্ক বেল',
  },
  {
    id: 'pop',
    labelEn: 'Modern Pop',
    labelBn: 'মডার্ন পপ',
    descEn: 'Quick clean double pop',
    descBn: 'দ্রুত ডাবল পপ টোন',
  },
  {
    id: 'harp',
    labelEn: 'Royal Harp',
    labelBn: 'রয়্যাল হার্প',
    descEn: 'Warm 4-note arpeggio',
    descBn: 'উষ্ণ ৪-নোট সুরেলা ধ্বনি',
  },
  {
    id: 'pulse',
    labelEn: 'Minimal Pulse',
    labelBn: 'মিনিমাল পালস',
    descEn: 'Subtle dual tap alert',
    descBn: 'হালকা ডুয়েল ট্যাপ অ্যালার্ট',
  },
];

// Web Audio API sound effects generator (100% self-contained, no audio assets required)
export interface SoundPreferencesSnapshot {
  muted: boolean;
  volume: number;
  selectedSound: NotificationSoundId;
}

const MUTED_STORAGE_KEY = 'alvina_sound_muted';
const VOLUME_STORAGE_KEY = 'alvina_sound_volume';
const SELECTED_SOUND_STORAGE_KEY = 'alvina_sound_selected';
const SCOPED_PREFIX = 'alvina_sound_prefs_';
const DUPLICATE_COOLDOWN_MS = 280;

type SoundListener = (state: SoundPreferencesSnapshot) => void;

const VALID_SOUND_IDS = new Set<NotificationSoundId>(['chime', 'bell', 'pop', 'harp', 'pulse']);

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 75;
  private selectedSound: NotificationSoundId = 'chime';
  private accountScope: string = 'default';
  private listeners = new Set<SoundListener>();
  private lastPlayedAt: number = 0;
  private lastOrderSoundAt: number = 0;
  private lastCartSoundAt: number = 0;

  constructor() {
    this.loadPreferences();
  }

  private getScopedKey(): string {
    return `${SCOPED_PREFIX}${this.accountScope || 'default'}`;
  }

  private normalizeSoundId(val: unknown): NotificationSoundId {
    if (typeof val === 'string' && VALID_SOUND_IDS.has(val as NotificationSoundId)) {
      return val as NotificationSoundId;
    }
    return 'chime';
  }

  private loadPreferences(): void {
    try {
      const scopedRaw = localStorage.getItem(this.getScopedKey());
      if (scopedRaw) {
        const parsed = JSON.parse(scopedRaw);
        this.isMuted = Boolean(parsed.muted);
        this.volume = this.clampVolume(typeof parsed.volume === 'number' ? parsed.volume : 75);
        this.selectedSound = this.normalizeSoundId(
          parsed.selectedSound || localStorage.getItem(SELECTED_SOUND_STORAGE_KEY)
        );
        return;
      }

      const savedMuted = localStorage.getItem(MUTED_STORAGE_KEY);
      const savedVol = localStorage.getItem(VOLUME_STORAGE_KEY);
      const savedSound = localStorage.getItem(SELECTED_SOUND_STORAGE_KEY);
      const prefs = notificationService.getPreferences();

      this.isMuted = savedMuted !== null ? savedMuted === 'true' : prefs.soundAlerts === false;
      this.volume = savedVol !== null ? this.clampVolume(Number(savedVol)) : 75;
      this.selectedSound = this.normalizeSoundId(savedSound);
    } catch {
      this.isMuted = false;
      this.volume = 75;
      this.selectedSound = 'chime';
    }
  }

  private persistPreferences(): void {
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, String(this.isMuted));
      localStorage.setItem(VOLUME_STORAGE_KEY, String(this.volume));
      localStorage.setItem(SELECTED_SOUND_STORAGE_KEY, this.selectedSound);
      localStorage.setItem(
        this.getScopedKey(),
        JSON.stringify({
          muted: this.isMuted,
          volume: this.volume,
          selectedSound: this.selectedSound,
        })
      );
      const prefs = notificationService.getPreferences();
      const shouldEnableAlerts = !this.isMuted && this.volume > 0;
      if (prefs.soundAlerts !== shouldEnableAlerts) {
        notificationService.savePreferences({
          ...prefs,
          soundAlerts: shouldEnableAlerts,
        });
      }
    } catch {
      // ignore storage quota errors
    }
  }

  private clampVolume(val: number): number {
    if (!Number.isFinite(val)) return 75;
    return Math.min(100, Math.max(0, Math.round(val)));
  }

  private notify(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => {
      try {
        fn(snap);
      } catch {
        // ignore subscriber errors
      }
    });
  }

  public setAccountScope(scope: string): void {
    const clean = (scope || 'default').trim().toLowerCase().replace(/\s+/g, '_');
    if (clean === this.accountScope) return;
    this.accountScope = clean;
    this.loadPreferences();
    this.notify();
  }

  public getSnapshot(): SoundPreferencesSnapshot {
    return {
      muted: this.isMuted || this.volume <= 0,
      volume: this.volume,
      selectedSound: this.selectedSound,
    };
  }

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private canPlaySound(bypassCooldown = false): boolean {
    if (this.isMuted || this.volume <= 0) return false;
    if (!bypassCooldown) {
      try {
        const prefs = notificationService.getPreferences();
        if (prefs.soundAlerts === false) return false;
      } catch {
        // fallback to internal flag
      }
      const now = Date.now();
      if (now - this.lastPlayedAt < DUPLICATE_COOLDOWN_MS) {
        return false;
      }
      this.lastPlayedAt = now;
    }
    return true;
  }

  private getContext(bypassCooldown = false): AudioContext | null {
    if (!this.canPlaySound(bypassCooldown)) return null;
    try {
      if (typeof window === 'undefined') return null;
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private scaleGain(baseGain: number): number {
    const scaled = baseGain * (this.volume / 100);
    return Math.max(0.002, scaled);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'sine',
    peakGain: number = 0.16,
    rampToFreq?: number
  ) {
    const start = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (rampToFreq) {
      osc.frequency.exponentialRampToValueAtTime(rampToFreq, start + duration * 0.65);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(this.scaleGain(peakGain), start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  public toggleMute(): boolean {
    if (this.isMuted || this.volume === 0) {
      this.isMuted = false;
      if (this.volume === 0) {
        this.volume = 65;
      }
    } else {
      this.isMuted = true;
    }
    this.persistPreferences();
    this.notify();
    return this.isMuted;
  }

  public setMuted(muted: boolean): boolean {
    this.isMuted = Boolean(muted);
    if (!this.isMuted && this.volume === 0) {
      this.volume = 65;
    }
    this.persistPreferences();
    this.notify();
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted || this.volume <= 0;
  }

  public setVolume(nextVolume: number): number {
    const clamped = this.clampVolume(nextVolume);
    this.volume = clamped;
    this.isMuted = clamped === 0;
    this.persistPreferences();
    this.notify();
    return this.volume;
  }

  public getVolume(): number {
    return this.volume;
  }

  public getSelectedNotificationSound(): NotificationSoundId {
    return this.selectedSound;
  }

  public setSelectedNotificationSound(id: NotificationSoundId): NotificationSoundId {
    this.selectedSound = this.normalizeSoundId(id);
    this.persistPreferences();
    this.notify();
    return this.selectedSound;
  }

  public previewNotificationSound(id: NotificationSoundId): void {
    const chosen = this.normalizeSoundId(id);
    this.setSelectedNotificationSound(chosen);
    // Unmute temporarily if volume is 0 so user can hear preview when clicking preset
    if (this.isMuted) {
      this.isMuted = false;
      if (this.volume === 0) this.volume = 70;
      this.persistPreferences();
      this.notify();
    }
    this.playPresetSound(chosen, true);
  }

  // Sync mute state if changed from Settings > Notification Preferences
  public syncFromNotificationPref(soundAlertsEnabled: boolean): void {
    const nextMuted = !soundAlertsEnabled;
    if (nextMuted === this.isMuted) return;
    this.isMuted = nextMuted;
    if (!nextMuted && this.volume === 0) {
      this.volume = 65;
    }
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, String(this.isMuted));
      localStorage.setItem(VOLUME_STORAGE_KEY, String(this.volume));
      localStorage.setItem(SELECTED_SOUND_STORAGE_KEY, this.selectedSound);
      localStorage.setItem(
        this.getScopedKey(),
        JSON.stringify({ muted: this.isMuted, volume: this.volume, selectedSound: this.selectedSound })
      );
    } catch {
      // ignore
    }
    this.notify();
  }

  private playPresetSound(presetId: NotificationSoundId, bypassCooldown = false): void {
    const ctx = this.getContext(bypassCooldown);
    if (!ctx) return;
    try {
      switch (presetId) {
        case 'chime':
          this.playTone(ctx, 523.25, 0, 0.18, 'sine', 0.16);
          this.playTone(ctx, 659.25, 0.08, 0.22, 'sine', 0.18);
          this.playTone(ctx, 783.99, 0.16, 0.28, 'triangle', 0.14);
          break;
        case 'bell':
          this.playTone(ctx, 880, 0, 0.45, 'triangle', 0.22);
          this.playTone(ctx, 1760, 0.02, 0.4, 'sine', 0.12);
          break;
        case 'pop':
          this.playTone(ctx, 440, 0, 0.1, 'sine', 0.2, 660);
          this.playTone(ctx, 660, 0.1, 0.14, 'sine', 0.22, 920);
          break;
        case 'harp':
          this.playTone(ctx, 659.25, 0, 0.22, 'triangle', 0.14);
          this.playTone(ctx, 830.61, 0.06, 0.22, 'triangle', 0.15);
          this.playTone(ctx, 987.77, 0.12, 0.24, 'triangle', 0.16);
          this.playTone(ctx, 1318.51, 0.18, 0.34, 'sine', 0.18);
          break;
        case 'pulse':
          this.playTone(ctx, 698.46, 0, 0.11, 'sine', 0.16);
          this.playTone(ctx, 698.46, 0.14, 0.14, 'sine', 0.18);
          break;
      }
    } catch {
      // ignore audio errors
    }
  }

  // Barcode Scanner Beep Sound
  public playBeep() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      this.playTone(ctx, 1760, 0, 0.08, 'sine', 0.12);
    } catch {
      // ignore
    }
  }

  // Cash Register "Ching-Ching!" Success Sound
  public playCashRegister() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      this.playTone(ctx, 987.77, 0, 0.35, 'triangle', 0.24);
      this.playTone(ctx, 1975.53, 0.09, 0.46, 'sine', 0.28);
      this.playTone(ctx, 2637.02, 0.15, 0.45, 'triangle', 0.14);
    } catch {
      // ignore
    }
  }

  // Distinct Celebratory Sound for Website Orders
  public playWebsiteOrderSound() {
    const now = Date.now();
    if (now - this.lastOrderSoundAt < 400) return;
    this.lastOrderSoundAt = now;
    const ctx = this.getContext(true);
    if (!ctx) return;
    try {
      // Distinct 4-note celebratory boutique order fanfare
      this.playTone(ctx, 783.99, 0, 0.2, 'triangle', 0.2); // G5
      this.playTone(ctx, 987.77, 0.09, 0.22, 'triangle', 0.22); // B5
      this.playTone(ctx, 1174.66, 0.18, 0.26, 'sine', 0.24); // D6
      this.playTone(ctx, 1567.98, 0.27, 0.48, 'sine', 0.26); // G6
    } catch {
      // ignore
    }
  }

  // Distinct Soft Bubble/Drop Sound for Website Add-to-Cart Actions
  public playWebsiteCartSound() {
    const now = Date.now();
    if (now - this.lastCartSoundAt < 250) return;
    this.lastCartSoundAt = now;
    const ctx = this.getContext(true);
    if (!ctx) return;
    try {
      // Distinct light crisp cart-drop double tone (clearly different from website order fanfare)
      this.playTone(ctx, 523.25, 0, 0.09, 'sine', 0.18, 698.46); // C5 -> F5 pop
      this.playTone(ctx, 1046.5, 0.08, 0.18, 'triangle', 0.17); // C6 crisp chime
    } catch {
      // ignore
    }
  }

  // Notification / Alert Tone (uses whichever of the 5 presets user selected)
  public playNotice() {
    this.playPresetSound(this.selectedSound, false);
  }

  public playSuccess() {
    this.playCashRegister();
  }

  public playCash() {
    this.playCashRegister();
  }

  public playError() {
    this.playNotice();
  }
}

export const sounds = new SoundManager();
