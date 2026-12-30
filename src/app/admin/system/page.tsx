import { CircleAlert, CircleCheck, CircleX, RefreshCw, Server } from "lucide-react";
import Link from "next/link";

import { ADMIN_CARD, AdminHeader, dt } from "@/components/features/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { topupClosed } from "@/lib/channels";
import { getSettings } from "@/lib/data";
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
    const proxy = s.wepay_proxy;
    const noWepay = topupClosed(await getSettings()); // เว็บเช่าไม่มี wePAY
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
                    {/* การ์ดความเร็ว: กล่องตัวเลข 2 ช่องยืดเต็มความสูงที่เหลือ (flex-1) การ์ดเลยไม่มีที่ว่างท้ายการ์ด */}
                    <section className={cn(ADMIN_CARD, "flex flex-1 flex-col gap-3 p-4 text-sm")}>
                        <h2 className="font-medium">ความเร็วหน้าร้านและการกู้คืน</h2>
                        <div className="grid flex-1 gap-3 sm:grid-cols-2">
                            <div className="flex flex-col justify-center gap-1 rounded-xl bg-muted/60 p-3">
                                <p className="text-xs text-muted-foreground">เวลารอหน้าร้านตอบกลับ</p>
                                <p className="text-lg font-semibold">
                                    {s.storefront
                                        ? `${s.storefront.ms.toLocaleString("th-TH")} มิลลิวินาที`
                                        : "ยังไม่เริ่มตรวจ"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {s.storefront
                                        ? `ตรวจล่าสุด ${dt(s.storefront.checked_at)}`
                                        : "เริ่มเมื่อ API ใช้ฐานข้อมูลจริงและตั้ง URL หน้าร้านเป็น HTTPS"}
                                </p>
                            </div>
                            <div className="flex flex-col justify-center gap-1 rounded-xl bg-muted/60 p-3">
                                <p className="text-xs text-muted-foreground">กู้คืนอัตโนมัติล่าสุด</p>
                                <p className="text-lg font-semibold">
                                    {s.last_recovery_at
                                        ? s.last_recovery_kind === "cache"
                                            ? "อุ่นแคชหน้าร้าน"
                                            : "ระบายคิวค้าง"
                                        : "ยังไม่เคย"}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {s.last_recovery_at ? dt(s.last_recovery_at) : "ยังไม่มีบันทึกการกู้คืน"}
                                </p>
                            </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                            ระบบลองระบายคิวค้างหรืออุ่นแคชหน้าร้านเองเมื่อพบความช้าที่ต่อเนื่อง แล้วเว้นอย่างน้อย 15 นาทีระหว่างการลอง
                        </p>
                    </section>
                </div>
                <div className="flex flex-col gap-4">
                    {!noWepay && (
                    <section className={cn(ADMIN_CARD, "space-y-3 p-4 text-sm")} aria-labelledby="wepay-proxy-title">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 id="wepay-proxy-title" className="flex items-center gap-2 text-base font-medium">
                                <Server className="size-4 text-muted-foreground" aria-hidden="true" />
                                VPS สำหรับ wePAY
                            </h2>
                            <span className={cn("rounded-full px-2.5 py-1 text-xs", proxy ? LEVEL[proxy.level].tone : "bg-muted text-muted-foreground")}>
                                {!proxy ? "ยังไม่เปิดใช้" : !proxy.current_ip ? "เชื่อมต่อไม่ได้" : proxy.level === "ok" ? "ออนไลน์" : "ออนไลน์ · ตรวจสอบ IP"}
                            </span>
                        </div>
                        {proxy ? (
                            <>
                                <p className="text-muted-foreground">{proxy.detail}</p>
                                <dl className="grid gap-2 sm:grid-cols-2">
                                    {[
                                        ["IP ขาออก", proxy.current_ip ?? "ตรวจไม่ได้"],
                                        ["IP ที่ลงทะเบียน", proxy.server_ip ?? "ไม่มีข้อมูล"],
                                        ["เวลาตอบกลับ", proxy.current_ip ? `${proxy.ms.toLocaleString("th-TH")} มิลลิวินาที` : "—"],
                                        ["ตรวจล่าสุด", dt(proxy.checked_at)],
                                    ].map(([label, value]) => (
                                        <div key={label} className="min-w-0 rounded-xl bg-muted/60 p-3">
                                            <dt className="text-xs text-muted-foreground">{label}</dt>
                                            <dd className="mt-1 break-words font-medium tabular-nums">{value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </>
                        ) : (
                            <p className="text-muted-foreground">ตั้งค่า HTTPS Proxy ฝั่ง API เพื่อเริ่มตรวจ IP ขาออกของ wePAY</p>
                        )}
                    </section>
                    )}
                    <Checks title="ความพร้อมก่อนเปิดขาย" items={s.config} />
                </div>
            </div>

            <section className={cn(ADMIN_CARD, "space-y-3 p-4 text-sm")}>
                <h2 className="font-medium">ตั้งแจ้งเตือนเมื่อระบบล่ม</h2>
                <ol className="list-decimal space-y-2 ps-5 text-muted-foreground">
                    <li>
                        ระบบตรวจทุก 5 นาที และส่งเฉพาะ superadmin กับ admin ผ่าน{" "}
                        <Link href="/account/notifications" className="text-primary hover:underline">
                            การแจ้งเตือนในบัญชี
                        </Link>{" "}
                        เมื่อมีปัญหา แจ้งซ้ำทุกชั่วโมงหากยังค้าง และแจ้งเมื่อกลับมาปกติ หากเปิดแจ้งเตือนระบบใน Telegram จะส่งเข้าห้องร้านด้วย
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
