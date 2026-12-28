import { Landmark } from "lucide-react";
import Link from "next/link";
import { cache } from "react";

import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { gameTopupApi } from "@/lib/api/endpoints";

/** ถาม wePAY ครั้งเดียวต่อการเปิดหน้า แม้แสดงยอดหลายจุด */
const provider = cache(() => gameTopupApi.provider().catch(() => null));

/** ยอดเงินแบบสั้นบนการ์ดสรุปของศูนย์การเงิน (app/admin/money) */
export async function WepayBalanceValue() {
    const p = await provider();
    if (p?.balance_baht != null)
        return `฿${p.balance_baht.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    if (p && !p.configured) return "ยังไม่ได้เชื่อมต่อ";
    return (
        <>
            เช็กยอดไม่ได้
            {/* บอกสาเหตุจาก API ทันที ไม่ต้องกดเข้าไปดูข้างใน */}
            {p?.balance_error && (
                <span className="block whitespace-normal break-words text-xs font-normal leading-snug text-destructive">{p.balance_error}</span>
            )}
        </>
    );
}

/**
 * แถบ "ยอดเงินใน wePAY" บน Dashboard (/admin) — เงินที่ร้านฝากไว้กับ wePAY ใช้ตัดตอนเติมเกม/มือถือ/บัตร/จ่ายบิล
 *   ข้อมูล: API GET /admin/game-topup/provider (สิทธิ์ orders.manage) ถามยอดสดจาก wePAY ทุกครั้ง
 *   wePAY อาจตอบช้า → page.tsx ครอบด้วย <Suspense> ให้ส่วนอื่นของหน้าขึ้นก่อน
 *   แจ้งเตือน Telegram เมื่อยอดต่ำ/เช็กไม่ได้: cron ฝั่ง API (game-topup/wepay-balance.ts)
 */
export default async function WepayBalance({ href = "/admin/money#wepay", label = "จัดการ wePAY" }: { href?: string; label?: string }) {
    const p = await provider();
    const balance = p?.balance_baht ?? null;
    const limit = p?.settings.low_balance_baht ?? 0;
    const low = balance !== null && limit > 0 && balance < limit;

    return (
        <section aria-labelledby="wepay-balance" className={BOX}>
            <Landmark className="size-5 shrink-0 text-primary" aria-hidden="true" />
            <h2 id="wepay-balance" className="text-sm font-medium">
                ยอดเงินใน wePAY
            </h2>
            {balance !== null ? (
                <>
                    <b className="font-display text-xl font-semibold tabular-nums">
                        ฿{balance.toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </b>
                    {low && <Badge tone="peach">ใกล้หมด ควรเติมเงิน</Badge>}
                    <span className="text-xs text-muted-foreground">
                        {limit > 0 ? `แจ้งเตือนเมื่อต่ำกว่า ฿${limit.toLocaleString("th-TH")}` : "ปิดแจ้งเตือนยอดต่ำอยู่"}
                    </span>
                </>
            ) : p && !p.configured ? (
                <span className="text-sm text-muted-foreground">ยังไม่ได้ตั้งค่าการเชื่อมต่อ</span>
            ) : (
                <span role="status" className="text-sm text-destructive">
                    เช็กยอดไม่ได้{p?.balance_error ? `: ${p.balance_error}` : " กรุณากดรีเฟรชอีกครั้ง"}
                </span>
            )}
            <Link href={href} className="ms-auto text-xs text-primary hover:underline">
                {label} →
            </Link>
        </section>
    );
}

/** ระหว่างรอ wePAY ตอบ (ขนาดเท่าของจริง หน้าไม่กระโดด) */
export function WepayBalanceLoading() {
    return (
        <div className={BOX} role="status" aria-label="กำลังเช็กยอดเงิน wePAY">
            <Skeleton className="h-7 w-64 max-w-full" />
        </div>
    );
}

const BOX =
    "flex min-h-14 flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm sm:px-5";
