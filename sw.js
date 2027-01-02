/* Abdul Apps hub — v187 Analyst phone-number grouping link (v186 Expenses v122 date/note box fix kept) — Expenses v122, Turf v36, Staff v27, Farm v26 (v154 fit fix kept) (standalone safe-area top so Edit/settings are not pushed under the status bar; one-screen centred layout), Expenses v108 link, no double-tap zoom, premium carousel + swipe up to open, cards name + logo only (Clean Dark Swipe Carousel, premium depth; cache force-update fix from v137 kept).
   Problem (v136 and earlier): navigations were cache-first with
   ignoreSearch, so a force reload like ?v=136 was answered with the
   OLD cached page and the new design never showed on the phone.
   Fix: page navigations are NETWORK-FIRST (fresh HTML whenever online,
   cached copy only as offline/slow fallback), assets stay cache-first
   with background refresh, and ?fresh= always bypasses to network.
   Only hub files are cached; linked apps keep their own handling.
   PIN/data live in local/session storage — untouched by cache clears. */
var CACHE = "hub-v187";
var CORE = ["./", "./index.html", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-maskable-512.png",
  "./apple-touch-icon.png", "./turf-logo.jpg", "./expenses-logo.png", "./farm-logo.png", "./staff-logo.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(CORE); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return (k.indexOf("hub-") !== 0 || k === CACHE) ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Page asks a waiting worker to take over immediately. */
self.addEventListener("message", function (e) {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  /* Only this hub folder — never intercept linked apps. */
  var scope = new URL("./", self.location.href).pathname;
  if (url.pathname.indexOf(scope) !== 0) return;
  /* Self-update check / force reload must always reach the network. */
  if (url.searchParams.has("fresh")) return;

  var isPage = req.mode === "navigate" ||
    url.pathname === scope ||
    /\/index\.html$/.test(url.pathname);

  if (isPage) {
    /* NETWORK-FIRST for the page itself: a new upload shows on the
       very next open. Cache is only the offline/slow fallback, and
       every fresh copy replaces the cached one. */
    e.respondWith(
      fetch(req, { cache: "no-store" }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) {
            c.put("./index.html", copy);
          });
        }
        return res;
      }).catch(function () {
        return caches.match("./index.html", { ignoreSearch: true })
          .then(function (hit) { return hit || caches.match(req, { ignoreSearch: true }); });
      })
    );
    return;
  }

  /* Assets (icons/logos/manifest): cache-first, refresh in background. */
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      var network = fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || network;
    })
  );
});
