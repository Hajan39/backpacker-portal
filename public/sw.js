// Deliberately small: it shows an offline page and push notifications.
// It never caches the app or API responses. An earlier version did, and
// people were left with stale pages, so every other cache is deleted.
const CACHE = "offline-v1";
const OFFLINE_URL = "/offline.html";
const FALLBACK_TEXT = "There is something new for you";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.add(new Request(OFFLINE_URL, { cache: "reload" })))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(
        names
          .filter((name) => name !== CACHE)
          .map((name) => caches.delete(name))
      );
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate") {
    return;
  }
  event.respondWith(
    fetch(event.request).catch(async () => {
      const page = await caches.match(OFFLINE_URL);
      return page ?? Response.error();
    })
  );
});

// The push itself is empty, so nothing about the member passes through the
// browser vendor's push service. The text is generic and in their language.
async function notificationText() {
  const language = (self.navigator.language || "en").split("-")[0];
  try {
    const response = await fetch(`/locales/${language}/translation.json`);
    const texts = await response.json();
    return texts.activity.push.body || FALLBACK_TEXT;
  } catch {
    return FALLBACK_TEXT;
  }
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    notificationText().then((body) =>
      self.registration.showNotification("Backpacker Portal", {
        body,
        icon: "/icons/icon-192.png",
        tag: "activity",
        renotify: true,
      })
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const url = new URL("/me/notifications", self.location.origin).href;
      const windows = await self.clients.matchAll({ type: "window" });
      const open = windows[0];
      if (open) {
        await open.focus();
        await open.navigate(url).catch(() => null);
        return;
      }
      await self.clients.openWindow(url);
    })()
  );
});
