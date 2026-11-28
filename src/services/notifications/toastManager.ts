import { Language } from '../../types';
import { sounds } from '../../utils/soundEffects';
import { getToastMessage, ToastMessageKey } from './toastMessages';

export type ToastType = 'success' | 'error' | 'info' | 'warning';

export interface ToastItem {
  id: string;
  type: ToastType;
  text: string;
  createdAt: number;
  durationMs: number;
}

export interface ShowToastOptions {
  dedupeKey?: string;
  silent?: boolean;
}

export const TOAST_AUTO_DISMISS_MS = 2000;
export const MAX_VISIBLE_TOASTS = 5;
const DEDUPE_WINDOW_MS = 700;

type Listener = (toasts: ToastItem[]) => void;

class CentralizedToastManager {
  private toasts: ToastItem[] = [];
  private listeners = new Set<Listener>();
  private timers = new Map<string, ReturnType<typeof setTimeout>>();
  private recentSignatures = new Map<string, number>();
  private seq = 0;

  private notifyListeners(): void {
    const snapshot = [...this.toasts];
    this.listeners.forEach((listener) => listener(snapshot));
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener([...this.toasts]);
    return () => {
      this.listeners.delete(listener);
    };
  }

  getSnapshot(): ToastItem[] {
    return [...this.toasts];
  }

  getActiveTimerCount(): number {
    return this.timers.size;
  }

  show(type: ToastType, message: string, options?: ShowToastOptions): string | null {
    const cleanText = (message || '').trim();
    if (!cleanText) return null;

    const now = Date.now();
    const signature = options?.dedupeKey || `${type}:${cleanText}`;
    const lastSeen = this.recentSignatures.get(signature);
    if (lastSeen !== undefined && now - lastSeen < DEDUPE_WINDOW_MS) {
      return null;
    }
    this.recentSignatures.set(signature, now);

    // Prune stale signatures periodically
    if (this.recentSignatures.size > 40) {
      for (const [k, ts] of this.recentSignatures.entries()) {
        if (now - ts > DEDUPE_WINDOW_MS * 4) {
          this.recentSignatures.delete(k);
        }
      }
    }

    this.seq += 1;
    const id = `toast-${now}-${this.seq}`;
    const item: ToastItem = {
      id,
      type,
      text: cleanText,
      createdAt: now,
      durationMs: TOAST_AUTO_DISMISS_MS,
    };

    // Cap visible stack without resetting surviving toast timers
    const nextList = [...this.toasts, item];
    while (nextList.length > MAX_VISIBLE_TOASTS) {
      const evicted = nextList.shift();
      if (evicted) {
        const evictedTimer = this.timers.get(evicted.id);
        if (evictedTimer) {
          clearTimeout(evictedTimer);
          this.timers.delete(evicted.id);
        }
      }
    }
    this.toasts = nextList;

    // Independent 2000ms auto-dismiss timer per toast
    const timer = setTimeout(() => {
      this.dismiss(id);
    }, TOAST_AUTO_DISMISS_MS);
    this.timers.set(id, timer);

    if (!options?.silent) {
      if (type === 'success') {
        try {
          sounds.playSuccess();
        } catch {
          // ignore audio unlock errors
        }
      } else if (type === 'error') {
        try {
          sounds.playError();
        } catch {
          // ignore audio unlock errors
        }
      }
    }

    this.notifyListeners();
    return id;
  }

  showKey(
    type: ToastType,
    key: ToastMessageKey,
    lang: Language = 'en',
    params?: Record<string, string | number | undefined>,
    options?: ShowToastOptions
  ): string | null {
    return this.show(type, getToastMessage(key, lang, params), options);
  }

  success(message: string, options?: ShowToastOptions): string | null {
    return this.show('success', message, options);
  }

  error(message: string, options?: ShowToastOptions): string | null {
    return this.show('error', message, options);
  }

  info(message: string, options?: ShowToastOptions): string | null {
    return this.show('info', message, options);
  }

  warning(message: string, options?: ShowToastOptions): string | null {
    return this.show('warning', message, options);
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    const hadToast = this.toasts.some((t) => t.id === id);
    if (!hadToast) return;
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notifyListeners();
  }

  clearAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.recentSignatures.clear();
    if (this.toasts.length > 0) {
      this.toasts = [];
      this.notifyListeners();
    }
  }
}

export const toastManager = new CentralizedToastManager();
