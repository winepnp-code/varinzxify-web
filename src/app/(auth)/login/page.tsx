import type { Metadata } from "next";

import LoginForm from "@/components/features/auth/login-form";
import { enabledAuthProviders } from "@/lib/auth-providers";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "เข้าสู่ระบบ", robots: { index: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
    const { next, error } = await searchParams;
    // ป้องกัน open redirect: อนุญาตเฉพาะ path ภายในเว็บ
    const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";
    const settings = await getSettings();
    return (
        <LoginForm
            next={safeNext}
            providers={enabledAuthProviders(settings.auth_providers)}
            oauthError={error === "oauth_failed"}
        />
    );
}
