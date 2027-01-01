import type { CookieOptions } from "@supabase/ssr";

/**
 * ตัวเลือก cookie ของ Supabase SSR ให้ตรงกันทั้ง browser, server และ proxy
 *
 * session ยังต้องอ่านได้จาก browser เพราะ createBrowserClient ใช้ cookie เป็น
 * storage ของ token; จึงระบุ httpOnly=false ให้ชัดเจน และใช้ CSP/การ escape
 * ของหน้าเว็บลดผลกระทบจาก XSS แทนการอ้างว่า cookie เป็น httpOnly
 */
export const supabaseCookieOptions = {
    path: "/",
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    httpOnly: false,
    maxAge: 400 * 24 * 60 * 60,
};

// เก็บเฉพาะตัวเลือกของผู้ใช้ในเบราว์เซอร์รอบนี้ ไม่มี token และไม่ใช้ตัดสินสิทธิ์
export const SESSION_ONLY_COOKIE = "vzx_session_only";

// @supabase/ssr ใส่ maxAge กลับมาตอน setAll ทุกครั้ง รวมถึงตอนต่ออายุ token
// ตัดวันหมดอายุออกเฉพาะตอนเขียนคุกกี้ชั่วคราว ต้องคง maxAge=0 ไว้เพื่อลบคุกกี้เก่า
export function sessionCookieOptions(options: CookieOptions, sessionOnly: boolean): CookieOptions {
    if (!sessionOnly || options.maxAge === 0) return options;
    return { ...options, maxAge: undefined, expires: undefined };
}

/** ตั้งเมื่อเปิดหลังบ้าน (proxy.ts) อายุ 10 นาที → หน้าร้านของคนนี้อ่านแคตตาล็อกสด ไม่ผ่านแคช (lib/api/client.ts) */
export const FRESH_COOKIE = "vzx_fresh";
