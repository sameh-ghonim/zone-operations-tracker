const CACHE_NAME = "zone-operations-v5.6";

const APP_FILES = [
  "./",
  "./manifest.json",
  "./rate.html",
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://cdn.jsdelivr.net/npm/qrcodejs@1.0.0/qrcode.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
  );
});

self.addEventListener("message", event => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  // Own files and the two libraries the app needs to open offline.
  // Supabase API requests are never cached.
  if (
    request.method !== "GET" ||
    (url.origin !== self.location.origin && !APP_FILES.includes(request.url))
  ) return;

  event.respondWith(
    fetch(request)
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request)
        .then(cached => cached ||
          (request.mode === "navigate" && !url.pathname.endsWith("rate.html")
            ? caches.match("./") : undefined)))
  );
});
