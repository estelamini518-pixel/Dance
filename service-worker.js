const CACHE_NAME = 'danceflow-cache-v6';
const APP_SHELL = [
  './', './index.html', './styles.css', './app.js', './dancer.js', './dance-steps.js', './academy.js', './gamemusic.js', './game.js', './music.js', './meditation.js', './comments.js', './manifest.json',
  './icon.svg', './icon-192.png', './icon-512.png',
  './icon-maskable-192.png', './icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  if (new URL(event.request.url).origin !== self.location.origin) return; // APIs externas (iTunes) y audio: directo a la red
  if (new URL(event.request.url).pathname.startsWith('/api/') || new URL(event.request.url).pathname.startsWith('/videos/')) return; // comentarios: siempre en vivo, nunca desde caché
  event.respondWith(caches.match(event.request).then(cached => {
    if (cached) return cached;
    return fetch(event.request).then(response => {
      if (response && response.ok && new URL(event.request.url).origin === self.location.origin) {
        const copy = response.clone(); caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => {
      if (event.request.mode === 'navigate') return caches.match('./index.html');
      return new Response('', { status: 503, statusText: 'Offline' });
    });
  }));
});

/* ---------- Notificaciones ---------- */

// Notificaciones disparadas localmente por la propia app (sin servidor),
// por ejemplo al completar una rutina o al probar un recordatorio.
self.addEventListener('message', event => {
  const data = event.data || {};
  if (data.type !== 'SHOW_NOTIFICATION') return;
  const { title, options } = data;
  event.waitUntil(
    self.registration.showNotification(title || 'DanceFlow', {
      icon: './icon-192.png',
      badge: './icon-192.png',
      vibrate: [100, 60, 100],
      ...options
    })
  );
});

// Soporte opcional para push real desde un servidor (requiere backend propio
// con claves VAPID; si no se agrega ese backend, este bloque nunca se activa).
self.addEventListener('push', event => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch (e) { data = { title: 'DanceFlow', body: event.data ? event.data.text() : '' }; }
  const title = data.title || 'DanceFlow';
  const options = {
    body: data.body || '¡Es hora de practicar!',
    icon: './icon-192.png',
    badge: './icon-192.png',
    vibrate: [100, 60, 100],
    data: { url: data.url || './index.html' }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './index.html';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow(targetUrl);
    })
  );
});
