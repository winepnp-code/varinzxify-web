import type { Metadata } from "next";
import { notFound } from "next/navigation";

import MailCodeLookup from "@/components/features/mail-codes/mail-code-lookup";
import { mailCodeApi } from "@/lib/api/endpoints";
import { getActor } from "@/lib/auth";

export const metadata: Metadata = {
    title: "รับรหัสยืนยันจากอีเมล",
    description: "เลือกบริการ กรอกอีเมล แล้วรับลิงก์หรือรหัสยืนยันล่าสุดได้ทันที",
    alternates: { canonical: "/code" },
};

/**
 * รับรหัสยืนยันจากอีเมล (Streaming verification hub) — เปิดที่ code.<โดเมน> ได้ด้วย (proxy.ts พาไปหน้านี้)
 *   ค่าตั้ง/บริการที่เปิด: mailCodeApi.config() → API GET /mail-codes
 *   ค้นรหัส: components/features/mail-codes/mail-code-lookup.tsx → API POST /mail-codes/lookup
 * ปิดระบบที่ /admin/settings/mail_codes = หน้านี้ 404 · ?service=netflix&email=... เติมค่าให้ล่วงหน้าได้
 */
export default async function CodePage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const config = await mailCodeApi.config().catch(() => null);
    if (!config?.enabled) notFound();
    const [actor, sp] = await Promise.all([getActor(), searchParams]);
    const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

    return (
        <div className="container-page max-w-3xl pb-12">
            <header className="space-y-1 py-6">
                <p className="text-sm font-medium text-primary">Streaming verification hub</p>
                <h1 className="text-3xl">รับรหัสยืนยันจากอีเมล</h1>
                <p className="text-sm text-muted-foreground">เลือกบริการ กรอกอีเมล แล้วรับลิงก์หรือรหัสยืนยันล่าสุดได้ทันที</p>
            </header>
            <MailCodeLookup
                services={config.services}
                loginRequired={config.login_required}
                loggedIn={Boolean(actor)}
                windowMinutes={config.window_minutes}
                initialService={one(sp.service)}
                initialEmail={one(sp.email)}
            />
            <p className="mt-8 text-xs text-muted-foreground">
                กดส่งอีเมลยืนยัน/ขอรหัสในแอปก่อนค้นหา · รหัสมีอายุ {config.window_minutes} นาที · ระบบแสดงเฉพาะรหัสหรือลิงก์ยืนยัน
                ไม่แสดงเนื้อหาอีเมลอื่น และไม่ส่งลิงก์เปลี่ยนรหัสผ่านให้
            </p>
        </div>
    );
}
