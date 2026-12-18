import { Banknote } from "lucide-react";
import Link from "next/link";

import type { adminApi } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils";

import { money } from "./chart-utils";

type Periods = Awaited<ReturnType<typeof adminApi.salesPeriods>>;

/**
 * แถบสรุปยอดขาย 4 ช่อง บนหน้ารายงานยอดขาย (/admin/reports)
 * ข้อมูล: API GET /admin/reports/periods (opsService.salesPeriods) · ตัวเลขคงที่ ไม่เปลี่ยนตามช่วงที่เลือกด้านล่าง
 * กดช่องไหน = เปลี่ยนรายงานด้านล่างเป็นช่วงนั้น · หน้าตาแบบเดียวกับการ์ด "ยอดเติมเงินสุทธิ" ใน shop-summary.tsx
 */
export default function SalesPeriods({ periods, from, to }: { periods: Periods; from: string; to: string }) {
    const date = new Date(`${periods.to}T12:00:00Z`);
    const month = date.toLocaleDateString("th-TH", { timeZone: "UTC", month: "short" });
    const cells = [
        { label: `วันนี้ · ${date.getUTCDate()} ${month}`, ...periods.today },
        { label: "สัปดาห์นี้", ...periods.week },
        { label: `เดือนนี้ · ${month}`, ...periods.month },
        { label: "สะสมทั้งหมด", ...periods.total },
    ];

    return (
        <section aria-label="สรุปยอดขาย" className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:px-5">
            <h2 className="flex items-center gap-2 text-base font-semibold">
                <Banknote className="size-5 text-primary" aria-hidden="true" /> ยอดขาย
                <span className="text-xs font-normal text-muted-foreground">นับเฉพาะคำสั่งซื้อที่ชำระแล้ว</span>
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-y-3 sm:grid-cols-4">
                {cells.map((c, index) => {
                    const active = c.from === from && to === periods.to;
                    return (
                        <li
                            key={c.label}
                            className="min-w-0 border-border even:border-l even:pl-3 sm:not-first:border-l sm:not-first:pl-4"
                        >
                            <Link
                                href={`/admin/reports?from=${c.from}&to=${periods.to}`}
                                aria-current={active ? "true" : undefined}
                                className={cn(
                                    "block rounded-lg px-1 py-0.5 transition hover:bg-muted/60",
                                    active && "bg-muted/60",
                                )}
                            >
                                <span className="block text-xs text-muted-foreground">{c.label}</span>
                                <span
                                    className={cn(
                                        "mt-1 block font-display text-lg leading-tight font-semibold wrap-anywhere tabular-nums 2xl:text-xl",
                                        index === 0 && "text-primary",
                                    )}
                                >
                                    {money(c.sales_satang)}
                                </span>
                                <span className="block text-[11px] text-muted-foreground tabular-nums">
                                    {c.orders.toLocaleString("th-TH")} คำสั่งซื้อ
                                </span>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
