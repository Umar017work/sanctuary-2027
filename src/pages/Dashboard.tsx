import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  Pencil,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { addDays, format } from 'date-fns';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Heatmap } from '../components/ui/Heatmap';
import { PillarIcon } from '../components/ui/PillarIcon';
import { CurrencyAmount } from '../components/ui/CurrencyAmount';
import { NumberInput } from '../components/ui/NumberInput';
import { getResolvedMilestoneValues, METRIC_LINK_OPTIONS } from '../lib/metrics';
import {
  cn,
  formatReadableDate,
  getActiveStage,
  getMonthKey,
  todayKey,
} from '../lib/utils';

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const {
    data,
    metrics,
    selectedDate,
    setSelectedDate,
    getOrCreateLog,
    updateDailyLog,
    toggleHabitForDate,
    computeDayCompletion,
    computeCurrentStreak,
  } = useData();

  if (!data || !metrics) return null;

  const log = getOrCreateLog(selectedDate);
  const activeStage = getActiveStage(selectedDate, data.stages);
  const dayComp = computeDayCompletion(selectedDate);
  const streak = computeCurrentStreak(selectedDate);
  const activePillars = data.pillars.filter((p) => p.enabled);
  const activeHabits = data.habits.filter((h) => h.active);

  const shiftDate = (delta: number) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    setSelectedDate(format(addDays(new Date(y, m - 1, d), delta), 'yyyy-MM-dd'));
  };

  // Last 14 days trend
  const trendData = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const base = new Date(y, m - 1, d);
    return Array.from({ length: 14 }, (_, i) => {
      const dt = addDays(base, i - 13);
      const key = format(dt, 'yyyy-MM-dd');
      const comp = computeDayCompletion(key);
      return {
        label: format(dt, 'MMM d'),
        percent: comp.percent,
      };
    });
  }, [selectedDate, computeDayCompletion]);

  // Financial snapshot (unified live metrics — zero double-counting)
  const monthKey = getMonthKey(selectedDate);
  const emergencyCurrent = metrics.emergencyFundUsd;
  const emergencyPct = metrics.emergencyPct;

  const monthImpulse = data.transactions
    .filter((t) => t.type === 'impulse' && t.date.startsWith(monthKey))
    .reduce((acc, t) => acc + t.amountUsd, 0);
  const monthIncome = data.transactions
    .filter((t) => (t.type === 'payout' || t.type === 'income') && t.date.startsWith(monthKey))
    .reduce((acc, t) => acc + t.amountUsd, 0);

  // Trading snapshot (unified live metrics)
  const totalFundedUsd = metrics.activeFundedCapitalUsd;
  const totalPayoutsUsd = metrics.totalPayoutsUsd;
  const avgExecution = metrics.avgExecutionScore !== null ? metrics.avgExecutionScore.toFixed(1) : '—';

  const getStageTarget = (habitId: string) => {
    const h = data.habits.find((x) => x.id === habitId);
    if (!h) return 1;
    return h.stageTargets.find((st) => st.stageId === activeStage?.id)?.target ?? h.startingTarget;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="space-y-6"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {activeStage && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-500 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                {activeStage.shortLabel}: {activeStage.label} · {activeStage.months}
              </span>
            )}
            {log.badDayMode && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-400">
                <ShieldAlert className="h-3 w-3" />
                Minimum-Commitment Mode
              </span>
            )}
          </div>
          <h1 className="font-editorial text-4xl leading-tight text-primary sm:text-5xl">
            Good day, <span className="italic text-amber-400">{data.profile.displayName}</span>
          </h1>
          <p className="mt-1 text-sm text-secondary">{formatReadableDate(selectedDate)}</p>
        </div>

        {/* Date switcher */}
        <div className="flex items-center gap-1.5 self-start rounded-xl border border-subtle bg-surface p-1 md:self-auto">
          <button
            type="button"
            onClick={() => shiftDate(-1)}
            className="rounded-lg p-1.5 text-secondary transition hover:bg-surface-muted hover:text-primary"
            aria-label="Previous day"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="bg-transparent px-2 font-mono text-xs font-medium text-primary focus:outline-none"
          />
          <button
            type="button"
            onClick={() => shiftDate(1)}
            className="rounded-lg p-1.5 text-secondary transition hover:bg-surface-muted hover:text-primary"
            aria-label="Next day"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          {selectedDate !== todayKey() && (
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey())}
              className="rounded-lg bg-amber-400/15 px-2.5 py-1 text-[11px] font-semibold text-amber-500 dark:text-amber-300"
            >
              Today
            </button>
          )}
        </div>
      </div>

      {/* Top Bento Stats Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        {/* Daily Score Hero Card */}
        <SpotlightCard className="p-6 md:col-span-5">
          <div className="flex h-full items-center justify-between gap-5">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Daily Execution
              </p>
              <div>
                <p className="font-mono text-3xl font-bold tabular-nums text-primary">
                  {dayComp.done}
                  <span className="text-lg font-normal text-muted"> / {dayComp.total}</span>
                </p>
                <p className="mt-0.5 text-xs text-secondary">
                  habits completed on {selectedDate}
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400/12 px-2.5 py-1 text-xs font-semibold text-amber-500 dark:text-amber-300">
                  <Flame className="h-3.5 w-3.5" />
                  {streak}d streak
                </span>
                <Link
                  to="/roadmap"
                  className="inline-flex items-center gap-1 rounded-lg border border-subtle px-2.5 py-1 text-xs font-medium text-secondary transition hover:text-primary"
                >
                  <Pencil className="h-3 w-3" />
                  Edit goals
                </Link>
              </div>
            </div>
            <ProgressRing
              percent={dayComp.percent}
              size={112}
              strokeWidth={9}
              color={dayComp.percent >= 80 ? '#E5BC5E' : '#10B981'}
              label={`${dayComp.percent}%`}
              sublabel="today"
            />
          </div>
        </SpotlightCard>

        {/* Emergency Fund Priority Card */}
        <SpotlightCard className="p-6 md:col-span-4" glowColor="rgba(16, 185, 129, 0.10)">
          <div className="flex h-full flex-col justify-between gap-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Emergency Reserve
                </p>
                <div className="mt-2">
                  <CurrencyAmount
                    amountUsd={emergencyCurrent}
                    profile={data.profile}
                    className="text-2xl font-bold"
                  />
                </div>
              </div>
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-400">
                <Wallet className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted">
                  Goal: {data.financeSettings.emergencyFundTargetUsd.toLocaleString()} USD
                </span>
                <span className="font-mono font-semibold text-emerald-400">{emergencyPct}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-muted">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${emergencyPct}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400"
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-muted">
                <span>
                  Impulse: <strong className="text-primary">${monthImpulse.toFixed(0)}</strong> / $
                  {data.financeSettings.monthlyImpulseLimitUsd}
                </span>
                <Link to="/finance" className="text-amber-500 hover:underline dark:text-amber-400">
                  Manage →
                </Link>
              </div>
            </div>
          </div>
        </SpotlightCard>

        {/* Trading or Focus Card */}
        <SpotlightCard className="p-6 md:col-span-3" glowColor="rgba(229, 188, 94, 0.12)">
          {data.profile.showTradingModule ? (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Trading Desk
                  </p>
                  <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-primary">
                    {avgExecution}
                    <span className="text-sm font-normal text-muted"> /10</span>
                  </p>
                  <p className="text-[11px] text-muted">avg execution quality</p>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/12 text-amber-400">
                  <TrendingUp className="h-4 w-4" />
                </div>
              </div>
              <div className="space-y-1 border-t border-subtle pt-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Funded</span>
                  <span className="font-mono font-medium text-primary">
                    ${totalFundedUsd.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Payouts</span>
                  <span className="font-mono font-medium text-emerald-400">
                    ${totalPayoutsUsd.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Monthly Income
                </p>
                <div className="mt-2">
                  <CurrencyAmount
                    amountUsd={monthIncome}
                    profile={data.profile}
                    className="text-2xl font-bold"
                  />
                </div>
              </div>
              <Link
                to="/reading"
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:underline"
              >
                Open Reading Library <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </SpotlightCard>
      </div>

      {/* Pillar Rings Strip */}
      {activePillars.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {activePillars.map((pillar) => {
            const pHabits = activeHabits.filter((h) => h.pillarId === pillar.id);
            const pDone = pHabits.filter((h) => log.habits[h.id]?.done).length;
            const pPct = pHabits.length > 0 ? Math.round((pDone / pHabits.length) * 100) : 0;
            return (
              <SpotlightCard
                key={pillar.id}
                onClick={() => navigate('/roadmap')}
                className="cursor-pointer p-4 transition-transform duration-150 hover:-translate-y-0.5"
                glowColor={`${pillar.color}24`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-lg"
                    style={{ backgroundColor: `${pillar.color}1C`, color: pillar.color }}
                  >
                    <PillarIcon name={pillar.icon} className="h-4 w-4" />
                  </div>
                  <ProgressRing
                    percent={pPct}
                    size={44}
                    strokeWidth={4.5}
                    color={pillar.color}
                    label={`${pPct}`}
                  />
                </div>
                <p className="mt-3 truncate text-xs font-semibold text-primary">{pillar.name}</p>
                <p className="mt-0.5 font-mono text-[11px] text-muted">
                  {pDone}/{pHabits.length} today
                </p>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* Main Split: Daily Check-In & Quick Journal + 14-Day Chart */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Daily Habits Check-In */}
        <SpotlightCard className="p-6 lg:col-span-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-primary">Daily Check-In</h2>
              <p className="text-xs text-muted">
                {log.badDayMode
                  ? 'Showing minimum commitments so hard days never break your momentum.'
                  : activeStage
                  ? `Stage targets for ${activeStage.label} (${activeStage.months}).`
                  : 'Click habits to log progress for today.'}
              </p>
            </div>
            <Link
              to="/roadmap"
              className="text-xs font-medium text-amber-500 hover:underline dark:text-amber-400"
            >
              Customize habits →
            </Link>
          </div>

          {activeHabits.length === 0 ? (
            <div className="rounded-xl border border-dashed border-subtle p-8 text-center">
              <p className="text-sm font-medium text-primary">No habits set up yet</p>
              <p className="mt-1 text-xs text-muted">
                Add your personal habits, frequencies, and stage progression in Roadmap.
              </p>
              <Link
                to="/roadmap"
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-obsidian-950"
              >
                Build My Habits <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {activeHabits.map((habit) => {
                const pillar = data.pillars.find((p) => p.id === habit.pillarId);
                const entry = log.habits[habit.id];
                const done = Boolean(entry?.done);
                const target = getStageTarget(habit.id);
                const value = entry?.value ?? 0;

                return (
                  <div
                    key={habit.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-3.5 py-3 transition-all',
                      done
                        ? 'border-emerald-500/30 bg-emerald-500/[0.06]'
                        : 'border-subtle bg-surface-muted/35 hover:border-strong'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabitForDate(selectedDate, habit)}
                      className="flex min-w-0 flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition',
                          done
                            ? 'border-emerald-400 bg-emerald-400 text-obsidian-950'
                            : 'border-strong bg-surface'
                        )}
                      >
                        {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p
                          className={cn(
                            'truncate text-sm font-medium',
                            done ? 'text-primary' : 'text-primary'
                          )}
                        >
                          {habit.name}
                        </p>
                        <p className="truncate text-[11px] text-muted">
                          {pillar && (
                            <span style={{ color: pillar.color }} className="font-medium">
                              {pillar.name}
                            </span>
                          )}
                          {' · '}
                          {log.badDayMode
                            ? `Min: ${habit.minimumCommitment}`
                            : `${habit.weeklyFrequency}×/wk · Goal: ${
                                habit.type === 'number' ? `${target} ${habit.unit}` : 'Done'
                              }`}
                        </p>
                      </div>
                    </button>

                    {habit.type === 'number' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            toggleHabitForDate(selectedDate, habit, Math.max(0, value - 1))
                          }
                          className="h-7 w-7 rounded-lg border border-subtle bg-surface text-xs font-semibold text-secondary hover:text-primary"
                        >
                          −
                        </button>
                        <NumberInput
                          min={0}
                          value={value}
                          onChange={(num) => toggleHabitForDate(selectedDate, habit, num)}
                          className="h-7 w-14 rounded-lg border border-subtle bg-surface text-center font-mono text-xs font-semibold text-primary focus:border-amber-400/60 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => toggleHabitForDate(selectedDate, habit, value + 1)}
                          className="h-7 w-7 rounded-lg border border-subtle bg-surface text-xs font-semibold text-secondary hover:text-primary"
                        >
                          +
                        </button>
                        <span className="ml-1 hidden w-12 truncate text-[11px] text-muted sm:inline">
                          / {target} {habit.unit}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </SpotlightCard>

        {/* Right Column: Trend + Quick Journal */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          <SpotlightCard className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-primary">14-Day Momentum</h2>
                <p className="text-xs text-muted">Daily completion % trailing today</p>
              </div>
            </div>
            <div className="h-[168px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="momentumGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E5BC5E" stopOpacity={0.42} />
                      <stop offset="95%" stopColor="#E5BC5E" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10, fill: '#848A99' }}
                    axisLine={false}
                    tickLine={false}
                    interval={2}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fontSize: 10, fill: '#848A99' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10141C',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                      color: '#F3F4F6',
                    }}
                    formatter={(val: number) => [`${val}%`, 'Completion']}
                  />
                  <Area
                    type="monotone"
                    dataKey="percent"
                    stroke="#E5BC5E"
                    strokeWidth={2.2}
                    fill="url(#momentumGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </SpotlightCard>

          <SpotlightCard className="flex-1 p-6">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-primary">Quick Diary Note</h2>
              <Link
                to="/diary"
                className="text-xs font-medium text-amber-500 hover:underline dark:text-amber-400"
              >
                Full entry →
              </Link>
            </div>
            <textarea
              rows={5}
              value={log.journalEntry || ''}
              onChange={(e) =>
                updateDailyLog(selectedDate, (prev) => ({
                  ...prev,
                  journalEntry: e.target.value,
                }))
              }
              placeholder="Write honestly about today — what went well, what slipped, and how you want to show up tomorrow..."
              className="w-full resize-none rounded-xl border border-subtle bg-surface-muted/45 p-3.5 text-sm leading-relaxed text-primary placeholder:text-muted focus:border-amber-400/50 focus:outline-none focus:ring-2 focus:ring-amber-400/15"
            />
            <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
              <span>Auto-saved privately to your vault</span>
              <span className="font-mono">{(log.journalEntry || '').length} chars</span>
            </div>
          </SpotlightCard>
        </div>
      </div>

      {/* Live Synced Achievements Strip */}
      {data.milestones.length > 0 && (
        <SpotlightCard className="p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-primary">Live Achievements Progress</h2>
              <p className="text-xs text-muted">
                Automatically synced from Trading, Money, Reading &amp; your Daily Streak.
              </p>
            </div>
            <Link
              to="/roadmap"
              className="text-xs font-medium text-amber-500 hover:underline dark:text-amber-400"
            >
              Manage in Roadmap →
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.milestones.slice(0, 4).map((m) => {
              const resolved = getResolvedMilestoneValues(m, data, metrics, streak);
              const meta = METRIC_LINK_OPTIONS.find((x) => x.value === resolved.link);
              const pillar = data.pillars.find((p) => p.id === m.pillarId);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => navigate(meta?.route || '/roadmap')}
                  className="rounded-xl border border-subtle bg-surface-muted/40 p-4 text-left transition hover:-translate-y-0.5 hover:border-amber-400/35"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {resolved.isLive && (
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                      {meta?.shortSource || 'Goal'}
                    </span>
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {resolved.percent}%
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs font-semibold text-primary">{m.title}</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${resolved.percent}%` }}
                      transition={{ duration: 0.65 }}
                      className="h-full rounded-full"
                      style={{
                        backgroundColor: resolved.completed
                          ? '#10B981'
                          : pillar?.color || '#E5BC5E',
                      }}
                    />
                  </div>
                  <p className="mt-2 font-mono text-[11px] text-secondary">
                    {m.unit === 'USD'
                      ? `$${resolved.currentValue.toLocaleString()} / $${resolved.targetValue.toLocaleString()}`
                      : `${resolved.currentValue.toLocaleString()} / ${resolved.targetValue.toLocaleString()} ${m.unit}`}
                  </p>
                </button>
              );
            })}
          </div>
        </SpotlightCard>
      )}

      {/* Full Year 2027 Consistency Heatmap */}
      <SpotlightCard className="p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-primary">
              {data.profile.yearLabel} Consistency Map
            </h2>
            <p className="text-xs text-muted">
              Your private visual proof — built one honest day at a time.
            </p>
          </div>
          <span className="text-xs italic text-muted">"{data.profile.northStar}"</span>
        </div>
        <Heatmap
          year={2027}
          selectedDate={selectedDate}
          getScore={(d) => computeDayCompletion(d).percent}
          onSelectDate={(d) => setSelectedDate(d)}
        />
      </SpotlightCard>
    </motion.div>
  );
};
