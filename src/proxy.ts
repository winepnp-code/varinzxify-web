import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { SESSION_ONLY_COOKIE, sessionCookieOptions, supabaseCookieOptions } from "@/lib/supabase/cookie-options";

const PROTECTED = ["/account", "/admin", "/rewards/redeem"];

/** Next 16: proxy (เดิมชื่อ middleware) — รีเฟรช session ของ Supabase และกันหน้าที่ต้องล็อกอิน */
export async function proxy(request: NextRequest) {
    const portal = process.env.RENTAL_PORTAL;
    if ((portal === "manage" || portal === "rent") && ["/", "/account"].includes(request.nextUrl.pathname)) {
        const to = request.nextUrl.clone();
        to.pathname = "/" + portal;
        return NextResponse.redirect(to);
    }
    // code.<โดเมน> (เช่น code.varinzxify.com) หน้าแรก = หน้ารับรหัสยืนยันจากอีเมล (app/(main)/code)
    // ต้องชี้ DNS ของ subdomain มาที่เว็บนี้ และเพิ่มโดเมนในโฮสต์ก่อน
    if (request.nextUrl.pathname === "/" && (request.headers.get("host") ?? "").toLowerCase().startsWith("code.")) {
        const to = request.nextUrl.clone();
        to.pathname = "/code";
        return NextResponse.rewrite(to);
    }
    let response = NextResponse.next({ request });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return response; // demo mode

    const path = request.nextUrl.pathname;
    const isProtected = PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));
    const hasSession = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
    // ผู้เยี่ยมชมที่ไม่ได้ล็อกอิน (ส่วนใหญ่ของทราฟฟิก): ไม่ต้องติดต่อ Supabase เลย → หน้าเร็วและรับคนได้มาก
    if (!hasSession) return isProtected ? toLogin(request, path) : response;

    const supabase = createServerClient(url, key, {
        cookieOptions: supabaseCookieOptions,
        cookies: {
            getAll() {
                return request.cookies.getAll();
            },
            setAll(cookiesToSet, headers) {
                const sessionOnly = request.cookies.has(SESSION_ONLY_COOKIE);
                for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
                response = NextResponse.next({ request });
                for (const { name, value, options } of cookiesToSet) {
                    response.cookies.set(name, value, sessionCookieOptions(options, sessionOnly));
                }
                // ห้ามแคชคำตอบที่มีการต่ออายุ session
                for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
            },
        },
    });

    // getClaims ตรวจลายเซ็น JWT ในเครื่อง (JWKS ถูกแคช) และรีเฟรช token ที่ใกล้หมดอายุ
    // การตรวจสิทธิ์จริงทำซ้ำใน Server Component/Action ด้วย getUser() + RBAC ทุกครั้ง
    const { data } = await supabase.auth.getClaims();
    if (!data?.claims && isProtected) return toLogin(request, path);
    return response;
}

function toLogin(request: NextRequest, path: string) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    const charge = request.nextUrl.searchParams.get("charge");
    const next =
        path === "/account/wallet/topup" && charge && /^[0-9a-f-]{36}$/i.test(charge)
            ? `${path}?charge=${charge}`
            : path;
    login.search = `?next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(login);
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|api/webhooks|api/v1|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)",
    ],
};
