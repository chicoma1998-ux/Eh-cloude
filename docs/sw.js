/* Modo sin conexión. Con internet se usa siempre lo último publicado; sin internet, o si tarda más de 4 s, la copia guardada.
   Al publicar una semana nueva: agregar semanas/NN.txt, sumarla aquí y subir READY en data.js. */
var CACHE = "aula-b2";
var FILES = ["./", "app.js", "data.js", "manifest.webmanifest", "icono-192.png", "icono-512.png", "icono-180.png", "semanas/02.txt", "semanas/03.txt", "semanas/04.txt"];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "no-cache" }); })); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });

function save(req, res) {
  if (res.ok || res.type === "opaque") { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
  return res;
}
self.addEventListener("fetch", function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== "GET") return;
  if (/^fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (r) { return save(req, r); }); }));
    return;
  }
  if (url.origin !== location.origin) return;
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(function (hit) {
    var net = fetch(req, { cache: "no-cache" }).then(function (r) { return r.ok || !hit ? save(req, r) : hit; });
    if (!hit) return net;
    return Promise.race([net, new Promise(function (ok) { setTimeout(ok, 4000, hit); })]).catch(function () { return hit; });
  }));
});
