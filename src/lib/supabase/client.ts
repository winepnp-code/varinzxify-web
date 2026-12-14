"use client";

import { createBrowserClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

import { SESSION_ONLY_COOKIE, sessionCookieOptions, supabaseCookieOptions } from "./cookie-options";

/** Sign-in and session only: data goes through the API */
let client: SupabaseClient | undefined;

// ตั้งก่อนเริ่มล็อกอิน เพื่อให้ทั้ง Server Action ที่รับชื่อผู้ใช้และ OAuth callback เห็นตัวเลือกเดียวกัน
export function setRememberLogin(remember: boolean) {
    document.cookie = serializeCookieHeader(SESSION_ONLY_COOKIE, remember ? "" : "1", {
        ...supabaseCookieOptions,
        maxAge: remember ? 0 : undefined,
    });
}

export function getBrowserClient() {
    if (!publicEnv.NEXT_PUBLIC_SUPABASE_URL || !publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        throw new Error("ยังไม่ได้ตั้งค่า Supabase (ดู varinzxify-client/.env.example)");
    }
    client ??= createBrowserClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
        cookieOptions: supabaseCookieOptions,
        cookies: {
            getAll: () => parseCookieHeader(document.cookie),
            setAll(cookiesToSet) {
                // อ่านใหม่ทุกครั้ง เพราะ client เดิมอาจถูกใช้ต่อหลังเปลี่ยนบัญชีหรือยืนยัน 2FA
                const sessionOnly = parseCookieHeader(document.cookie).some((c) => c.name === SESSION_ONLY_COOKIE);
                for (const { name, value, options } of cookiesToSet) {
                    document.cookie = serializeCookieHeader(name, value, sessionCookieOptions(options, sessionOnly));
                }
            },
        },
    });
    return client;
}
