// Deliberately minimal — this is a live inventory/stock management tool, so serving a
// cached response instead of a fresh one could show a device as in stock when it's
// already sold, or an out-of-date price. Its only job is to exist (some browsers require
// a registered service worker before they'll offer "Add to Home Screen"); every request
// still goes straight to the network.
self.addEventListener("install", () => {
  self.skipWaiting()
})

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim())
})

self.addEventListener("fetch", () => {
  // No-op: let the browser handle every request normally.
})
