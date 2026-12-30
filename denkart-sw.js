// Denkart Games Service Worker: keeps the installed start page until the player taps the blue update banner,
// and lets it start without network after the first visit. The games have their own Service Workers.
// Page: cache first. The banner (update() in index.html) stores the new page here and reloads.
// The Creator for puzzle books: always the newest version, without network the last one.
const CC = "creator-page", CREATOR = new URL("./creator/creator.html", self.location).href;
const PC = "denkart-page", FC = "denkart-fonts", IC = "denkart-ueber";
const PAGE = new URL("./", self.location).href;

async function fromNet() {
  const res = await fetch(PAGE, { cache: "no-cache" });
  if (res.ok) { const c = await caches.open(PC); await c.put(PAGE, res.clone()); }
  return res;
}

self.addEventListener("install", e => {
  e.waitUntil((async () => {
    // Keep an existing copy (Service Worker update); otherwise cache the current page
    if (!(await (await caches.open(PC)).match(PAGE))) { try { await fromNet(); } catch (err) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", e => {
  const req = e.request, url = req.url.split(/[?#]/)[0];
  if (req.method !== "GET") return;
  if (req.mode === "navigate" && (url === PAGE || url === PAGE + "index.html")) {
    e.respondWith((async () => (await (await caches.open(PC)).match(PAGE)) || fromNet())());
  } else if (req.mode === "navigate" && url === CREATOR) {
    e.respondWith((async () => {
      const c = await caches.open(CC);
      try { const res = await fetch(CREATOR, { cache: "no-cache" }); if (res.ok) { await c.put(CREATOR, res.clone()); return res; } } catch (err) {}
      return (await c.match(CREATOR)) || fetch(req);
    })());
  } else if (url.startsWith(PAGE + "creator/pdf/")) {
    // The finished puzzle book, put there by the Creator: Firefox on Android does not save it reliably from the memory of the page
    e.respondWith((async () => (await (await caches.open("creator-pdf")).match(req.url)) || fetch(req))());
  } else if (url.startsWith(PAGE + "creator/schrift-")) {
    // Japanese and Korean fonts of the Creator, up to 3 MB: cache first, the address carries a version
    e.respondWith((async () => {
      const c = await caches.open(CC), hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) { for (const k of await c.keys()) if (k.url.split("?")[0] === url) await c.delete(k); await c.put(req, res.clone()); }
      return res;
    })());
  } else if (url.startsWith(PAGE + "ueber/")) {
    // Intro and pictures of "Entdecken": cache first, the address carries a version (PV and INTRO in index.html)
    e.respondWith((async () => {
      const c = await caches.open(IC), hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok) c.put(req, res.clone());
      return res;
    })());
  } else if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(req.url)) {
    e.respondWith((async () => {
      const c = await caches.open(FC), hit = await c.match(req);
      if (hit) return hit;
      const res = await fetch(req);
      if (res.ok || res.type === "opaque") c.put(req, res.clone());
      return res;
    })());
  }
});

// Reminder of a challenge, sent by the server (server/, gemeinsam/challenge/challenge.md): shown at once, a tap leads to the challenge.
// The code is also left in a cache, because iOS sometimes opens the app without the address
self.addEventListener("push", e => {
  let d = {}; try { d = e.data.json(); } catch (err) {}
  e.waitUntil((async () => {
    // An invitation: a friend may have a name of its own on this phone (ch-names, written by the page)
    if (d.from && d.name) try { const r = await (await caches.open("denkart-challenge")).match(PAGE + "ch-names"), n = r && (await r.json())[d.from]; if (n) { d.title = String(d.title || "").replace(d.name, () => n); d.body = String(d.body || "").replace(d.name, () => n); } } catch (err) {}
    // The open app shows its own note: it looks here every two seconds
    try { await (await caches.open("denkart-challenge")).put(PAGE + "ch-news", new Response(String(Date.now()))); } catch (err) {}
    // iPhone and iPad often don't report a tap while the app is open (WebKit 268797). With navigate they open the address by themselves (iOS 18.4), without notificationclick.
    // Not for the others: Firefox and the like would open a new tab
    const nav = /AppleWebKit/.test(navigator.userAgent) && !/Chrom|Android/.test(navigator.userAgent) ? { navigate: PAGE + (/^[2-9A-Z]{6}$/.test(d.code) ? "#challenge=" + d.code : "") } : {};
    await self.registration.showNotification(d.title || "Logitopia", { body: d.body || "", tag: (d.k === "end" ? "ch-end-" : "ch-") + (d.code || ""), icon: "denkart-icon-192.png?v=4", data: { code: d.code || "" }, ...nav });
  })());
});
self.addEventListener("notificationclick", e => {
  const code = (e.notification.data || {}).code || ""; e.notification.close();
  e.waitUntil((async () => {
    if (!/^[2-9A-Z]{6}$/.test(code)) return void await self.clients.openWindow(PAGE);
    const c = await caches.open("denkart-challenge"); await c.put(PAGE + "ch-open", new Response(JSON.stringify({ c: code, t: Date.now() })));
    const w = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(w => w.url.startsWith(PAGE));
    if (!w) return void await self.clients.openWindow(PAGE + "#challenge=" + code);
    try { await w.focus(); } catch (err) { return void await self.clients.openWindow(PAGE + "#challenge=" + code); }
    w.postMessage({ challenge: code });
  })());
});
