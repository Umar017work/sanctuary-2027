import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  CheckCircle2,
  Link2,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { NumberInput } from '../components/ui/NumberInput';
import { PILLAR_ICON_OPTIONS, PillarIcon } from '../components/ui/PillarIcon';
import { CurrencyAmount } from '../components/ui/CurrencyAmount';
import {
  getResolvedMilestoneValues,
  METRIC_LINK_OPTIONS,
  resolveMilestoneLink,
} from '../lib/metrics';
import { cn, uid } from '../lib/utils';
import type {
  Habit,
  Milestone,
  MilestoneMetricLink,
  Pillar,
  PillarIconName,
  StageDefinition,
} from '../types/diary';

const COLOR_SWATCHES = [
  '#10B981',
  '#38BDF8',
  '#E5BC5E',
  '#A78BFA',
  '#F97316',
  '#F43F5E',
  '#14B8A6',
  '#EC4899',
];

export const RoadmapPage: React.FC = () => {
  const { data, metrics, computeCurrentStreak, updateData, toast } = useData();
  const [tab, setTab] = useState<'habits' | 'pillars' | 'milestones' | 'stages'>('habits');

  // Pillar modal
  const [pillarModal, setPillarModal] = useState(false);
  const [editingPillar, setEditingPillar] = useState<Pillar | null>(null);
  const [pillarForm, setPillarForm] = useState<{
    name: string;
    description: string;
    color: string;
    icon: PillarIconName;
  }>({ name: '', description: '', color: '#E5BC5E', icon: 'sparkles' });

  // Habit modal
  const [habitModal, setHabitModal] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitForm, setHabitForm] = useState<Habit | null>(null);

  // Milestone modal
  const [milestoneModal, setMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [msForm, setMsForm] = useState<Milestone | null>(null);

  // Recovery rule input
  const [newRule, setNewRule] = useState('');

  if (!data || !metrics) return null;
  const currentStreak = computeCurrentStreak();

  const openNewPillar = () => {
    setEditingPillar(null);
    setPillarForm({ name: '', description: '', color: '#E5BC5E', icon: 'sparkles' });
    setPillarModal(true);
  };

  const openEditPillar = (p: Pillar) => {
    setEditingPillar(p);
    setPillarForm({ name: p.name, description: p.description, color: p.color, icon: p.icon });
    setPillarModal(true);
  };

  const savePillar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pillarForm.name.trim()) return;
    updateData((prev) => {
      if (editingPillar) {
        return {
          ...prev,
          pillars: prev.pillars.map((p) =>
            p.id === editingPillar.id ? { ...p, ...pillarForm } : p
          ),
        };
      }
      return {
        ...prev,
        pillars: [
          ...prev.pillars,
          { id: uid('pillar'), ...pillarForm, enabled: true },
        ],
      };
    });
    setPillarModal(false);
    toast(editingPillar ? 'Pillar updated' : 'Pillar added');
  };

  const deletePillar = (id: string) => {
    updateData((prev) => ({
      ...prev,
      pillars: prev.pillars.filter((p) => p.id !== id),
      habits: prev.habits.filter((h) => h.pillarId !== id),
    }));
    toast('Pillar removed', 'info');
  };

  const openNewHabit = () => {
    setEditingHabit(null);
    setHabitForm({
      id: uid('hab'),
      pillarId: data.pillars[0]?.id || '',
      name: '',
      type: 'boolean',
      unit: 'done',
      weeklyFrequency: 5,
      startingTarget: 1,
      minimumCommitment: 'Show up for 2 minutes.',
      measureOfSuccess: 'Completed honestly.',
      stageTargets: data.stages.map((s) => ({ stageId: s.id, target: 1 })),
      active: true,
    });
    setHabitModal(true);
  };

  const openEditHabit = (h: Habit) => {
    setEditingHabit(h);
    setHabitForm({
      ...h,
      stageTargets: data.stages.map((s) => {
        const found = h.stageTargets.find((st) => st.stageId === s.id);
        return found ? { ...found } : { stageId: s.id, target: h.startingTarget };
      }),
    });
    setHabitModal(true);
  };

  const saveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitForm || !habitForm.name.trim()) return;
    updateData((prev) => ({
      ...prev,
      habits: editingHabit
        ? prev.habits.map((h) => (h.id === editingHabit.id ? habitForm : h))
        : [...prev.habits, habitForm],
    }));
    setHabitModal(false);
    toast(editingHabit ? 'Habit & progression updated' : 'Habit created');
  };

  const deleteHabit = (id: string) => {
    updateData((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== id),
    }));
    toast('Habit deleted', 'info');
  };

  const openNewMilestone = () => {
    setEditingMilestone(null);
    setMsForm({
      id: uid('ms'),
      pillarId: data.pillars[0]?.id || '',
      title: '',
      currentValue: 0,
      targetValue: 100,
      unit: 'USD',
      deadline: '2027-12-31',
      completed: false,
      linkedMetric: 'manual',
      notes: '',
    });
    setMilestoneModal(true);
  };

  const openEditMilestone = (m: Milestone) => {
    setEditingMilestone(m);
    const resolved = getResolvedMilestoneValues(m, data, metrics, currentStreak);
    setMsForm({
      ...m,
      linkedMetric: resolved.link,
      currentValue: resolved.currentValue,
      targetValue: resolved.targetValue,
    });
    setMilestoneModal(true);
  };

  const saveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msForm || !msForm.title.trim()) return;
    const link = msForm.linkedMetric || 'manual';
    updateData((prev) => {
      // Bidirectional target sync with linked modules
      let nextTrading = prev.tradingSettings;
      let nextFinance = prev.financeSettings;
      let nextProfile = prev.profile;

      if (link === 'funded_capital') {
        nextTrading = { ...nextTrading, fundedCapitalTargetUsd: msForm.targetValue };
      } else if (link === 'total_payouts') {
        nextTrading = { ...nextTrading, annualPayoutTargetUsd: msForm.targetValue };
      } else if (link === 'emergency_fund') {
        nextFinance = { ...nextFinance, emergencyFundTargetUsd: msForm.targetValue };
      } else if (link === 'investments') {
        nextFinance = { ...nextFinance, longTermInvestTargetUsd: msForm.targetValue };
      } else if (link === 'gold_reserve') {
        nextFinance = { ...nextFinance, goldFundTargetUsd: msForm.targetValue };
      } else if (link === 'books_completed') {
        nextProfile = { ...nextProfile, yearlyBooksTarget: Math.max(1, msForm.targetValue) };
      }

      return {
        ...prev,
        profile: nextProfile,
        tradingSettings: nextTrading,
        financeSettings: nextFinance,
        milestones: editingMilestone
          ? prev.milestones.map((m) => (m.id === editingMilestone.id ? msForm : m))
          : [...prev.milestones, msForm],
      };
    });
    setMilestoneModal(false);
    toast(
      link !== 'manual'
        ? 'Achievement & linked target synced everywhere!'
        : editingMilestone
        ? 'Milestone updated'
        : 'Milestone added'
    );
  };

  const updateStage = (id: string, patch: Partial<StageDefinition>) => {
    updateData((prev) => ({
      ...prev,
      stages: prev.stages.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const addRecoveryRule = () => {
    if (!newRule.trim()) return;
    updateData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        recoveryProtocol: [...prev.profile.recoveryProtocol, newRule.trim()],
      },
    }));
    setNewRule('');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-4xl text-primary">2027 Roadmap & Goals</h1>
          <p className="mt-1 text-sm text-secondary">
            100% editable — shape every pillar, habit, stage, target, and achievement to match your own life.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {tab === 'habits' && (
            <Button size="sm" onClick={openNewHabit}>
              <Plus className="h-3.5 w-3.5" /> New Habit
            </Button>
          )}
          {tab === 'pillars' && (
            <Button size="sm" onClick={openNewPillar}>
              <Plus className="h-3.5 w-3.5" /> New Pillar
            </Button>
          )}
          {tab === 'milestones' && (
            <Button size="sm" onClick={openNewMilestone}>
              <Plus className="h-3.5 w-3.5" /> New Milestone
            </Button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-subtle bg-surface p-1.5 w-fit">
        {[
          { id: 'habits', label: `Habits & Progression (${data.habits.length})` },
          { id: 'pillars', label: `Pillars (${data.pillars.length})` },
          { id: 'milestones', label: `Achievements (${data.milestones.length})` },
          { id: 'stages', label: 'Stages & Recovery' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={cn(
              'rounded-xl px-4 py-2 text-xs font-semibold transition',
              tab === item.id
                ? 'bg-amber-400 text-obsidian-950'
                : 'text-secondary hover:bg-surface-muted hover:text-primary'
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB: HABITS */}
      {tab === 'habits' && (
        <div className="space-y-4">
          {data.habits.length === 0 ? (
            <SpotlightCard className="p-10 text-center">
              <p className="text-sm font-medium text-primary">No habits configured yet.</p>
              <p className="mt-1 text-xs text-muted">
                Create your first habit with starting targets and a gradual 4-stage ramp-up.
              </p>
              <Button className="mt-4" size="sm" onClick={openNewHabit}>
                <Plus className="h-3.5 w-3.5" /> Add First Habit
              </Button>
            </SpotlightCard>
          ) : (
            data.habits.map((h) => {
              const pillar = data.pillars.find((p) => p.id === h.pillarId);
              return (
                <SpotlightCard key={h.id} className="p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div
                        className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor: `${pillar?.color || '#E5BC5E'}1C`,
                          color: pillar?.color || '#E5BC5E',
                        }}
                      >
                        <PillarIcon name={pillar?.icon || 'sparkles'} className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-semibold text-primary">{h.name}</h3>
                          <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[10px] font-medium text-secondary">
                            {h.weeklyFrequency}× / week
                          </span>
                          {!h.active && (
                            <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[10px] text-rose-400">
                              Paused
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-muted">
                          <strong className="text-secondary">Minimum (bad day):</strong>{' '}
                          {h.minimumCommitment}
                        </p>
                        <p className="mt-0.5 text-xs text-muted">
                          <strong className="text-secondary">Success measure:</strong>{' '}
                          {h.measureOfSuccess}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => openEditHabit(h)}>
                        <Pencil className="h-3 w-3" /> Edit
                      </Button>
                      <button
                        type="button"
                        onClick={() => deleteHabit(h.id)}
                        className="rounded-lg p-2 text-muted transition hover:bg-rose-500/10 hover:text-rose-400"
                        aria-label="Delete habit"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 4-Stage Progression Strip */}
                  <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
                    {data.stages.map((s) => {
                      const st = h.stageTargets.find((x) => x.stageId === s.id);
                      const targetVal = st?.target ?? h.startingTarget;
                      return (
                        <div
                          key={s.id}
                          className="rounded-xl border border-subtle bg-surface-muted/40 px-3 py-2"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                            {s.months} · {s.label}
                          </p>
                          <p className="mt-1 font-mono text-xs font-semibold text-primary">
                            {h.type === 'number' ? `${targetVal} ${h.unit}` : 'Check daily'}
                          </p>
                          {st?.note && <p className="mt-0.5 truncate text-[10px] text-muted">{st.note}</p>}
                        </div>
                      );
                    })}
                  </div>
                </SpotlightCard>
              );
            })
          )}
        </div>
      )}

      {/* TAB: PILLARS */}
      {tab === 'pillars' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.pillars.map((p) => {
            const count = data.habits.filter((h) => h.pillarId === p.id).length;
            return (
              <SpotlightCard key={p.id} className="p-5" glowColor={`${p.color}24`}>
                <div className="flex items-start justify-between">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: `${p.color}20`, color: p.color }}
                  >
                    <PillarIcon name={p.icon} className="h-5 w-5" />
                  </div>
                  <div className="flex gap-1">
                    <button
                      type="button"
                      onClick={() => openEditPillar(p)}
                      className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-primary"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePillar(p.id)}
                      className="rounded-lg p-1.5 text-muted hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                <h3 className="mt-4 text-base font-semibold text-primary">{p.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-secondary">{p.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-subtle pt-3 text-xs">
                  <span className="font-mono text-muted">{count} linked habits</span>
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: p.color }}
                  />
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      {/* TAB: MILESTONES */}
      {tab === 'milestones' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {data.milestones.length === 0 ? (
            <SpotlightCard className="p-8 text-center md:col-span-2">
              <p className="text-sm font-medium text-primary">No milestones added yet.</p>
              <Button className="mt-4" size="sm" onClick={openNewMilestone}>
                <Plus className="h-3.5 w-3.5" /> Add Milestone
              </Button>
            </SpotlightCard>
          ) : (
            data.milestones.map((m) => {
              const pillar = data.pillars.find((p) => p.id === m.pillarId);
              const resolved = getResolvedMilestoneValues(m, data, metrics, currentStreak);
              const linkMeta = METRIC_LINK_OPTIONS.find((x) => x.value === resolved.link);
              const remaining = Math.max(0, resolved.targetValue - resolved.currentValue);
              const isUsd = m.unit.toUpperCase() === 'USD';

              return (
                <SpotlightCard
                  key={m.id}
                  className={cn(
                    'p-6 transition-transform duration-150 hover:-translate-y-0.5',
                    resolved.completed && 'border-emerald-500/40'
                  )}
                  glowColor={`${resolved.completed ? '#10B981' : pillar?.color || '#E5BC5E'}26`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
                          style={{
                            backgroundColor: `${pillar?.color || '#E5BC5E'}1C`,
                            color: pillar?.color || '#E5BC5E',
                          }}
                        >
                          <Target className="h-3 w-3" />
                          {pillar?.name || 'Personal'}
                        </span>
                        {resolved.isLive && (
                          <Link
                            to={linkMeta?.route || '/'}
                            className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-400 transition hover:bg-emerald-500/20"
                          >
                            <Link2 className="h-2.5 w-2.5" />
                            Live from {linkMeta?.shortSource}
                            <ArrowUpRight className="h-2.5 w-2.5" />
                          </Link>
                        )}
                      </div>
                      <h3 className="mt-2.5 flex items-center gap-2 text-base font-semibold text-primary">
                        {m.title}
                        {resolved.completed && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                        )}
                      </h3>
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        Deadline: {m.deadline}
                      </p>
                    </div>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEditMilestone(m)}
                        className="rounded-lg p-1.5 text-secondary hover:bg-surface-muted hover:text-primary"
                        title="Edit achievement"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            milestones: prev.milestones.filter((x) => x.id !== m.id),
                          }))
                        }
                        className="rounded-lg p-1.5 text-muted hover:text-rose-400"
                        title="Delete achievement"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Hero progress numbers */}
                  <div className="mt-5 flex items-end justify-between gap-3">
                    <div>
                      {isUsd ? (
                        <CurrencyAmount
                          amountUsd={resolved.currentValue}
                          profile={data.profile}
                          className="text-2xl font-bold"
                        />
                      ) : (
                        <p className="font-mono text-2xl font-bold tabular-nums text-primary">
                          {resolved.currentValue.toLocaleString()}{' '}
                          <span className="text-sm font-normal text-muted">{m.unit}</span>
                        </p>
                      )}
                      <p className="mt-0.5 font-mono text-[11px] text-muted">
                        Goal:{' '}
                        {isUsd
                          ? `$${resolved.targetValue.toLocaleString()}`
                          : `${resolved.targetValue.toLocaleString()} ${m.unit}`}
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className={cn(
                          'font-mono text-2xl font-bold tabular-nums',
                          resolved.completed ? 'text-emerald-400' : 'text-amber-400'
                        )}
                      >
                        {resolved.percent}%
                      </span>
                      <p className="font-mono text-[10px] text-muted">
                        {resolved.completed
                          ? 'Achieved!'
                          : isUsd
                          ? `$${remaining.toLocaleString()} left`
                          : `${remaining.toLocaleString()} left`}
                      </p>
                    </div>
                  </div>

                  {/* Gradient Progress Bar */}
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface-muted">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${resolved.percent}%` }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{
                        background: resolved.completed
                          ? 'linear-gradient(90deg, #10B981, #34D399)'
                          : `linear-gradient(90deg, ${pillar?.color || '#E5BC5E'}, #E5BC5E)`,
                      }}
                    />
                  </div>

                  {resolved.isLive ? (
                    <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                      <span>Updates automatically when you edit {linkMeta?.shortSource}.</span>
                      <Link
                        to={linkMeta?.route || '/'}
                        className="font-semibold text-amber-400 hover:underline"
                      >
                        Update in {linkMeta?.shortSource} →
                      </Link>
                    </div>
                  ) : (
                    <input
                      type="range"
                      min={0}
                      max={resolved.targetValue || 100}
                      step={resolved.targetValue >= 1000 ? 50 : 1}
                      value={resolved.currentValue}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        updateData((prev) => ({
                          ...prev,
                          milestones: prev.milestones.map((x) =>
                            x.id === m.id
                              ? { ...x, currentValue: val, completed: val >= x.targetValue }
                              : x
                          ),
                        }));
                      }}
                      className="mt-3 w-full accent-amber-400"
                    />
                  )}

                  {m.notes && <p className="mt-2 text-xs text-muted">{m.notes}</p>}
                </SpotlightCard>
              );
            })
          )}
        </div>
      )}

      {/* TAB: STAGES & RECOVERY */}
      {tab === 'stages' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Implementation Stages (Editable)
            </h2>
            {data.stages.map((s) => (
              <SpotlightCard key={s.id} className="space-y-3 p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>Stage name</label>
                    <input
                      type="text"
                      value={s.label}
                      onChange={(e) => updateStage(s.id, { label: e.target.value })}
                      className={inputClass + ' py-2'}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Months label</label>
                    <input
                      type="text"
                      value={s.months}
                      onChange={(e) => updateStage(s.id, { months: e.target.value })}
                      className={inputClass + ' py-2'}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className={labelClass}>Start</label>
                      <input
                        type="date"
                        value={s.startDate}
                        onChange={(e) => updateStage(s.id, { startDate: e.target.value })}
                        className={inputClass + ' py-2 px-2 font-mono text-[11px]'}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>End</label>
                      <input
                        type="date"
                        value={s.endDate}
                        onChange={(e) => updateStage(s.id, { endDate: e.target.value })}
                        className={inputClass + ' py-2 px-2 font-mono text-[11px]'}
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Focus principle</label>
                  <input
                    type="text"
                    value={s.focus}
                    onChange={(e) => updateStage(s.id, { focus: e.target.value })}
                    className={inputClass + ' py-2'}
                  />
                </div>
              </SpotlightCard>
            ))}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              Bad-Day & Recovery Protocol
            </h2>
            <SpotlightCard className="space-y-3 p-5">
              <p className="text-xs text-muted">
                Rules to follow when a day or week breaks down so one slip never ruins the year.
              </p>
              <div className="space-y-2">
                {data.profile.recoveryProtocol.map((rule, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 rounded-xl border border-subtle bg-surface-muted/40 px-3 py-2.5 text-xs text-secondary"
                  >
                    <span>
                      <strong className="mr-1.5 font-mono text-amber-400">{idx + 1}.</strong>
                      {rule}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateData((prev) => ({
                          ...prev,
                          profile: {
                            ...prev.profile,
                            recoveryProtocol: prev.profile.recoveryProtocol.filter(
                              (_, i) => i !== idx
                            ),
                          },
                        }))
                      }
                      className="text-muted hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newRule}
                  onChange={(e) => setNewRule(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addRecoveryRule()}
                  placeholder="Add personal recovery rule..."
                  className={inputClass + ' py-2 text-xs'}
                />
                <Button size="sm" variant="secondary" onClick={addRecoveryRule}>
                  Add
                </Button>
              </div>
            </SpotlightCard>

            <SpotlightCard className="p-5">
              <label className={labelClass}>My 2027 North Star statement</label>
              <textarea
                rows={3}
                value={data.profile.northStar}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, northStar: e.target.value },
                  }))
                }
                className={inputClass + ' resize-none'}
              />
            </SpotlightCard>
          </div>
        </div>
      )}

      {/* Pillar Modal */}
      <Modal
        open={pillarModal}
        onClose={() => setPillarModal(false)}
        title={editingPillar ? 'Edit Pillar' : 'Create Pillar'}
      >
        <form onSubmit={savePillar} className="space-y-4">
          <div>
            <label className={labelClass}>Pillar name</label>
            <input
              type="text"
              required
              value={pillarForm.name}
              onChange={(e) => setPillarForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="e.g. Career, Faith, Fitness, Creativity"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={2}
              value={pillarForm.description}
              onChange={(e) => setPillarForm((f) => ({ ...f, description: e.target.value }))}
              className={inputClass + ' resize-none'}
            />
          </div>
          <div>
            <label className={labelClass}>Icon</label>
            <select
              value={pillarForm.icon}
              onChange={(e) =>
                setPillarForm((f) => ({ ...f, icon: e.target.value as PillarIconName }))
              }
              className={inputClass}
            >
              {PILLAR_ICON_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Accent color</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPillarForm((f) => ({ ...f, color: c }))}
                  className={cn(
                    'h-8 w-8 rounded-lg transition',
                    pillarForm.color === c && 'ring-2 ring-white ring-offset-2 ring-offset-obsidian-900'
                  )}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setPillarModal(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingPillar ? 'Save Pillar' : 'Add Pillar'}</Button>
          </div>
        </form>
      </Modal>

      {/* Habit Modal */}
      <Modal
        open={habitModal}
        onClose={() => setHabitModal(false)}
        title={editingHabit ? 'Edit Habit & Stage Progression' : 'Create Habit'}
        maxWidth="max-w-2xl"
      >
        {habitForm && (
          <form onSubmit={saveHabit} className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass}>Habit name</label>
                <input
                  type="text"
                  required
                  value={habitForm.name}
                  onChange={(e) => setHabitForm({ ...habitForm, name: e.target.value })}
                  placeholder="e.g. Morning Jog"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Pillar</label>
                <select
                  value={habitForm.pillarId}
                  onChange={(e) => setHabitForm({ ...habitForm, pillarId: e.target.value })}
                  className={inputClass}
                >
                  {data.pillars.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div>
                <label className={labelClass}>Tracking type</label>
                <select
                  value={habitForm.type}
                  onChange={(e) =>
                    setHabitForm({ ...habitForm, type: e.target.value as 'boolean' | 'number' })
                  }
                  className={inputClass}
                >
                  <option value="boolean">Checkmark</option>
                  <option value="number">Numeric target</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>Unit</label>
                <input
                  type="text"
                  value={habitForm.unit}
                  onChange={(e) => setHabitForm({ ...habitForm, unit: e.target.value })}
                  placeholder="min, pages, prayers"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Days / week</label>
                <NumberInput
                  min={1}
                  max={7}
                  value={habitForm.weeklyFrequency}
                  onChange={(num) =>
                    setHabitForm({ ...habitForm, weeklyFrequency: num || 1 })
                  }
                  className={inputClass + ' font-mono'}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Minimum commitment (on difficult / bad days)</label>
              <input
                type="text"
                value={habitForm.minimumCommitment}
                onChange={(e) => setHabitForm({ ...habitForm, minimumCommitment: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>How to measure success</label>
              <input
                type="text"
                value={habitForm.measureOfSuccess}
                onChange={(e) => setHabitForm({ ...habitForm, measureOfSuccess: e.target.value })}
                className={inputClass}
              />
            </div>

            {habitForm.type === 'number' && (
              <div className="space-y-2 rounded-xl border border-subtle bg-surface-muted/35 p-4">
                <p className="text-xs font-semibold text-primary">Gradual Stage Targets</p>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {data.stages.map((s) => {
                    const st = habitForm.stageTargets.find((x) => x.stageId === s.id);
                    return (
                      <div key={s.id}>
                        <label className="mb-1 block text-[10px] font-medium text-muted">
                          {s.months} ({s.label})
                        </label>
                        <NumberInput
                          min={0}
                          value={st?.target ?? 1}
                          onChange={(val) => {
                            setHabitForm({
                              ...habitForm,
                              stageTargets: habitForm.stageTargets.map((x) =>
                                x.stageId === s.id ? { ...x, target: val } : x
                              ),
                            });
                          }}
                          className={inputClass + ' py-1.5 font-mono text-xs'}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <label className="flex items-center gap-2 text-xs text-secondary">
              <input
                type="checkbox"
                checked={habitForm.active}
                onChange={(e) => setHabitForm({ ...habitForm, active: e.target.checked })}
                className="accent-amber-400"
              />
              Active on Today&apos;s dashboard
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setHabitModal(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingHabit ? 'Save Habit' : 'Create Habit'}</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Milestone Modal */}
      <Modal
        open={milestoneModal}
        onClose={() => setMilestoneModal(false)}
        title={editingMilestone ? 'Edit Milestone' : 'Add Milestone'}
      >
        {msForm && (
          <form onSubmit={saveMilestone} className="space-y-4">
            <div>
              <label className={labelClass}>Achievement title</label>
              <input
                type="text"
                required
                value={msForm.title}
                onChange={(e) => setMsForm({ ...msForm, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelClass}>Pillar</label>
                <select
                  value={msForm.pillarId}
                  onChange={(e) => setMsForm({ ...msForm, pillarId: e.target.value })}
                  className={inputClass}
                >
                  {data.pillars.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Deadline</label>
                <input
                  type="date"
                  value={msForm.deadline}
                  onChange={(e) => setMsForm({ ...msForm, deadline: e.target.value })}
                  className={inputClass + ' font-mono'}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Live data link (auto-sync across tabs)</label>
              <select
                value={msForm.linkedMetric || resolveMilestoneLink(msForm)}
                onChange={(e) => {
                  const link = e.target.value as MilestoneMetricLink;
                  const meta = METRIC_LINK_OPTIONS.find((x) => x.value === link);
                  setMsForm({
                    ...msForm,
                    linkedMetric: link,
                    unit: link === 'manual' ? msForm.unit : meta?.defaultUnit || msForm.unit,
                  });
                }}
                className={inputClass}
              >
                {METRIC_LINK_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className={labelClass}>
                  {(msForm.linkedMetric || 'manual') !== 'manual' ? 'Current (auto)' : 'Current'}
                </label>
                <NumberInput
                  value={msForm.currentValue}
                  onChange={(val) => setMsForm({ ...msForm, currentValue: val })}
                  className={
                    inputClass +
                    ' font-mono' +
                    ((msForm.linkedMetric || 'manual') !== 'manual' ? ' opacity-60 pointer-events-none' : '')
                  }
                />
              </div>
              <div>
                <label className={labelClass}>Target</label>
                <NumberInput
                  value={msForm.targetValue}
                  onChange={(val) => setMsForm({ ...msForm, targetValue: val })}
                  className={inputClass + ' font-mono'}
                />
              </div>
              <div>
                <label className={labelClass}>Unit</label>
                <input
                  type="text"
                  value={msForm.unit}
                  onChange={(e) => setMsForm({ ...msForm, unit: e.target.value })}
                  placeholder="USD, books"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                rows={2}
                value={msForm.notes || ''}
                onChange={(e) => setMsForm({ ...msForm, notes: e.target.value })}
                className={inputClass + ' resize-none'}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="ghost" onClick={() => setMilestoneModal(false)}>
                Cancel
              </Button>
              <Button type="submit">{editingMilestone ? 'Save Changes' : 'Add Milestone'}</Button>
            </div>
          </form>
        )}
      </Modal>
    </motion.div>
  );
};
