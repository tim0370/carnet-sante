// Fonctionnement hors ligne (https uniquement, désactivé en local).
// Avec internet : on prend toujours la dernière version en ligne (et on la garde de côté).
// Sans internet : on sert la copie gardée. Augmenter VERSION et tenir FILES à jour à chaque nouveau fichier.
const VERSION = 'carnet-4';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/ui.js', 'js/store.js', 'js/fiche.js', 'js/documents.js', 'js/rdv.js', 'js/suivi.js', 'js/mots.js', 'js/sync.js',
  'icons/icon-192.png', 'icons/icon-512.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(VERSION);
    try {
      const lent = new Promise((_, rej) => setTimeout(() => rej(new Error('lent')), 5000));
      const res = await Promise.race([fetch(r, { cache: 'no-cache' }), lent]);
      if (res.ok) c.put(r, res.clone());
      return res;
    } catch {
      return (await c.match(r, { ignoreSearch: true })) || (r.mode === 'navigate' && await c.match('./')) || Response.error();
    }
  })());
});
