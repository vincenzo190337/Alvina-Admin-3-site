import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Environment variable detection
const metaEnv = (import.meta as any).env || {};
const envSuppliedUrl = metaEnv.VITE_SUPABASE_URL || '';
export const SUPABASE_URL: string =
  envSuppliedUrl && !envSuppliedUrl.includes('qtgensheyztoxvulemrf') ? envSuppliedUrl : '';
export const SUPABASE_PUBLISHABLE_KEY: string =
  metaEnv.VITE_SUPABASE_PUBLISHABLE_KEY || metaEnv.VITE_SUPABASE_ANON_KEY || '';

const STORAGE_KEY_URL = 'alvina_supabase_url';
const STORAGE_KEY_KEY = 'alvina_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  publishableKey: string;
  isConfigured: boolean;
  source: 'env' | 'localStorage' | 'none';
}

export const getSupabaseConfig = (): SupabaseConfig => {
  let storedUrl = localStorage.getItem(STORAGE_KEY_URL) || '';
  let storedKey = localStorage.getItem(STORAGE_KEY_KEY) || '';

  // Clean out dead/scrapped Supabase URL if previously stored
  if (storedUrl.includes('qtgensheyztoxvulemrf')) {
    localStorage.removeItem(STORAGE_KEY_URL);
    localStorage.removeItem(STORAGE_KEY_KEY);
    storedUrl = '';
    storedKey = '';
  }

  const url = (storedUrl || SUPABASE_URL || '').trim();
  const publishableKey = (storedKey || SUPABASE_PUBLISHABLE_KEY || '').trim();
  const isConfigured = Boolean(
    url &&
    publishableKey &&
    !url.includes('your-project-id') &&
    !url.includes('qtgensheyztoxvulemrf')
  );
  const source = storedUrl || storedKey ? 'localStorage' : SUPABASE_PUBLISHABLE_KEY ? 'env' : 'none';

  return {
    url,
    publishableKey,
    isConfigured,
    source,
  };
};

export const saveSupabaseConfig = (url: string, publishableKey: string): void => {
  if (url && url.trim()) {
    localStorage.setItem(STORAGE_KEY_URL, url.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_URL);
  }

  if (publishableKey && publishableKey.trim()) {
    localStorage.setItem(STORAGE_KEY_KEY, publishableKey.trim());
  } else {
    localStorage.removeItem(STORAGE_KEY_KEY);
  }
  supabaseInstance = null;
};

let supabaseInstance: SupabaseClient | null = null;

export const getSupabaseClient = (): SupabaseClient | null => {
  if (supabaseInstance) return supabaseInstance;

  const cfg = getSupabaseConfig();
  if (!cfg.isConfigured) {
    return null;
  }

  try {
    supabaseInstance = createClient(cfg.url, cfg.publishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
    return supabaseInstance;
  } catch (err) {
    console.error('Failed to create Supabase client:', err);
    return null;
  }
};

// Singleton export
export const supabase = getSupabaseClient();
