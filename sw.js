/* يخلي الموقع يفتح حتى بدون نت: الصفحات من الشبكة أولاً، والملفات الثابتة من الذاكرة */
const V = "irshad-v11";
const CORE = ["/", "/index.html", "/volunteer-hours.html", "/wrapped.html", "/css/site.css", "/js/data.js", "/js/site.js", "/js/wrapped.js", "/card.html", "/js/card.js", "/js/qrcode.js",
  "/assets/logo-w.webp", "/assets/logo-n.webp", "/assets/logo-full.webp", "/assets/logo-full-n.webp", "/assets/sanad-bot.webp", "/assets/icon-192.png", "/assets/favicon.png"];

self.addEventListener("install", e => { e.waitUntil(caches.open(V).then(c => c.addAll(CORE)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.pathname.startsWith("/api/") || url.pathname.startsWith("/.netlify/")) return;
  const fresh = fetch(req).then(r => { if (r.ok && (url.origin === location.origin || url.host.includes("fonts."))) { const cp = r.clone(); caches.open(V).then(c => c.put(req, cp)); } return r; });
  if (req.mode === "navigate" || /\.(js|css|html)$/.test(url.pathname)) {
    e.respondWith(fresh.catch(() => caches.match(req).then(r => r || caches.match("/index.html"))));
  } else {
    e.respondWith(caches.match(req).then(r => r || fresh));
  }
});
