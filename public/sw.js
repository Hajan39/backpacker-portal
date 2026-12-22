// Self-destroying service worker. The app no longer uses one, but browsers that
// installed an earlier version keep running it (and its cache of API responses)
// until this file replaces it: drop every cache, unregister, reload open tabs.
// Keep this file deployed; a missing /sw.js would leave old installs in place
// longer.
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.map((name) => caches.delete(name)));
      await self.registration.unregister();
      const windows = await self.clients.matchAll({ type: "window" });
      await Promise.all(
        // navigate() rejects for tabs this worker does not control.
        windows.map((client) => client.navigate(client.url).catch(() => null))
      );
    })()
  );
});
