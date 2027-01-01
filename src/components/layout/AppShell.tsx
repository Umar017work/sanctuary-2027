import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  BookOpen,
  CalendarDays,
  Cloud,
  Compass,
  HardDrive,
  LayoutDashboard,
  LogOut,
  MessageCircleHeart,
  Moon,
  NotebookPen,
  RefreshCw,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  TrendingUp,
  Wallet,
  Award,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { cn, computeDaysLeftIn2027, todayKey } from '../../lib/utils';
import { countPendingCheckIns } from '../../lib/checkin';

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { user, signOut } = useAuth();
  const {
    data,
    syncStatus,
    syncError,
    selectedDate,
    updateDailyLog,
    getOrCreateLog,
    updateData,
    pullFromCloud,
  } = useData();
  const location = useLocation();

  if (!data || !user) return null;

  const log = getOrCreateLog(selectedDate);
  const daysLeft = computeDaysLeftIn2027(todayKey());
  const pendingCheckIns = countPendingCheckIns(data, todayKey());

  const navItems: { to: string; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { to: '/', label: 'Today', icon: LayoutDashboard },
    { to: '/checkin', label: 'Check-In', icon: MessageCircleHeart, badge: pendingCheckIns },
    { to: '/diary', label: 'Diary', icon: NotebookPen },
    { to: '/roadmap', label: 'Roadmap', icon: Compass },
    ...(data.profile.showTradingModule
      ? [{ to: '/trading', label: 'Trading', icon: TrendingUp }]
      : []),
    { to: '/finance', label: 'Money', icon: Wallet },
    { to: '/reading', label: 'Reading', icon: BookOpen },
    { to: '/reviews', label: 'Reviews', icon: Award },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const toggleTheme = () => {
    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const toggleBadDayMode = () => {
    updateDailyLog(selectedDate, (prev) => ({
      ...prev,
      badDayMode: !prev.badDayMode,
    }));
  };

  const initials = (data.profile.displayName || user.email || 'U')
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="relative min-h-screen bg-canvas text-primary">
      {/* Subtle Ambient Background */}
      <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden no-print">
        <div className="absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-amber-400/[0.045] blur-[120px]" />
        <div className="absolute -bottom-32 right-0 h-[420px] w-[420px] rounded-full bg-emerald-500/[0.04] blur-[120px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[238px] flex-col border-r border-subtle bg-surface/80 backdrop-blur-xl lg:flex no-print">
        <div className="flex items-center gap-3 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/30 bg-amber-400/10">
            <Sparkles className="h-4 w-4 text-amber-400" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tracking-tight text-primary">
              Sanctuary {data.profile.yearLabel}
            </p>
            <p className="text-[10px] uppercase tracking-[0.16em] text-muted">Private Diary</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={cn(
                  'group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-amber-400/12 text-amber-500 dark:text-amber-300 shadow-[inset_0_0_0_1px_rgba(229,188,94,0.25)]'
                    : 'text-secondary hover:bg-surface-muted hover:text-primary'
                )}
              >
                <Icon
                  className={cn(
                    'h-[17px] w-[17px] transition',
                    active ? 'text-amber-500 dark:text-amber-400' : 'text-muted group-hover:text-primary'
                  )}
                />
                <span className="flex-1">{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="rounded-full bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold leading-none text-obsidian-950">
                    {item.badge}
                  </span>
                ) : null}
              </NavLink>
            );
          })}
        </nav>

        {/* Bottom Vault & User Card */}
        <div className="space-y-3 border-t border-subtle p-4">
          <div className="rounded-xl border border-subtle bg-surface-muted/50 px-3 py-2.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-medium text-secondary">
                {user.mode === 'supabase' ? (
                  <Cloud className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <HardDrive className="h-3.5 w-3.5 text-amber-400" />
                )}
                {user.mode === 'supabase' ? 'Cloud Private' : 'Local Vault'}
              </span>
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full',
                  syncStatus === 'error'
                    ? 'bg-rose-400'
                    : syncStatus === 'saving'
                    ? 'bg-amber-400 animate-pulse'
                    : 'bg-emerald-400'
                )}
              />
            </div>
            <p className="mt-1 font-mono text-[10px] text-muted">
              {daysLeft} days until Dec 31, 2027
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-400/15 font-mono text-xs font-semibold text-amber-500 dark:text-amber-300">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-primary">
                  {data.profile.displayName}
                </p>
                <p className="truncate text-[10px] text-muted">{user.email}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              className="rounded-lg p-1.5 text-muted transition hover:bg-surface-muted hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="relative z-10 lg:pl-[238px]">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-subtle bg-canvas/80 px-4 backdrop-blur-xl sm:px-6 lg:px-8 no-print">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 lg:hidden">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div className="hidden items-center gap-2 text-xs text-muted sm:flex">
              <CalendarDays className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono text-primary">{selectedDate}</span>
              <span className="text-muted">·</span>
              <span className="font-medium text-secondary">
                Primary currency: <span className="font-mono text-primary">USD ($)</span>
                {data.profile.secondaryCurrency !== 'NONE' && (
                  <span className="ml-1 text-muted">+ {data.profile.secondaryCurrency}</span>
                )}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Live Sync Pill (visible on mobile & desktop!) */}
            {user.mode === 'supabase' && (
              <button
                type="button"
                onClick={() => void pullFromCloud(false)}
                title={syncError || 'Tap to sync latest changes from Supabase'}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-[11px] font-medium transition',
                  syncStatus === 'error'
                    ? 'border-rose-500/40 bg-rose-500/12 text-rose-400'
                    : syncStatus === 'saving'
                    ? 'border-amber-400/35 bg-amber-400/10 text-amber-400'
                    : 'border-subtle bg-surface-muted/50 text-emerald-400 hover:text-primary'
                )}
              >
                <RefreshCw className={cn('h-3 w-3', syncStatus === 'saving' && 'animate-spin')} />
                <span className="hidden sm:inline">
                  {syncStatus === 'error'
                    ? 'Sync Error'
                    : syncStatus === 'saving'
                    ? 'Saving…'
                    : 'Synced'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleBadDayMode}
              title="Toggle minimum-commitment Bad-Day Mode for today"
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition',
                log.badDayMode
                  ? 'border-amber-400/45 bg-amber-400/15 text-amber-500 dark:text-amber-300'
                  : 'border-subtle bg-surface-muted/50 text-secondary hover:text-primary'
              )}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {log.badDayMode ? 'Bad-Day Mode ON' : 'Bad-Day Mode'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title="Toggle Dark / Light theme"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-subtle bg-surface-muted/50 text-secondary transition hover:text-primary"
            >
              {data.profile.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void signOut()}
              title="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-subtle bg-surface-muted/50 text-secondary transition hover:text-rose-400 lg:hidden"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Visible Cloud Sync Error Banner */}
        {syncError && (
          <div className="mx-auto mt-3 max-w-[1320px] px-4 sm:px-6 lg:px-8 no-print">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              <span>
                <strong>Sync error:</strong> {syncError}
              </span>
              <button
                type="button"
                onClick={() => void pullFromCloud(false)}
                className="rounded-lg border border-rose-500/40 px-2.5 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/20"
              >
                Retry Sync
              </button>
            </div>
          </div>
        )}

        {/* Page Container */}
        <main className="mx-auto w-full max-w-[1320px] px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-12">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-subtle bg-surface/95 px-2 py-1.5 backdrop-blur-xl lg:hidden no-print">
        {navItems.slice(0, 6).map((item) => {
          const Icon = item.icon;
          const active =
            item.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={cn(
                'flex flex-col items-center gap-0.5 rounded-xl px-2.5 py-1.5 text-[10px] font-medium transition',
                active ? 'text-amber-500 dark:text-amber-400' : 'text-muted'
              )}
            >
              <span className="relative">
                <Icon className="h-[18px] w-[18px]" />
                {item.badge && item.badge > 0 ? (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 font-mono text-[9px] font-bold text-obsidian-950">
                    {item.badge}
                  </span>
                ) : null}
              </span>
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
