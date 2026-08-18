// 财务管理 PWA Service Worker
// 策略：静态资源网络优先（更新即时生效），失败回退缓存（离线可用）；数据接口实时不缓存
const CACHE = 'finance-app-v1';
const ASSETS = [
  './index.html',
  './主账本-退款配对集成.html',
  './储蓄卡专区-修复版.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  // 数据接口：不缓存，直接网络（保证同步实时）
  if (url.pathname.startsWith('/data') || url.pathname.startsWith('/save')) {
    return;
  }
  // 同源静态资源：网络优先，失败回退缓存
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(e.request)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone)).catch(() => {});
          return res;
        })
        .catch(() =>
          caches.match(e.request).then((m) => m || caches.match('./index.html'))
        )
    );
  }
});
