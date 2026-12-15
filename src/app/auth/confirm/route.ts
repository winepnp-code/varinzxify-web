import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";

import { CART_COOKIE } from "@/lib/api/client";
import { shopApi } from "@/lib/api/endpoints";
import { loginDestination } from "@/lib/auth-redirect";
import { clearCartToken } from "@/lib/cart-owner";
import { createClient } from "@/lib/supabase/server";

/** ชนิดลิงก์ที่ API ส่งในอีเมล (varinzxify-api/src/modules/users/auth-email.ts confirmUrl) */
const TYPES: EmailOtpType[] = ["signup", "magiclink", "recovery", "invite"];

/**
 * ลิงก์ในอีเมลบัญชี (ยืนยันสมัคร / ส่งซ้ำ / ตั้งรหัสใหม่) → /auth/confirm?token_hash=...&type=...&next=...
 * ตรวจ token กับ Supabase (verifyOtp) แล้วตั้ง session cookie → ย้ายตะกร้าผู้เยี่ยมชม → ไปหน้าถัดไป
 * ใช้ token_hash แทน code จึงเปิดลิงก์บนเครื่อง/เบราว์เซอร์อื่นได้ (ไม่ต้องเป็นเบราว์เซอร์ที่สมัคร)
 */
export async function GET(request: NextRequest) {
    const url = request.nextUrl;
    const tokenHash = url.searchParams.get("token_hash");
    const type = url.searchParams.get("type") as EmailOtpType | null;
    const next = loginDestination(url.searchParams.get("next"));

    function go(path: string) {
        const response = NextResponse.redirect(new URL(path, url.origin));
        response.headers.set("Cache-Control", "private, no-store");
        // ไม่ส่ง token ใน URL ไปเว็บอื่นผ่าน Referer
        response.headers.set("Referrer-Policy", "no-referrer");
        return response;
    }

    const supabase = await createClient();
    if (tokenHash && type && TYPES.includes(type) && supabase) {
        const { data, error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
        if (!error && data.session) {
            if (request.cookies.get(CART_COOKIE)) {
                await shopApi.mergeCart(data.session.access_token).catch(() => undefined);
                await clearCartToken();
            }
            if (type === "invite") return go("/auth/accept-invite?verified=1");
            return go(type === "recovery" ? "/reset-password?verified=1" : next);
        }
    }
    // ลิงก์หมดอายุ/ใช้ไปแล้ว → หน้าเข้าสู่ระบบพร้อมคำแนะนำ (ลิงก์ตั้งรหัสใหม่ → ขอใหม่ที่หน้าลืมรหัสผ่าน)
    return go(type === "recovery" ? "/forgot-password?error=link_expired" : "/login?error=link_expired");
}
