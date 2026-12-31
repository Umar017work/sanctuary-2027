import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Cloud,
  Download,
  Lock,
  RefreshCw,
  Trash2,
  Upload,
  Globe2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import {
  clearRuntimeSupabaseConfig,
  getSupabaseConfig,
  saveRuntimeSupabaseConfig,
} from '../lib/supabase';
import { downloadJson } from '../lib/utils';
import { createDefaultAppData } from '../data/defaults';
import type { AppData, SecondaryCurrency } from '../types/diary';

export const SettingsPage: React.FC = () => {
  const { user, signOut, refreshAuthMode } = useAuth();
  const { data, updateData, replaceData, toast, pushLocalToCloud, syncStatus } = useData();
  const fileRef = useRef<HTMLInputElement>(null);

  const initialCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialCfg.url);
  const [sbKey, setSbKey] = useState(initialCfg.anonKey);

  if (!data || !user) return null;

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!parsed.profile || !Array.isArray(parsed.habits)) {
          throw new Error('Invalid backup format');
        }
        replaceData(parsed);
        toast('Backup restored successfully!');
      } catch {
        toast('Could not import file — invalid JSON backup.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleConnectSupabase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sbUrl.trim() || !sbKey.trim()) {
      toast('Enter both Supabase Project URL and Anon Key.', 'error');
      return;
    }
    saveRuntimeSupabaseConfig(sbUrl, sbKey);
    toast('Supabase saved! Please sign in with your cloud account.', 'info');
    refreshAuthMode();
  };

  const handleDisconnectSupabase = () => {
    clearRuntimeSupabaseConfig();
    setSbUrl('');
    setSbKey('');
    toast('Switched back to Local Vault mode', 'info');
    refreshAuthMode();
  };

  const handleReset = () => {
    const ok = window.confirm(
      'Reset all data in THIS private account back to a clean starter template? Export a backup first if needed.'
    );
    if (!ok) return;
    replaceData(
      createDefaultAppData({
        displayName: data.profile.displayName,
        country: data.profile.country,
        template: 'blueprint',
      })
    );
    toast('Account reset to default template', 'info');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div>
        <h1 className="font-editorial text-4xl text-primary">Settings & Privacy</h1>
        <p className="mt-1 text-sm text-secondary">
          Customize currency conversion, backups, modules, and optional Supabase cloud sync.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profile & Modules */}
        <SpotlightCard className="space-y-4 p-6">
          <h2 className="text-base font-semibold text-primary">Personal Profile</h2>
          <div>
            <label className={labelClass}>Display name</label>
            <input
              type="text"
              value={data.profile.displayName}
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, displayName: e.target.value },
                }))
              }
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Country</label>
              <select
                value={data.profile.country}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      country: e.target.value as 'India' | 'Pakistan' | 'Other',
                    },
                  }))
                }
                className={inputClass}
              >
                <option value="India">India</option>
                <option value="Pakistan">Pakistan</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Theme</label>
              <select
                value={data.profile.theme}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: {
                      ...prev.profile,
                      theme: e.target.value as 'dark' | 'light',
                    },
                  }))
                }
                className={inputClass}
              >
                <option value="dark">Midnight Obsidian (Dark)</option>
                <option value="light">Warm Paper (Light)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center justify-between rounded-xl border border-subtle bg-surface-muted/40 p-3 text-xs">
            <span className="text-secondary">Show Trading Accountability module</span>
            <input
              type="checkbox"
              checked={data.profile.showTradingModule}
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, showTradingModule: e.target.checked },
                }))
              }
              className="accent-amber-400"
            />
          </label>
        </SpotlightCard>

        {/* Currency & FX Rates */}
        <SpotlightCard className="space-y-4 p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
            <Globe2 className="h-4 w-4 text-amber-400" />
            Currency Conversion (USD-First)
          </h2>
          <p className="text-xs text-muted">
            All balances, budgets, and payouts are stored in <strong className="text-primary">USD ($)</strong>.
            Choose an optional local currency preview below.
          </p>
          <div>
            <label className={labelClass}>Secondary display currency</label>
            <select
              value={data.profile.secondaryCurrency}
              onChange={(e) =>
                updateData((prev) => ({
                  ...prev,
                  profile: {
                    ...prev.profile,
                    secondaryCurrency: e.target.value as SecondaryCurrency,
                  },
                }))
              }
              className={inputClass}
            >
              <option value="NONE">USD Only (No conversion)</option>
              <option value="INR">USD + Indian Rupee (INR ₹)</option>
              <option value="PKR">USD + Pakistani Rupee (PKR Rs)</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>1 USD → INR (₹)</label>
              <input
                type="number"
                step="0.1"
                value={data.profile.usdToInr}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, usdToInr: Number(e.target.value) || 86 },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>1 USD → PKR (Rs)</label>
              <input
                type="number"
                step="0.1"
                value={data.profile.usdToPkr}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, usdToPkr: Number(e.target.value) || 278 },
                  }))
                }
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
        </SpotlightCard>

        {/* Supabase Cloud Sync */}
        <SpotlightCard className="space-y-4 p-6">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              <Cloud className="h-4 w-4 text-emerald-400" />
              Cloud Sync (Supabase Free Tier)
            </h2>
            <span className="rounded-full border border-subtle bg-surface-muted px-2.5 py-0.5 text-[10px] font-semibold text-secondary">
              {user.mode === 'supabase' ? `Connected · ${syncStatus}` : 'Local Vault'}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            To sync privately across phones & laptops on GitHub Pages, paste your free Supabase
            Project URL and Anon Key below (or set <code className="text-primary">VITE_SUPABASE_URL</code>{' '}
            &amp; <code className="text-primary">VITE_SUPABASE_ANON_KEY</code>). Run{' '}
            <code className="text-primary">supabase/schema.sql</code> once for strict per-user RLS isolation.
          </p>

          <form onSubmit={handleConnectSupabase} className="space-y-3">
            <div>
              <label className={labelClass}>Supabase Project URL</label>
              <input
                type="url"
                value={sbUrl}
                onChange={(e) => setSbUrl(e.target.value)}
                placeholder="https://xxxx.supabase.co"
                className={inputClass + ' font-mono text-xs'}
              />
            </div>
            <div>
              <label className={labelClass}>Supabase Anon Public Key</label>
              <input
                type="password"
                value={sbKey}
                onChange={(e) => setSbKey(e.target.value)}
                placeholder="eyJ..."
                className={inputClass + ' font-mono text-xs'}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" size="sm">
                Save & Connect
              </Button>
              {user.mode === 'supabase' && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => void pushLocalToCloud()}
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Force Sync Now
                </Button>
              )}
              {initialCfg.source === 'runtime' && (
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={handleDisconnectSupabase}
                >
                  Disconnect
                </Button>
              )}
            </div>
          </form>
        </SpotlightCard>

        {/* Privacy, Backup & Danger Zone */}
        <SpotlightCard className="space-y-4 p-6">
          <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
            <Lock className="h-4 w-4 text-amber-400" />
            Privacy & Backups
          </h2>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 text-xs text-secondary">
            <p className="font-semibold text-emerald-400">100% Isolated Account</p>
            <p className="mt-1">
              Signed in as <strong className="text-primary">{user.email}</strong>. Neither user
              can ever access the other&apos;s habits, diary entries, trading logs, or finances.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                downloadJson(
                  `sanctuary-2027-backup-${data.profile.displayName.toLowerCase().replace(/\s+/g, '-')}.json`,
                  data
                );
                toast('Private JSON backup downloaded');
              }}
            >
              <Download className="h-3.5 w-3.5" /> Export Backup
            </Button>

            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImport}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => fileRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5" /> Import Backup
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-subtle pt-4">
            <Button size="sm" variant="danger" onClick={handleReset}>
              <Trash2 className="h-3.5 w-3.5" /> Reset My Data
            </Button>
            <Button size="sm" variant="ghost" onClick={() => void signOut()}>
              Sign Out
            </Button>
          </div>
        </SpotlightCard>
      </div>
    </motion.div>
  );
};
