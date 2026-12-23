/*
 * Scout service worker: an offline fallback for page loads and web push.
 * It caches nothing else on purpose, so the app is always fresh.
 * The push payload shape matches src/lib/notifications/push-payload.ts.
 */
const CACHE = "scout-offline-v1";
const OFFLINE_URL = "/offline";
const STATIC_PREFIX = "/_next/static/";

/** Caches the offline page and the scripts, styles and fonts it needs to render. */
async function cacheOfflinePage() {
  const cache = await caches.open(CACHE);
  const response = await fetch(new Request(OFFLINE_URL, { cache: "reload", credentials: "omit" }));
  if (!response.ok) return;
  const html = await response.clone().text();
  await cache.put(OFFLINE_URL, response);
  const assets = new Set();
  for (const match of html.matchAll(/(?:href|src)="(\/_next\/static\/[^"]+)"/g)) assets.add(match[1]);
  await Promise.all(
    [...assets].map((url) =>
      fetch(url)
        .then((asset) => (asset.ok ? cache.put(url, asset) : undefined))
        .catch(() => undefined),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    cacheOfflinePage()
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key.startsWith("scout-") && key !== CACHE).map((key) => caches.delete(key)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable();
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const preloaded = await event.preloadResponse;
          if (preloaded) return preloaded;
          return await fetch(request);
        } catch {
          const cache = await caches.open(CACHE);
          return (await cache.match(OFFLINE_URL)) || Response.error();
        }
      })(),
    );
    return;
  }

  // Only the offline page's own assets come from the cache, and only when the network fails.
  const url = new URL(request.url);
  if (url.origin === self.location.origin && url.pathname.startsWith(STATIC_PREFIX)) {
    event.respondWith(
      fetch(request).catch(async () => {
        const cache = await caches.open(CACHE);
        return (await cache.match(url.pathname)) || Response.error();
      }),
    );
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : "" };
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "Scout", {
      body: data.body || "",
      icon: "/icon-192.png",
      tag: data.tag || undefined,
      data: { url: typeof data.url === "string" && data.url.startsWith("/") ? data.url : "/overview" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL(event.notification.data?.url || "/overview", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of windows) {
        if (new URL(client.url).origin !== self.location.origin) continue;
        try {
          await client.focus();
          await client.navigate(target);
          return;
        } catch {
          // An uncontrolled tab can't be steered: open a new one instead.
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});
