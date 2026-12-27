// ============================================================================
// ASTROLABE DU PLANÉTARIUM — OFFLINE SERVICE WORKER V9 (iOS Safari HTTP 206)
// - Precaches full app shell + ALL 20 photorealistic planet PNGs for 1st-launch offline
// - Persistent `voix-astrolabe-v1` audio cache with strict HTTP 206 / 416 range handling
// ============================================================================

const SHELL_CACHE = 'astrolabe-shell-v15-3';
const AUDIO_CACHE = 'voix-astrolabe-v2';

const PLANET_ASSETS = [
  'ceres', 'encelade', 'europe', 'io', 'jupiter', 'jwst', 'lune', 'mars',
  'mars_blue_sunset', 'mercure', 'neptune', 'pluto_blue_haze', 'pluton',
  'saturne', 'soleil', 'terre', 'titan', 'uranus', 'venus', 'voyager1'
].map((id) => `./assets/planets/${id}.png`).concat([
  './assets/planets/mars_valley_blue_sunset.jpg',
  './assets/planets/pluto_backlit_haze.jpg'
]);

const SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './styles/main.css',
  './styles/meditation.css',
  './js/app.js',
  './js/astrolabe.js',
  './js/atelier.js',
  './js/celestial.js',
  './js/chronograph.js',
  './js/engine.js',
  './js/importer.js',
  './js/ppOcr.js',
  './js/sheetOcr.js',
  './js/meditate.js',
  './js/meditationChoreo.js',
  './js/meditationShader.js',
  './js/meditationStage.js',
  './js/printSheet.js',
  './js/qr.js',
  './js/scheduleData.js',
  ...PLANET_ASSETS
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) => cache.addAll(SHELL_ASSETS).catch((err) => console.warn('SW precache warning:', err)))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== SHELL_CACHE && k !== AUDIO_CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

async function serveAudioWithRange(request) {
  const cache = await caches.open(AUDIO_CACHE);
  let response = await cache.match(request.url, { ignoreSearch: true });
  if (!response) {
    try {
      const fetched = await fetch(request.url);
      if (fetched && fetched.ok) {
        await cache.put(request.url, fetched.clone());
        response = fetched;
      } else {
        return fetched;
      }
    } catch {
      return new Response('', { status: 503 });
    }
  }

  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return response;

  const buf = await response.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) return new Response(buf, { status: 200, headers: response.headers });

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (Number.isNaN(start) || start >= total || start > end) {
    return new Response('', {
      status: 416,
      statusText: 'Range Not Satisfiable',
      headers: { 'Content-Range': `bytes */${total}` }
    });
  }

  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': /\.m4a$/i.test(request.url) ? 'audio/mp4' : (response.headers.get('Content-Type') || 'audio/mpeg'),
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': String(chunk.byteLength)
    }
  });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);

  // Cache Google Fonts stylesheets & woff2 files offline for Cormorant Garamond / Cinzel!
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        const net = fetch(request)
          .then((res) => {
            if (res && res.ok) cache.put(request, res.clone());
            return res;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
    return;
  }

  if (url.origin !== self.location.origin) return;

  if (url.pathname.includes('/voix/') || /\.(mp3|m4a|wav)$/i.test(url.pathname)) {
    event.respondWith(serveAudioWithRange(request));
    return;
  }

  if (url.pathname.includes('/assets/planets/')) {
    event.respondWith(
      caches.open(SHELL_CACHE).then(async (cache) => {
        const hit = await cache.match(request);
        if (hit) return hit;
        const fresh = await fetch(request);
        if (fresh && fresh.ok) cache.put(request, fresh.clone());
        return fresh;
      })
    );
    return;
  }

  event.respondWith(
    Promise.race([
      fetch(request, { cache: 'no-cache' }).then((res) => {
        if (res && res.ok) caches.open(SHELL_CACHE).then((c) => c.put(request, res.clone()));
        return res;
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 3000))
    ]).catch(async () => {
      const cached = await caches.match(request, { ignoreSearch: true });
      return cached || fetch(request);
    })
  );
});
