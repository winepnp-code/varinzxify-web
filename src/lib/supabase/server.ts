import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

import { SESSION_ONLY_COOKIE, sessionCookieOptions, supabaseCookieOptions } from "./cookie-options";

// เว็บต้องการแค่ session ของ Supabase ตัดโทเค็นที่ใช้เรียก API ของผู้ให้บริการก่อน SDK เขียนคุกกี้
const authFetch: typeof fetch = async (input, init) => {
    const response = await fetch(input, init);
    const url = new URL(input instanceof Request ? input.url : input);
    if (!response.ok || url.searchParams.get("grant_type") !== "pkce") return response;
    const body = await response.json();
    delete body.provider_token;
    delete body.provider_refresh_token;
    return Response.json(body, { status: response.status });
};

/** Supabase client ฝั่งเซิร์ฟเวอร์ที่ใช้ session ของผู้ใช้ (RLS ทำงานตามตัวผู้ใช้) */
export async function createClient() {
    if (!isSupabaseConfigured) return null;
    const cookieStore = await cookies();
    return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL!, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        global: { fetch: authFetch },
        cookieOptions: supabaseCookieOptions,
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    const sessionOnly = cookieStore.has(SESSION_ONLY_COOKIE);
                    for (const { name, value, options } of cookiesToSet) {
                        cookieStore.set(name, value, sessionCookieOptions(options, sessionOnly));
                    }
                } catch {
                    // เรียกจาก Server Component ตั้ง cookie ไม่ได้ — proxy.ts รีเฟรช session ให้แล้ว
                }
            },
        },
    });
}
