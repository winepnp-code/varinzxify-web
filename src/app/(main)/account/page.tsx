import type { Metadata } from "next";

import { OrderHistoryCard, type OrderTab } from "@/components/features/account/order-history-card";
import ProfileForm from "@/components/features/account/profile-form";
import { UsernameSetup } from "@/components/features/account/username-setup";
import { accountApi } from "@/lib/api/endpoints";
import { requireActor } from "@/lib/auth";
import { channelOn } from "@/lib/channels";
import { demoMode, getSettings } from "@/lib/data";
import { isOn } from "@/lib/features";

export const metadata: Metadata = { title: "บัญชีของฉัน", robots: { index: false } };

type Search = Promise<{ tab?: string; page?: string }>;

/**
 * หน้า "บัญชีของฉัน": ตั้งชื่อผู้ใช้ (ถ้ายังไม่มี) → ข้อมูลบัญชี → ประวัติสั่งซื้อ (แท็บ + แบ่งหน้า)
 * การ์ดโปรไฟล์/เมนูซ้ายอยู่ใน layout.tsx · API: /me/profile, /orders?kind= (varinzxify-api/src/modules/users, orders)
 */
export default async function AccountPage({ searchParams }: { searchParams: Search }) {
    await requireActor();
    if (demoMode) return null;
    const sp = await searchParams;
    const settings = await getSettings();
    const { features } = settings;

    // แท็บประวัติสั่งซื้อ: แสดงเฉพาะช่องทางที่เปิด (lib/channels.ts)
    const tabs: { key: OrderTab; label: string }[] = [
        { key: "", label: "ทั้งหมด" },
        { key: "app", label: "แอพพรีเมียม" },
        ...(channelOn(settings, "games") ? [{ key: "game" as const, label: "เติมเกม" }] : []),
        ...(channelOn(settings, "fonts") ? [{ key: "font" as const, label: "ฟอนต์" }] : []),
    ];
    const tab = tabs.find((t) => t.key === sp.tab)?.key ?? "";
    const page = Math.max(1, Math.floor(Number(sp.page) || 1));

    const [p, vip, orders] = await Promise.all([
        accountApi.profile(),
        isOn(features, "membership") ? accountApi.membership() : Promise.resolve(null),
        accountApi.orders({ pageSize: 5, page, ...(tab ? { kind: tab } : {}) }),
    ]);

    return (
        <div className="flex flex-col gap-6">
            <h1 className="sr-only">บัญชีของฉัน</h1>
            {!p.username && <UsernameSetup />}

            <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-pastel-pink p-4">
                    <dt className="text-sm text-muted-foreground">Customer ID</dt>
                    <dd className="font-display text-lg">{p.customer_code}</dd>
                </div>
                {isOn(features, "rewards") && (
                    <div className="rounded-2xl bg-pastel-lavender p-4">
                        <dt className="text-sm text-muted-foreground">ดาวสะสม</dt>
                        <dd className="font-display text-lg">{p.stars} ดาว</dd>
                    </div>
                )}
                {isOn(features, "membership") && (
                    <div className="rounded-2xl bg-pastel-mint p-4">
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
                    <code className="rounded bg-muted px-2 py-1">/register?ref={p.referral_code}</code>
                </p>
            )}

            <ProfileForm
                defaults={{
                    username: p.username,
                    email: p.email,
                    display_name: p.display_name ?? "",
                    first_name: p.first_name ?? "",
                    last_name: p.last_name ?? "",
                    phone: p.phone ?? "",
                    birth_date: p.birth_date ?? "",
                    gender: p.gender ?? "",
                    line_id: p.line_id ?? "",
                    facebook_url: p.facebook_url ?? "",
                    marketing_consent: p.marketing_consent,
                    avatar_path: p.avatar_path,
                }}
            />

            <OrderHistoryCard
                orders={orders.items}
                total={orders.meta.total}
                page={orders.meta.page}
                totalPages={orders.meta.totalPages}
                tab={tab}
                tabs={tabs}
            />
        </div>
    );
}
