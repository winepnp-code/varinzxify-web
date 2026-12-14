import type { Metadata } from "next";
import { cookies } from "next/headers";

import LoginForm from "@/components/features/auth/login-form";
import { enabledAuthProviders } from "@/lib/auth-providers";
import { getSettings } from "@/lib/data";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/cookie-options";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
    const { next, error } = await searchParams;
    // ป้องกัน open redirect: อนุญาตเฉพาะ path ภายในเว็บ
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
    const [settings, store] = await Promise.all([getSettings(), cookies()]);
    return (
        <LoginForm
            next={safeNext}
            defaultRemember={!store.has(SESSION_ONLY_COOKIE)}
            providers={enabledAuthProviders(settings.auth_providers)}
            oauthError={error === "oauth_failed"}
        />
    );
}
