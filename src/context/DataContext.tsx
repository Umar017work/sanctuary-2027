import React, { createContext, useContext, useEffect, useState, useCallback, useRef, useMemo } from 'react';
import type { AppData, DailyLog, FinancialTransaction, Habit } from '../types/diary';
import { createDefaultAppData } from '../data/defaults';
import {
  loadLocalUserData,
  loadSupabaseUserData,
  saveLocalUserData,
  saveSupabaseUserData,
} from '../lib/storage';
import { getActiveStage, todayKey, uid } from '../lib/utils';
import { computeLiveMetrics, type LiveMetrics } from '../lib/metrics';
import { useAuth } from './AuthContext';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface RecordPayoutInput {
  amountUsd: number;
  date: string;
  accountId?: string;
  note?: string;
  autoAllocateEmergency?: boolean;
}

interface DataContextValue {
  data: AppData | null;
  metrics: LiveMetrics | null;
  loading: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  updateData: (updater: (prev: AppData) => AppData) => void;
  replaceData: (next: AppData) => void;
  getOrCreateLog: (date: string) => DailyLog;
  updateDailyLog: (date: string, updater: (prev: DailyLog) => DailyLog) => void;
  toggleHabitForDate: (date: string, habit: Habit, forceValue?: number) => void;
  recordPayout: (input: RecordPayoutInput) => void;
  computeDayCompletion: (date: string) => { done: number; total: number; percent: number };
  computeCurrentStreak: (asOfDate?: string) => number;
  toast: (message: string, tone?: 'success' | 'info' | 'error') => void;
  pushLocalToCloud: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

function makeEmptyLog(date: string): DailyLog {
  return {
    date,
    habits: {},
    scheduleDone: {},
    mood: 3,
    energy: 3,
    focus: 3,
    badDayMode: false,
    updatedAt: new Date().toISOString(),
  };
}

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(todayKey());
  const [toasts, setToasts] = useState<{ id: number; message: string; tone: 'success' | 'info' | 'error' }[]>([]);
  const saveTimerRef = useRef<number | null>(null);

  const toast = useCallback((message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Apply theme class
  useEffect(() => {
    const theme = data?.profile.theme ?? 'dark';
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [data?.profile.theme]);

  // Load strictly isolated data for the signed-in user
  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!user) {
        setData(null);
        setLoading(false);
        return;
      }
      setLoading(true);
      setSyncError(null);

      if (user.mode === 'supabase') {
        const cloud = await loadSupabaseUserData(user.id);
        if (!cancelled) {
          if (cloud) {
            setData(cloud);
            saveLocalUserData(user.id, cloud);
          } else {
            const seedRaw = localStorage.getItem(`sanctuary2027_seed_${user.id}`);
            const fallback =
              (seedRaw ? (JSON.parse(seedRaw) as AppData) : null) ||
              loadLocalUserData(user.id) ||
              createDefaultAppData({
                displayName: user.displayName,
                country: 'India',
                template: 'blueprint',
              });
            localStorage.removeItem(`sanctuary2027_seed_${user.id}`);
            setData(fallback);
            saveLocalUserData(user.id, fallback);
            try {
              await saveSupabaseUserData(user.id, fallback);
            } catch (err) {
              setSyncError(err instanceof Error ? err.message : 'Cloud seed failed');
            }
          }
          setSyncStatus('saved');
          setLoading(false);
        }
        return;
      }

      // Local isolated vault
      const local =
        loadLocalUserData(user.id) ||
        createDefaultAppData({
          displayName: user.displayName,
          country: 'India',
          template: 'blueprint',
        });
      if (!cancelled) {
        setData(local);
        saveLocalUserData(user.id, local);
        setSyncStatus('saved');
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [user]);

  const persist = useCallback(
    (next: AppData) => {
      if (!user) return;
      saveLocalUserData(user.id, next);
      if (user.mode !== 'supabase') {
        setSyncStatus('saved');
        return;
      }
      setSyncStatus('saving');
      setSyncError(null);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await saveSupabaseUserData(user.id, next);
          setSyncStatus('saved');
        } catch (err) {
          setSyncStatus('error');
          setSyncError(err instanceof Error ? err.message : 'Sync failed');
        }
      }, 650);
    },
    [user]
  );

  const updateData = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        if (!prev) return prev;
        const next: AppData = {
          ...updater(prev),
          updatedAt: new Date().toISOString(),
        };
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const replaceData = useCallback(
    (next: AppData) => {
      const stamped = { ...next, updatedAt: new Date().toISOString() };
      setData(stamped);
      persist(stamped);
    },
    [persist]
  );

  const getOrCreateLog = useCallback(
    (date: string): DailyLog => {
      return data?.dailyLogs[date] ?? makeEmptyLog(date);
    },
    [data]
  );

  const updateDailyLog = useCallback(
    (date: string, updater: (prev: DailyLog) => DailyLog) => {
      updateData((prev) => {
        const current = prev.dailyLogs[date] ?? makeEmptyLog(date);
        const updated: DailyLog = {
          ...updater(current),
          date,
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: updated,
          },
        };
      });
    },
    [updateData]
  );

  const toggleHabitForDate = useCallback(
    (date: string, habit: Habit, forceValue?: number) => {
      updateData((prev) => {
        const stage = getActiveStage(date, prev.stages);
        const stageTarget =
          habit.stageTargets.find((st) => st.stageId === stage?.id)?.target ?? habit.startingTarget;
        const current = prev.dailyLogs[date] ?? makeEmptyLog(date);
        const existing = current.habits[habit.id];

        let nextEntry;
        if (habit.type === 'number' && typeof forceValue === 'number') {
          nextEntry = {
            done: forceValue >= (current.badDayMode ? Math.max(1, Math.floor(stageTarget * 0.4)) : stageTarget),
            value: Math.max(0, forceValue),
            minMode: current.badDayMode,
          };
        } else {
          const nextDone = !existing?.done;
          nextEntry = {
            done: nextDone,
            value: nextDone ? stageTarget : 0,
            minMode: current.badDayMode,
          };
        }

        return {
          ...prev,
          dailyLogs: {
            ...prev.dailyLogs,
            [date]: {
              ...current,
              habits: { ...current.habits, [habit.id]: nextEntry },
              updatedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [updateData]
  );

  const computeDayCompletion = useCallback(
    (date: string) => {
      if (!data) return { done: 0, total: 0, percent: 0 };
      const activeHabits = data.habits.filter((h) => h.active);
      if (activeHabits.length === 0) return { done: 0, total: 0, percent: 0 };
      const log = data.dailyLogs[date];
      if (!log) return { done: 0, total: activeHabits.length, percent: 0 };
      const done = activeHabits.filter((h) => log.habits[h.id]?.done).length;
      return {
        done,
        total: activeHabits.length,
        percent: Math.round((done / activeHabits.length) * 100),
      };
    },
    [data]
  );

  const computeCurrentStreak = useCallback(
    (asOfDate?: string) => {
      if (!data) return 0;
      const start = asOfDate || todayKey();
      const [y, m, d] = start.split('-').map(Number);
      let cursor = new Date(y, m - 1, d);
      let streak = 0;

      const formatKey = (dt: Date) =>
        `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;

      // If today has nothing logged yet, check starting from yesterday so active streaks stay visible
      const todayComp = computeDayCompletion(formatKey(cursor));
      if (todayComp.done === 0) {
        cursor.setDate(cursor.getDate() - 1);
      }

      for (let i = 0; i < 400; i++) {
        const key = formatKey(cursor);
        const comp = computeDayCompletion(key);
        const log = data.dailyLogs[key];
        const minThreshold = log?.badDayMode ? 1 : 25;
        if (comp.percent >= minThreshold || (log?.badDayMode && comp.done >= 1)) {
          streak += 1;
          cursor.setDate(cursor.getDate() - 1);
        } else {
          break;
        }
      }
      return streak;
    },
    [data, computeDayCompletion]
  );

  const metrics = useMemo(() => (data ? computeLiveMetrics(data) : null), [data]);

  const recordPayout = useCallback(
    (input: RecordPayoutInput) => {
      if (input.amountUsd <= 0) return;
      updateData((prev) => {
        const acct = input.accountId
          ? prev.fundedAccounts.find((a) => a.id === input.accountId)
          : undefined;
        const newTxs: FinancialTransaction[] = [
          {
            id: uid('tx'),
            date: input.date,
            type: 'payout',
            category: acct ? acct.firm : 'Trading Payout',
            amountUsd: input.amountUsd,
            description: acct
              ? `Payout from ${acct.firm}${acct.label ? ` (${acct.label})` : ''}`
              : input.note || 'Trading payout',
            note: input.note,
            accountId: acct?.id,
          },
        ];

        // Optional one-click auto-allocation to Emergency Fund based on user's split
        if (input.autoAllocateEmergency) {
          const efRule = prev.financeSettings.allocations.find((a) => a.bucket === 'emergency');
          if (efRule && efRule.percent > 0) {
            const efAmount = Math.round((input.amountUsd * efRule.percent) / 100);
            if (efAmount > 0) {
              newTxs.push({
                id: uid('tx'),
                date: input.date,
                type: 'savings',
                category: 'Emergency Fund',
                amountUsd: efAmount,
                description: `Auto-split (${efRule.percent}%) from $${input.amountUsd.toLocaleString()} payout`,
              });
            }
          }
          const chrRule = prev.financeSettings.allocations.find((a) => a.bucket === 'charity');
          if (chrRule && chrRule.percent > 0) {
            const chrAmount = Math.round((input.amountUsd * chrRule.percent) / 100);
            if (chrAmount > 0) {
              newTxs.push({
                id: uid('tx'),
                date: input.date,
                type: 'charity',
                category: 'Giving',
                amountUsd: chrAmount,
                description: `Auto-split (${chrRule.percent}%) from $${input.amountUsd.toLocaleString()} payout`,
              });
            }
          }
        }

        return {
          ...prev,
          fundedAccounts: acct
            ? prev.fundedAccounts.map((a) =>
                a.id === acct.id
                  ? { ...a, totalPayoutsUsd: (a.totalPayoutsUsd || 0) + input.amountUsd }
                  : a
              )
            : prev.fundedAccounts,
          transactions: [...newTxs, ...prev.transactions],
        };
      });
      toast(
        input.autoAllocateEmergency
          ? `Payout $${input.amountUsd.toLocaleString()} synced across Trading, Money & Roadmap!`
          : `Payout $${input.amountUsd.toLocaleString()} synced across all tabs!`
      );
    },
    [updateData, toast]
  );

  const pushLocalToCloud = useCallback(async () => {
    if (!user || !data || user.mode !== 'supabase') return;
    setSyncStatus('saving');
    try {
      await saveSupabaseUserData(user.id, data);
      setSyncStatus('saved');
      toast('Synced private vault to Supabase');
    } catch (err) {
      setSyncStatus('error');
      const msg = err instanceof Error ? err.message : 'Sync failed';
      setSyncError(msg);
      toast(msg, 'error');
    }
  }, [user, data, toast]);

  return (
    <DataContext.Provider
      value={{
        data,
        metrics,
        loading,
        syncStatus,
        syncError,
        selectedDate,
        setSelectedDate,
        updateData,
        replaceData,
        getOrCreateLog,
        updateDailyLog,
        toggleHabitForDate,
        recordPayout,
        computeDayCompletion,
        computeCurrentStreak,
        toast,
        pushLocalToCloud,
      }}
    >
      {children}
      {/* Floating toast stack */}
      <div className="fixed bottom-20 right-4 z-[90] flex flex-col gap-2 md:bottom-6 no-print pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto rounded-xl border px-4 py-2.5 text-sm font-medium shadow-2xl backdrop-blur-xl transition-all ${
              t.tone === 'error'
                ? 'border-rose-500/40 bg-rose-950/90 text-rose-100'
                : t.tone === 'info'
                ? 'border-sky-500/30 bg-slate-900/90 text-sky-100'
                : 'border-amber-400/30 bg-obsidian-850/95 text-amber-100 dark:bg-obsidian-850/95 light:bg-white'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </DataContext.Provider>
  );
};

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
