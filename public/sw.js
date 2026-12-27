/* Bible Comet service worker: makes the site installable and keeps pages you've read available offline. */
const VERSION = "2026-12-20";
const STATIC = `bc-static-${VERSION}`; // build files, fonts, icons: never change once published
const MEDIA = "bc-media"; // artwork and images
const PAGES = "bc-pages"; // pages you've opened
const DATA = "bc-data"; // chapter and verse text fetched by the reader
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/", "/bible", "/icons/icon-192.png", "/icons/icon-512.png"];
const LIMITS = { [STATIC]: 600, [MEDIA]: 300, [PAGES]: 250, [DATA]: 600 };

// Pages that are personal or change with sign-in are never stored.
const NEVER = [/^\/auth(\/|$)/, /^\/admin(\/|$)/, /^\/profile(\/|$)/, /^\/sw\.js$/, /^\/\.well-known\//, /^\/google[0-9a-f]+\.html$/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(PAGES);
      await Promise.all(
        PRECACHE.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (!res.ok) return;
            await cache.put(url, res.clone());
            // Also keep the scripts and styles the offline page needs, so it looks right with no connection.
            if (url === OFFLINE_URL) {
              const html = await res.text();
              const assets = [...new Set(html.match(/\/_next\/static\/[^"'\s)\\]+/g) || [])];
              const s = await caches.open(STATIC);
              await Promise.all(assets.map((a) => s.add(a).catch(() => {})));
            }
          } catch {}
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("bc-static-") && n !== STATIC).map((n) => caches.delete(n)));
      if (self.registration.navigationPreload) await self.registration.navigationPreload.enable().catch(() => {});
      await self.clients.claim();
    })()
  );
});

async function trim(name) {
  const max = LIMITS[name];
  if (!max) return;
  const cache = await caches.open(name);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

function storable(res) {
  return res && res.ok && res.status === 200 && (res.type === "basic" || res.type === "default");
}

async function put(name, req, res) {
  const cache = await caches.open(name);
  await cache.delete(req, { ignoreVary: true }).catch(() => {}); // re-adding moves it to the newest end
  await cache.put(req, res);
  trim(name);
}

/** Pages: always try the network first so readers see the latest; fall back to the saved copy, then the offline page. */
async function page(event) {
  const req = event.request;
  const url = new URL(req.url);
  const key = url.origin + url.pathname; // ignore ?query so every visit to a page shares one saved copy
  try {
    const res = (await event.preloadResponse) || (await fetch(req));
    if (storable(res) && !res.redirected) event.waitUntil(put(PAGES, key, res.clone()));
    return res;
  } catch {
    const cache = await caches.open(PAGES);
    const saved = await cache.match(key);
    if (saved) return saved;
    // Not saved yet: show the offline page at its own address, remembering where the reader was going.
    if (url.pathname !== OFFLINE_URL && (await cache.match(OFFLINE_URL))) return Response.redirect(`${OFFLINE_URL}?from=${encodeURIComponent(url.pathname + url.search)}`, 302);
    return Response.error();
  }
}

/** Build files and fonts are fingerprinted, so a saved copy is always right. */
async function cacheFirst(event, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(event.request);
  if (hit) return hit;
  const res = await fetch(event.request);
  if (storable(res)) event.waitUntil(put(name, event.request, res.clone()));
  return res;
}

/** Images: show the saved copy straight away and refresh it in the background. */
async function staleWhileRevalidate(event, name) {
  const cache = await caches.open(name);
  const hit = await cache.match(event.request);
  const refresh = fetch(event.request)
    .then((res) => {
      if (storable(res)) return put(name, event.request, res.clone()).then(() => res);
      return res;
    })
    .catch(() => hit || Response.error());
  if (hit) {
    event.waitUntil(refresh.then(() => {}, () => {}));
    return hit;
  }
  return refresh;
}

/** Scripture text: fresh when online, saved copy when not. */
async function networkFirst(event, name) {
  try {
    const res = await fetch(event.request);
    if (storable(res)) event.waitUntil(put(name, event.request, res.clone()));
    return res;
  } catch {
    const hit = await caches.match(event.request);
    if (hit) return hit;
    throw new Error("offline");
  }
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((r) => r.test(url.pathname))) return;

  // In-app navigation data: let Next.js handle it. When offline it falls back to a full page load, which is handled below.
  if (req.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) return;

  if (req.mode === "navigate") {
    event.respondWith(page(event));
    return;
  }
  const p = url.pathname;
  if (p.startsWith("/_next/static/") || p.startsWith("/icons/") || p.startsWith("/film3d/") || /\.(?:woff2?|ttf|otf)$/.test(p)) {
    event.respondWith(cacheFirst(event, STATIC));
    return;
  }
  // Chapter text in the Indian languages, so a chapter read once can be read offline too.
  if (p.startsWith("/api/chapter/") || p === "/api/passages" || p.startsWith("/texts/")) {
    event.respondWith(networkFirst(event, DATA));
    return;
  }
  if (p.startsWith("/_next/image") || p.startsWith("/brand/") || p.startsWith("/textures/") || p.startsWith("/og/") || /\.(?:png|jpe?g|webp|avif|gif|svg|ico)$/.test(p)) {
    event.respondWith(staleWhileRevalidate(event, MEDIA));
    return;
  }
  if (p === "/manifest.webmanifest") {
    event.respondWith(staleWhileRevalidate(event, MEDIA));
  }
});

self.addEventListener("message", (event) => {
  if (event.data === "skip-waiting") self.skipWaiting();
});
