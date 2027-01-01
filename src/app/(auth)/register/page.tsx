import type { Metadata } from "next";

import { RegisterForm } from "@/components/features/auth/register-form";
import { enabledAuthProviders } from "@/lib/auth-providers";
import { getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";
import { connectedProviders } from "@/lib/supabase/providers";

export const metadata: Metadata = { title: "สมัครสมาชิก", robots: { index: false } };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ ref?: string; error?: string }> }) {
    const [{ ref, error }, settings, connected] = await Promise.all([searchParams, getSettings(), connectedProviders()]);
    const referralCode = ref && /^[A-Z0-9]{8}$/.test(ref) ? ref : undefined;
    return (
        <RegisterForm
            referralCode={referralCode}
            offer={referralCode && isOn(settings.features, "referrals") ? settings.referral_offer : null}
            providers={enabledAuthProviders(settings.auth_providers, connected)}
            oauthError={error === "oauth_failed"}
        />
    );
}
