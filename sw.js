// Tukar nombor versi setiap kali fail ikon atau manifest berubah.
const CACHE = 'jadualku-v1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Padam cache lama sistem ini sahaja; cache laman GitHub lain tidak disentuh.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('jadualku-') && n !== CACHE).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  if (r.mode === 'navigate') {
    // Versi terbaharu dahulu; jika tiada internet atau terlalu perlahan, guna salinan pada peranti.
    e.respondWith((async () => {
      const c = await caches.open(CACHE), saved = await c.match('./index.html');
      const net = fetch(r).then(x => { if (x.ok) e.waitUntil(c.put('./index.html', x.clone())); return x; });
      if (!saved) return net;
      const slow = new Promise(ok => setTimeout(() => ok(saved), 4000));
      return Promise.race([net.then(x => x.ok ? x : saved), slow]).catch(() => saved);
    })());
    return;
  }
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(r)) || fetch(r)));
});
