// Service worker: saves the photos on the phone once (so they cost no data
// again and work offline) and keeps a copy of the app for offline use.
// Map tiles you've viewed are kept too (see below).
// The page opens straight away from the copy saved on the phone, even on slow
// or no signal. A fresh copy is fetched in the background; when it differs,
// the page is told so it can offer "New version ready, tap to load".
// ↻ (?fresh) fetches from the network first.
const APP = "hkvg-app-__VERSION__";
const IMG = "hkvg-img-v1";
const TILES = "hkvg-tiles-v1";
const FONTS = "hkvg-fonts-v1"; // kept across app updates
const MAX_TILES = 1500; // about 30-40 MB
async function trimTiles(c){ const keys = await c.keys(); for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]); }
const PHOTOS = __PHOTOS__;

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const app = await caches.open(APP);
    await app.addAll(["./", "./index.html"]).catch(() => {});
    const img = await caches.open(IMG);
    for (const u of PHOTOS) {
      if (!(await img.match(u))) { try { await img.add(u); } catch (err) {} }
    }
  })());
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith("hkvg-app-") && k !== APP) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.includes("/img/")) {
    e.respondWith(caches.open(IMG).then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; })));
    return;
  }
  if (req.mode === "navigate") {
    const fresh = () => fetch(req.url, { cache: "no-cache", credentials: "same-origin" });
    const save = async r => { if (r.ok) await (await caches.open(APP)).put("./index.html", r.clone()); return r; };
    if (url.searchParams.has("fresh")) {
      // ↻ pressed: network first, saved copy if that fails.
      e.respondWith(fresh().then(save).catch(async () => (await caches.match("./index.html")) || Response.error()));
      return;
    }
    e.respondWith((async () => {
      const cached = await caches.match("./index.html");
      if (!cached) return fresh().then(save);
      const before = cached.clone().text(); // read now: the original goes to the page
      // Open the saved copy now; check for a newer one in the background.
      e.waitUntil((async () => {
        try {
          const r = await fresh();
          if (!r.ok) return;
          const [a, b] = await Promise.all([before, r.clone().text()]);
          if (a === b) return;
          await save(r);
          for (const c of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) c.postMessage({ type: "update-ready" });
        } catch (err) {}
      })());
      return cached;
    })());
    return;
  }
  // Map tiles: keep every tile you've viewed so those maps work offline later.
  // (No bulk prefetching: OpenStreetMap's tile policy doesn't allow it.)
  if (url.hostname === "tile.openstreetmap.org") {
    e.respondWith(caches.open(TILES).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok) { await c.put(req, r.clone()); trimTiles(c); }
      return r;
    }));
    return;
  }
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    e.respondWith(caches.open(FONTS).then(async c => (await c.match(req)) || fetch(req).then(r => { c.put(req, r.clone()); return r; })));
  }
});
