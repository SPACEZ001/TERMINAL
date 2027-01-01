/* =====================================================================
   SPACEZ TERMINAL Chart — sw.js (service worker)

   - Keeps a copy of the app's own files so it opens at once, full screen,
     even on a weak or missing connection.
   - Same-site files: served from the copy straight away and refreshed in the
     background (stale-while-revalidate), so the next launch has the newest code.
   - The chart library from unpkg and the logo font: kept once (fixed URLs).
   - Daily closes from the SPACEZ TERMINAL data: served from the copy when offline,
     refreshed from the network whenever possible.
   - Live prices (Binance, gold spot, Cloudflare Workers, Firebase …) are never cached here.

   UPDATING THE APP (GitHub / Cloudflare Pages):
     1. upload the new files
     2. change VERSION below (e.g. '1.0.1') — any change to this file makes
        browsers install the new version
   The app then shows "New version · tap to update" in the Dynamic Island,
   or updates by itself the next time it is in the background.
   ===================================================================== */
const VERSION = '4.21.3';
const CACHE = 'spacez-chart-' + VERSION;
// 'spacez-chart-' (not 'spz-…'): the SPACEZ TERMINAL site's own worker clears every 'spz-…' cache it does not own,
// and this app now lives on the same site (/TERMINAL/chart/)
const PREFIX = 'spacez-chart-';
const LEGACY = 'spz-chart-';
// gold price history (hist/*.bin, 26 MB in small pieces): kept across app updates, downloaded once per piece
const HIST = 'spacez-chart-hist-1';

const CORE = [
  './',
  './index.html',
  './styles.css',
  './gate.js',
  './app.bin',
  './manifest.json',
  './vendor/lightweight-charts.standalone.production.js',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];
const CDN = [
  'https://unpkg.com/lightweight-charts@5.3.0/dist/lightweight-charts.standalone.production.js'
];
const CDN_HOSTS = ['unpkg.com', 'cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'];
const EOD_PREFIX = 'https://spacez001.github.io/TERMINAL/data/';

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // cache: 'reload' skips the browser's HTTP cache so the new version really is new
    await cache.addAll(CORE.map(url => new Request(url, { cache: 'reload' })));
    await Promise.all(CDN.map(url =>
      fetch(new Request(url, { mode: 'cors', cache: 'reload' }))
        .then(res => (res.ok ? cache.put(url, res) : null))
        .catch(() => null)
    ));
    // first install: take over at once. An update waits until the app says SKIP_WAITING.
    const keys = await caches.keys();
    const hasOlder = keys.some(k => (k.startsWith(PREFIX) || k.startsWith(LEGACY)) && k !== CACHE && k !== HIST);
    // 4.21.3: nothing of the chart is open right now (SPACEZ TERMINAL asked for the update): nobody is disturbed, so take over at once
    const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).some(c => c.url.indexOf(self.registration.scope) === 0);
    if (!hasOlder || !open) await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const old = keys.filter(k => (k.startsWith(PREFIX) || k.startsWith(LEGACY)) && k !== CACHE && k !== HIST);
    // keep the chart library from the old cache if the new one could not fetch it
    const cache = await caches.open(CACHE);
    for (const url of CDN) {
      if (await cache.match(url)) continue;
      for (const k of old) {
        const hit = await (await caches.open(k)).match(url);
        if (hit) { await cache.put(url, hit); break; }
      }
    }
    await Promise.all(old.map(k => caches.delete(k)));
    if (self.registration.navigationPreload) {
      try { await self.registration.navigationPreload.disable(); } catch (e) { /* not supported */ }
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  const msg = event.data || {};
  if (msg.type === 'SKIP_WAITING') self.skipWaiting();
  if (msg.type === 'VERSION' && event.source) event.source.postMessage({ type: 'VERSION', version: VERSION });
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    if (req.headers.has('range')) return;
    if (/\/hist\/[a-z0-9]+\.bin$/.test(url.pathname)) {
      event.respondWith(histFirst(req, url));
      return;
    }
    if (req.mode === 'navigate') {
      event.respondWith(staleWhileRevalidate(event, req, true));
      return;
    }
    event.respondWith(staleWhileRevalidate(event, req, false));
    return;
  }
  if (CDN_HOSTS.indexOf(url.hostname) >= 0) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (req.url.indexOf(EOD_PREFIX) === 0) {
    event.respondWith(networkFirst(req));
    return;
  }
  // everything else (Binance REST / WebSocket, Workers, Firebase) goes straight to the network
});

async function staleWhileRevalidate(event, req, isPage) {
  const cache = await caches.open(CACHE);
  const hit = isPage
    ? (await cache.match(req, { ignoreSearch: true })) || (await cache.match('./index.html')) || (await cache.match('./'))
    : await cache.match(req);
  const network = fetch(req).then(res => {
    if (res && res.ok && res.type === 'basic') {
      const copy = res.clone();
      cache.put(isPage ? new Request(new URL(req.url).pathname) : req, copy).catch(() => {});
    }
    return res;
  }).catch(() => null);
  if (hit) {
    event.waitUntil(network);
    return hit;
  }
  const res = await network;
  if (res) return res;
  if (isPage) {
    return new Response(
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
      '<title>SPACEZ Chart</title><body style="margin:0;display:grid;place-items:center;height:100vh;background:#111;color:#eef2f8;font-family:-apple-system,sans-serif;text-align:center">' +
      '<div><h2>ออฟไลน์อยู่ · Offline</h2><p>เปิดแอปครั้งแรกต้องต่ออินเทอร์เน็ตก่อน<br>The first launch needs a connection.</p></div></body>',
      { status: 503, headers: { 'content-type': 'text/html; charset=utf-8' } }
    );
  }
  return new Response('', { status: 504 });
}

async function histFirst(req, url) {
  const cache = await caches.open(HIST);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) {
      const old = await cache.matchAll(req, { ignoreSearch: true });
      if (old.length) await cache.delete(req, { ignoreSearch: true });
      cache.put(url.href, res.clone()).catch(() => {});
    }
    return res;
  } catch (e) {
    return (await cache.match(req, { ignoreSearch: true })) || new Response('', { status: 504 });
  }
}

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    const hit = await cache.match(req, { ignoreVary: true });
    return hit || new Response('', { status: 504 });
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req, { ignoreVary: true });
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (e) {
    return new Response('', { status: 504 });
  }
}
