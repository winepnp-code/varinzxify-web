import { CircleAlert, CircleCheck, CircleX, RefreshCw } from "lucide-react";
import Link from "next/link";

import { ADMIN_CARD, AdminHeader, dt } from "@/components/features/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const metadata = { title: "สถานะระบบ" };
export const dynamic = "force-dynamic";

type Level = "ok" | "warn" | "fail";
type Check = { key: string; label: string; level: Level; detail: string };

/** สี/ไอคอน/คำของแต่ละระดับ (ใช้ token ธีมเท่านั้น) */
const LEVEL: Record<Level, { text: string; icon: typeof CircleCheck; tone: string }> = {
    ok: { text: "ปกติ", icon: CircleCheck, tone: "text-success bg-success/10" },
    warn: { text: "ควรตรวจ", icon: CircleAlert, tone: "text-warning bg-warning/10" },
    fail: { text: "มีปัญหา", icon: CircleX, tone: "text-destructive bg-destructive/10" },
};

function Checks({ title, items }: { title: string; items: Check[] }) {
    return (
        <section className={cn(ADMIN_CARD, "p-4")}>
            <h2 className="mb-2 font-medium">{title}</h2>
            <ul className="divide-y divide-border">
                {items.map((c) => {
                    const { text, icon: Icon, tone } = LEVEL[c.level];
                    return (
                        <li key={c.key} className="flex items-center gap-3 py-2.5 text-sm">
                            <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tone)}>
                                <Icon className="size-4" aria-hidden="true" />
                            </span>
                            <div className="min-w-0 flex-1">
                                <p className="font-medium">{c.label}</p>
                                <p className="text-muted-foreground">{c.detail}</p>
                            </div>
                            <span className={cn("rounded-full px-2.5 py-0.5 text-xs", tone)}>{text}</span>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

/**
 * สถานะระบบ (/admin/system · สิทธิ์ settings.manage) → API GET /admin/system/status (varinzxify-api/src/modules/admin/system-monitor.ts)
 *   ระบบตรวจซ้ำทุก 5 นาที แจ้งผู้ดูแล และเรียกคิวซ้ำเมื่อพบงานค้าง
 */
export default async function AdminSystem() {
    await requireStaff("settings.manage");
    const s = await adminApi.systemStatus().catch(() => null);
    if (!s)
        return (
            <section className={cn(ADMIN_CARD, "space-y-3 p-4")} role="status">
                <h1 className="font-semibold">โหลดสถานะระบบไม่ได้</h1>
                <Link href="/admin/system" className={buttonVariants({ variant: "outline", size: "sm" })}>
                    ตรวจอีกครั้ง
                </Link>
            </section>
        );
    const head = LEVEL[s.status];
    const HeadIcon = head.icon;
    const apiOrigin = process.env.NEXT_PUBLIC_API_URL || process.env.API_URL;
    const readyUrl = apiOrigin ? `${apiOrigin.replace(/\/+$/, "")}/api/v1/health/ready` : "/v1/health/ready";

    // ใช้เต็มความกว้างพื้นที่แอดมิน เหมือนหน้าอื่นๆ (เดิมจำกัด max-w-4xl ทำให้ฝั่งขวาว่าง)
    return (
        <div className="space-y-4">
            <AdminHeader
                title="สถานะระบบ"
                subtitle="ตรวจว่าระบบหลังบ้านทำงานปกติ และพร้อมเปิดขายจริงหรือยัง"
                actions={
                    <Link href="/admin/system" className={buttonVariants({ variant: "outline", size: "sm" })}>
                        <RefreshCw aria-hidden="true" /> ตรวจอีกครั้ง
                    </Link>
                }
            />
            <div role="status" className={cn("flex items-center gap-3 rounded-2xl p-4", head.tone)}>
                <HeadIcon className="size-6 shrink-0" aria-hidden="true" />
                <div>
                    <p className="font-semibold">
                        {s.status === "ok"
                            ? "ระบบทำงานปกติ"
                            : s.status === "warn"
                              ? "ระบบทำงานได้ แต่มีเรื่องที่ควรตรวจ"
                              : "ระบบมีปัญหา"}
                    </p>
                    <p className="text-sm opacity-80">
                        ตรวจเมื่อ {dt(s.checked_at)}
                        {s.last_alert_at && ` · แจ้งผู้ดูแลล่าสุด ${dt(s.last_alert_at)}`}
                    </p>
                </div>
            </div>

            {/* จัด 2 คอลัมน์ให้สูงเท่ากัน: ซ้าย = ตรวจตอนนี้ + ความเร็วหน้าร้าน (เรื่องที่ระบบทำงานอยู่) · ขวา = ความพร้อมก่อนเปิดขาย
                การ์ดความเร็วยืดเต็มที่เหลือ (flex-1) ไม่ให้ฝั่งซ้ายมีช่องว่างท้ายการ์ด */}
            <div className="grid gap-4 lg:grid-cols-2">
                <div className="flex flex-col gap-4">
                    <Checks title="ตรวจตอนนี้" items={s.runtime} />
                    <section className={cn(ADMIN_CARD, "flex-1 space-y-2 p-4 text-sm")}>
                        <h2 className="font-medium">ความเร็วหน้าร้านและการกู้คืน</h2>
                        <p className="text-muted-foreground">
                            {s.storefront
                                ? `เวลารอหน้าร้านตอบกลับ ${s.storefront.ms.toLocaleString("th-TH")} มิลลิวินาที · ตรวจล่าสุด ${dt(s.storefront.checked_at)}`
                                : "ตัวตรวจความเร็วเริ่มทำงานเมื่อ API ใช้ฐานข้อมูลจริงและตั้ง URL หน้าร้านเป็น HTTPS"}
                        </p>
                        <p className="text-muted-foreground">
                            ระบบลองระบายคิวค้างหรืออุ่นแคชหน้าร้านเมื่อพบความช้าที่ต่อเนื่อง แล้วเว้นอย่างน้อย 15 นาทีระหว่างการลอง
                            {s.last_recovery_at &&
                                ` · ${s.last_recovery_kind === "cache" ? "ลองอุ่นแคช" : "ลองระบายคิว"}ล่าสุด ${dt(s.last_recovery_at)}`}
                        </p>
                    </section>
                </div>
                <Checks title="ความพร้อมก่อนเปิดขาย" items={s.config} />
            </div>

            <section className={cn(ADMIN_CARD, "space-y-3 p-4 text-sm")}>
                <h2 className="font-medium">ตั้งแจ้งเตือนเมื่อระบบล่ม</h2>
                <ol className="list-decimal space-y-2 ps-5 text-muted-foreground">
                    <li>
                        ระบบตรวจทุก 5 นาที และส่งเฉพาะ superadmin กับ admin ผ่าน{" "}
                        <Link href="/account/notifications" className="text-primary hover:underline">
                            การแจ้งเตือนในบัญชี
                        </Link>{" "}
                        เมื่อมีปัญหา แจ้งซ้ำทุกชั่วโมงหากยังค้าง และแจ้งเมื่อกลับมาปกติ
                    </li>
                    <li>
                        <b className="text-foreground">กรณี API หรือฐานข้อมูลหยุดตอบ</b>{" "}
                        ใช้ตัวตรวจจากภายนอกตรวจหน้าร้านและลิงก์ด้านล่าง ตั้งผู้รับให้ตรงกับบัญชีผู้ดูแล
                        <code className="mt-1 block select-all break-all rounded-lg bg-muted px-3 py-2 text-foreground">
                            {readyUrl}
                        </code>
                        HTTP 503 หมายถึงการตรวจฐานข้อมูลหรือคิวงานพบปัญหา
                    </li>
                </ol>
            </section>
        </div>
    );
}
