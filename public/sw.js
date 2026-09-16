/**
 * AI Companion - Progressive Web App Service Worker
 * Production-ready, conservative caching strategy designed for Next.js
 */

const CACHE_NAME = 'ai-companion-v1';

// Critical shell assets pre-cached on install
const PRECACHE_ASSETS = [
  '/',
  '/offline',
  '/manifest.webmanifest',
  '/manifest.json',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/icons/companion-icon.svg',
  '/icons/icon.svg',
];

// Service worker installation
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
      .catch((err) => {
        console.warn('[SW] Pre-cache failed during install:', err);
      })
  );
});

// Service worker activation & old cache cleanup
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((name) => {
            if (name !== CACHE_NAME) {
              return caches.delete(name);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Fetch event handling with surgical routing rules
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 1. Only process GET requests
  if (request.method !== 'GET') {
    return;
  }

  const url = new URL(request.url);

  // 2. Ignore non-http(s) requests (e.g. chrome-extension://)
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // 3. STRICT RULE: NEVER intercept or cache /api/*
  // Preserves real-time Gemini streaming, audio streaming, uploads, auth, and database queries
  if (url.pathname.startsWith('/api/')) {
    return;
  }

  // 4. Ignore HTTP Range requests (prevents audio/video playback failures)
  if (request.headers.get('range')) {
    return;
  }

  // 5. Navigation requests (HTML pages)
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          // If valid response from network, return it directly
          return networkResponse;
        })
        .catch(async () => {
          // Device is offline
          const cache = await caches.open(CACHE_NAME);
          const cachedPage = await cache.match(request);
          if (cachedPage) {
            return cachedPage;
          }
          const offlinePage = await cache.match('/offline');
          if (offlinePage) {
            return offlinePage;
          }
          return new Response(
            '<html><head><title>Offline</title></head><body style="background:#020617;color:#fff;font-family:sans-serif;padding:2rem;text-align:center;"><h2>You are offline</h2><p>AI Companion requires an internet connection.</p></body></html>',
            {
              headers: { 'Content-Type': 'text/html' },
              status: 503,
              statusText: 'Service Unavailable',
            }
          );
        })
    );
    return;
  }

  // 6. Next.js immutable static build assets and icons
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.ico') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (cachedResponse) {
          return cachedResponse;
        }
        return fetch(request).then((networkResponse) => {
          if (networkResponse.ok && networkResponse.status === 200) {
            const responseClone = networkResponse.clone();
            caches.open(CACHE_NAME).then((cache) => {
              cache.put(request, responseClone);
            });
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // 7. All other requests: Network with fallback to cache
  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
