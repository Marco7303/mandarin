const CACHE = 'mori-shell-v26';
const PRONUNCIATION_CACHE = 'mori-pronunciation-v1';
const PRONUNCIATION_LIMIT = 48;
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const response = await fetch('/');
    if (!response.ok) throw new Error('Shell unavailable');
    await cache.put('/', response.clone());
    const html = await response.text();
    const assets = new Set(['/icon-192.png?v=mori-1','/icon-512.png?v=mori-1','/icon-maskable-512.png','/apple-touch-icon.png','/icon.svg?v=mori-1','/favicon.ico?v=mori-1','/manifest.webmanifest']);
    for (const match of html.matchAll(/(?:src|href)="([^" ]+)"/g)) {
      const url = new URL(match[1].replaceAll('&amp;','&'), self.location.origin);
      if (url.origin === self.location.origin && url.pathname.startsWith('/_next/static/')) assets.add(url.href);
    }
    await Promise.all([...assets].map(async asset => { try { await cache.add(asset); } catch (error) { console.error('Mori shell asset unavailable', asset, String(error)); throw error; } }));
    // The full licensed font is large. A font cache failure must not block the shell.
    try { const font = await fetch('/fonts/edukai.ttf', {cache:'reload'}); if (font.status === 200) await cache.put('/fonts/edukai.ttf',font); } catch {}
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    await Promise.all((await caches.keys()).filter(k => k !== CACHE && k !== 'mori-character-data-v1' && k !== PRONUNCIATION_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;
  if (/^\/pronunciation\/(cns-20250113|words-v1)\/[a-z0-9]+\.mp3$/.test(url.pathname)) {
    event.respondWith(pronunciationResponse(event.request, url.pathname));
    return;
  }
  const asset = url.pathname.startsWith('/_next/static/') || url.pathname.startsWith('/fonts/');
  event.respondWith((async () => {
    if (asset) { const saved = await caches.match(event.request); if (saved) return saved; }
    try {
      const response = await fetch(event.request);
      if (response.ok && (asset || event.request.mode === 'navigate')) {
        const cache = await caches.open(CACHE);
        try { await cache.put(event.request, response.clone()); } catch {}
      }
      return response;
    } catch {
      return await caches.match(event.request) || (event.request.mode === 'navigate' ? await caches.match('/') : null) || Response.error();
    }
  })());
});

// Audio elements (especially Safari) may ask for a byte range. Cache the small
// complete public file once so subsequent requests can read any range offline.
async function pronunciationResponse(request, path) {
  const cache = await caches.open(PRONUNCIATION_CACHE).catch(() => null);
  let response = await cache?.match(path).catch(() => null);
  if (!response) {
    try { response = await fetch(path); } catch { return Response.error(); }
    if (cache && response.status === 200 && response.headers.get('Content-Type')?.startsWith('audio/')) {
      try {
        await cache.put(path, response.clone());
        const keys = await cache.keys();
        await Promise.all(keys.slice(0, Math.max(0, keys.length - PRONUNCIATION_LIMIT)).map(key => cache.delete(key)));
      } catch { /* Playback can continue without the cache. */ }
    }
  }
  const range = request.headers.get('Range');
  if (!range || response.status !== 200) return response;
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const full = await response.arrayBuffer();
  const size = full.byteLength;
  const start = match?.[1] ? Number(match[1]) : Math.max(0, size - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!match || start > end || start >= size) {
    return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  }
  return new Response(full.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': response.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
