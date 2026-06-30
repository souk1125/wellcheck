/* WellCheck Service Worker — app shell cache + offline */
const CACHE = 'wellcheck-v1';
const SHELL = ['./', './index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // ข้อมูลสินค้า — เอาสดเสมอ ไม่แคช (ออฟไลน์ค่อย fallback ที่เคยโหลด)
  if (url.hostname.includes('openfoodfacts.org')) {
    e.respondWith(fetch(req).catch(() => caches.match(req)));
    return;
  }

  // หน้าเว็บ (navigation) — network ก่อน, ออฟไลน์ค่อย fallback หน้า index
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }

  // asset อื่นๆ (สคริปต์ CDN, ฟอนต์, รูป) — cache-first แล้วเก็บลง runtime cache
  e.respondWith(
    caches.match(req).then(hit => hit || fetch(req).then(res => {
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => hit))
  );
});
