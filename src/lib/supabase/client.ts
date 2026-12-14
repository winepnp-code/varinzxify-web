"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { publicEnv } from "@/lib/env";

import { supabaseCookieOptions } from "./cookie-options";

/** Sign-in and session only: data goes through the API */
let client: SupabaseClient | undefined;

export function getBrowserClient() {
    if (!publicEnv.NEXT_PUBLIC_SUPABASE_URL || !publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
        throw new Error("ยังไม่ได้ตั้งค่า Supabase (ดู varinzxify-client/.env.example)");
    }
    client ??= createBrowserClient(publicEnv.NEXT_PUBLIC_SUPABASE_URL, publicEnv.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
        cookieOptions: supabaseCookieOptions,
    });
    return client;
}
