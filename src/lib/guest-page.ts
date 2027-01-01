/**
 * คนที่ยังไม่ล็อกอิน (เจ้าของสั่ง): ดูได้แค่หน้าแรก หน้าอื่นของร้านต้องล็อกอินก่อน · ใช้ใน proxy.ts
 *
 * หน้าแรกชุด "ผู้เยี่ยมชม" เก็บไว้ใกล้ลูกค้า (CDN) → ไม่ต้องรอเซิร์ฟเวอร์อเมริกาทุกครั้ง
 *   proxy.ts ส่งคนที่ไม่มีคุกกี้ล็อกอิน/ตะกร้าไป app/(main)/guest/[v]/page.tsx (ที่อยู่บนเบราว์เซอร์เหมือนเดิม)
 *   หน้านั้นเป็น force-static: Next ให้ค่าคุกกี้และ header ว่างเสมอ จึงไม่มีข้อมูลของลูกค้าคนไหนอยู่ในนั้นได้
 */
const PREFIX = "/guest/1";

/**
 * ที่อยู่ที่เปิดได้โดยไม่ล็อกอิน · หน้าใหม่ที่ไม่อยู่ในนี้ = ต้องล็อกอินเสมอ
 *   สมัคร/เข้าสู่ระบบ · ข้อกำหนดและช่องทางติดต่อ (ต้องอ่านได้ก่อนสมัคร) · ลิงก์ตรวจใบเสร็จ/ใบอนุญาต
 *   ออเดอร์เก่าของคนที่เคยซื้อแบบไม่สมัคร · หน้าของระบบ (API, ร้านเช่า ตรวจสิทธิ์เอง) · ไฟล์ใน public/
 */
const OPEN = [
    "/login", "/register", "/forgot-password", "/reset-password", "/auth",
    "/terms", "/privacy", "/contact",
    "/verify", "/fonts/verify", "/orders", "/payment",
    "/banned", "/offline", "/api", "/v1", "/rent", "/manage",
    "/music", "/assistant", "/.well-known", "/_vercel",
];

/** หน้านี้ต้องล็อกอินก่อนไหม (ไฟล์ชั้นบนสุดอย่าง /sitemap.xml /sw.js เปิดได้เสมอ) */
export function needsLogin(path: string): boolean {
    if (path === "/" || /^\/[^/]+\.[a-z0-9]+$/i.test(path)) return false;
    return !OPEN.some((open) => path === open || path.startsWith(`${open}/`));
}

// พารามิเตอร์จากโฆษณา ไม่มีผลกับเนื้อหา · พารามิเตอร์อื่น (ค้นหา ตัวกรอง) = เรนเดอร์สดตามเดิม
const TRACKING = /^(utm_\w+|fbclid|gclid|ttclid)$/;

/** ที่อยู่ภายในของหน้าชุดผู้เยี่ยมชม · null = ต้องเรนเดอร์สด */
export function guestPath(request: {
    method: string;
    path: string;
    query: Iterable<string>;
    cookies: Iterable<string>;
    authorization: boolean;
}): string | null {
    if (request.method !== "GET" && request.method !== "HEAD") return null;
    if (request.authorization || request.path !== "/") return null;
    for (const name of request.query) if (!TRACKING.test(name)) return null;
    // มีคุกกี้ของ Supabase หรือของร้าน (vzx_ เช่น ตะกร้า) แม้ตัวเดียว = ไม่ใช้หน้าที่เก็บไว้
    for (const name of request.cookies) if (/^(__Secure-|__Host-)?(sb-|vzx)/i.test(name)) return null;
    return PREFIX;
}

/** ที่อยู่ภายใน → ที่อยู่จริงที่ลูกค้าเห็น (ที่อยู่อื่นคืนค่าเดิม) */
export function sitePath(path: string): string {
    return path.replace(/^\/guest\/[^/]+(?=\/|$)/, "") || "/";
}
