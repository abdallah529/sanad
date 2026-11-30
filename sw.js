// The name is a hash of the app files (tests/sw.test.js prints the new one after a change).
const CACHE = 'companion-df9356980b';
const FILES = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './flow.js',
  './content.js',
  './deck.js',
  './verses.js',
  './orchard.js',
  './tree.js',
  './ui.js',
  './garden.js',
  './adhkar.js',
  './favorite.js',
  './manifest.webmanifest',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
];

// A new version waits until the app is fully closed, so a session never mixes two versions.
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('companion-') && k !== CACHE).map(k => caches.delete(k))))
  ));

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
