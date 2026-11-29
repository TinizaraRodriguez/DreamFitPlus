// Service worker: hace que la app abra al instante y funcione sin conexión.
// `npm run build` rellena VERSION y la lista de archivos (cada versión nueva se descarga sola).
const VERSION = 'dev'; // @VERSION
const CORE = ['./', 'index.html']; // @CORE
const CACHE = 'df-' + VERSION, RUNTIME = 'df-ext';
const EXT_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com']; // librerías, iconos y tipografía

self.addEventListener('install', e => {
    e.waitUntil((async () => {
        const c = await caches.open(CACHE);
        await Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})));
        self.skipWaiting();
    })());
});
self.addEventListener('activate', e => {
    e.waitUntil((async () => {
        for (const k of await caches.keys()) if (k.startsWith('df-') && k !== CACHE && k !== RUNTIME) await caches.delete(k);
        await self.clients.claim();
    })());
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });

async function staleWhileRevalidate(req, cacheName, opts) {
    const c = await caches.open(cacheName), hit = await c.match(req, opts);
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === 'opaque')) c.put(req, r.clone()); return r; }).catch(() => null);
    return hit || (await net) || Response.error();
}
self.addEventListener('fetch', e => {
    const req = e.request, url = new URL(req.url);
    if (req.method !== 'GET') return;
    if (url.origin === location.origin) {
        if (/\/sw\.js$/.test(url.pathname)) return; // el propio worker siempre de la red
        if (req.mode === 'navigate') { // la página: primero la red (versión al día); sin conexión, la guardada
            e.respondWith((async () => {
                try { const r = await fetch(req); if (r && r.ok) (await caches.open(CACHE)).put('index.html', r.clone()); return r; }
                catch { const c = await caches.open(CACHE); return (await c.match('index.html')) || (await c.match('./')) || Response.error(); }
            })());
            return;
        }
        e.respondWith(staleWhileRevalidate(req, CACHE));
    } else if (EXT_HOSTS.includes(url.hostname)) {
        e.respondWith(staleWhileRevalidate(req, RUNTIME));
    } // el resto (Supabase, IA…) va directo a la red, sin guardar nada
});
