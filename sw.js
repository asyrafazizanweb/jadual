// Fail ini tidak perlu diubah apabila index.html, manifest.json atau ikon berubah.
// Ada internet: versi terbaharu digunakan. Tiada internet: salinan pada peranti digunakan.
const CACHE = 'jadualku';
const FILES = ['./index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const HOME = new URL('./index.html', self.registration.scope).href;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// Padam cache lama sistem ini sahaja; cache laman GitHub lain tidak disentuh.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(k => Promise.all(k.filter(n => n.startsWith('jadualku-')).map(n => caches.delete(n))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const r = e.request, page = r.mode === 'navigate';
  if (r.method !== 'GET' || !r.url.startsWith(self.registration.scope)) return;
  const key = page ? HOME : r.url;

  // Sentiasa semak dengan GitHub dan simpan versi terbaharu.
  const net = fetch(page ? HOME : r.url, { cache: 'no-cache' }).then(async x => {
    if (x.ok) await (await caches.open(CACHE)).put(key, x.clone());
    return x;
  });
  e.waitUntil(net.catch(() => {}));

  e.respondWith((async () => {
    const saved = await (await caches.open(CACHE)).match(key);
    if (!saved) return net;
    // Internet terlalu perlahan: guna salinan dahulu, versi baharu muncul pada pembukaan seterusnya.
    const slow = new Promise(ok => setTimeout(() => ok(saved), 4000));
    return Promise.race([net.then(x => x.ok ? x : saved, () => saved), slow]);
  })());
});
