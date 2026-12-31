import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const RUNTIME_URL_KEY = 'sanctuary2027_supabase_url';
const RUNTIME_ANON_KEY = 'sanctuary2027_supabase_anon_key';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'runtime' | 'none';
}

function cleanEnv(val?: string): string {
  return (val || '').trim().replace(/^["']|["']$/g, '').trim();
}

export function getSupabaseConfig(): SupabaseConfig {
  const envUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL as string | undefined);
  const envKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined);
  if (envUrl && envKey) {
    return { url: envUrl, anonKey: envKey, source: 'env' };
  }
  const rtUrl = cleanEnv(localStorage.getItem(RUNTIME_URL_KEY) || '');
  const rtKey = cleanEnv(localStorage.getItem(RUNTIME_ANON_KEY) || '');
  if (rtUrl && rtKey) {
    return { url: rtUrl, anonKey: rtKey, source: 'runtime' };
  }
  return { url: '', anonKey: '', source: 'none' };
}

export function saveRuntimeSupabaseConfig(url: string, anonKey: string) {
  localStorage.setItem(RUNTIME_URL_KEY, url.trim());
  localStorage.setItem(RUNTIME_ANON_KEY, anonKey.trim());
  cachedClient = null;
}

export function clearRuntimeSupabaseConfig() {
  localStorage.removeItem(RUNTIME_URL_KEY);
  localStorage.removeItem(RUNTIME_ANON_KEY);
  cachedClient = null;
}

let cachedClient: SupabaseClient | null = null;
let cachedKey = '';

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;
  const key = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedKey === key) return cachedClient;
  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  cachedKey = key;
  return cachedClient;
}
