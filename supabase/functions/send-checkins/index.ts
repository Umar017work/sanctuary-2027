// Supabase Edge Function: send-checkins
// Sends real background Web Push notifications (VAPID / Web Crypto) directly to
// Sanctuary 2027 phones even when the app is closed.
//
// Secrets required (set in Supabase Dashboard -> Edge Functions -> Secrets):
//   VAPID_KEYS_JSON  — JWK keypair printed by `node scripts/generate-vapid.mjs`
//   CRON_SECRET      — Random secret printed by `node scripts/generate-vapid.mjs`
//   VAPID_SUBJECT    — Optional, e.g. mailto:you@example.com
//
// Deploy with: supabase functions deploy send-checkins --no-verify-jwt
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import * as webpush from 'jsr:@negrel/webpush';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface PushSubRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string;
  updated_at: string;
}

interface ScheduleBlock {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
}

interface AppDataPayload {
  profile?: {
    checkInDelayMinutes?: number;
    checkInNotifications?: boolean;
  };
  schedule?: ScheduleBlock[];
  dailyLogs?: Record<
    string,
    {
      scheduleDone?: Record<string, boolean>;
      checkInResponses?: Record<string, { answer?: string }>;
    }
  >;
}

const CATCH_UP_WINDOW_MINUTES = 120; // Avoid flooding stale morning alerts if enabled late

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function timeToMinutes(hhmm: string): number {
  const [h, m] = (hhmm || '00:00').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function getLocalClock(timeZone: string, now = new Date()): { localDate: string; nowMinutes: number } {
  let tz = timeZone || 'Asia/Kolkata';
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: tz });
  } catch {
    tz = 'Asia/Kolkata';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  const hourRaw = Number(map.hour || '0');
  const hour = hourRaw === 24 ? 0 : hourRaw;
  const minute = Number(map.minute || '0');
  const localDate = `${map.year}-${map.month}-${map.day}`;

  return { localDate, nowMinutes: hour * 60 + minute };
}

function isGoneError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { isGone?: () => boolean; status?: number; statusCode?: number; response?: { status?: number } };
  if (typeof e.isGone === 'function' && e.isGone()) return true;
  const status = e.status ?? e.statusCode ?? e.response?.status;
  return status === 404 || status === 410;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const vapidKeysRaw = Deno.env.get('VAPID_KEYS_JSON');
  const cronSecret = Deno.env.get('CRON_SECRET') || '';
  const vapidSubject = Deno.env.get('VAPID_SUBJECT') || 'mailto:sanctuary@example.com';

  if (!supabaseUrl || !serviceRoleKey || !vapidKeysRaw) {
    return json({ error: 'Missing required server secrets (SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY / VAPID_KEYS_JSON).' }, 500);
  }

  let body: { test?: boolean } = {};
  try {
    const raw = await req.text();
    body = raw ? JSON.parse(raw) : {};
  } catch {
    body = {};
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  // Authenticate either as cron job (x-cron-secret / Bearer CRON_SECRET) or as a signed-in user requesting { test: true }
  const authHeader = req.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const xCronSecret = req.headers.get('x-cron-secret') || '';

  const isCronAuthorized = Boolean(
    cronSecret && (xCronSecret === cronSecret || bearerToken === cronSecret)
  );

  let testUserId: string | null = null;
  if (!isCronAuthorized) {
    if (!body.test || !bearerToken) {
      return json({ error: 'Unauthorized' }, 401);
    }
    const { data: userData, error: userErr } = await admin.auth.getUser(bearerToken);
    if (userErr || !userData?.user) {
      return json({ error: 'Invalid user session' }, 401);
    }
    testUserId = userData.user.id;
  }

  const vapidKeys = await webpush.importVapidKeys(JSON.parse(vapidKeysRaw));
  const appServer = await webpush.ApplicationServer.new({
    contactInformation: vapidSubject,
    vapidKeys,
  });

  const deliverToSubscriptions = async (subs: PushSubRow[], payload: Record<string, unknown>) => {
    let sent = 0;
    let removed = 0;
    const message = JSON.stringify(payload);

    for (const sub of subs) {
      try {
        const subscriber = appServer.subscribe({
          endpoint: sub.endpoint,
          keys: {
            p256dh: sub.p256dh,
            auth: sub.auth,
          },
        });
        await subscriber.pushTextMessage(message, { ttl: 3600 });
        sent++;
      } catch (err) {
        if (isGoneError(err)) {
          await admin.from('push_subscriptions').delete().eq('id', sub.id);
          removed++;
        } else {
          console.error('Push delivery failed:', sub.id, err);
        }
      }
    }

    return { sent, removed };
  };

  // Mode 1: Instant Test Notification from the user's phone
  if (testUserId) {
    const { data: userSubs, error: subErr } = await admin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth, timezone, updated_at')
      .eq('user_id', testUserId);

    if (subErr) {
      return json({ error: subErr.message }, 500);
    }
    if (!userSubs || userSubs.length === 0) {
      return json({ error: 'No subscribed device found. Toggle Alerts ON first.' }, 404);
    }

    const result = await deliverToSubscriptions(userSubs as PushSubRow[], {
      title: 'Sanctuary 2027 is connected!',
      body: 'Background check-in notifications will arrive right here — even when the app is closed.',
      tag: 'sanctuary-test',
      test: true,
      url: './#/checkin',
    });

    return json({ ok: true, mode: 'test', ...result });
  }

  // Mode 2: Scheduled Cron Check — scan all subscribed users
  const { data: allSubs, error: allSubsErr } = await admin
    .from('push_subscriptions')
    .select('id, user_id, endpoint, p256dh, auth, timezone, updated_at')
    .order('updated_at', { ascending: false });

  if (allSubsErr) {
    return json({ error: allSubsErr.message }, 500);
  }
  if (!allSubs || allSubs.length === 0) {
    return json({ ok: true, mode: 'cron', checkedUsers: 0, sent: 0, removed: 0 });
  }

  // Group subscriptions by user_id
  const subsByUser = new Map<string, PushSubRow[]>();
  for (const row of allSubs as PushSubRow[]) {
    const list = subsByUser.get(row.user_id) || [];
    list.push(row);
    subsByUser.set(row.user_id, list);
  }

  const userIds = Array.from(subsByUser.keys());
  const { data: vaults, error: vaultErr } = await admin
    .from('user_vaults')
    .select('user_id, payload')
    .in('user_id', userIds);

  if (vaultErr) {
    return json({ error: vaultErr.message }, 500);
  }

  let totalSent = 0;
  let totalRemoved = 0;
  const now = new Date();

  for (const vault of vaults || []) {
    const userId = vault.user_id as string;
    const payload = vault.payload as AppDataPayload | null;
    if (!payload?.profile?.checkInNotifications) continue;

    const userSubs = subsByUser.get(userId);
    if (!userSubs || userSubs.length === 0) continue;

    // Most recently updated device defines the user's current local timezone
    const timezone = userSubs[0].timezone || 'Asia/Kolkata';
    const { localDate, nowMinutes } = getLocalClock(timezone, now);
    const delay = payload.profile.checkInDelayMinutes ?? 60;
    const log = payload.dailyLogs?.[localDate];
    const schedule = Array.isArray(payload.schedule) ? payload.schedule : [];

    for (const block of schedule) {
      if (!block?.id || !block?.title || !block?.endTime) continue;

      const triggerMinutes = timeToMinutes(block.endTime) + delay;
      if (nowMinutes < triggerMinutes || nowMinutes > triggerMinutes + CATCH_UP_WINDOW_MINUTES) {
        continue;
      }

      if (log?.scheduleDone?.[block.id] || log?.checkInResponses?.[block.id]) {
        continue;
      }

      // Atomic insert guarantees each block notifies only once per day even across overlapping runs
      const { error: dedupErr } = await admin.from('sent_push_log').insert({
        user_id: userId,
        local_date: localDate,
        block_id: block.id,
      });

      if (dedupErr) {
        // Unique conflict (23505) means already sent — skip silently
        if (dedupErr.code === '23505') continue;
        console.error('sent_push_log insert error:', dedupErr);
        continue;
      }

      const { sent, removed } = await deliverToSubscriptions(userSubs, {
        title: `Did you complete ${block.title}?`,
        body: `Scheduled ${block.startTime}–${block.endTime}. Tap Yes or No right here.`,
        blockId: block.id,
        date: localDate,
        tag: `${localDate}:${block.id}`,
        url: './#/checkin',
      });

      totalSent += sent;
      totalRemoved += removed;
    }
  }

  // Opportunistic cleanup: keep sent_push_log small (remove records older than 7 days)
  const cutoffIso = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  await admin.from('sent_push_log').delete().lt('sent_at', cutoffIso);

  return json({
    ok: true,
    mode: 'cron',
    checkedUsers: userIds.length,
    sent: totalSent,
    removed: totalRemoved,
  });
});
