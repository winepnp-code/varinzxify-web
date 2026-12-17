import type { Metadata } from "next";
import { cookies } from "next/headers";

import LoginForm from "@/components/features/auth/login-form";
import { enabledAuthProviders } from "@/lib/auth-providers";
import { loginDestination } from "@/lib/auth-redirect";
import { getSettings } from "@/lib/data";
import { SESSION_ONLY_COOKIE } from "@/lib/supabase/cookie-options";
import { connectedProviders } from "@/lib/supabase/providers";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false } };

export default async function LoginPage({
    searchParams,
}: {
    searchParams: Promise<{ next?: string; error?: string; mfa?: string }>;
}) {
    const [{ next, error, mfa }, settings, store, connected] = await Promise.all([
        searchParams,
        getSettings(),
        cookies(),
        connectedProviders(),
    ]);
    const factors = mfa === "1" ? await (await createClient())?.auth.mfa.listFactors() : null;
    return (
        <LoginForm
            next={loginDestination(next)}
            defaultRemember={!store.has(SESSION_ONLY_COOKIE)}
            initialFactorId={factors?.data?.totp[0]?.id}
            providers={enabledAuthProviders(settings.auth_providers, connected)}
            oauthError={error === "oauth_failed"}
            linkExpired={error === "link_expired"}
        />
    );
}
