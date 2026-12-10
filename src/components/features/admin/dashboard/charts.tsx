import Link from "next/link";
import type { CSSProperties } from "react";

import { ORDER_STATUS } from "@/components/features/account/order-list";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { money, moneyShort, thaiMonth } from "./chart-utils";

/**
 * กราฟ/ตารางของ Dashboard หลังบ้าน (app/admin/page.tsx) — SVG/HTML ล้วน เรนเดอร์ฝั่งเซิร์ฟเวอร์ ไม่มีไลบรารีกราฟ
 * ข้อมูลจาก API: /admin/sales-series (trend-chart.tsx) · /admin/reports (TopProducts, MonthBars) · /admin/orders (RecentOrders)
 */

/** แถบปุ่มเลือกแบบเม็ดยา (ลิงก์ล้วน ไม่ต้องใช้ JS) — ใช้ทั้ง Dashboard และหน้ารายงาน */
export function PillTabs({
    label = "ช่วงเวลา",
    items,
}: {
    label?: string;
    items: { href: string; label: string; active: boolean }[];
}) {
    return (
        <nav
            aria-label={label}
            className="inline-flex max-w-full overflow-x-auto rounded-full border border-border bg-card p-1 shadow-sm"
        >
            {items.map((it) => (
                <Link
                    key={it.href}
                    href={it.href}
                    scroll={false}
                    aria-current={it.active ? "page" : undefined}
                    className="shrink-0 rounded-full px-3.5 py-1.5 text-sm text-muted-foreground transition hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground aria-[current=page]:shadow"
                >
                    {it.label}
                </Link>
            ))}
        </nav>
    );
}

/** ปุ่มเลือกช่วงวัน 7/14/30 ของ Dashboard (ลิงก์ ?range=) */
export function RangeTabs({ value, options = [7, 14, 30] }: { value: number; options?: number[] }) {
    return (
        <PillTabs
            items={options.map((d) => ({ href: `/admin?range=${d}`, label: `${d} วัน`, active: d === value }))}
        />
    );
}

/** แท่งแนวนอนยอดขายรายเดือน — สีเดียว (สีหลักธีม) เดือนปัจจุบันเข้ม เดือนก่อนๆ จางลง */
export function MonthBars({ data }: { data: { month: string; sales_satang: number }[] }) {
    const max = Math.max(...data.map((d) => d.sales_satang), 1);
    return (
        <ul className="flex flex-col gap-2">
            {data.map((d, i) => {
                const current = i === data.length - 1;
                return (
                    <li key={d.month} className="grid grid-cols-[2.25rem_1fr_auto] items-center gap-2.5 text-sm">
                        <span className={current ? "font-medium" : "text-muted-foreground"}>{thaiMonth(d.month)}</span>
                        <span className="h-2 overflow-hidden rounded-full bg-muted">
                            <span
                                className="vz-dash-bar block h-full rounded-full"
                                style={
                                    {
                                        "--i": i,
                                        width: `${Math.max(2, (d.sales_satang / max) * 100)}%`,
                                        background: "var(--vz-c1)",
                                        opacity: current ? 1 : 0.45,
                                    } as CSSProperties
                                }
                            />
                        </span>
                        <span
                            className={cn(
                                "min-w-[3.75rem] text-right text-xs tabular-nums",
                                current ? "font-semibold" : "text-muted-foreground",
                            )}
                        >
                            {moneyShort(d.sales_satang)}
                        </span>
                    </li>
                );
            })}
        </ul>
    );
}

/** สินค้าขายดี (รายการกะทัดรัด) — อันดับ + ชื่อ + จำนวนชิ้น + ยอดขาย · ใต้ชื่อ = แถบบางเทียบกับอันดับ 1 */
export function TopProducts({
    items,
}: {
    items: { product_name: string; variant_name: string; quantity: number; sales_satang: number }[];
}) {
    if (!items.length) return <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มียอดขายในช่วงนี้</p>;
    const max = Math.max(items[0]?.sales_satang ?? 0, 1);
    return (
        <ol className="flex flex-col gap-2">
            {items.map((p, i) => (
                <li key={`${p.product_name}-${p.variant_name}`} className="flex items-center gap-2.5 text-sm">
                    <span
                        className={cn(
                            "grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold tabular-nums",
                            i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                        )}
                        aria-label={`อันดับ ${i + 1}`}
                    >
                        {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-2">
                            <span className="min-w-0 flex-1 truncate font-medium">
                                {p.product_name}
                                {p.variant_name && (
                                    <span className="font-normal text-muted-foreground"> · {p.variant_name}</span>
                                )}
                            </span>
                            <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                                {p.quantity.toLocaleString("th-TH")} ชิ้น
                            </span>
                            <b className="w-16 shrink-0 text-right tabular-nums">{money(p.sales_satang)}</b>
                        </span>
                        <span className="mt-1 flex">
                            <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                                <span
                                    className="vz-dash-bar block h-full rounded-full"
                                    style={
                                        {
                                            "--i": i,
                                            width: `${Math.max(3, (p.sales_satang / max) * 100)}%`,
                                            background: "var(--vz-c1)",
                                        } as CSSProperties
                                    }
                                />
                            </span>
                        </span>
                    </span>
                </li>
            ))}
        </ol>
    );
}

/** ออเดอร์ล่าสุด (กดไปหน้าออเดอร์) */
export function RecentOrders({
    items,
}: {
    items: {
        id: string;
        order_no: string;
        status: string;
        amount_satang: number;
        created_at?: string;
        email?: string;
    }[];
}) {
    return (
        <ul className="-mx-2 flex flex-col">
            {items.map((o) => {
                const s = ORDER_STATUS[o.status] ?? { label: o.status, tone: "neutral" as const };
                return (
                    <li key={o.id}>
                        <Link
                            href={`/admin/orders/${o.id}`}
                            className="flex items-center gap-2.5 rounded-xl px-2 py-1 text-sm transition hover:bg-muted/60"
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium leading-tight">{o.order_no}</span>
                                {o.created_at && (
                                    <span className="block text-[11px] leading-tight text-muted-foreground">
                                        {new Date(o.created_at).toLocaleString("th-TH", {
                                            dateStyle: "short",
                                            timeStyle: "short",
                                            timeZone: "Asia/Bangkok",
                                        })}
                                    </span>
                                )}
                            </span>
                            <Badge tone={s.tone}>{s.label}</Badge>
                            <b className="w-20 shrink-0 text-right tabular-nums">{money(o.amount_satang)}</b>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
