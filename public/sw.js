/* LIFE/OS service worker — conservative static caching only. */
// The scope is the folder the app is served from: "/" on freebuff.site,
// "/life-simulator/" on GitHub Pages.
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const CACHE = "lifeos-static-v2";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll([
          `${BASE}/`,
          `${BASE}/manifest.webmanifest`,
          `${BASE}/icon.svg`,
          `${BASE}/icon-192.png`,
          `${BASE}/icon-512.png`,
        ])
      )
      .catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Immutable build assets: cache-first.
  if (
    url.pathname.startsWith(`${BASE}/_next/static/`) ||
    /\.(svg|png|jpg|jpeg|webp|woff2?)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return response;
          })
      )
    );
    return;
  }

  // Everything else (including RSC requests): network first, no stale data.
  event.respondWith(
    fetch(request).catch(() => caches.match(request).then((hit) => hit || Response.error()))
  );
});
