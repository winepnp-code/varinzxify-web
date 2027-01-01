/* Service Worker แบบเรียบง่าย:
 * - cache ไฟล์ build ของ Next ที่เป็น immutable รวมถึงรูปและฟอนต์สาธารณะ
 * - หน้าเว็บใช้ network-first และ fallback /offline เมื่อไม่มีเน็ต
 * - ไม่ cache ข้อมูลบัญชี, การชำระเงิน, API หรือหน้าที่ต้องล็อกอินเด็ดขาด */
const CACHE_PREFIX = "vzx-static-";
const CACHE = `${CACHE_PREFIX}v2`;
const PRIVATE = [/^\/account/, /^\/admin/, /^\/payment/, /^\/checkout/, /^\/cart/, /^\/orders/, /^\/api/, /^\/auth/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/offline")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE).map((key) => caches.delete(key))))
      // ขอหน้าเว็บพร้อมกับตอนปลุก service worker ไม่ต้องรอตื่นก่อน (มือถือที่เคยเข้าเว็บเปิดหน้าไวขึ้น)
      .then(() => self.registration.navigationPreload?.enable())
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isPrivate = PRIVATE.some((r) => r.test(url.pathname));
  if (req.mode === "navigate") {
    // ใช้คำตอบที่ขอไว้แล้ว (navigation preload) ไม่อย่างนั้นหน้าจะถูกขอซ้ำ 2 ครั้ง · หน้าส่วนตัวไม่มีการเก็บหรือหน้า offline แทน
    const page = Promise.resolve(e.preloadResponse).then((res) => res || fetch(req));
    e.respondWith(isPrivate ? page : page.catch(() => caches.match("/offline")));
    return;
  }
  if (isPrivate) return;

  const nextAsset = url.pathname.startsWith("/_next/static/");
  if (nextAsset || /\.(?:png|jpg|jpeg|webp|avif|svg|woff2)$/.test(url.pathname)) {
    e.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const reload = req.cache === "reload" || req.cache === "no-cache";
        const hit = reload ? undefined : await cache.match(req);
        if (hit) return hit;

        const res = await fetch(req);
        // ไฟล์ dev ใช้ URL เดิมได้แม้คอมไพล์ใหม่ จึงเก็บเฉพาะไฟล์ build ที่ระบุ immutable
        const immutable = /(?:^|,)\s*immutable\s*(?:,|$)/i.test(res.headers.get("Cache-Control") ?? "");
        if (res.ok && (!nextAsset || immutable)) await cache.put(req, res.clone()).catch(() => undefined);
        return res;
      }),
    );
  }
});
