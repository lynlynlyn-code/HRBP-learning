/* ================================================================
 *  HRBP 每日学习 — Service Worker
 *  策略：Cache First（缓存优先），网络降级
 * ================================================================ */

const CACHE_NAME = 'hrbp-v1';

// 需要预缓存的资源（仅本地文件，无外部依赖）
const PRECACHE_URLS = [
    './',
    './HRBP每日学习.html',
    './manifest.json'
];

/* ---------- 安装：预缓存核心文件 ---------- */
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME).then(cache => {
            return cache.addAll(PRECACHE_URLS);
        }).then(() => self.skipWaiting())
    );
});

/* ---------- 激活：清理旧版缓存 ---------- */
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(
                keys
                    .filter(key => key !== CACHE_NAME)
                    .map(key => caches.delete(key))
            )
        ).then(() => self.clients.claim())
    );
});

/* ---------- 拦截请求：缓存优先，未命中则网络请求并缓存 ---------- */
self.addEventListener('fetch', event => {
    // 只处理 GET 请求，跳过非同源请求
    if (event.request.method !== 'GET') return;

    event.respondWith(
        caches.match(event.request).then(cached => {
            if (cached) return cached;

            return fetch(event.request).then(response => {
                // 只缓存有效响应
                if (!response || response.status !== 200 || response.type === 'opaque') {
                    return response;
                }
                const clone = response.clone();
                caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                return response;
            }).catch(() => {
                // 离线时，HTML 请求降级返回主页
                if (event.request.destination === 'document') {
                    return caches.match('./HRBP每日学习.html');
                }
            });
        })
    );
});
