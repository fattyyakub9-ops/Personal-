// Keeps the app's own files on the device so it opens without internet.
// Pages and code: network first (short wait), then the saved copy. Fonts and icons: saved copy first.
const C = 'madrasa-mxll5azn';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'app.js?v=mxll5azn', 'app.css?v=mxll5azn', 'manifest.webmanifest', 'icon.svg', 'icon-192.png'])).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== C).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
const put = (req, res) => { if (res && (res.ok || res.type === 'opaque')) { const cp = res.clone(); caches.open(C).then(c => c.put(req, cp)); } return res; };
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  const own = u.origin === location.origin, font = /fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if (!own && !font) return; // Firebase and everything else go straight to the network
  if (font || /\.(png|svg|webmanifest)$/.test(u.pathname)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => put(r, res))));
    return;
  }
  e.respondWith(new Promise(resolve => {
    let done = false;
    const nav = r.mode === 'navigate';
    const fallback = () => caches.match(r, { ignoreSearch: nav }).then(hit => hit || (nav ? caches.match('./') : undefined));
    const tm = setTimeout(() => fallback().then(hit => { if (hit && !done) { done = true; resolve(hit); } }), 4000);
    fetch(r).then(res => { put(r, res); if (!done) { done = true; clearTimeout(tm); resolve(res); } })
      .catch(() => fallback().then(hit => { if (!done) { done = true; clearTimeout(tm); resolve(hit || Response.error()); } }));
  }));
});
