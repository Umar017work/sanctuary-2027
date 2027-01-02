import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  BellOff,
  Check,
  Clock,
  MessageCircleHeart,
  RotateCcw,
  Send,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { Button, inputClass } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { evaluateScheduleCheckIns, type EvaluatedBlock } from '../lib/checkin';
import {
  getDeviceTimezone,
  getPushSupportStatus,
  getVapidPublicKey,
  isDevicePushSubscribed,
  sendTestPushNotification,
  subscribeDeviceToPush,
  syncPushSubscriptionIfActive,
  unsubscribeDeviceFromPush,
} from '../lib/push';
import { cn, formatReadableDate, todayKey } from '../lib/utils';

const DELAY_OPTIONS = [
  { value: 0, label: 'Right when it ends' },
  { value: 15, label: '15 min after' },
  { value: 30, label: '30 min after' },
  { value: 60, label: '1 hour after' },
  { value: 90, label: '1.5 hours after' },
  { value: 120, label: '2 hours after' },
];

export const CheckInPage: React.FC = () => {
  const { user } = useAuth();
  const { data, selectedDate, setSelectedDate, updateDailyLog, updateData, toast } = useData();
  const [now, setNow] = useState(() => new Date());
  const [installModal, setInstallModal] = useState(false);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushIssue, setPushIssue] = useState<string | null>(null);
  const [testingPush, setTestingPush] = useState(false);
  const notifiedIdsRef = useRef<Set<string>>(new Set());

  const pushSupport = getPushSupportStatus();
  const hasVapidKey = Boolean(getVapidPublicKey());
  const isCloudUser = user?.mode === 'supabase';
  const deviceTimezone = getDeviceTimezone();

  // Tick every 30s so newly due blocks appear live without refreshing
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  // Inspect existing Web Push subscription & keep device timezone fresh in Supabase
  useEffect(() => {
    let active = true;
    void (async () => {
      const subActive = await isDevicePushSubscribed();
      if (!active) return;
      setPushSubscribed(subActive);
      if (subActive && isCloudUser && user?.id) {
        await syncPushSubscriptionIfActive(user.id);
      }
    })();
    return () => {
      active = false;
    };
  }, [isCloudUser, user?.id]);

  if (!data) return null;

  const delayMinutes = data.profile.checkInDelayMinutes ?? 60;
  const notifEnabled = Boolean(data.profile.checkInNotifications);

  const evaluated = useMemo(
    () => evaluateScheduleCheckIns(data, selectedDate, now),
    [data, selectedDate, now]
  );

  // Fallback in-app notification with direct Yes / No action buttons (skipped when real background Web Push is active)
  useEffect(() => {
    if (!notifEnabled || pushSubscribed || selectedDate !== todayKey()) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const sendNotification = async (item: EvaluatedBlock, key: string) => {
      const title = `Did you complete ${item.block.title}?`;
      const options: NotificationOptions & { actions?: { action: string; title: string }[] } = {
        body: `Scheduled ${item.block.startTime}–${item.block.endTime}. Tap Yes or No right here.`,
        icon: './icon.svg',
        badge: './icon.svg',
        tag: key,
        requireInteraction: true,
        data: { blockId: item.block.id, date: selectedDate },
        actions: [
          { action: 'yes', title: '✅ Yes' },
          { action: 'no', title: '❌ No' },
        ],
      };

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(title, options);
            return;
          }
        }
        new Notification(title, {
          body: options.body,
          icon: options.icon,
          tag: key,
        });
      } catch {
        // Ignore restricted notification contexts
      }
    };

    for (const item of evaluated) {
      const key = `${selectedDate}:${item.block.id}`;
      if (item.status === 'pending' && !notifiedIdsRef.current.has(key)) {
        notifiedIdsRef.current.add(key);
        void sendNotification(item, key);
      }
    }
  }, [evaluated, notifEnabled, pushSubscribed, selectedDate]);

  const activeMessages = evaluated.filter(
    (e) => e.status === 'pending' || e.status === 'yes' || e.status === 'no' || e.status === 'snooze'
  );
  const upcomingBlocks = evaluated.filter((e) => e.status === 'upcoming');
  const pendingCount = evaluated.filter((e) => e.status === 'pending').length;
  const yesCount = evaluated.filter((e) => e.status === 'yes').length;
  const noCount = evaluated.filter((e) => e.status === 'no').length;

  const answerBlock = (item: EvaluatedBlock, answer: 'yes' | 'no' | 'snooze', note?: string) => {
    const nowIso = new Date().toISOString();
    updateDailyLog(selectedDate, (prev) => ({
      ...prev,
      scheduleDone: {
        ...prev.scheduleDone,
        [item.block.id]: answer === 'yes',
      },
      checkInResponses: {
        ...(prev.checkInResponses || {}),
        [item.block.id]: {
          answer,
          answeredAt: nowIso,
          note: note ?? prev.checkInResponses?.[item.block.id]?.note,
        },
      },
    }));

    if (answer === 'yes') {
      toast(`Marked "${item.block.title}" done — Diary synced!`);
    } else if (answer === 'no') {
      toast(`Logged honestly for "${item.block.title}"`, 'info');
    } else {
      toast('Snoozed quietly for later', 'info');
    }
  };

  const toggleNotifications = async () => {
    if (pushBusy) return;
    if (notifEnabled) {
      setPushBusy(true);
      try {
        await unsubscribeDeviceFromPush(isCloudUser ? user?.id : undefined);
        setPushSubscribed(false);
        setPushIssue(null);
        updateData((prev) => ({
          ...prev,
          profile: { ...prev.profile, checkInNotifications: false },
        }));
        toast('Notifications turned off — quiet in-app mode', 'info');
      } finally {
        setPushBusy(false);
      }
      return;
    }

    if (pushSupport === 'ios-needs-install') {
      setInstallModal(true);
      toast('On iPhone, add Sanctuary to your Home Screen first to enable background alerts.', 'info');
      return;
    }

    if (typeof Notification === 'undefined') {
      toast('This browser does not support notifications — quiet in-app mode works great!', 'info');
      return;
    }

    setPushBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== 'granted') {
        toast('Permission blocked — quiet in-app Check-In still works smoothly.', 'info');
        return;
      }

      updateData((prev) => ({
        ...prev,
        profile: { ...prev.profile, checkInNotifications: true },
      }));

      if (isCloudUser && user?.id) {
        const res = await subscribeDeviceToPush(user.id);
        if (res.cloudSynced) {
          setPushSubscribed(true);
          setPushIssue(null);
          toast('Background phone alerts enabled — works even when the app is closed!');
        } else {
          setPushSubscribed(false);
          setPushIssue(res.reason || 'Background push not configured yet.');
          toast(
            `Alerts ON in-app. Background push pending: ${res.reason || 'finish server setup'}`,
            'info'
          );
        }
      } else {
        setPushSubscribed(false);
        setPushIssue('Connect Supabase Cloud Sync for alerts when the app is closed.');
        toast('In-app notifications enabled! Connect Supabase for closed-app phone alerts.', 'info');
      }
    } finally {
      setPushBusy(false);
    }
  };

  const retryBackgroundPush = async () => {
    if (!isCloudUser || !user?.id || pushBusy) return;
    setPushBusy(true);
    try {
      const res = await subscribeDeviceToPush(user.id);
      if (res.cloudSynced) {
        setPushSubscribed(true);
        setPushIssue(null);
        toast('Background push connected on this device!');
      } else {
        setPushIssue(res.reason || 'Could not subscribe this device.');
        toast(res.reason || 'Could not enable background push.', 'error');
      }
    } finally {
      setPushBusy(false);
    }
  };

  const handleTestPush = async () => {
    if (testingPush) return;
    setTestingPush(true);
    try {
      const res = await sendTestPushNotification();
      if (res.ok) {
        toast('Test notification sent! Check your phone shade.');
      } else {
        toast(res.error || 'Could not send test notification.', 'error');
      }
    } finally {
      setTestingPush(false);
    }
  };

  const formatReplyTime = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="mx-auto max-w-3xl space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-400">
            <MessageCircleHeart className="h-3.5 w-3.5" />
            Distraction-Free Check-In
          </div>
          <h1 className="font-editorial text-4xl text-primary">Personal Check-In Chat</h1>
          <p className="mt-1 text-sm text-secondary">
            Zero spam, zero Telegram, zero AI — just honest Yes / No synced live to your diary.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => setInstallModal(true)}>
            <Smartphone className="h-3.5 w-3.5 text-amber-400" /> Install App
          </Button>
          <button
            type="button"
            disabled={pushBusy}
            onClick={() => void toggleNotifications()}
            className={cn(
              'inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition disabled:opacity-60',
              notifEnabled
                ? 'border-emerald-500/35 bg-emerald-500/12 text-emerald-400'
                : 'border-subtle bg-surface-muted/60 text-secondary hover:text-primary'
            )}
          >
            {notifEnabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
            {pushBusy ? 'Updating…' : notifEnabled ? 'Alerts ON' : 'Quiet Mode'}
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <SpotlightCard className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="font-mono text-lg font-bold text-amber-400">{pendingCount}</span>
              <span className="ml-1.5 text-muted">waiting</span>
            </div>
            <div>
              <span className="font-mono text-lg font-bold text-emerald-400">{yesCount}</span>
              <span className="ml-1.5 text-muted">yes</span>
            </div>
            <div>
              <span className="font-mono text-lg font-bold text-rose-400">{noCount}</span>
              <span className="ml-1.5 text-muted">no</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs text-muted">
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              <span>Ask:</span>
              <select
                value={delayMinutes}
                onChange={(e) =>
                  updateData((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, checkInDelayMinutes: Number(e.target.value) },
                  }))
                }
                className="rounded-lg border border-subtle bg-surface-muted px-2.5 py-1 text-xs font-medium text-primary focus:border-amber-400/60 focus:outline-none"
              >
                {DELAY_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="date"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="rounded-lg border border-subtle bg-surface-muted px-2.5 py-1 font-mono text-xs text-primary focus:border-amber-400/60 focus:outline-none"
            />
          </div>
        </div>
      </SpotlightCard>

      {/* Background Web Push Status Strip */}
      {(notifEnabled || pushSupport === 'ios-needs-install') && (
        <div
          className={cn(
            'flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs',
            pushSubscribed && notifEnabled
              ? 'border-emerald-500/25 bg-emerald-500/8 text-emerald-300'
              : 'border-amber-400/25 bg-amber-400/8 text-secondary'
          )}
        >
          <div className="min-w-0 flex-1">
            {pushSupport === 'ios-needs-install' ? (
              <span>
                <strong className="text-primary">iPhone tip:</strong> Tap <strong>Install App</strong> above and open Sanctuary from your Home Screen to receive alerts when closed.
              </span>
            ) : pushSubscribed ? (
              <span>
                <strong className="text-emerald-400">Background push active</strong> on this device ({deviceTimezone}) — alerts arrive even when closed.
              </span>
            ) : (
              <span>
                <strong className="text-primary">In-app alerts only:</strong>{' '}
                {pushIssue ||
                  (!isCloudUser
                    ? 'Connect Supabase Cloud Sync to receive closed-app phone alerts.'
                    : !hasVapidKey
                    ? 'Add VITE_VAPID_PUBLIC_KEY to GitHub Secrets & deploy send-checkins to receive closed-app alerts.'
                    : 'Tap Activate to connect background push on this device.')}
              </span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {pushSubscribed && isCloudUser && (
              <Button
                size="sm"
                variant="secondary"
                disabled={testingPush}
                onClick={() => void handleTestPush()}
              >
                <Send className="h-3 w-3 text-emerald-400" />
                {testingPush ? 'Sending…' : 'Send Test'}
              </Button>
            )}
            {notifEnabled && !pushSubscribed && isCloudUser && pushSupport === 'supported' && hasVapidKey && (
              <Button
                size="sm"
                variant="secondary"
                disabled={pushBusy}
                onClick={() => void retryBackgroundPush()}
              >
                <Bell className="h-3 w-3 text-amber-400" />
                {pushBusy ? 'Connecting…' : 'Activate'}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Chat Thread Container */}
      <SpotlightCard className="p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between border-b border-subtle pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-amber-400/30 bg-amber-400/10">
              <Sparkles className="h-4 w-4 text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-semibold text-primary">Sanctuary Companion</p>
              <p className="text-[11px] text-muted">{formatReadableDate(selectedDate)}</p>
            </div>
          </div>
          <Link to="/diary" className="text-xs font-medium text-amber-400 hover:underline">
            Edit schedule →
          </Link>
        </div>

        {evaluated.length === 0 ? (
          <div className="rounded-xl border border-dashed border-subtle p-10 text-center">
            <p className="text-sm font-medium text-primary">No daily schedule blocks yet</p>
            <p className="mt-1 text-xs text-muted">
              Add your wake, prayer, breakfast, workout, or trading blocks in Diary and they&apos;ll automatically appear here.
            </p>
            <Link
              to="/diary"
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-semibold text-obsidian-950"
            >
              Set Up Daily Schedule
            </Link>
          </div>
        ) : activeMessages.length === 0 ? (
          <div className="rounded-xl border border-subtle bg-surface-muted/35 p-8 text-center">
            <p className="text-sm font-medium text-primary">Nothing due yet — you&apos;re all calm.</p>
            <p className="mt-1 text-xs text-muted">
              Your next check-in arrives automatically at{' '}
              <strong className="font-mono text-amber-400">
                {upcomingBlocks[0]?.triggerLabel}
              </strong>{' '}
              for <strong>{upcomingBlocks[0]?.block.title}</strong>.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            <AnimatePresence initial={false}>
              {activeMessages.map((item) => {
                const pillar = data.pillars.find((p) => p.id === item.block.pillarId);
                return (
                  <motion.div
                    key={item.block.id}
                    layout
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-2.5"
                  >
                    {/* Bot Prompt Bubble (Left) */}
                    <div className="flex items-start gap-2.5">
                      <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-400/12 text-amber-400">
                        <Clock className="h-3.5 w-3.5" />
                      </div>
                      <div className="max-w-[85%] rounded-2xl rounded-tl-md border border-subtle bg-surface-muted/70 px-4 py-3">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono text-muted">
                          <span className="text-amber-400 font-semibold">{item.triggerLabel}</span>
                          <span>·</span>
                          <span>
                            {item.block.startTime}–{item.block.endTime}
                          </span>
                          {pillar && (
                            <>
                              <span>·</span>
                              <span style={{ color: pillar.color }}>{pillar.name}</span>
                            </>
                          )}
                        </div>
                        <p className="mt-1 text-sm text-primary">
                          Have you completed{' '}
                          <strong className="font-semibold text-primary">
                            {item.block.title}
                          </strong>
                          ?
                        </p>

                        {/* Action Buttons */}
                        {item.status === 'pending' && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => answerBlock(item, 'yes')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-semibold text-obsidian-950 transition hover:bg-emerald-400 active:scale-95"
                            >
                              <Check className="h-3.5 w-3.5 stroke-[3]" />
                              Yes
                            </button>
                            <button
                              type="button"
                              onClick={() => answerBlock(item, 'no')}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/12 px-4 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-500/20 active:scale-95"
                            >
                              <X className="h-3.5 w-3.5 stroke-[2.5]" />
                              No
                            </button>
                            <button
                              type="button"
                              onClick={() => answerBlock(item, 'snooze')}
                              className="rounded-xl border border-subtle bg-surface px-3 py-1.5 text-xs font-medium text-secondary transition hover:text-primary"
                            >
                              Later
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* User Reply Bubble (Right) */}
                    {(item.status === 'yes' || item.status === 'no' || item.status === 'snooze') && (
                      <div className="flex flex-col items-end gap-1.5">
                        <div
                          className={cn(
                            'group flex items-center gap-2 rounded-2xl rounded-tr-md px-4 py-2 text-xs font-semibold',
                            item.status === 'yes'
                              ? 'bg-emerald-500/18 text-emerald-400 border border-emerald-500/30'
                              : item.status === 'no'
                              ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                              : 'bg-surface-muted text-secondary border border-subtle'
                          )}
                        >
                          <span>
                            {item.status === 'yes'
                              ? 'Yes — completed ✓'
                              : item.status === 'no'
                              ? 'No — missed this one'
                              : 'Asked to check later'}
                          </span>
                          {item.answeredAt && (
                            <span className="font-mono text-[10px] opacity-70">
                              {formatReplyTime(item.answeredAt)}
                            </span>
                          )}
                          <button
                            type="button"
                            title="Change answer"
                            onClick={() =>
                              updateDailyLog(selectedDate, (prev) => {
                                const nextResponses = { ...(prev.checkInResponses || {}) };
                                delete nextResponses[item.block.id];
                                return {
                                  ...prev,
                                  scheduleDone: { ...prev.scheduleDone, [item.block.id]: false },
                                  checkInResponses: nextResponses,
                                };
                              })
                            }
                            className="ml-1 opacity-60 transition hover:opacity-100"
                          >
                            <RotateCcw className="h-3 w-3" />
                          </button>
                        </div>

                        {/* Optional honest 1-line note when answered No */}
                        {item.status === 'no' && (
                          <div className="flex w-full max-w-xs gap-1.5">
                            <input
                              type="text"
                              placeholder="Optional: what got in the way?"
                              value={noteDrafts[item.block.id] ?? item.note ?? ''}
                              onChange={(e) =>
                                setNoteDrafts((d) => ({ ...d, [item.block.id]: e.target.value }))
                              }
                              onBlur={() => {
                                const val = noteDrafts[item.block.id];
                                if (typeof val === 'string') {
                                  answerBlock(item, 'no', val.trim());
                                }
                              }}
                              className={inputClass + ' py-1.5 text-[11px]'}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </SpotlightCard>

      {/* Upcoming Schedule Check-Ins Queue */}
      {upcomingBlocks.length > 0 && (
        <SpotlightCard className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-primary">Later Today (Queued)</h2>
            <span className="font-mono text-[11px] text-muted">
              {upcomingBlocks.length} upcoming
            </span>
          </div>
          <div className="space-y-2">
            {upcomingBlocks.map((item) => (
              <div
                key={item.block.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-subtle bg-surface-muted/35 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-primary">{item.block.title}</p>
                  <p className="font-mono text-[10px] text-muted">
                    Schedule: {item.block.startTime}–{item.block.endTime} · Check-in at{' '}
                    <span className="text-amber-400">{item.triggerLabel}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => answerBlock(item, 'yes')}
                  className="rounded-lg border border-subtle bg-surface px-2.5 py-1 text-[11px] font-medium text-secondary transition hover:border-emerald-500/40 hover:text-emerald-400"
                >
                  Done early?
                </button>
              </div>
            ))}
          </div>
        </SpotlightCard>
      )}

      {/* Install as Phone App Modal */}
      <Modal
        open={installModal}
        onClose={() => setInstallModal(false)}
        title="Install Sanctuary as a Private Phone App"
        subtitle="100% free — works on Android & iPhone with zero app store fees."
      >
        <div className="space-y-4 text-xs leading-relaxed text-secondary">
          <div className="rounded-xl border border-subtle bg-surface-muted/45 p-4">
            <p className="text-sm font-semibold text-primary">Android (Chrome)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Open your live Sanctuary 2027 link in Chrome.</li>
              <li>Tap the <strong>⋮</strong> menu (top right).</li>
              <li>Tap <strong>Add to Home screen</strong> or <strong>Install app</strong>.</li>
            </ol>
          </div>
          <div className="rounded-xl border border-subtle bg-surface-muted/45 p-4">
            <p className="text-sm font-semibold text-primary">iPhone (Safari)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-4">
              <li>Open your live Sanctuary 2027 link in Safari.</li>
              <li>Tap the <strong>Share</strong> icon (square with arrow up).</li>
              <li>Tap <strong>Add to Home Screen</strong> → <strong>Add</strong>.</li>
            </ol>
          </div>
          <p className="text-muted">
            Once installed, Sanctuary opens full-screen like a dedicated private app. On both Android and iPhone (iOS 16.4+), turning on <strong>Alerts ON</strong> enables real background check-in notifications synced directly with your private Supabase diary.
          </p>
          <div className="flex justify-end">
            <Button size="sm" onClick={() => setInstallModal(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>
    </motion.div>
  );
};
