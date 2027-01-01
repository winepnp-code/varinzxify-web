import { type NextRequest, NextResponse } from "next/server";

import { CART_COOKIE } from "@/lib/api/client";
import { accountApi, shopApi } from "@/lib/api/endpoints";
import { loginDestination, OAUTH_CALLBACK, OAUTH_RETURN_COOKIE } from "@/lib/auth-redirect";
import { clearCartToken } from "@/lib/cart-owner";
import { createClient } from "@/lib/supabase/server";

/** รับ code จาก OAuth / ลิงก์ยืนยันอีเมล / ลิงก์รีเซ็ตรหัสผ่าน → สร้าง session → ย้ายตะกร้าผู้เยี่ยมชมเข้าบัญชี */
export async function GET(request: NextRequest) {
    const url = request.nextUrl;
    const code = url.searchParams.get("code");
    // ลิงก์อีเมลยังใช้ next ใน URL ส่วน OAuth ใช้ปลายทางและรหัส flow ที่บันทึกก่อนออกจากเว็บ
    const saved = new URLSearchParams(request.cookies.get(OAUTH_RETURN_COOKIE)?.value);
    const fromSocial = !url.searchParams.has("next") && saved.has("next");
    const params = fromSocial ? saved : url.searchParams;
    const next = loginDestination(params.get("next"));
    const signup = params.get("fallback") === "register";

    function finish(path: string) {
        const response = NextResponse.redirect(new URL(path, url.origin));
        response.headers.set("Cache-Control", "private, no-store");
        response.headers.set("Referrer-Policy", "no-referrer");
        if (fromSocial) response.cookies.set(OAUTH_RETURN_COOKIE, "", { path: OAUTH_CALLBACK, expires: new Date(0) });
        return response;
    }

    const supabase = await createClient();
    if (code && supabase && !url.searchParams.has("error")) {
        const flowId = fromSocial ? saved.get("flowId") : url.searchParams.get("sb_flow_id");
        const { data, error } = await supabase.auth.exchangeCodeForSession(code, flowId ? { flowId } : undefined);
        if (!error && data.session) {
            // สมัครผ่านลิงก์ชวนเพื่อนด้วย Google / Discord: API ผูกให้เฉพาะบัญชีที่เพิ่งสร้าง · ผูกไม่ได้ไม่ขวางการเข้าสู่ระบบ
            const ref = fromSocial ? saved.get("ref") : null;
            if (ref) await accountApi.claimReferral(ref, data.session.access_token).catch(() => undefined);
            // สมาชิกที่เปิด TOTP ต้องยืนยันเหมือนการเข้าด้วยรหัสผ่าน ก่อนรวมตะกร้า
            if (data.user.factors?.some((f) => f.factor_type === "totp" && f.status === "verified")) {
                const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
                if (level?.currentLevel !== "aal2") return finish(`/login?mfa=1&next=${encodeURIComponent(next)}`);
            }
            if (request.cookies.get(CART_COOKIE)) {
                await shopApi.mergeCart(data.session.access_token).catch(() => undefined);
                await clearCartToken();
            }
            return finish(next);
        }
    }
    const retry = new URLSearchParams({ error: "oauth_failed" });
    if (fromSocial && !signup && next !== "/account") retry.set("next", next);
    // ระบุ fragment ว่างเพื่อไม่ให้เบราว์เซอร์พา #error_description จากผู้ให้บริการไปหน้าถัดไป
    return finish(`${signup ? "/register" : "/login"}?${retry}#`);
}
