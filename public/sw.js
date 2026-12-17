/* Ramyeon — service worker para usar la app sin conexión.
 * - Páginas: primero la red; sin señal, la última versión guardada.
 * - Archivos de la app (/_next/static, íconos): primero el caché.
 * - Pósters de TMDB: del caché y se actualizan de fondo (con tope).
 * - API (solo GET): primero la red; sin señal, la última respuesta.
 * Nunca se guardan escrituras ni la pantalla de contraseña.
 */
const VERSION = "v1";
const PAGINAS = `ramyeon-paginas-${VERSION}`;
const ESTATICOS = `ramyeon-estaticos-${VERSION}`;
const IMAGENES = `ramyeon-imagenes-${VERSION}`;
const MAX_IMAGENES = 400;

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const vigentes = [PAGINAS, ESTATICOS, IMAGENES];
      for (const k of await caches.keys()) if (!vigentes.includes(k)) await caches.delete(k);
      await self.clients.claim();
    })()
  );
});

function guardable(res) {
  return res && res.ok && !res.redirected && res.type !== "opaqueredirect";
}

async function primeroRed(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(request);
    if (guardable(res)) cache.put(request, res.clone());
    return res;
  } catch (e) {
    const guardada = await cache.match(request, { ignoreVary: request.mode === "navigate" });
    if (guardada) return guardada;
    if (request.mode === "navigate") {
      const inicio = (await cache.match("/", { ignoreVary: true })) || (await cache.match("/lista", { ignoreVary: true }));
      if (inicio) return inicio;
      return new Response(
        '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="font-family:Georgia,serif;background:#f8efea;color:#2b1b20;display:grid;place-items:center;min-height:90vh;text-align:center"><div><h1>Sin conexión</h1><p>Esta pantalla todavía no estaba guardada.<br>Volvé a intentar cuando tengas señal.</p></div>',
        { headers: { "content-type": "text/html; charset=utf-8" } }
      );
    }
    throw e;
  }
}

async function primeroCache(request, cacheName) {
  const cache = await caches.open(cacheName);
  const guardada = await cache.match(request);
  if (guardada) return guardada;
  const res = await fetch(request);
  if (guardable(res)) cache.put(request, res.clone());
  return res;
}

async function recortar(cacheName, max) {
  const cache = await caches.open(cacheName);
  const claves = await cache.keys();
  for (let i = 0; i < claves.length - max; i++) await cache.delete(claves[i]);
}

async function imagen(event) {
  const cache = await caches.open(IMAGENES);
  const guardada = await cache.match(event.request);
  const red = fetch(event.request)
    .then(async (res) => {
      if (res && (res.ok || res.type === "opaque")) {
        await cache.put(event.request, res.clone());
        await recortar(IMAGENES, MAX_IMAGENES);
      }
      return res;
    })
    .catch(() => guardada);
  if (guardada) {
    event.waitUntil(red);
    return guardada;
  }
  return red;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  if (url.hostname === "image.tmdb.org") {
    event.respondWith(imagen(event));
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/entrar") || url.pathname.startsWith("/api/entrar")) return;
  // Las tarjetas para compartir se arman en el momento: no vale la pena guardarlas.
  if (url.pathname.startsWith("/api/tarjeta/")) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(primeroCache(request, ESTATICOS));
    return;
  }
  if (request.mode === "navigate" || url.pathname.startsWith("/api/") || url.searchParams.has("_rsc")) {
    event.respondWith(primeroRed(request, PAGINAS));
  }
});
