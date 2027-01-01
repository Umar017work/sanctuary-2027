import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Printer, Award, CalendarRange, BarChart3 } from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import {
  cn,
  formatShortDate,
  getMonthKey,
  getWeekDates,
  getWeekStartKey,
  todayKey,
} from '../lib/utils';

export const ReviewsPage: React.FC = () => {
  const { data, metrics, updateData, toggleHabitForDate, computeDayCompletion, toast } = useData();
  const [tab, setTab] = useState<'weekly' | 'monthly' | 'yearend'>('weekly');
  const [weekStart, setWeekStart] = useState<string>(getWeekStartKey(todayKey()));
  const [monthKey, setMonthKey] = useState<string>(getMonthKey(todayKey()));

  if (!data || !metrics) return null;

  const weekDates = getWeekDates(weekStart);
  const activeHabits = data.habits.filter((h) => h.active);

  const weeklyReview = data.weeklyReviews[weekStart] || {
    weekStart,
    wins: '',
    friction: '',
    nextWeekFocus: '',
    adjustment: '',
    rating: 7,
    updatedAt: new Date().toISOString(),
  };

  const monthlyReview = data.monthlyReviews[monthKey] || {
    month: monthKey,
    highlights: '',
    misses: '',
    nextMonthPriority: '',
    financialNote: '',
    rating: 7,
    updatedAt: new Date().toISOString(),
  };

  const saveWeekly = (patch: Partial<typeof weeklyReview>) => {
    updateData((prev) => ({
      ...prev,
      weeklyReviews: {
        ...prev.weeklyReviews,
        [weekStart]: {
          ...weeklyReview,
          ...patch,
          weekStart,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  };

  const saveMonthly = (patch: Partial<typeof monthlyReview>) => {
    updateData((prev) => ({
      ...prev,
      monthlyReviews: {
        ...prev.monthlyReviews,
        [monthKey]: {
          ...monthlyReview,
          ...patch,
          month: monthKey,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  };

  // Auto-computed weekly stats
  const weekAvgCompletion = useMemo(() => {
    const scores = weekDates.map((d) => computeDayCompletion(d).percent);
    return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  }, [weekDates, computeDayCompletion]);

  const weekTrades = data.trades.filter((t) => weekDates.includes(t.date));
  const weekAvgExec =
    weekTrades.length > 0
      ? (weekTrades.reduce((s, t) => s + t.executionScore, 0) / weekTrades.length).toFixed(1)
      : '—';
  const weekImpulseUsd = data.transactions
    .filter((t) => t.type === 'impulse' && weekDates.includes(t.date))
    .reduce((s, t) => s + t.amountUsd, 0);

  // Auto-computed monthly stats
  const monthLogs = Object.values(data.dailyLogs).filter((l) => l.date.startsWith(monthKey));
  const monthAvgPct =
    monthLogs.length > 0
      ? Math.round(
          monthLogs.reduce((s, l) => s + computeDayCompletion(l.date).percent, 0) /
            monthLogs.length
        )
      : 0;
  const monthSavedUsd = data.transactions
    .filter((t) => (t.type === 'savings' || t.type === 'investment') && t.date.startsWith(monthKey))
    .reduce((s, t) => s + t.amountUsd, 0);
  const monthImpulseUsd = data.transactions
    .filter((t) => t.type === 'impulse' && t.date.startsWith(monthKey))
    .reduce((s, t) => s + t.amountUsd, 0);
  const monthTrades = data.trades.filter((t) => t.date.startsWith(monthKey));

  // Radar chart for year-end evaluation
  const radarData = data.pillars.map((p) => ({
    pillar: p.name.split('&')[0].trim(),
    score: data.yearEndEval.pillarScores[p.id] ?? 5,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-4xl text-primary">Reviews & Accountability</h1>
          <p className="mt-1 text-sm text-secondary">
            Measure reality weekly, adjust monthly, and evaluate your full 2027 transformation.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          className="no-print"
          onClick={() => window.print()}
        >
          <Printer className="h-3.5 w-3.5" /> Print Report
        </Button>
      </div>

      {/* Live 2027 Scorecard (synced from Trading, Money & Reading) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SpotlightCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Funded Capital
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-primary">
            ${metrics.activeFundedCapitalUsd.toLocaleString()}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Total Payouts
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-emerald-400">
            ${metrics.totalPayoutsUsd.toLocaleString()}
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Emergency Reserve
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-amber-400">
            ${metrics.emergencyFundUsd.toLocaleString()}{' '}
            <span className="text-xs font-normal text-muted">({metrics.emergencyPct}%)</span>
          </p>
        </SpotlightCard>
        <SpotlightCard className="p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
            Books Finished
          </p>
          <p className="mt-1 font-mono text-xl font-bold text-purple-400">
            {metrics.booksCompleted}{' '}
            <span className="text-xs font-normal text-muted">/ {data.profile.yearlyBooksTarget}</span>
          </p>
        </SpotlightCard>
      </div>

      {/* Tabs */}
      <div className="flex w-fit flex-wrap gap-1.5 rounded-2xl border border-subtle bg-surface p-1.5 no-print">
        {[
          { id: 'weekly', label: 'Weekly Matrix & Review', icon: CalendarRange },
          { id: 'monthly', label: 'Monthly Report', icon: BarChart3 },
          { id: 'yearend', label: 'Year-End Evaluation', icon: Award },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition',
                tab === item.id
                  ? 'bg-amber-400 text-obsidian-950'
                  : 'text-secondary hover:bg-surface-muted hover:text-primary'
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* WEEKLY TAB */}
      {tab === 'weekly' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-muted">
              Week of <strong className="font-mono text-primary">{weekStart}</strong>
            </p>
            <input
              type="date"
              value={weekStart}
              onChange={(e) => e.target.value && setWeekStart(getWeekStartKey(e.target.value))}
              className="rounded-xl border border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-primary"
            />
          </div>

          {/* Weekly KPI Summary */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Weekly Habit Avg</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-400">
                {weekAvgCompletion}%
              </p>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Trading Execution Avg</p>
              <p className="mt-1 font-mono text-2xl font-bold text-primary">
                {weekAvgExec}
                {weekAvgExec !== '—' && <span className="text-sm font-normal text-muted"> /10</span>}
              </p>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Weekly Impulse Spend</p>
              <p
                className={cn(
                  'mt-1 font-mono text-2xl font-bold',
                  weekImpulseUsd > 0 ? 'text-rose-400' : 'text-emerald-400'
                )}
              >
                ${weekImpulseUsd.toLocaleString()}
              </p>
            </SpotlightCard>
          </div>

          {/* 7-Day Interactive Habit Matrix */}
          <SpotlightCard className="overflow-hidden p-6">
            <h2 className="mb-4 text-base font-semibold text-primary">Weekly Habit Tracker Matrix</h2>
            {activeHabits.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted">Add habits in Roadmap to populate your weekly grid.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-subtle text-[11px] text-muted">
                      <th className="pb-3 pr-4">Habit</th>
                      {weekDates.map((d) => (
                        <th key={d} className="pb-3 text-center font-mono">
                          {formatShortDate(d)}
                        </th>
                      ))}
                      <th className="pb-3 text-right">Hit / Goal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-subtle">
                    {activeHabits.map((h) => {
                      const hits = weekDates.filter(
                        (d) => data.dailyLogs[d]?.habits[h.id]?.done
                      ).length;
                      const met = hits >= h.weeklyFrequency;
                      return (
                        <tr key={h.id}>
                          <td className="py-3 pr-4 font-medium text-primary">{h.name}</td>
                          {weekDates.map((d) => {
                            const done = Boolean(data.dailyLogs[d]?.habits[h.id]?.done);
                            return (
                              <td key={d} className="py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => toggleHabitForDate(d, h)}
                                  className={cn(
                                    'mx-auto flex h-7 w-7 items-center justify-center rounded-lg border transition',
                                    done
                                      ? 'border-emerald-400 bg-emerald-400 text-obsidian-950'
                                      : 'border-subtle bg-surface-muted/40 hover:border-strong'
                                  )}
                                >
                                  {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                                </button>
                              </td>
                            );
                          })}
                          <td
                            className={cn(
                              'py-3 text-right font-mono font-semibold',
                              met ? 'text-emerald-400' : 'text-secondary'
                            )}
                          >
                            {hits} / {h.weeklyFrequency}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </SpotlightCard>

          {/* Weekly Reflection Form */}
          <SpotlightCard className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-primary">Honest Weekly Check-In</h2>
              <span className="font-mono text-xs text-amber-400">
                Rating: {weeklyReview.rating}/10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={weeklyReview.rating}
              onChange={(e) => saveWeekly({ rating: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>What worked well this week?</label>
                <textarea
                  rows={3}
                  value={weeklyReview.wins}
                  onChange={(e) => saveWeekly({ wins: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Biggest friction or missed targets</label>
                <textarea
                  rows={3}
                  value={weeklyReview.friction}
                  onChange={(e) => saveWeekly({ friction: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>One adjustment for next week</label>
                <textarea
                  rows={2}
                  value={weeklyReview.adjustment}
                  onChange={(e) => saveWeekly({ adjustment: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Next week&apos;s #1 focus</label>
                <textarea
                  rows={2}
                  value={weeklyReview.nextWeekFocus}
                  onChange={(e) => saveWeekly({ nextWeekFocus: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button size="sm" onClick={() => toast('Weekly review saved')}>
                Save Review
              </Button>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* MONTHLY TAB */}
      {tab === 'monthly' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-primary">Monthly Progress Report</p>
            <input
              type="month"
              value={monthKey}
              onChange={(e) => e.target.value && setMonthKey(e.target.value)}
              className="rounded-xl border border-subtle bg-surface px-3 py-1.5 font-mono text-xs text-primary"
            />
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Days Logged</p>
              <p className="mt-1 font-mono text-2xl font-bold text-primary">{monthLogs.length}</p>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Avg Completion</p>
              <p className="mt-1 font-mono text-2xl font-bold text-amber-400">{monthAvgPct}%</p>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Saved (USD)</p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                ${monthSavedUsd.toLocaleString()}
              </p>
            </SpotlightCard>
            <SpotlightCard className="p-4">
              <p className="text-[11px] uppercase tracking-wider text-muted">Impulse / Trades</p>
              <p className="mt-1 font-mono text-lg font-bold text-primary">
                <span className="text-rose-400">${monthImpulseUsd}</span> · {monthTrades.length} tr
              </p>
            </SpotlightCard>
          </div>

          <SpotlightCard className="space-y-4 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-primary">Monthly Reflection ({monthKey})</h2>
              <span className="font-mono text-xs text-amber-400">
                Score: {monthlyReview.rating}/10
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={monthlyReview.rating}
              onChange={(e) => saveMonthly({ rating: Number(e.target.value) })}
              className="w-full accent-amber-400"
            />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className={labelClass}>Biggest highlights</label>
                <textarea
                  rows={3}
                  value={monthlyReview.highlights}
                  onChange={(e) => saveMonthly({ highlights: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Honest misses & leaks</label>
                <textarea
                  rows={3}
                  value={monthlyReview.misses}
                  onChange={(e) => saveMonthly({ misses: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Financial summary note (USD)</label>
                <textarea
                  rows={2}
                  value={monthlyReview.financialNote}
                  onChange={(e) => saveMonthly({ financialNote: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Next month&apos;s main priority</label>
                <textarea
                  rows={2}
                  value={monthlyReview.nextMonthPriority}
                  onChange={(e) => saveMonthly({ nextMonthPriority: e.target.value })}
                  className={inputClass + ' resize-none'}
                />
              </div>
            </div>
          </SpotlightCard>
        </div>
      )}

      {/* YEAR-END TAB */}
      {tab === 'yearend' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SpotlightCard className="space-y-4 p-6 lg:col-span-7">
            <h2 className="font-editorial text-3xl text-primary">
              December 31, {data.profile.yearLabel} Evaluation
            </h2>
            <p className="text-xs text-muted">
              Compare who you were on January 1 against who you became through daily repetition.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Who I was on Jan 1</label>
                <textarea
                  rows={4}
                  value={data.yearEndEval.jan1Identity}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      yearEndEval: {
                        ...prev.yearEndEval,
                        jan1Identity: e.target.value,
                        updatedAt: new Date().toISOString(),
                      },
                    }))
                  }
                  placeholder="Habits, mindset, finances starting the year..."
                  className={inputClass + ' resize-none'}
                />
              </div>
              <div>
                <label className={labelClass}>Who I became by Dec 31</label>
                <textarea
                  rows={4}
                  value={data.yearEndEval.dec31Identity}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      yearEndEval: {
                        ...prev.yearEndEval,
                        dec31Identity: e.target.value,
                        updatedAt: new Date().toISOString(),
                      },
                    }))
                  }
                  placeholder="Real evidence of change, not slogans..."
                  className={inputClass + ' resize-none'}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Proudest lifestyle shift</label>
              <textarea
                rows={2}
                value={data.yearEndEval.proudestShift}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    yearEndEval: { ...prev.yearEndEval, proudestShift: e.target.value },
                  }))
                }
                className={inputClass + ' resize-none'}
              />
            </div>
            <div>
              <label className={labelClass}>Hardest lesson learned</label>
              <textarea
                rows={2}
                value={data.yearEndEval.hardestLesson}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    yearEndEval: { ...prev.yearEndEval, hardestLesson: e.target.value },
                  }))
                }
                className={inputClass + ' resize-none'}
              />
            </div>
            <div>
              <label className={labelClass}>What I carry forward into 2028</label>
              <textarea
                rows={2}
                value={data.yearEndEval.carryInto2028}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    yearEndEval: { ...prev.yearEndEval, carryInto2028: e.target.value },
                  }))
                }
                className={inputClass + ' resize-none'}
              />
            </div>
          </SpotlightCard>

          <SpotlightCard className="space-y-5 p-6 lg:col-span-5">
            <h2 className="text-base font-semibold text-primary">Life Balance Radar</h2>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={radarData}>
                  <PolarGrid stroke="rgba(148,163,184,0.2)" />
                  <PolarAngleAxis dataKey="pillar" tick={{ fontSize: 11, fill: '#98A1B3' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#10141C',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Radar
                    dataKey="score"
                    stroke="#E5BC5E"
                    fill="#E5BC5E"
                    fillOpacity={0.3}
                    strokeWidth={2}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-3">
              {data.pillars.map((p) => {
                const val = data.yearEndEval.pillarScores[p.id] ?? 5;
                return (
                  <div key={p.id}>
                    <div className="flex justify-between text-xs">
                      <span className="text-secondary">{p.name}</span>
                      <span className="font-mono font-semibold text-amber-400">{val}/10</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={10}
                      value={val}
                      onChange={(e) =>
                        updateData((prev) => ({
                          ...prev,
                          yearEndEval: {
                            ...prev.yearEndEval,
                            pillarScores: {
                              ...prev.yearEndEval.pillarScores,
                              [p.id]: Number(e.target.value),
                            },
                          },
                        }))
                      }
                      className="w-full accent-amber-400"
                    />
                  </div>
                );
              })}
            </div>
          </SpotlightCard>
        </div>
      )}
    </motion.div>
  );
};
