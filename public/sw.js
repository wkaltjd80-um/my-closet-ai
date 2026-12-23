// Minimal Service Worker for PWA installability
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Always prefer network so closet data & weather stay fresh
  event.respondWith(fetch(event.request));
});
