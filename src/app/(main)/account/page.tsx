import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OrderHistoryCard } from "@/components/features/account/order-history-card";
import ProfileForm from "@/components/features/account/profile-form";
import { TaxProfiles } from "@/components/features/account/tax-profiles";
import { UsernameSetup } from "@/components/features/account/username-setup";
import { CopyButton } from "@/components/ui/copy-button";
import { accountApi, taxApi } from "@/lib/api/endpoints";
import { getAccountProfile } from "@/lib/account-profile";
import { requireActor } from "@/lib/auth";
import { paysWholesale } from "@/lib/validators/access";
import { demoMode, getSettings } from "@/lib/data";
import { publicEnv } from "@/lib/env";
import { isOn } from "@/lib/features";
import { customerOrderTabs, pickOrderTab } from "@/lib/order-groups";

export const metadata: Metadata = { title: "บัญชีของฉัน", robots: { index: false } };

type Search = Promise<{ tab?: string; page?: string }>;

/**
 * หน้า "บัญชีของฉัน": ตั้งชื่อผู้ใช้ (ถ้ายังไม่มี) → ข้อมูลบัญชี → ประวัติสั่งซื้อ (แท็บ + แบ่งหน้า) → แก้ไขโปรไฟล์ → ข้อมูลใบกำกับภาษี
 * การ์ดโปรไฟล์/เมนูซ้ายอยู่ใน layout.tsx · API: /me/profile, /orders?kind= (varinzxify-api/src/modules/users, orders)
 */
export default async function AccountPage({ searchParams }: { searchParams: Search }) {
    if (demoMode) {
        await requireActor();
        return null;
    }
    const [sp, settings] = await Promise.all([searchParams, getSettings()]);
    const { features } = settings;

    // แท็บประวัติสั่งซื้อ: แสดงเฉพาะหมวดที่เปิดขาย (lib/order-groups.ts)
    const tabs = customerOrderTabs(settings);
    const tab = pickOrderTab(tabs, sp.tab);
    const page = Math.max(1, Math.floor(Number(sp.page) || 1));

    // โหลดพร้อมการตรวจผู้ใช้ (ใช้โปรไฟล์คำขอเดียวกับหัวเว็บ)
    const mine = Promise.all([
        getAccountProfile(),
        isOn(features, "membership") ? accountApi.membership() : Promise.resolve(null),
        accountApi.orders({ pageSize: 5, page, ...(tab.key ? { kind: tab.key } : {}) }),
    ]);
    mine.catch(() => undefined); // เซสชันหมดอายุ → requireActor พาไปล็อกอินก่อน
    const actor = await requireActor();
    if (actor.ownerInvitePending) redirect("/auth/owner-setup");
    // ข้อมูลใบกำกับภาษีมีเฉพาะตัวแทนจำหน่าย
    const dealer = paysWholesale(actor);
    const [[p, vip, orders], taxProfiles] = await Promise.all([
        mine,
        dealer ? taxApi.profiles().catch(() => []) : [], // โหลดไม่ได้ไม่ขวางหน้าบัญชี
    ]);

    const referralLink = `${publicEnv.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "")}/register?ref=${p.referral_code}`;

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
            {/* ลิงก์ชวนเพื่อนแบบเต็ม (โดเมนจริงจาก NEXT_PUBLIC_SITE_URL) + ปุ่มคัดลอก */}
            {isOn(features, "referrals") && (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-card p-3 text-sm">
                    <span className="text-muted-foreground">ลิงก์ชวนเพื่อน</span>
                    <code className="min-w-0 flex-1 truncate rounded bg-muted px-2 py-1">{referralLink}</code>
                    <CopyButton text={referralLink} label="คัดลอกลิงก์ชวนเพื่อน" done="คัดลอกลิงก์ชวนเพื่อนแล้ว" />
                </div>
            )}

            {/* ประวัติสั่งซื้ออยู่ก่อนฟอร์มโปรไฟล์: ลูกค้าส่วนใหญ่เข้ามาดูออเดอร์/รหัส ไม่ได้มาแก้ข้อมูล (ROADMAP ระยะกลาง ข้อ 5) */}
            <OrderHistoryCard
                orders={orders.items}
                total={orders.meta.total}
                page={orders.meta.page}
                totalPages={orders.meta.totalPages}
                tab={tab}
                tabs={tabs}
            />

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

            {/* ข้อมูลผู้ซื้อในใบกำกับภาษี → เติมในฟอร์ม /account/tax-invoices ให้เอง (API /tax/profiles) */}
            {dealer && <TaxProfiles items={taxProfiles} defaultEmail={p.email ?? ""} />}
        </div>
    );
}
