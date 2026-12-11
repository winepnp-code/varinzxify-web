import { type NextRequest, NextResponse } from "next/server";

import { CART_COOKIE } from "@/lib/api/client";
import { shopApi } from "@/lib/api/endpoints";
import { clearCartToken } from "@/lib/cart-owner";
import { createClient } from "@/lib/supabase/server";

/** รับ code จาก OAuth / ลิงก์ยืนยันอีเมล / ลิงก์รีเซ็ตรหัสผ่าน → สร้าง session → ย้ายตะกร้าผู้เยี่ยมชมเข้าบัญชี */
export async function GET(request: NextRequest) {
    const url = request.nextUrl;
    const code = url.searchParams.get("code");
    const nextParam = url.searchParams.get("next") ?? "/account";
    const fallbackPath = url.searchParams.get("fallback") === "register" ? "/register" : "/login";
    const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/account";

    const supabase = await createClient();
    if (code && supabase) {
        const { data, error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error && data.session) {
            if (request.cookies.get(CART_COOKIE)) {
                await shopApi.mergeCart(data.session.access_token).catch(() => undefined);
                await clearCartToken();
            }
            return NextResponse.redirect(new URL(next, url.origin));
        }
    }
    const fallback = new URL(fallbackPath, url.origin);
    fallback.searchParams.set("error", "oauth_failed");
    return NextResponse.redirect(fallback);
}
