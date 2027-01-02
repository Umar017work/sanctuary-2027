import { getSupabaseClient } from './supabase';

export type PushSupportStatus = 'supported' | 'ios-needs-install' | 'unsupported';

export function getVapidPublicKey(): string {
  return ((import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined) || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .trim();
}

export function getDeviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata';
  } catch {
    return 'Asia/Kolkata';
  }
}

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function isStandalonePwa(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return window.matchMedia?.('(display-mode: standalone)').matches || Boolean(nav.standalone);
}

export function getPushSupportStatus(): PushSupportStatus {
  if (typeof window === 'undefined') return 'unsupported';
  if (isIosDevice() && !isStandalonePwa()) return 'ios-needs-install';
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) {
    return 'supported';
  }
  return 'unsupported';
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i++) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function isDevicePushSubscribed(): Promise<boolean> {
  if (getPushSupportStatus() !== 'supported') return false;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return false;
    const sub = await reg.pushManager.getSubscription();
    return Boolean(sub);
  } catch {
    return false;
  }
}

export interface SubscribeResult {
  cloudSynced: boolean;
  reason?: string;
}

export async function subscribeDeviceToPush(userId: string): Promise<SubscribeResult> {
  const client = getSupabaseClient();
  if (!client) {
    return { cloudSynced: false, reason: 'Supabase Cloud Sync is not connected.' };
  }

  const vapidPublicKey = getVapidPublicKey();
  if (!vapidPublicKey) {
    return { cloudSynced: false, reason: 'Missing VITE_VAPID_PUBLIC_KEY in build settings.' };
  }

  if (getPushSupportStatus() !== 'supported') {
    return { cloudSynced: false, reason: 'Background push requires installing the app on this device.' };
  }

  // Ensure service worker is registered (dev or first load)
  let reg = await navigator.serviceWorker.getRegistration();
  if (!reg) {
    reg = await navigator.serviceWorker.register('./sw.js');
  }
  const readyReg = await navigator.serviceWorker.ready;

  let subscription = await readyReg.pushManager.getSubscription();
  if (!subscription) {
    const keyBytes = urlBase64ToUint8Array(vapidPublicKey);
    subscription = await readyReg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes as BufferSource,
    });
  }

  const json = subscription.toJSON();
  const p256dh = json.keys?.p256dh || '';
  const auth = json.keys?.auth || '';
  if (!subscription.endpoint || !p256dh || !auth) {
    return { cloudSynced: false, reason: 'Browser returned an incomplete push subscription.' };
  }

  const { error } = await client.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint: subscription.endpoint,
      p256dh,
      auth,
      timezone: getDeviceTimezone(),
      user_agent: navigator.userAgent.slice(0, 200),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,endpoint' }
  );

  if (error) {
    return { cloudSynced: false, reason: error.message };
  }

  return { cloudSynced: true };
}

export async function unsubscribeDeviceFromPush(userId?: string): Promise<void> {
  if (!('serviceWorker' in navigator)) return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return;

    const client = getSupabaseClient();
    if (client && userId) {
      await client
        .from('push_subscriptions')
        .delete()
        .eq('user_id', userId)
        .eq('endpoint', sub.endpoint);
    }

    await sub.unsubscribe();
  } catch {
    // Ignore cleanup errors when toggling off
  }
}

export async function syncPushSubscriptionIfActive(userId: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || getPushSupportStatus() !== 'supported') return;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return;
    const json = sub.toJSON();
    if (!json.keys?.p256dh || !json.keys?.auth) return;

    await client.from('push_subscriptions').upsert(
      {
        user_id: userId,
        endpoint: sub.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        timezone: getDeviceTimezone(),
        user_agent: navigator.userAgent.slice(0, 200),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id,endpoint' }
    );
  } catch {
    // Silent background sync
  }
}

export async function sendTestPushNotification(): Promise<{ ok: boolean; error?: string; sent?: number }> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, error: 'Supabase Cloud Sync is not connected.' };
  }

  const { data, error } = await client.functions.invoke('send-checkins', {
    body: { test: true },
  });

  if (error) {
    return { ok: false, error: error.message || 'Could not reach send-checkins function.' };
  }

  const result = data as { ok?: boolean; error?: string; sent?: number } | null;
  if (!result?.ok) {
    return { ok: false, error: result?.error || 'Test push failed.' };
  }
  return { ok: true, sent: result.sent ?? 1 };
}
