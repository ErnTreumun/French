/* Bonjour !: offline cache. Network first (fresh news when online), saved copy when offline, slow or failing.
   A response taken from the saved copy carries the header x-carnet-cache: 1, so the app knows to look again soon. */
const CACHE = 'carnet-9b3ee96185';
const SHELL = ["./", "index.html", "app.js", "manifest.webmanifest", "fonts/fonts.css", "data/manifest.json", "data/lexique.json", "fonts/figtree-7471c0c2.woff2", "fonts/figtree-f96cbbc0.woff2", "fonts/literata-75abf947.woff2", "fonts/literata-87bf0650.woff2", "fonts/literata-a94ca91a.woff2", "fonts/literata-fbe38f91.woff2", "fonts/playwrite-fr-moderne-04f8efa1.woff2", "icons/apple-touch-icon.png", "icons/favicon-32.png", "icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "data/decks/escalade.json", "data/decks/ski.json", "data/decks/corps-sport.json", "data/decks/sports.json", "data/decks/maths-ot.json", "data/decks/labo.json", "data/decks/politique.json", "data/decks/voyages.json", "data/decks/cuisine.json", "data/decks/maison.json", "data/decks/personnes.json", "data/decks/verbes.json", "data/decks/familier.json", "data/decks/pieges.json", "data/decks/argumenter.json", "data/grammar/grammar-1.json", "data/grammar/grammar-2.json", "data/grammar/grammar-3.json", "data/grammar/grammar-4.json", "data/grammar/grammar-5.json", "data/grammar/grammar-6.json", "data/grammar/grammar-7.json", "data/stories/classiques.json", "data/stories/longues.json", "data/stories/paquets.json", "data/stories/stories-1.json", "data/stories/stories-2.json", "data/stories/stories-3.json", "data/ecrire/sujets.json"];
const fresh = u => new Request(u, { cache: 'no-cache' });   // past the browser's own HTTP cache
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(SHELL.map(fresh));
    // today's news too, so the first trip on the train already works offline
    try {
      const m = await (await fetch(fresh('data/manifest.json'))).json();
      await Promise.all((m.news || []).slice(0, 10).map(f => c.add(fresh('data/news/' + f)).catch(() => { })));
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
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return; // Wiktionnaire and other sites: network only
  e.respondWith(netFirst(req, e));
});
function marked(hit) {
  const h = new Headers(hit.headers); h.set('x-carnet-cache', '1');
  return new Response(hit.body, { status: hit.status, statusText: hit.statusText, headers: h });
}
async function netFirst(req, e) {
  const c = await caches.open(CACHE);
  const cached = () => c.match(req, { ignoreSearch: true }).then(hit => hit || (req.mode === 'navigate' ? c.match('index.html') : undefined));
  // the whole body is saved before the answer counts as arrived, so a stalled download falls back to the copy
  const net = fetch(req).then(async res => {
    if (res && res.ok && res.type === 'basic') { try { await c.put(req, res.clone()); } catch { } }
    return res;
  });
  e.waitUntil(net.catch(() => { }));
  let res;
  try { res = await Promise.race([net, new Promise((_, ko) => setTimeout(() => ko(new Error('slow')), 3500))]); }
  catch { res = null; }
  if (res && res.ok) return res;
  const hit = await cached();
  if (hit) return marked(hit);
  return res || net; // nothing saved: the server's answer, or wait for the network after all
}
