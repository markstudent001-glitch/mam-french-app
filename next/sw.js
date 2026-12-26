// Офлайн-кэш. При изменении файлов поднять VERSION. Имя кэша своё, основную версию не трогает.
const VERSION = '1.2.0';
const CACHE = 'mam-next-' + VERSION;
const SHELL = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png',
  'fonts/golos-text-latin-wght-normal.woff2', 'fonts/golos-text-cyrillic-wght-normal.woff2', 'fonts/source-serif-4-latin-wght-normal.woff2', 'fonts/source-serif-4-latin-wght-italic.woff2',
  ...['app', 'run', 'ui', 'i18n', 'engine', 'sky', 'conj', 'db', 'srs', 'check', 'context', 'importer', 'sync'].map((f) => `js/${f}.js`),
  ...['grammar', 'sky', 'verbs', 'decks'].map((f) => `content/${f}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('mam-next-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((hit) => hit || fetch(e.request)));
});
self.addEventListener('message', (e) => { if (e.data === 'skipWaiting') self.skipWaiting(); });
