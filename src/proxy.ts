import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { guestPath, needsLogin, sitePath } from "@/lib/guest-page";
import { FRESH_COOKIE, SESSION_ONLY_COOKIE, sessionCookieOptions, supabaseCookieOptions } from "@/lib/supabase/cookie-options";

const PROTECTED = ["/account", "/admin", "/pay", "/rewards/redeem"];
const isMemberPage = (path: string) => PROTECTED.some((p) => path === p || path.startsWith(`${p}/`));

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** /v1/* = API ร้านค้าสำหรับพาร์ทเนอร์ (ใช้คีย์ของตัวเอง ไม่ใช้คุกกี้) ส่งต่อไป varinzxify-api · webhook ไม่ผ่าน proxy นี้อยู่แล้ว (matcher) */
function isCsrfExempt(path: string) {
    return path.startsWith("/v1/") || path.startsWith("/api/webhooks/");
}

/**
 * Origin ต้องเป็นโดเมนเดียวกับเว็บ · ไม่มี Origin ให้ดู Referer · ไม่มีทั้งคู่ = ปฏิเสธ (403)
 * (Next ตรวจ Origin ของ Server Action ให้อยู่แล้ว แต่ปล่อยคำขอที่ไม่มี Origin ผ่าน จึงเข้มเพิ่มที่นี่)
 */
function sameOrigin(request: NextRequest): boolean {
    const source = request.headers.get("origin") ?? request.headers.get("referer");
    if (!source || source === "null") return false;
    const host = URL.parse(source)?.host;
    if (!host) return false;
    const allowed = new Set<string>([request.nextUrl.host]);
    for (const h of [request.headers.get("host"), request.headers.get("x-forwarded-host")]) if (h) allowed.add(h);
    const site = URL.parse(process.env.NEXT_PUBLIC_SITE_URL ?? "")?.host;
    if (site) allowed.add(site);
    return allowed.has(host);
}

/** Next 16: proxy (เดิมชื่อ middleware) — รีเฟรช session ของ Supabase และกันหน้าที่ต้องล็อกอิน */
export async function proxy(request: NextRequest) {
    // กัน CSRF: คำขอที่เปลี่ยนข้อมูล (Server Action ทุกตัว, route handler) ต้องมาจากโดเมนเราเท่านั้น
    if (!SAFE_METHODS.has(request.method) && !isCsrfExempt(request.nextUrl.pathname) && !sameOrigin(request)) {
        console.warn(
            JSON.stringify({
                level: "warn",
                msg: "security.csrf_rejected",
                time: new Date().toISOString(),
                method: request.method,
                path: request.nextUrl.pathname.slice(0, 160),
                ip: request.headers.get("x-real-ip") ?? undefined,
            }),
        );
        return new NextResponse("Forbidden", { status: 403 });
    }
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
    // ที่อยู่ภายในของหน้าชุดผู้เยี่ยมชม: คนนอกเปิดตรง ๆ ไม่ได้ → ส่งไปที่อยู่จริง
    const real = sitePath(request.nextUrl.pathname);
    if (real !== request.nextUrl.pathname) {
        const to = request.nextUrl.clone();
        to.pathname = real;
        return NextResponse.redirect(to);
    }
    // ยังไม่ล็อกอินและไม่มีตะกร้า → หน้าแรกที่เก็บไว้ใกล้ลูกค้า (lib/guest-page.ts)
    const guest = guestPath({
        method: request.method,
        path: real,
        query: request.nextUrl.searchParams.keys(),
        cookies: request.cookies.getAll().map(({ name }) => name),
        authorization: request.headers.has("authorization"),
    });
    if (guest) {
        const to = request.nextUrl.clone();
        to.pathname = guest;
        to.search = "";
        return NextResponse.rewrite(to);
    }
    let response = NextResponse.next({ request });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) return response; // demo mode

    const path = request.nextUrl.pathname;
    // หน้าร้านอื่นนอกจากหน้าแรก: ไม่ล็อกอินดูไม่ได้ · ปุ่ม (POST) ที่กดตอนเซสชันหมด ปล่อยให้ API ตอบว่าต้องล็อกอิน
    const isProtected = isMemberPage(path) || (SAFE_METHODS.has(request.method) && needsLogin(path));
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
    if (data?.claims && (path === "/admin" || path.startsWith("/admin/")))
        response.cookies.set(FRESH_COOKIE, "1", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: 600,
        });
    return response;
}

function toLogin(request: NextRequest, path: string) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    const charge = request.nextUrl.searchParams.get("charge");
    const next =
        path === "/account/wallet/topup" && charge && /^[0-9a-f-]{36}$/i.test(charge)
            ? `${path}?charge=${charge}`
            : !isMemberPage(path)
              ? path + request.nextUrl.search // เช่น /products?category=... กลับมาหน้าเดิมพร้อมตัวกรอง
              : path;
    login.search = `?next=${encodeURIComponent(next)}`;
    return NextResponse.redirect(login);
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|api/webhooks|api/v1|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif)$).*)",
    ],
};
