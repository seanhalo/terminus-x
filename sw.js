/* BUILD TEMPLATE — rendered per mode by build-data.mjs (do not deploy directly; root sw.js is generated).
   Mode tokens (cache prefix / runtime bundle / shell version) are rendered by build-data.mjs.
   Shell content refresh: 1.19-v354: add 1.19 changelog and new-feature usage guide; guide zh text punctuation-free; onboarding first screen unified to 360px with shorter EN title; early onboarding boot + in-place role switching; date strip shows official holiday/weather names with weekend wording; remove departure-checklist hint line and offline-map location status prompts; version v354; v357 adds region-first onboarding and settings commute-region page; v358 makes commute-region list minimal with one-tap direct switching and no chevrons/selection borders; v359 removes post-switch home flash, uses MTR black check, opens commute settings on region page exit, and sizes region step like later cards; v363 fixes HK map district labels/overlap and HK personalization preview, adds NLB/airport bus supplement with line-state transfer-aware HK routing, and cuts startup proxy/frankfurter/KMB requests; v364 removes map district-name labels (location area always shows district name), restores fixed-size home/school markers and route strokes on zoom, and replaces the HK bay badge slot with the ten-trip 十程 badge; v365 unifies marker scale to cross-border viewBox width 620 and scales dot stroke-width with r so inner fill and outer ring sizes match cross-border in all views; v366 unifies viewBox and scale-dependent layer refresh (route/footprint stroke widths stay stable across draw, clear and tab switches), unifies GPS button label into one localized writer, and completes EN translations for map legend, route card and back buttons; v367 defaults engine on unless manually disabled, reconciles GPS and port ETA on region switch, fixes port ETA row visibility outside commute, shortens first-run region title to Choose region, adapts settings region value to single line, and aligns badge grid spacing; v369 replaces upcoming Singapore with upcoming Macau in the commute region catalog; v369 restores full Chinese onboarding titles (选择通勤地区 / 选择你的身份); v370 decouples region capabilities (pathPlanning flag, singleCityId, fare provider registry, defaultCity weather, map projection hook, preview key by mode id) with zero cross-border/HK behaviour change; v371 enables Macau local mode with standalone storage, unified-style Macau OSM map with 12 district boundaries and visible OSM attribution, Open-Meteo Macau weather and gov.mo public holidays, Macau onboarding copy, and Macau tool/guide capability gating; v372 adds offline Macau DSAT bus stop/lane data and MLM LRT 3-line service/fare data in a unified Bus/LRT view with zero runtime external requests; v373 splits Macau into four separate native-styled pages: Bus timetable, LRT timetable (Star Ferry style static frequency), LRT route map (diagram + service hours + stations), and Fare calculator (LRT station fares + bus flat fares), with mtrTool slot relabeled LRT timetable and fareCalc enabled; v374 adds in-app DSAT live bus arrivals per stop (official stop-count/arrival status from routestation/bus, direct-first with CORS proxy race, auto-refresh and manual retry, no ETA external links); v375 promotes Macau LRT route map to a standalone home tool (轻轨线路图) with goBack navigation and strips status banner, typhoon note, dot separator, station count, walk-distance hints and bottom fare/external-link buttons from it; v376 switches port queue data to single no-store fetch of terminus-x-data port.json (removes 9-proxy race pool, keeps last good data on failure, adds >5min staleness note) and drops port pool from holiday fetch; v377 removes LRT frequency footnote and trip-length subtitle and rebuilds Macau bus timetable on the exact HK timetable layout (route pill picker, station card picker, direction seg, selected-stop live arrival card with refresh button); v378 simplifies Macau fare calculator to selected fare only (drops all-fare breakdown and notes, replaces generic LRT tag with origin/destination line badges like HK, removes bus fare footnote and cash same-price parenthetical); v379 removes port staleness age note and refreshes port.json immediately on entering commute tab then every 30s while on it (5min cadence elsewhere, inflight dedup). v386 fix: reload region checkInData before migrateTrips on in-place switch so previous-region checkins never leak into HK/MO trips; Macau LRT single tickets always charge full fare (student discount card-only) with explanatory note; remove first-settings-save auto popup of checklist editor so home check-in is immediately tappable. */
const APP_VERSION = '1.20'; // big app version; must match index.html app-version
const SHELL_VERSION = 'v399'; // unified small version: HTML meta / inline JS / SW cache
const CACHE_PREFIX = 'terminus-shell-';
const CACHE = CACHE_PREFIX + SHELL_VERSION;
const INDEX = './index.html';
const APP_MARK = 'name="app-version"';
const DATA_RUNTIME = [
  './data/runtime/all-data.js'
];
// Icons / manifest are optional: a partial deployment still works. Runtime data is mandatory (see install).
const ASSETS = [
  './manifest.webmanifest',
  './logo-a-purple.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon-180.png',
  './icons/maskable-512.png'
];

const OFFLINE_HTML = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>晨昏线</title><style>html,body{margin:0;min-height:100%;background:#f5f5f7;color:#1d1d1f;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}body{display:flex;align-items:center;justify-content:center;padding:28px;box-sizing:border-box}.box{max-width:360px;width:100%;background:#fff;border-radius:24px;padding:28px 24px;box-shadow:0 12px 40px rgba(0,0,0,.08)}h1{font-size:24px;margin:0 0 12px}p{font-size:15px;line-height:1.7;color:#515154;margin:0 0 10px}.tag{display:inline-block;font-size:12px;color:#8e8e93;margin-bottom:16px;letter-spacing:.08em}button{margin-top:14px;width:100%;border:0;border-radius:999px;padding:14px;background:#1d1d1f;color:#fff;font-size:15px;font-weight:600}</style><body><div class="box"><div class="tag">TERMINUS X · v399</div><h1>还没有缓存，暂时无法离线打开</h1><p>请先在有网络时打开一次本页，等页面完整加载后，之后在口岸、地铁或弱网环境就能直接打开。</p><p>如果当前网络跳到了登录页或门户页，请先完成网络认证再重试。</p><button onclick="location.reload()">重新加载</button></div></body></html>';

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

// The app shell AND runtime data are mandatory for a usable offline install. If either
// cannot be fetched, let install fail so an existing good cache / service worker stays
// in place instead of being replaced by an incomplete cache. Icons / manifest remain
// optional so a partial deployment still works.
self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(CACHE);
    const req = new Request(INDEX, { cache: 'reload' });
    const res = await fetchWithTimeout(req, null, 15000);
    if (!(await isAppHtml(res))) throw new Error('app shell fetch failed');
    await cache.put(INDEX, res);
    for (const url of DATA_RUNTIME) {
      const r = await fetchWithTimeout(new Request(url, { cache: 'reload' }), null, 15000);
      if (!(r && r.ok)) throw new Error('runtime data fetch failed: ' + url);
      await cache.put(url, r);
    }
    await Promise.all(ASSETS.map(async function (url) {
      try {
        const r = await fetchWithTimeout(new Request(url, { cache: 'reload' }), null, 10000);
        if (r && r.ok) await cache.put(url, r);
      } catch (_) {}
    }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    const cache = await caches.open(CACHE);
    const hasIndex = await cache.match(INDEX, { ignoreSearch: true });
    if (hasIndex) {
      const keys = await caches.keys();
      // Only clean this mode's versioned shell caches; never touch other modes/apps on the same origin.
      await Promise.all(keys.filter(function (k) {
        return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE;
      }).map(function (k) { return caches.delete(k); }));
    }
    await self.clients.claim();
    // Navigate open same-origin windows onto the new shell immediately, including pages
    // running an older HTML version that predates the controllerchange reload listener.
    try {
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      await Promise.all(clients.map(function (c) {
        try {
          if (!c || !c.url || c.url.indexOf(self.location.origin) !== 0) return Promise.resolve();
          // Fire-and-forget: awaiting navigate() inside waitUntil deadlocks because the
          // navigation itself waits for this service worker to finish activating.
          Promise.resolve(c.navigate(c.url)).catch(function () {});
          return Promise.resolve();
        } catch (_) { return Promise.resolve(); }
      }));
    } catch (_) {}
  })());
});

async function revalidateNavigation(req) {
  try {
    const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), null, 12000);
    if (await isAppHtml(res)) {
      const cache = await caches.open(CACHE);
      await cache.put(INDEX, res);
    }
  } catch (_) {}
}

async function revalidateAsset(req) {
  try {
    const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), null, 8000);
    if (res && res.ok) {
      const cache = await caches.open(CACHE);
      await cache.put(req, res.clone());
    }
  } catch (_) {}
}

self.addEventListener('fetch', function (event) {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Let the browser handle service-worker script updates itself.
  if (url.pathname.endsWith('/sw.js')) return;

  const scopePath = new URL('./', self.location.href).pathname;
  const isAppNavigation = url.pathname === scopePath || url.pathname === scopePath + 'index.html';

  // Navigation: only the app shell is served cache-first. Other same-origin navigations
  // (e.g. a direct manifest / standalone page request) are left to the browser.
  if (req.mode === 'navigate') {
    if (!isAppNavigation) return;
    const cachePromise = caches.open(CACHE);
    const hitPromise = cachePromise.then(function (cache) {
      return cache.match(INDEX, { ignoreSearch: true });
    });
    event.waitUntil(hitPromise.then(function (hit) {
      return hit ? revalidateNavigation(req) : null;
    }).catch(function () {}));
    event.respondWith((async function () {
      const cache = await cachePromise;
      const hit = await hitPromise;
      if (hit) return hit;
      try {
        const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), null, 9000);
        if (await isAppHtml(res)) {
          await cache.put(INDEX, res.clone());
          return res;
        }
        return offlinePage();
      } catch (_) {
        return offlinePage();
      }
    })());
    return;
  }

  // Runtime data modules: network-first with cache fallback. Data (fares, routes,
  // timetables, ferry schedules) can be upgraded by replacing data/runtime/*.js
  // without rebuilding index.html or bumping the shell. Offline falls back to cache.
  if (url.pathname.indexOf('/data/runtime/') !== -1) {
    event.respondWith((async function () {
      const cache = await caches.open(CACHE);
      try {
        const res = await fetchWithTimeout(new Request(req.url, { cache: 'no-store' }), null, 6000);
        if (res && res.ok) {
          try { await cache.put(req, res.clone()); } catch (_) {}
          return res;
        }
        throw new Error('runtime data fetch failed');
      } catch (_) {
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        return new Response('', { status: 504, statusText: 'Offline' });
      }
    })());
    return;
  }

  // Same-origin assets: cache-first, background refresh, only within the current shell
  // cache namespace. ignoreSearch lets `?v=4` asset URLs match the precached copies.
  const hitPromise = caches.open(CACHE).then(function (cache) {
    return cache.match(req, { ignoreSearch: true });
  });
  event.waitUntil(hitPromise.then(function (cached) {
    return cached ? revalidateAsset(req) : null;
  }).catch(function () {}));
  event.respondWith((async function () {
    const cached = await hitPromise;
    if (cached) return cached;
    try {
      const res = await fetchWithTimeout(req, null, 8000);
      if (res && res.ok) {
        const cache = await caches.open(CACHE);
        await cache.put(req, res.clone());
      }
      return res;
    } catch (_) {
      return new Response('', { status: 504, statusText: 'Offline' });
    }
  })());
});
