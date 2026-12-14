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
