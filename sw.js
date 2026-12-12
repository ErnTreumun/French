/* Bonjour !: offline cache. Network first (fresh news when online), cache when offline or slow. */
const CACHE = 'carnet-bfa30af236';
const SHELL = ["./", "index.html", "app.js", "manifest.webmanifest", "fonts/fonts.css", "data/manifest.json", "fonts/figtree-7471c0c2.woff2", "fonts/figtree-f96cbbc0.woff2", "fonts/literata-75abf947.woff2", "fonts/literata-87bf0650.woff2", "fonts/literata-a94ca91a.woff2", "fonts/literata-fbe38f91.woff2", "fonts/playwrite-fr-moderne-04f8efa1.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "data/decks/escalade.json", "data/decks/corps-sport.json", "data/decks/maths-ot.json", "data/decks/labo.json", "data/decks/politique.json", "data/decks/voyages.json", "data/decks/maison.json", "data/decks/verbes.json", "data/decks/familier.json", "data/decks/pieges.json", "data/grammar/grammar-1.json", "data/grammar/grammar-2.json", "data/grammar/grammar-3.json", "data/grammar/grammar-4.json", "data/grammar/grammar-5.json", "data/stories/classiques.json", "data/stories/stories-1.json", "data/stories/stories-2.json", "data/stories/stories-3.json"];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL);
    // today's news too, so the first trip on the train already works offline
    try {
      const m = await (await fetch('data/manifest.json', { cache: 'no-cache' })).json();
      await Promise.all((m.news || []).slice(0, 10).map(f => c.add('data/news/' + f).catch(() => { })));
    } catch { }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('carnet-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // Claude API, Wiktionnaire: network only
  e.respondWith(netFirst(req, e));
});
async function netFirst(req, e) {
  const c = await caches.open(CACHE);
  const net = fetch(req).then(res => { if (res && res.ok && res.type === 'basic') c.put(req, res.clone()).catch(() => { }); return res; });
  e.waitUntil(net.catch(() => { }));
  const cached = () => c.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? c.match('index.html') : undefined));
  try {
    return await Promise.race([net, new Promise((_, ko) => setTimeout(() => ko(new Error('slow')), 3500))]);
  } catch (err) {
    const hit = await cached();
    if (hit) return hit;
    return net; // nothing cached: wait for the network after all
  }
}
