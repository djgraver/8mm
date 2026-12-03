/* Super 8 service worker: offline-first app shell. */
const VERSION = "app-v4";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./vendor/mp4-muxer.js",
  "./fonts/barlow-condensed-latin-500-normal.woff2",
  "./fonts/barlow-condensed-latin-600-normal.woff2",
  "./fonts/barlow-condensed-latin-700-normal.woff2",
  "./fonts/permanent-marker-latin-400-normal.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/maskable-512.png",
  "./icons/apple-touch-icon.png",
  "./icons/favicon-32.png"
];

self.addEventListener("install", event => {
  // No skipWaiting here: a new version waits until the page asks for it (tap to update).
  event.waitUntil(
    caches.open(VERSION).then(cache =>
      cache.addAll(SHELL.map(u => new Request(u, { cache: "reload" })))
    )
  );
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", event => {
  if (event.data === "skipWaiting") self.skipWaiting();
});

const shellURL = new URL("./index.html", self.registration.scope).href;

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  // Every navigation gets the cached shell straight away; the hash route is applied by the page.
  if (req.mode === "navigate") {
    event.respondWith((async () => {
      const cached = await caches.match(shellURL, { ignoreSearch: true });
      if (cached) return cached;
      try { return await Promise.race([fetch(req), timeout(3000)]); }
      catch (e) { return new Response("", { status: 503, statusText: "Offline" }); }
    })());
    return;
  }

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Static assets: cache first, then network (with a 3 s timeout), storing what comes back.
  event.respondWith((async () => {
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const res = await Promise.race([fetch(req), timeout(3000)]);
      if (res && res.ok && res.type === "basic") {
        const cache = await caches.open(VERSION);
        cache.put(req, res.clone());
      }
      return res;
    } catch (e) {
      return new Response("", { status: 504, statusText: "Offline" });
    }
  })());
});
