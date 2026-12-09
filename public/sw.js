/* Service Worker แบบเรียบง่าย:
 * - cache เฉพาะไฟล์ static (/_next/static, รูป, ฟอนต์) แบบ cache-first
 * - หน้าเว็บใช้ network-first และ fallback /offline เมื่อไม่มีเน็ต
 * - ไม่ cache ข้อมูลบัญชี, การชำระเงิน, API หรือหน้าที่ต้องล็อกอินเด็ดขาด */
const CACHE = "vzx-static-v1";
const PRIVATE = [/^\/account/, /^\/admin/, /^\/payment/, /^\/checkout/, /^\/cart/, /^\/orders/, /^\/api/, /^\/auth/];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add("/offline")).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || PRIVATE.some((r) => r.test(url.pathname))) return;

  if (url.pathname.startsWith("/_next/static") || /\.(?:png|jpg|jpeg|webp|avif|svg|woff2)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then((hit) => hit || fetch(req).then((res) => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      })),
    );
    return;
  }
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match("/offline")));
  }
});
