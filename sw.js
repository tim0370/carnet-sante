// Fonctionnement hors ligne (https uniquement, désactivé en local).
// Avec internet : on prend toujours la dernière version en ligne (et on la garde de côté).
// Sans internet : on sert la copie gardée. Augmenter VERSION et tenir FILES à jour à chaque nouveau fichier.
const VERSION = 'carnet-12';
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/ui.js', 'js/store.js', 'js/fiche.js', 'js/documents.js', 'js/rdv.js', 'js/suivi.js', 'js/mots.js', 'js/sync.js', 'js/malaise.js', 'js/notif.js', 'js/histoire.js', 'js/urgence.js', 'js/demarches.js', 'js/illus.js', 'js/bienetre.js', 'js/assistant.js', 'js/comprendre.js', 'js/ia.js', 'ia/tok.js', 'ia/core.js', 'ia/liste.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'media/demarrage.m4a', 'js/intro.js',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== VERSION && !k.startsWith('carnet-ia')).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin) return;
  // La mémoire de Lou (ia/, ~435 Mo) a son propre cache, rempli par js/ia.js : jamais copiée dans le cache de l'app.
  // Un téléchargement (« ?v= ») ou la liste fraîche (« ?fresh= ») va toujours au réseau.
  if (/\/ia\/(modele|vocab|sujets|ort)/.test(u.pathname) || /[?&](v|fresh)=/.test(u.search) && u.pathname.includes('/ia/')) {
    if (/[?&](v|fresh)=/.test(u.search)) return;
    e.respondWith(caches.open('carnet-ia-1').then(c => c.match(u.origin + u.pathname)).then(hit => hit || fetch(r)));
    return;
  }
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

// Notifications (version 5) : le programme Cloudflare envoie { title, body, tag } ; un toucher ouvre le bon écran.
const ECRAN = { soir: '#douleur', rdv: '#rdvs', rappels: '#rappels', fils: '#', essai: '#reglages' };
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Mon carnet santé', {
    body: d.body || '', tag: d.tag || 'carnet', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', data: { tag: d.tag },
  }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL('./' + (ECRAN[e.notification.data?.tag] || '#'), self.registration.scope).href;
  e.waitUntil((async () => {
    const fen = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of fen) { if ('focus' in c) { await c.focus(); if ('navigate' in c) await c.navigate(url); return; } }
    await self.clients.openWindow(url);
  })());
});
