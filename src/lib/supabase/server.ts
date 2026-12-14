import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isSupabaseConfigured, publicEnv } from "@/lib/env";

import { supabaseCookieOptions } from "./cookie-options";

/** Supabase client ฝั่งเซิร์ฟเวอร์ที่ใช้ session ของผู้ใช้ (RLS ทำงานตามตัวผู้ใช้) */
export async function createClient() {
    if (!isSupabaseConfigured) return null;
    const cookieStore = await cookies();
    return createServerClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL!, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
        cookieOptions: supabaseCookieOptions,
        cookies: {
            getAll() {
                return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
                try {
                    for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
                } catch {
                    // เรียกจาก Server Component ตั้ง cookie ไม่ได้ — proxy.ts รีเฟรช session ให้แล้ว
                }
            },
        },
    });
}
