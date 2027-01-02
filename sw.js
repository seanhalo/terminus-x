/* BUILD TEMPLATE — rendered per mode by build-data.mjs (do not deploy directly; root sw.js is generated).
   Layered caches:
   - Shell cache `CACHE` (versioned by CACHE_PREFIX + SHELL_VERSION): index.html + optional icons/manifest.
     App navigation serves cached shell immediately when present (stale-while-revalidate) so 8s weak network
     never blocks first render; fresh network shell is cached for the next navigation.
   - Data cache `DATA_CACHE` ('terminus-data-v1', shared across shell bumps and never deleted on shell upgrade):
     all-data.js (per-mode key, stale-while-revalidate with ETag/no-cache revalidation), content-addressed
     .bin graphs (exact URL including ?h=<sha256> cache-first, legacy hash entries pruned after storing new),
     and offline index JSON files (stale-while-revalidate). */
const APP_VERSION = '1.21'; // rendered from version.json by build-data.mjs
const SHELL_VERSION = 'v433'; // rendered from version.json by build-data.mjs
const CACHE_PREFIX = 'terminus-shell-';
const CACHE = CACHE_PREFIX + SHELL_VERSION;
const DATA_CACHE = 'terminus-data-v1';
const INDEX = './index.html';
const APP_MARK = 'name="app-version"';
const DATA_RUNTIME = [
  './data/runtime/all-data.js'
];
const RUNTIME_FILE = DATA_RUNTIME[0].split('/').pop();
const RUNTIME_URL = DATA_RUNTIME[0];
// Icons / manifest are optional for shell install. Runtime data is best-effort when an existing data cache exists.
const ASSETS = [
  './manifest.webmanifest',
  './logo-a-purple.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-180.png',
  './icons/maskable-512.png'
];
const DATA_INDEX_ASSETS = [
  './data/school-index.json',
  './data/residential-index.json',
  './data/company-index.json'
];

const OFFLINE_HTML = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>晨昏线</title><style>html,body{margin:0;min-height:100%;background:#f5f5f7;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}body{display:flex;align-items:center;justify-content:center;padding:28px;box-sizing:border-box}.box{max-width:360px;width:100%;background:#fff;border-radius:24px;padding:28px 24px;box-shadow:0 12px 40px rgba(0,0,0,.08)}h1{font-size:24px;margin:0 0 12px}p{font-size:15px;line-height:1.7;color:#515154;margin:0 0 10px}.tag{display:inline-block;font-size:12px;color:#8e8e93;margin-bottom:16px;letter-spacing:.08em}button{margin-top:14px;width:100%;border:0;border-radius:999px;padding:14px;background:#1d1d1f;color:#fff;font-size:15px;font-weight:600}</style><body><div class="box"><div class="tag">TERMINUS X · v433</div><h1>还没有缓存，暂时无法离线打开</h1><p>请先在有网络时打开一次本页，等页面完整加载后，之后在口岸、地铁或弱网环境就能直接打开。</p><p>如果当前网络跳到了登录页或门户页，请先完成网络认证再重试。</p><button onclick="location.reload()">重新加载</button></div></body></html>';

function fetchWithTimeout(input, init, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(function () { ctrl.abort(); }, ms);
  const options = Object.assign({}, init || {}, { signal: ctrl.signal });
  return fetch(input, options).finally(function () { clearTimeout(timer); });
}

function isAppHtml(res) {
  if (!res || !res.ok) return Promise.resolve(false);
  const ct = String(res.headers.get('content-type') || '').toLowerCase();
  if (ct && ct.indexOf('text/html') < 0) return Promise.resolve(false);
  return res.clone().text().then(function (text) {
    return text.indexOf(APP_MARK) >= 0;
  }).catch(function () { return false; });
}

function offlinePage() {
  return new Response(OFFLINE_HTML, {
    status: 200,
    headers: { 'Content-Type': 'text/html; charset=utf-8' }
  });
}

/* Per-mode cache key for all-data.js so cross-border / HK / MO never share runtime data inside DATA_CACHE. */
function runtimeCacheKey(url) {
  return url.origin + url.pathname + '?modeScope=' + encodeURIComponent(CACHE_PREFIX);
}

self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const shellCache = await caches.open(CACHE);
    const req = new Request(INDEX, { cache: 'reload' });
    const res = await fetchWithTimeout(req, null, 15000);
    if (!(await isAppHtml(res))) throw new Error('app shell fetch failed');
    await shellCache.put(INDEX, res);

    const dataCache = await caches.open(DATA_CACHE);
    const sampleRtKey = runtimeCacheKey(new URL(RUNTIME_URL, self.location.href));
    const hasCachedRuntime = !!(await dataCache.match(sampleRtKey));
    try {
      const r = await fetchWithTimeout(new Request(RUNTIME_URL, { cache: 'no-cache' }), null, 15000);
      if (!r || !r.ok) throw new Error('runtime data http failed');
      await dataCache.put(sampleRtKey, r.clone());
    } catch (e) {
      if (!hasCachedRuntime) throw e; // fresh install must not activate without offline runtime data
    }

    await Promise.all(ASSETS.map(async function (url) {
      try {
        const r = await fetchWithTimeout(new Request(url, { cache: 'reload' }), null, 10000);
        if (r && r.ok) await shellCache.put(url, r);
      } catch (_) {}
    }));
    await Promise.all(DATA_INDEX_ASSETS.map(async function (url) {
      try {
        const r = await fetchWithTimeout(new Request(url, { cache: 'no-cache' }), null, 10000);
        if (r && r.ok) await dataCache.put(url, r);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(CACHE);
    const hasIndex = await cache.match(INDEX);
    if (hasIndex) {
      const keys = await caches.keys();
      // Only clean this mode's old shell caches and superseded data caches; never touch DATA_CACHE on shell bump.
      await Promise.all(keys.filter(function (k) {
        return (k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE) ||
          (k.indexOf('terminus-data-') === 0 && k !== DATA_CACHE);
      }).map(function (k) { return caches.delete(k); }));
    }
    await self.clients.claim();
  })());
});

async function revalidateRuntimeData(reqUrl) {
  try {
    const url = new URL(reqUrl);
    const key = runtimeCacheKey(url);
    const res = await fetchWithTimeout(new Request(url.href, { cache: 'no-cache' }), null, 6000);
    if (res && res.ok) {
      const dc = await caches.open(DATA_CACHE);
      await dc.put(key, res);
    }
  } catch (_) {}
}

async function revalidateShellIndex(reqUrl) {
  try {
    const res = await fetchWithTimeout(new Request(reqUrl, { cache: 'no-store' }), null, 8000);
    if (!(await isAppHtml(res))) return;
    const shellCache = await caches.open(CACHE);
    await shellCache.put(INDEX, res);
  } catch (_) {}
}

async function pruneOtherBinHashes(dc, url, keepReqUrl) {
  try {
    const reqs = await dc.keys();
    await Promise.all(reqs.map(async function (r) {
      const u = new URL(r.url);
      if (u.origin === url.origin && u.pathname === url.pathname && r.url !== keepReqUrl) {
        await dc.delete(r);
      }
    }));
  } catch (_) {}
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.endsWith('/sw.js')) return;
  if (req.headers.has('range') || url.pathname.toLowerCase().endsWith('.pmtiles')) return;
  // Hash manifests and version.json must always reflect server truth (Caddy no-cache); never served from SW cache.
  if (url.pathname.endsWith('/manifest.json') || url.pathname.endsWith('/version.json')) return;

  const scopePath = new URL('./', self.location.href).pathname;
  const isAppNavigation = url.pathname === scopePath || url.pathname === scopePath + 'index.html';

  // App navigation: stale-while-revalidate when a shell copy exists (weak network <1s render from cache).
  if (req.mode === 'navigate') {
    if (!isAppNavigation) return;
    event.respondWith((async function () {
      const shellCache = await caches.open(CACHE);
      const cached = await shellCache.match(INDEX);
      if (cached) {
        event.waitUntil(revalidateShellIndex(req.url));
        return cached;
      }
      try {
        const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), null, 8000);
        if (await isAppHtml(res)) {
          try { await shellCache.put(INDEX, res.clone()); } catch (_) {}
          return res;
        }
        throw new Error('navigation response is not app shell');
      } catch (_) {
        return offlinePage();
      }
    })());
    return;
  }

  // all-data.js: stale-while-revalidate in DATA_CACHE (survives shell bumps; per-mode key; ETag via no-cache).
  if (url.pathname.endsWith('/' + RUNTIME_FILE)) {
    event.respondWith((async function () {
      const dc = await caches.open(DATA_CACHE);
      const key = runtimeCacheKey(url);
      const cached = await dc.match(key);
      if (cached) {
        event.waitUntil(revalidateRuntimeData(url.href));
        return cached;
      }
      try {
        const res = await fetchWithTimeout(new Request(url.href, { cache: 'no-cache' }), null, 6000);
        if (res && res.ok) {
          try { await dc.put(key, res.clone()); } catch (_) {}
          return res;
        }
        throw new Error('runtime data fetch failed');
      } catch (_) {
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // .bin road graphs: content-addressed by ?h=<sha256>. Exact URL match (no ignoreSearch).
  if (url.pathname.endsWith('.bin') && url.pathname.indexOf('/data/') !== -1) {
    event.respondWith((async function () {
      const dc = await caches.open(DATA_CACHE);
      const exact = await dc.match(req.url);
      if (exact) return exact;
      // Bare URL without ?h (manifest unavailable): reuse newest cached copy for same pathname if present.
      if (!url.search) {
        const all = await dc.keys();
        const matches = [];
        for (const r of all) {
          const u = new URL(r.url);
          if (u.origin === url.origin && u.pathname === url.pathname) matches.push(r.url);
        }
        if (matches.length) {
          const hit = await dc.match(matches[matches.length - 1]);
          if (hit) return hit;
        }
      }
      try {
        const res = await fetchWithTimeout(new Request(url.href, { cache: 'default' }), null, 15000);
        if (res && res.ok) {
          await dc.put(url.href, res.clone());
          await pruneOtherBinHashes(dc, url, url.href);
          return res;
        }
      } catch (_) {}
      // Network failed: fall back to any cached copy for this graph (offline tolerance).
      try {
        const all = await dc.keys();
        for (const r of all) {
          const u = new URL(r.url);
          if (u.origin === url.origin && u.pathname === url.pathname) {
            const fb = await dc.match(r.url);
            if (fb) return fb;
          }
        }
      } catch (_) {}
      return new Response('', { status: 504, statusText: 'Offline' });
    })());
    return;
  }

  // Offline index JSON files: independent data cache, stale-while-revalidate (exact URL, no ignoreSearch).
  if (url.pathname.endsWith('-index.json') && url.pathname.indexOf('/data/') !== -1) {
    event.respondWith((async function () {
      const dc = await caches.open(DATA_CACHE);
      const cached = await dc.match(req.url);
      event.waitUntil((async function () {
        try {
          const res = await fetchWithTimeout(new Request(url.href, { cache: 'no-cache' }), null, 8000);
          if (res && res.ok) await dc.put(url.href, res);
        } catch (_) {}
      })());
      if (cached) return cached;
      try {
        const res = await fetchWithTimeout(new Request(url.href, { cache: 'no-cache' }), null, 8000);
        if (res && res.ok) {
          try { await dc.put(url.href, res.clone()); } catch (_) {}
          return res;
        }
      } catch (_) {}
      return new Response('', { status: 504, statusText: 'Offline' });
    })());
    return;
  }

  // Same-origin shell assets: cache-first within current shell CACHE, exact match (no ignoreSearch on versioned URLs).
  event.respondWith((async function () {
    const shellCache = await caches.open(CACHE);
    const cached = await shellCache.match(req);
    if (cached) {
      event.waitUntil((async function () {
        try {
          const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-cache' }), null, 8000);
          if (res && res.ok) await shellCache.put(req, res);
        } catch (_) {}
      })());
      return cached;
    }
    try {
      const res = await fetchWithTimeout(req, null, 8000);
      if (res && res.ok) {
        try { await shellCache.put(req, res.clone()); } catch (_) {}
      }
      return res;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
