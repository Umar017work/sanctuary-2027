import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  Plus,
  Search,
  Smartphone,
  Trash2,
  CalendarDays,
  Sparkles,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { NumberInput } from '../components/ui/NumberInput';
import { cn, formatReadableDate, uid } from '../lib/utils';
import type { ScheduleBlock } from '../types/diary';

const MOODS = [
  { val: 1, label: 'Low', emoji: '😔' },
  { val: 2, label: 'Heavy', emoji: '😕' },
  { val: 3, label: 'Steady', emoji: '😐' },
  { val: 4, label: 'Good', emoji: '🙂' },
  { val: 5, label: 'Strong', emoji: '😄' },
];

export const DiaryPage: React.FC = () => {
  const { data, selectedDate, setSelectedDate, getOrCreateLog, updateDailyLog, updateData, toast } =
    useData();
  const [search, setSearch] = useState('');
  const [scheduleModal, setScheduleModal] = useState(false);
  const [editingBlock, setEditingBlock] = useState<ScheduleBlock | null>(null);
  const [blockForm, setBlockForm] = useState({
    startTime: '06:00',
    endTime: '06:30',
    title: '',
    pillarId: '',
    note: '',
  });

  if (!data) return null;

  const log = getOrCreateLog(selectedDate);

  const sortedSchedule = useMemo(
    () => [...data.schedule].sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [data.schedule]
  );

  const pastEntries = useMemo(() => {
    return Object.values(data.dailyLogs)
      .filter((entry) => {
        const text = `${entry.journalEntry || ''} ${entry.morningIntention || ''} ${entry.eveningReflection || ''} ${entry.lessonLearned || ''}`.trim();
        if (!text) return false;
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return text.toLowerCase().includes(q) || entry.date.includes(q);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [data.dailyLogs, search]);

  const openAddBlock = () => {
    setEditingBlock(null);
    setBlockForm({
      startTime: '07:00',
      endTime: '07:30',
      title: '',
      pillarId: data.pillars[0]?.id || '',
      note: '',
    });
    setScheduleModal(true);
  };

  const openEditBlock = (block: ScheduleBlock) => {
    setEditingBlock(block);
    setBlockForm({
      startTime: block.startTime,
      endTime: block.endTime,
      title: block.title,
      pillarId: block.pillarId || '',
      note: block.note || '',
    });
    setScheduleModal(true);
  };

  const saveBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!blockForm.title.trim()) return;
    updateData((prev) => {
      if (editingBlock) {
        return {
          ...prev,
          schedule: prev.schedule.map((b) =>
            b.id === editingBlock.id ? { ...b, ...blockForm } : b
          ),
        };
      }
      return {
        ...prev,
        schedule: [...prev.schedule, { id: uid('sch'), ...blockForm }],
      };
    });
    setScheduleModal(false);
    toast(editingBlock ? 'Schedule block updated' : 'Schedule block added');
  };

  const deleteBlock = (id: string) => {
    updateData((prev) => ({
      ...prev,
      schedule: prev.schedule.filter((b) => b.id !== id),
    }));
    toast('Schedule block removed', 'info');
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
          <h1 className="font-editorial text-4xl text-primary">Daily Diary & Schedule</h1>
          <p className="mt-1 text-sm text-secondary">{formatReadableDate(selectedDate)}</p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-subtle bg-surface px-3 py-1.5">
          <CalendarDays className="h-4 w-4 text-amber-400" />
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="bg-transparent font-mono text-xs font-medium text-primary focus:outline-none"
          />
        </div>
      </div>

      {/* Mood / Energy / Sleep / Phone Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SpotlightCard className="p-4">
          <p className={labelClass}>Mood</p>
          <div className="mt-2 flex items-center justify-between gap-1">
            {MOODS.map((m) => (
              <button
                key={m.val}
                type="button"
                onClick={() => updateDailyLog(selectedDate, (p) => ({ ...p, mood: m.val }))}
                title={m.label}
                className={cn(
                  'flex h-10 flex-1 items-center justify-center rounded-xl border text-lg transition',
                  log.mood === m.val
                    ? 'border-amber-400/50 bg-amber-400/15 scale-105'
                    : 'border-subtle bg-surface-muted/40 opacity-65 hover:opacity-100'
                )}
              >
                {m.emoji}
              </button>
            ))}
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="flex items-center justify-between">
            <label className={labelClass}>Energy & Focus</label>
            <span className="font-mono text-[11px] text-amber-400">
              E:{log.energy}/5 · F:{log.focus}/5
            </span>
          </div>
          <div className="mt-2 space-y-2">
            <input
              type="range"
              min={1}
              max={5}
              value={log.energy}
              onChange={(e) =>
                updateDailyLog(selectedDate, (p) => ({ ...p, energy: Number(e.target.value) }))
              }
              className="w-full accent-emerald-400"
            />
            <input
              type="range"
              min={1}
              max={5}
              value={log.focus}
              onChange={(e) =>
                updateDailyLog(selectedDate, (p) => ({ ...p, focus: Number(e.target.value) }))
              }
              className="w-full accent-amber-400"
            />
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className={labelClass}>Wake time</label>
              <input
                type="time"
                value={log.wakeTime || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, wakeTime: e.target.value }))
                }
                className={inputClass + ' py-2 font-mono text-xs'}
              />
            </div>
            <div>
              <label className={labelClass}>Sleep time</label>
              <input
                type="time"
                value={log.sleepTime || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, sleepTime: e.target.value }))
                }
                className={inputClass + ' py-2 font-mono text-xs'}
              />
            </div>
          </div>
        </SpotlightCard>

        <SpotlightCard className="p-4">
          <label className={labelClass}>
            <span className="inline-flex items-center gap-1.5">
              <Smartphone className="h-3.5 w-3.5 text-purple-400" />
              Phone screen time (hrs)
            </span>
          </label>
          <NumberInput
            step="0.25"
            min={0}
            max={24}
            placeholder="e.g. 2.5"
            value={log.phoneHours}
            onChange={(num) =>
              updateDailyLog(selectedDate, (p) => ({
                ...p,
                phoneHours: num === 0 ? undefined : num,
              }))
            }
            className={inputClass + ' font-mono'}
          />
        </SpotlightCard>
      </div>

      {/* Main Split: Guided Diary + Editable Schedule */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Guided Prompts & Freeform Entry */}
        <SpotlightCard className="space-y-5 p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
              <Sparkles className="h-4 w-4 text-amber-400" />
              Private Reflection
            </h2>
            <span className="text-[11px] text-muted">Auto-saved locally & cloud</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Morning intention</label>
              <textarea
                rows={2}
                value={log.morningIntention || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, morningIntention: e.target.value }))
                }
                placeholder="How do I want to behave today?"
                className={inputClass + ' resize-none'}
              />
            </div>
            <div>
              <label className={labelClass}>Tomorrow&apos;s #1 priority</label>
              <textarea
                rows={2}
                value={log.tomorrowPriority || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, tomorrowPriority: e.target.value }))
                }
                placeholder="One non-negotiable task..."
                className={inputClass + ' resize-none'}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Personal diary entry</label>
            <textarea
              rows={7}
              value={log.journalEntry || ''}
              onChange={(e) =>
                updateDailyLog(selectedDate, (p) => ({ ...p, journalEntry: e.target.value }))
              }
              placeholder="Write completely unfiltered. Nobody else can ever read this..."
              className={inputClass + ' resize-y leading-relaxed'}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Evening reflection (wins)</label>
              <textarea
                rows={3}
                value={log.eveningReflection || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, eveningReflection: e.target.value }))
                }
                placeholder="What did I handle with discipline today?"
                className={inputClass + ' resize-none'}
              />
            </div>
            <div>
              <label className={labelClass}>One mistake & recovery lesson</label>
              <textarea
                rows={3}
                value={log.lessonLearned || ''}
                onChange={(e) =>
                  updateDailyLog(selectedDate, (p) => ({ ...p, lessonLearned: e.target.value }))
                }
                placeholder="Be honest, not harsh — extract the rule."
                className={inputClass + ' resize-none'}
              />
            </div>
          </div>
        </SpotlightCard>

        {/* Editable Daily Schedule */}
        <SpotlightCard className="p-6 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="inline-flex items-center gap-2 text-base font-semibold text-primary">
                <Clock className="h-4 w-4 text-sky-400" />
                Daily Schedule
              </h2>
              <p className="text-xs text-muted">Fully editable to fit your own life rhythm</p>
            </div>
            <Button size="sm" variant="secondary" onClick={openAddBlock}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          {sortedSchedule.length === 0 ? (
            <div className="rounded-xl border border-dashed border-subtle p-6 text-center text-xs text-muted">
              No time blocks yet. Add your wake, work, workout, or study blocks.
            </div>
          ) : (
            <div className="space-y-2">
              {sortedSchedule.map((block) => {
                const done = Boolean(log.scheduleDone[block.id]);
                const pillar = data.pillars.find((p) => p.id === block.pillarId);
                return (
                  <div
                    key={block.id}
                    className={cn(
                      'group flex items-start justify-between gap-2 rounded-xl border p-3 transition',
                      done
                        ? 'border-emerald-500/25 bg-emerald-500/[0.06]'
                        : 'border-subtle bg-surface-muted/35 hover:border-strong'
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        updateDailyLog(selectedDate, (p) => ({
                          ...p,
                          scheduleDone: { ...p.scheduleDone, [block.id]: !done },
                        }))
                      }
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                    >
                      <span
                        className={cn(
                          'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition',
                          done
                            ? 'border-emerald-400 bg-emerald-400 text-obsidian-950'
                            : 'border-strong bg-surface'
                        )}
                      >
                        {done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] text-amber-500 dark:text-amber-300">
                          {block.startTime} – {block.endTime}
                        </p>
                        <p
                          className={cn(
                            'text-sm font-medium',
                            done ? 'line-through text-muted' : 'text-primary'
                          )}
                        >
                          {block.title}
                        </p>
                        {(block.note || pillar) && (
                          <p className="mt-0.5 text-[11px] text-muted">
                            {pillar && (
                              <span style={{ color: pillar.color }}>{pillar.name}</span>
                            )}
                            {pillar && block.note ? ' · ' : ''}
                            {block.note}
                          </p>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={() => openEditBlock(block)}
                        className="rounded-lg px-2 py-1 text-[11px] text-secondary hover:bg-surface hover:text-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBlock(block.id)}
                        className="rounded-lg p-1 text-muted hover:text-rose-400"
                        aria-label="Delete schedule block"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </SpotlightCard>
      </div>

      {/* Searchable Past Diary Entries */}
      <SpotlightCard className="p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-primary">Diary Archive</h2>
            <p className="text-xs text-muted">{pastEntries.length} saved entries</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search notes or dates..."
              className={inputClass + ' pl-9 py-2 text-xs'}
            />
          </div>
        </div>

        {pastEntries.length === 0 ? (
          <p className="py-8 text-center text-xs text-muted">
            Your written diary entries will appear here automatically.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {pastEntries.slice(0, 12).map((entry) => {
              const moodObj = MOODS.find((m) => m.val === entry.mood);
              return (
                <button
                  key={entry.date}
                  type="button"
                  onClick={() => setSelectedDate(entry.date)}
                  className="rounded-xl border border-subtle bg-surface-muted/35 p-4 text-left transition hover:border-amber-400/40"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-amber-500 dark:text-amber-300">
                      {entry.date}
                    </span>
                    <span>{moodObj?.emoji || '😐'}</span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-secondary">
                    {entry.journalEntry || entry.eveningReflection || entry.morningIntention}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </SpotlightCard>

      {/* Schedule Block Modal */}
      <Modal
        open={scheduleModal}
        onClose={() => setScheduleModal(false)}
        title={editingBlock ? 'Edit Schedule Block' : 'Add Schedule Block'}
      >
        <form onSubmit={saveBlock} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Start time</label>
              <input
                type="time"
                required
                value={blockForm.startTime}
                onChange={(e) => setBlockForm((f) => ({ ...f, startTime: e.target.value }))}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>End time</label>
              <input
                type="time"
                required
                value={blockForm.endTime}
                onChange={(e) => setBlockForm((f) => ({ ...f, endTime: e.target.value }))}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Title</label>
            <input
              type="text"
              required
              placeholder="e.g. Morning Jog or Deep Work"
              value={blockForm.title}
              onChange={(e) => setBlockForm((f) => ({ ...f, title: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Linked pillar</label>
            <select
              value={blockForm.pillarId}
              onChange={(e) => setBlockForm((f) => ({ ...f, pillarId: e.target.value }))}
              className={inputClass}
            >
              <option value="">None</option>
              {data.pillars.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Optional note</label>
            <input
              type="text"
              placeholder="e.g. Phone stays in another room"
              value={blockForm.note}
              onChange={(e) => setBlockForm((f) => ({ ...f, note: e.target.value }))}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setScheduleModal(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingBlock ? 'Save Changes' : 'Add Block'}</Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};
