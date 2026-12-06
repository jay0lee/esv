const VERSION = '2.2026.1206.2327';
const SHELL_CACHE = `esv-shell-v${VERSION}`;
const PASSAGE_CACHE = `esv-passages-v${VERSION}`;
const MAX_CACHED_PASSAGES = 20;

const APP_SHELL_ASSETS = [
    './',
    './index.html',
    `./styles.css?v=${VERSION}`,
    `./app.js?v=${VERSION}`,
    './manifest.json',
    './icon-512.svg',
    './icon-maskable.svg',
    './apple-touch-icon.png'
];

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(SHELL_CACHE)
            .then((cache) => Promise.all(
                APP_SHELL_ASSETS.map((url) =>
                    fetch(new Request(url, { cache: 'reload' })).then((res) => {
                        if (res.ok) return cache.put(url, res);
                    })
                )
            ))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
    const validCaches = new Set([SHELL_CACHE, PASSAGE_CACHE]);
    event.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(
                keys
                    .filter((key) => !validCaches.has(key))
                    .map((key) => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

async function trimCache(cacheName, maxEntries) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const deletions = keys.slice(0, keys.length - maxEntries).map((req) => cache.delete(req));
    await Promise.all(deletions);
}

async function handleNavigationRequest(event) {
    const { request } = event;
    const cache = await caches.open(SHELL_CACHE);
    const cachedIndex = (await cache.match('./index.html')) || (await cache.match('./'));

    const networkPromise = fetch(new Request('./index.html', { cache: 'no-cache' }))
        .then((response) => {
            if (response && response.ok) {
                return cache.put('./index.html', response.clone()).then(() => response);
            }
            return response;
        })
        .catch(() => null);

    if (cachedIndex) {
        event.waitUntil(networkPromise);
        return cachedIndex;
    }

    const networkResponse = await networkPromise;
    return networkResponse || Response.error();
}

async function handleStaticAsset(event) {
    const { request } = event;
    const cache = await caches.open(SHELL_CACHE);
    const bypassCache = request.cache === 'reload' || request.cache === 'no-store';
    const cached = await cache.match(request);

    const networkPromise = fetch(request)
        .then((response) => {
            if (response && response.ok) {
                return cache.put(request, response.clone()).then(() => response);
            }
            return response;
        })
        .catch(() => null);

    if (cached && !bypassCache) {
        event.waitUntil(networkPromise);
        return cached;
    }

    return (await networkPromise) || cached || Response.error();
}

async function handlePassageApi(event) {
    const { request } = event;
    const cache = await caches.open(PASSAGE_CACHE);
    const cacheKey = request.url;
    const cached = await cache.match(cacheKey);

    const networkPromise = fetch(request)
        .then(async (response) => {
            if (response && response.ok) {
                await cache.put(cacheKey, response.clone());
                await trimCache(PASSAGE_CACHE, MAX_CACHED_PASSAGES);
            }
            return response;
        })
        .catch(() => null);

    if (cached) {
        event.waitUntil(networkPromise);
        return cached;
    }

    const networkResponse = await networkPromise;
    return networkResponse || Response.error();
}

self.addEventListener('fetch', (event) => {
    const { request } = event;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);

    if (request.mode === 'navigate' && url.origin === self.location.origin) {
        event.respondWith(handleNavigationRequest(event));
        return;
    }

    if (url.origin === self.location.origin) {
        event.respondWith(handleStaticAsset(event));
        return;
    }

    if (url.origin === 'https://api.esv.org' && url.pathname === '/v3/passage/html/') {
        event.respondWith(handlePassageApi(event));
    }
});
