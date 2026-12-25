// Offline support for the static calculator. The page itself is requested from
// the network first, so a correction reaches everyone on their next visit; the
// saved copy is used only without a connection or if the server fails. Files
// with a hash in their name never change and are served from the cache.
// VERSION and PRECACHE are filled in at build time (see vite.config.ts), so
// every release gets a fresh cache.
const VERSION = 'finiquito-mx-r2-dev';
// Other calculators share this origin: only caches with this prefix are ours.
const PREFIX = 'finiquito-mx-';
// Versions without this mark (before 2026-12-23) served the saved page first.
const NETWORK_FIRST = 'finiquito-mx-r2-';
const SHELL = [
  './',
  './index.html',
  './favicon.svg',
  './manifest.webmanifest',
  './concriterio-claro.svg',
  './pivotek-logotipo-naranja.svg',
  './pivotek-isotipo-naranja.svg',
];
// Hashed JS, CSS and font files; filled in at build time by vite.config.ts.
const PRECACHE = [];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll([...SHELL, ...PRECACHE])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => keys.filter((k) => k.startsWith(PREFIX) && k !== VERSION))
      .then(async (old) => {
        await Promise.all(old.map((k) => caches.delete(k)));
        await self.clients.claim();
        if (old.every((k) => k.startsWith(NETWORK_FIRST))) return;
        // Someone has the old page open, served from the old cache: load the current
        // one, once. The calculation is in the address, so nothing is lost. Not
        // awaited: the navigation itself waits for this activation to finish.
        for (const client of await self.clients.matchAll({ type: 'window' })) {
          client.navigate(reloadUrl(client.url)).catch(() => undefined);
        }
      }),
  );
});

// Going to the same address with a "#" only scrolls. A link with data after "#",
// which the old page could not read, keeps it and changes the query instead; the
// page then removes that mark. Any other anchor is dropped.
function reloadUrl(address) {
  const url = new URL(address);
  if (url.hash.includes('=')) url.search = '?recarga';
  else url.hash = '';
  return url.href;
}

// The shell is requested without the query string: links created before
// 2026-12-23 carry the data there. "no-cache" revalidates with the server
// instead of trusting the browser's own copy.
async function page() {
  const cache = await caches.open(VERSION);
  try {
    const response = await fetch('./index.html', { cache: 'no-cache' });
    if (response.ok) {
      await cache.put('./index.html', response.clone());
      return response;
    }
    return (await cache.match('./index.html')) ?? response;
  } catch (error) {
    const saved = await cache.match('./index.html');
    if (saved) return saved;
    throw error;
  }
}

async function asset(request) {
  const cache = await caches.open(VERSION);
  const cached = await cache.match(request);
  const network = fetch(request)
    .then((response) => {
      if (response.ok) cache.put(request, response.clone());
      return response;
    })
    .catch((error) => {
      if (cached) return cached;
      throw error;
    });
  return cached ?? network;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(request.mode === 'navigate' ? page() : asset(request));
});
