/* My Life Planner service worker: offline support, faster repeat loads, and reminders. */
const VERSION = "v2";
const STATIC = `mlp-static-${VERSION}`; // hashed build files, fonts, icons: never change
const PAGES = `mlp-pages-${VERSION}`;   // app pages, so the app opens offline
const DATA = "mlp-data";                // last copy of the user's data (cleared on log out)
const SUPABASE = "https://zjmteojnlgewdzdyrydh.supabase.co";
const SHELL = ["/", "/planner", "/habits", "/goals", "/track", "/reports", "/profile"];

self.addEventListener("install", (event) => {
  // Save the app pages for offline use (only real pages, not a redirect to the login screen).
  event.waitUntil((async () => {
    const c = await caches.open(PAGES);
    await Promise.all(SHELL.map(async (u) => {
      try {
        const res = await fetch(u, { redirect: "manual" });
        if (res.ok && !res.redirected && res.type === "basic") await c.put(u, res);
      } catch {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keep = [STATIC, PAGES, DATA];
    for (const k of await caches.keys()) if (k.startsWith("mlp-") && !keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data === "clear-data") event.waitUntil(Promise.all([caches.delete(DATA), caches.delete(PAGES)]));
});

/** Try the network; if it is slow (over `ms`) or offline, answer from the cache. Always refresh the cache. */
async function networkFirst(req, cacheName, ms) {
  const cache = await caches.open(cacheName);
  const fresh = fetch(req).then((res) => {
    if (res.ok && res.type !== "opaqueredirect" && !res.redirected) cache.put(req, res.clone());
    return res;
  });
  fresh.catch(() => {});
  const timeout = new Promise((resolve) => setTimeout(resolve, ms));
  try {
    const first = await Promise.race([fresh, timeout]);
    if (first) return first;
    const cached = await cache.match(req);
    return cached || (await fresh);
  } catch {
    const cached = await cache.match(req, { ignoreVary: true });
    if (cached) return cached;
    throw new Error("offline");
  }
}

async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // The user's data from Supabase: fresh when online, last copy when offline.
  if (url.origin === SUPABASE) {
    if (url.pathname.startsWith("/rest/v1/")) event.respondWith(networkFirst(req, DATA, 4000));
    return;
  }
  if (url.origin === "https://fonts.gstatic.com") { event.respondWith(cacheFirst(req)); return; }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/auth/") || url.pathname === "/sw.js") return;

  if (url.pathname.startsWith("/_next/static/") || /\.(?:svg|png|woff2?|ico)$/.test(url.pathname)) {
    event.respondWith(cacheFirst(req));
    return;
  }
  if (req.mode === "navigate") {
    event.respondWith(networkFirst(req, PAGES, 3500).catch(async () => (await caches.match("/", { ignoreSearch: true })) || Response.error()));
    return;
  }
  // Next.js page data for in-app navigation.
  if (url.searchParams.has("_rsc") || req.headers.get("RSC") === "1") {
    event.respondWith(networkFirst(req, PAGES, 3500));
  }
});

self.addEventListener("push", (event) => {
  let data = {};
  try { data = event.data ? event.data.json() : {}; } catch { data = { body: event.data && event.data.text() }; }
  const title = data.title || "My Life Planner";
  event.waitUntil(self.registration.showNotification(title, {
    body: data.body || "",
    icon: "/icon-192.png",
    badge: "/badge-96.png",
    tag: data.tag || "mlp",
    renotify: true,
    data: { url: data.url || "/" },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const c of all) {
      if (c.url.startsWith(self.location.origin)) { await c.focus(); return c.navigate(url); }
    }
    return self.clients.openWindow(url);
  })());
});
