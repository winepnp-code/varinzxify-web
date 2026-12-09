import type { Metadata } from "next";

import ProfileForm from "@/components/features/account/profile-form";
import { Badge } from "@/components/ui/badge";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { demoMode, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";

export const metadata: Metadata = { title: "บัญชีของฉัน", robots: { index: false } };

export default async function AccountPage() {
    await requireActor();
    if (demoMode) return null;
    const [me, vip, { features }] = await Promise.all([accountApi.profile(), accountApi.membership(), getSettings()]);
    const profile = me as unknown as {
        customer_code: string;
        display_name: string | null;
        phone: string | null;
        stars: number;
        referral_code: string;
        marketing_consent: boolean;
    };

    return (
        <div className="flex flex-col gap-6">
            <header className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl">สวัสดี {profile.display_name}</h1>
                {isOn(features, "membership") && (
                    <Badge tone={vip ? "lavender" : "neutral"}>{vip ? vip.plan.name : "สมาชิกทั่วไป"}</Badge>
                )}
            </header>
            <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-pastel-pink p-4">
                    <dt className="text-sm text-muted-foreground">Customer ID</dt>
                    <dd className="font-display text-lg">{profile.customer_code}</dd>
                </div>
                {isOn(features, "rewards") && (
                    <div className="rounded-xl bg-pastel-lavender p-4">
                        <dt className="text-sm text-muted-foreground">ดาวสะสม</dt>
                        <dd className="font-display text-lg">{profile.stars} ดาว</dd>
                    </div>
                )}
                {isOn(features, "membership") && (
                    <div className="rounded-xl bg-pastel-mint p-4">
                        <dt className="text-sm text-muted-foreground">VIP หมดอายุ</dt>
                        <dd className="font-display text-lg">
                            {vip?.expires_at ? new Date(vip.expires_at).toLocaleDateString("th-TH") : "—"}
                        </dd>
                    </div>
                )}
            </dl>
            {isOn(features, "referrals") && (
                <p className="text-sm text-muted-foreground">
                    ลิงก์ชวนเพื่อน:{" "}
                    <code className="rounded bg-muted px-2 py-1">/register?ref={profile.referral_code}</code>
                </p>
            )}
            <ProfileForm
                defaults={{
                    display_name: profile.display_name ?? "",
                    phone: profile.phone ?? "",
                    marketing_consent: profile.marketing_consent,
                }}
            />
        </div>
    );
}
