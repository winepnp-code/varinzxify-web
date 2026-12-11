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
 *   บน: สรุประดับรวม · กลาง: รายการตรวจตอนนี้ + ความพร้อมก่อนเปิดขาย · ล่าง: วิธีตั้งแจ้งเตือน (Telegram + ตัวเช็ก uptime ภายนอก)
 *   ระบบตรวจซ้ำเองทุก 5 นาที (งาน cron monitor) และแจ้ง Telegram เมื่อสถานะเปลี่ยน
 */
export default async function AdminSystem() {
    await requireStaff("settings.manage");
    const s = await adminApi.systemStatus();
    const head = LEVEL[s.status];
    const HeadIcon = head.icon;
    const readyUrl = `${(process.env.NEXT_PUBLIC_API_URL || process.env.API_URL || "").replace(/\/+$/, "")}/api/v1/health/ready`;

    return (
        <div className="max-w-4xl space-y-4">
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
                        {s.last_alert_at && ` · แจ้ง Telegram ล่าสุด ${dt(s.last_alert_at)}`}
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
                <Checks title="ตรวจตอนนี้" items={s.runtime} />
                <Checks title="ความพร้อมก่อนเปิดขาย" items={s.config} />
            </div>

            <section className={cn(ADMIN_CARD, "space-y-3 p-4 text-sm")}>
                <h2 className="font-medium">ตั้งแจ้งเตือนเมื่อระบบล่ม</h2>
                <ol className="list-decimal space-y-2 ps-5 text-muted-foreground">
                    <li>
                        <b className="text-foreground">Telegram:</b>{" "}
                        {s.telegram_ready ? (
                            <span className="text-success">พร้อมแล้ว</span>
                        ) : (
                            <>
                                ยังไม่พร้อม — เปิดใช้ ใส่ Chat ID และติ๊ก «ระบบมีปัญหา / กลับมาปกติ» ที่{" "}
                                <Link href="/admin/settings/telegram" className="text-primary hover:underline">
                                    ตั้งค่า Telegram
                                </Link>
                            </>
                        )}{" "}
                        ระบบตรวจทุก 5 นาที แจ้งเมื่อเริ่มมีปัญหา แจ้งซ้ำทุก 1 ชม. ถ้ายังไม่หาย และแจ้งเมื่อกลับมาปกติ
                    </li>
                    <li>
                        <b className="text-foreground">ตัวเช็กภายนอก (กรณี API ดับทั้งตัว):</b> สมัครบริการ uptime ฟรี เช่น
                        UptimeRobot หรือ Better Stack ให้เช็กลิงก์นี้ทุก 5 นาที และเชื่อมแจ้งเตือนเข้า Telegram
                        <code className="mt-1 block select-all break-all rounded-lg bg-muted px-3 py-2 text-foreground">
                            {readyUrl}
                        </code>
                        ตอบ 200 = ปกติ · 503 = ฐานข้อมูลล่ม · ไม่ตอบ = API ดับ
                    </li>
                    <li>
                        ถ้าฐานข้อมูลล่ม ระบบอ่าน Chat ID จากค่าตั้งไม่ได้ ให้ใส่ <code>TELEGRAM_BOT_TOKEN</code> และ{" "}
                        <code>TELEGRAM_ALERT_CHAT_ID</code> ใน env ของ API เป็นทางสำรอง
                    </li>
                </ol>
            </section>
        </div>
    );
}
