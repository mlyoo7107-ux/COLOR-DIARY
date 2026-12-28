// 인터넷이 없을 때도 열리도록 마지막 화면을 보관. 온라인이면 항상 새 파일을 먼저 받음.
const CACHE = 'color-diary-v2';
const FILES = ['./', './style.css', './colors.js', './store.js', './sync.js', './app.js', './colorm-logo.png', './icon-192.png', './manifest.webmanifest'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('color-diary-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).hostname.endsWith('.supabase.co')) return; // 연동한 사진과 일기는 여기에 보관하지 않음
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || Response.error())));
});
