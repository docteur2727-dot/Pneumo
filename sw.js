// Service worker : met en cache uniquement la "coque" de l'application
// (page, manifest, icônes) pour qu'elle s'ouvre hors ligne.
// Les données patients restent dans IndexedDB (chiffrées) et ne sont jamais mises en cache ici.
const CACHE = 'clinic-bendriss-v1';
const SHELL = [
  './',
  './clinic-bendriss.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Seules les ressources du même site sont gérées ; Supabase, Google Fonts, CDN passent directement au réseau.
  if (url.origin !== self.location.origin) return;
  // Réseau d'abord (version à jour), repli sur le cache hors ligne.
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then(r => r || caches.match('./clinic-bendriss.html')))
  );
});
