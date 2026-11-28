import { notificationService } from '../services/notifications/notificationsService';

// Web Audio API sound effects generator (100% self-contained, no audio assets required)
export interface SoundPreferencesSnapshot {
  muted: boolean;
  volume: number;
}

const MUTED_STORAGE_KEY = 'alvina_sound_muted';
const VOLUME_STORAGE_KEY = 'alvina_sound_volume';
const SCOPED_PREFIX = 'alvina_sound_prefs_';
const DUPLICATE_COOLDOWN_MS = 300;

type SoundListener = (state: SoundPreferencesSnapshot) => void;

class SoundManager {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 75;
  private accountScope: string = 'default';
  private listeners = new Set<SoundListener>();
  private lastPlayedAt: number = 0;

  constructor() {
    this.loadPreferences();
  }

  private getScopedKey(): string {
    return `${SCOPED_PREFIX}${this.accountScope || 'default'}`;
  }

  private loadPreferences(): void {
    try {
      const scopedRaw = localStorage.getItem(this.getScopedKey());
      if (scopedRaw) {
        const parsed = JSON.parse(scopedRaw);
        this.isMuted = Boolean(parsed.muted);
        this.volume = this.clampVolume(typeof parsed.volume === 'number' ? parsed.volume : 75);
        return;
      }

      const savedMuted = localStorage.getItem(MUTED_STORAGE_KEY);
      const savedVol = localStorage.getItem(VOLUME_STORAGE_KEY);
      const prefs = notificationService.getPreferences();

      this.isMuted = savedMuted !== null ? savedMuted === 'true' : prefs.soundAlerts === false;
      this.volume = savedVol !== null ? this.clampVolume(Number(savedVol)) : 75;
    } catch {
      this.isMuted = false;
      this.volume = 75;
    }
  }

  private persistPreferences(): void {
    try {
      localStorage.setItem(MUTED_STORAGE_KEY, String(this.isMuted));
      localStorage.setItem(VOLUME_STORAGE_KEY, String(this.volume));
      localStorage.setItem(
        this.getScopedKey(),
        JSON.stringify({ muted: this.isMuted, volume: this.volume })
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
    };
  }

  public subscribe(listener: SoundListener): () => void {
    this.listeners.add(listener);
    listener(this.getSnapshot());
    return () => {
      this.listeners.delete(listener);
    };
  }

  private canPlaySound(): boolean {
    if (this.isMuted || this.volume <= 0) return false;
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
    return true;
  }

  private getContext(): AudioContext | null {
    if (!this.canPlaySound()) return null;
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
      localStorage.setItem(
        this.getScopedKey(),
        JSON.stringify({ muted: this.isMuted, volume: this.volume })
      );
    } catch {
      // ignore
    }
    this.notify();
  }

  // Barcode Scanner Beep Sound
  public playBeep() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1760, ctx.currentTime); // High pitch A6
      gain.gain.setValueAtTime(this.scaleGain(0.12), ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch {
      // ignore
    }
  }

  // Cash Register "Ching-Ching!" Success Sound
  public playCashRegister() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      // First coin bell
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(987.77, now); // B5
      gain1.gain.setValueAtTime(this.scaleGain(0.24), now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      // Second coin bell ring (Ching!)
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1975.53, now + 0.09); // B6
      gain2.gain.setValueAtTime(this.scaleGain(0.28), now + 0.09);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.09);
      osc2.stop(now + 0.55);

      // Higher harmonic sparkle
      const osc3 = ctx.createOscillator();
      const gain3 = ctx.createGain();
      osc3.type = 'triangle';
      osc3.frequency.setValueAtTime(2637.02, now + 0.15); // E7
      gain3.gain.setValueAtTime(this.scaleGain(0.14), now + 0.15);
      gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      osc3.connect(gain3);
      gain3.connect(ctx.destination);
      osc3.start(now + 0.15);
      osc3.stop(now + 0.6);
    } catch {
      // ignore
    }
  }

  // Notification / Alert Tone
  public playNotice() {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5
      gain.gain.setValueAtTime(this.scaleGain(0.15), now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {
      // ignore
    }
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
