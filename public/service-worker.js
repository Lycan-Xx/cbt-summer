const CACHE_NAME = 'v15-cbt-summer';
const STATIC_ASSETS = [
  './',
  'index.html',
  'style.css?v=13',
  'theme.js?v=12',
  'pages/practice-page.js?v=12',
  'pages/mock-page.js?v=12',
  'app.js?v=16',
  'manifest.json',
  'offline.html',
  'icon-192.png',
  'icon-512.png',
  'apple-icon-180.png'
];

async function cacheStaticAssets(cache) {
  await Promise.all(STATIC_ASSETS.map(async (url) => {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      if (response && response.ok) await cache.put(url, response);
    } catch (error) {
      console.warn('Failed to precache', url, error);
    }
  }));
}

async function cacheQuestionBanks(cache) {
  try {
    const indexResponse = await fetch('data/index.json', { cache: 'no-store' });
    if (!indexResponse || !indexResponse.ok) return;
    const indexCopy = indexResponse.clone();
    await cache.put('data/index.json', indexResponse);
    const entries = await indexCopy.json();
    if (!Array.isArray(entries)) return;
    await Promise.all(entries.map(async (entry) => {
      if (!entry || typeof entry.file !== 'string' || !entry.file.trim()) return;
      const url = `data/${encodeURIComponent(entry.file.trim())}`;
      try {
        const response = await fetch(url, { cache: 'no-store' });
        if (response && response.ok) await cache.put(url, response);
      } catch (error) {
        console.warn('Failed to precache', url, error);
      }
    }));
  } catch (error) {
    console.warn('Failed to precache question banks.', error);
  }
}

// Install event: cache the app shell and every question bank for offline use.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cacheStaticAssets(cache);
      await cacheQuestionBanks(cache);
    })
  );
  self.skipWaiting();
});

// Activate event: clean old caches.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((name) => {
          if (name !== CACHE_NAME) {
            return caches.delete(name);
          }
        })
      );
    })
  );
  self.clients.claim();
});

function matchCached(request) {
  return caches.match(request, { ignoreSearch: true });
}

async function networkFirst(request, options = {}) {
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      const copy = response.clone();
      caches.open(CACHE_NAME)
        .then((cache) => cache.put(request, copy))
        .catch(() => {});
    }
    return response;
  } catch (error) {
    const cached = await matchCached(request);
    if (cached) return cached;

    if (options.navigate) {
      const shell = (await caches.match('index.html', { ignoreSearch: true }))
        || (await caches.match('./', { ignoreSearch: true }))
        || (await caches.match('offline.html', { ignoreSearch: true }));
      if (shell) return shell;
      return new Response('You are offline.', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    if (options.data) {
      return new Response(JSON.stringify({ error: 'offline' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return new Response('Offline', {
      status: 504,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

// Fetch event: network-first with cache fallback, so deployments are picked up
// when online while cached shell, scripts and question banks still load offline.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never intercept API calls (progress sync/state) or cross-origin requests.
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  // Skip non-GET requests.
  if (request.method !== 'GET') {
    return;
  }

  // Question bank JSON: fall back to the cached copy, never to offline.html.
  if (url.pathname.includes('/data/') && url.pathname.endsWith('.json')) {
    event.respondWith(networkFirst(request, { data: true }));
    return;
  }

  // Page navigations: fall back to the cached shell, then offline.html.
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, { navigate: true }));
    return;
  }

  // Everything else (CSS, JS, icons, manifest, fonts).
  event.respondWith(networkFirst(request));
});
