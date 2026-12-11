import type { Metadata } from "next";

import { RegisterForm } from "@/components/features/auth/register-form";
import { enabledAuthProviders } from "@/lib/auth-providers";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "สมัครสมาชิก", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string; error?: string }> }) {
    const [{ ref, error }, settings] = await Promise.all([searchParams, getSettings()]);
    return (
        <RegisterForm
            referralCode={ref && /^[A-Z0-9]{8}$/.test(ref) ? ref : undefined}
            providers={enabledAuthProviders(settings.auth_providers)}
            oauthError={error === "oauth_failed"}
        />
    );
}
