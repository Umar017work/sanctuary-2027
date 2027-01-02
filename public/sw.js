// Lightweight PWA service worker for Sanctuary 2027.
// Handles offline caching + background Web Push + interactive Yes / No notification actions.
const CACHE_NAME = 'sanctuary-2027-v4';

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['./', './index.html', './manifest.webmanifest']))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.location.origin)) return;

  event.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req).then((cached) => cached || caches.match('./index.html')))
  );
});

// Receive real background Web Push notifications even when the app is closed / phone is locked
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      payload = { body: event.data.text() };
    }
  }

  const title = payload.title || 'Sanctuary 2027 Check-In';
  const isTest = Boolean(payload.test);
  const options = {
    body: payload.body || 'Time for a quick Yes / No check-in.',
    icon: './icon.svg',
    badge: './icon.svg',
    tag: payload.tag || (payload.blockId && payload.date ? `${payload.date}:${payload.blockId}` : 'sanctuary-checkin'),
    requireInteraction: !isTest,
    renotify: isTest,
    data: {
      blockId: payload.blockId || '',
      date: payload.date || '',
      url: payload.url || './#/checkin',
    },
  };

  if (!isTest && payload.blockId && payload.date) {
    options.actions = [
      { action: 'yes', title: '✅ Yes' },
      { action: 'no', title: '❌ No' },
    ];
  }

  event.waitUntil(self.registration.showNotification(title, options));
});

// Handle direct Yes / No taps right from the phone notification shade
self.addEventListener('notificationclick', (event) => {
  const action = event.action; // 'yes' | 'no' | ''
  const data = event.notification.data || {};
  const { blockId, date } = data;
  event.notification.close();

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If an app window is already alive and user tapped Yes/No, apply silently without switching tabs!
      if ((action === 'yes' || action === 'no') && blockId && date && clientList.length > 0) {
        for (const client of clientList) {
          client.postMessage({
            type: 'CHECKIN_ACTION',
            action,
            blockId,
            date,
          });
        }
        return undefined;
      }

      // Otherwise focus existing window or open straight to Check-In (carrying the tapped action if any)
      const query =
        (action === 'yes' || action === 'no') && blockId && date
          ? `?answer=${encodeURIComponent(action)}&blockId=${encodeURIComponent(blockId)}&date=${encodeURIComponent(date)}`
          : '';
      const targetUrl = query ? `./#/checkin${query}` : (data.url || './#/checkin');

      if (clientList.length > 0) {
        const focused = clientList[0];
        if ((action === 'yes' || action === 'no') && blockId && date) {
          focused.postMessage({ type: 'CHECKIN_ACTION', action, blockId, date });
        }
        return focused.focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
