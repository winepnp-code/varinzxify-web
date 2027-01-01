/**
 * หน้าร้านชุด "ผู้เยี่ยมชม" ที่เก็บไว้ใกล้ลูกค้า (CDN) → ไม่ต้องรอเซิร์ฟเวอร์อเมริกาทุกครั้ง
 *   proxy.ts ส่งคนที่ไม่มีคุกกี้ล็อกอิน/ตะกร้าไปหน้าใน app/(main)/guest/[v]/... (ที่อยู่บนเบราว์เซอร์เหมือนเดิม)
 *   หน้าเหล่านั้นเป็น force-static: Next ให้ค่าคุกกี้และ header ว่างเสมอ จึงไม่มีข้อมูลของลูกค้าคนไหนอยู่ในนั้นได้
 * เพิ่มหน้าใหม่: สร้างไฟล์ใน guest/[v]/ แล้วเพิ่มที่ PAGES
 */
const PREFIX = "/guest/1";
const PAGES = [/^\/$/, /^\/games$/, /^\/products\/[^/]+$/];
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
    if (request.authorization || !PAGES.some((page) => page.test(request.path))) return null;
    for (const name of request.query) if (!TRACKING.test(name)) return null;
    // มีคุกกี้ของ Supabase หรือของร้าน (vzx_ เช่น ตะกร้า) แม้ตัวเดียว = ไม่ใช้หน้าที่เก็บไว้
    for (const name of request.cookies) if (/^(__Secure-|__Host-)?(sb-|vzx)/i.test(name)) return null;
    return PREFIX + (request.path === "/" ? "" : request.path);
}

/** ที่อยู่ภายใน → ที่อยู่จริงที่ลูกค้าเห็น (ที่อยู่อื่นคืนค่าเดิม) */
export function sitePath(path: string): string {
    return path.replace(/^\/guest\/[^/]+(?=\/|$)/, "") || "/";
}
