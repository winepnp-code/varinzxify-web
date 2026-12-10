import { Medal } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

import { ORDER_STATUS } from "@/components/features/account/order-list";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import { chartColor, money, moneyShort, thaiMonth } from "./chart-utils";

/**
 * กราฟ/ตารางของ Dashboard หลังบ้าน (app/admin/page.tsx) — SVG/HTML ล้วน เรนเดอร์ฝั่งเซิร์ฟเวอร์ ไม่มีไลบรารีกราฟ
 * ข้อมูลจาก API: /admin/sales-series (SalesBars) · /admin/reports (TopProducts, MonthBars) · /admin/orders (RecentOrders)
 */

/** ปุ่มเลือกช่วงวัน 7/14/30 (ลิงก์ ?range= ไม่ต้องใช้ JS) */
export function RangeTabs({ value, options = [7, 14, 30] }: { value: number; options?: number[] }) {
    return (
        <nav aria-label="ช่วงเวลา" className="inline-flex rounded-full border border-border bg-card p-1 shadow-sm">
            {options.map((d) => (
                <Link
                    key={d}
                    href={`/admin?range=${d}`}
                    scroll={false}
                    aria-current={d === value ? "page" : undefined}
                    className="rounded-full px-3.5 py-1.5 text-sm text-muted-foreground transition hover:text-foreground aria-[current=page]:bg-primary aria-[current=page]:font-medium aria-[current=page]:text-primary-foreground aria-[current=page]:shadow"
                >
                    {d} วัน
                </Link>
            ))}
        </nav>
    );
}

/** กราฟแท่งยอดขายรายวันบนพื้นไล่สีธีม + สรุปรวม/เฉลี่ย */
export function SalesBars({ data }: { data: { date: string; sales_satang: number; orders: number }[] }) {
    const total = data.reduce((n, d) => n + d.sales_satang, 0);
    const orders = data.reduce((n, d) => n + d.orders, 0);
    const max = Math.max(...data.map((d) => d.sales_satang), 1);
    const top = Math.ceil(max / 100 / 10) * 10 * 100 || 100; // ปัดแกนบนเป็นหลักสิบบาท
    const W = 600;
    const H = 200;
    const left = 44;
    const gap = data.length > 20 ? 4 : 8;
    const bw = (W - left - gap * (data.length - 1)) / Math.max(data.length, 1);
    const best = data.reduce(
        (b, d) => (d.sales_satang > b.sales_satang ? d : b),
        data[0] ?? { date: "", sales_satang: 0 },
    );
    return (
        <div className="vz-dash-hero rounded-2xl p-4 sm:p-5">
            <svg viewBox={`0 0 ${W} ${H + 22}`} role="img" aria-label="ยอดขายรายวัน" className="h-auto w-full">
                {/* เส้นประแนวนอน 3 ระดับ + ป้ายแกน */}
                {[1, 0.5, 0].map((f) => (
                    <g key={f}>
                        <line
                            x1={left}
                            x2={W}
                            y1={8 + (H - 8) * (1 - f)}
                            y2={8 + (H - 8) * (1 - f)}
                            stroke="currentColor"
                            strokeOpacity="0.28"
                            strokeDasharray="4 6"
                        />
                        <text x={0} y={12 + (H - 8) * (1 - f)} fill="currentColor" fillOpacity="0.75" fontSize="11">
                            {moneyShort(top * f)}
                        </text>
                    </g>
                ))}
                {data.map((d, i) => {
                    const h = Math.max(3, (d.sales_satang / top) * (H - 8));
                    const x = left + i * (bw + gap);
                    const peak = d === best && d.sales_satang > 0;
                    return (
                        <g key={d.date}>
                            <rect
                                x={x}
                                y={H - h}
                                width={bw}
                                height={h}
                                rx={Math.min(6, bw / 2)}
                                fill="currentColor"
                                fillOpacity={peak ? 1 : 0.78}
                                className="vz-dash-grow"
                                style={{ "--i": i } as CSSProperties}
                            >
                                <title>{`${d.date}: ${money(d.sales_satang)} · ${d.orders} ออเดอร์`}</title>
                            </rect>
                            {peak && <circle cx={x + bw / 2} cy={H - h - 7} r={3.5} fill="currentColor" />}
                            {(data.length <= 14 || i % 3 === 0 || i === data.length - 1) && (
                                <text
                                    x={x + bw / 2}
                                    y={H + 16}
                                    textAnchor="middle"
                                    fill="currentColor"
                                    fillOpacity="0.75"
                                    fontSize="11"
                                >
                                    {Number(d.date.slice(8))}
                                </text>
                            )}
                        </g>
                    );
                })}
            </svg>
            <dl className="mt-3 grid grid-cols-3 gap-2 border-t border-current/20 pt-3 text-sm">
                <div>
                    <dt className="text-xs opacity-75">รวม</dt>
                    <dd className="font-display text-lg font-semibold tabular-nums">{money(total)}</dd>
                </div>
                <div>
                    <dt className="text-xs opacity-75">เฉลี่ย/วัน</dt>
                    <dd className="font-display text-lg font-semibold tabular-nums">
                        {money(Math.round(total / Math.max(data.length, 1)))}
                    </dd>
                </div>
                <div>
                    <dt className="text-xs opacity-75">ออเดอร์</dt>
                    <dd className="font-display text-lg font-semibold tabular-nums">
                        {orders.toLocaleString("th-TH")}
                    </dd>
                </div>
            </dl>
        </div>
    );
}

/** แท่งแนวนอนยอดขายรายเดือน (สลับ 2 สีแบบรูปอ้างอิง) */
export function MonthBars({ data }: { data: { month: string; sales_satang: number }[] }) {
    const max = Math.max(...data.map((d) => d.sales_satang), 1);
    return (
        <ul className="flex flex-col gap-3.5">
            {data.map((d, i) => (
                <li key={d.month} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-3 text-sm">
                    <span className="text-muted-foreground">{thaiMonth(d.month)}</span>
                    <span className="h-2.5 overflow-hidden rounded-full bg-muted">
                        <span
                            className="vz-dash-bar block h-full rounded-full"
                            style={
                                {
                                    "--i": i,
                                    width: `${Math.max(2, (d.sales_satang / max) * 100)}%`,
                                    background: chartColor(i % 2),
                                } as CSSProperties
                            }
                        />
                    </span>
                    <span className="min-w-[4.5rem] text-right text-xs tabular-nums">{moneyShort(d.sales_satang)}</span>
                </li>
            ))}
        </ul>
    );
}

/** ตารางสินค้าขายดี (อันดับ 1–3 มีเหรียญ) */
export function TopProducts({
    items,
}: {
    items: { product_name: string; variant_name: string; quantity: number; sales_satang: number }[];
}) {
    if (!items.length) return <p className="py-6 text-center text-sm text-muted-foreground">ยังไม่มียอดขายในช่วงนี้</p>;
    const medal = ["text-warning", "text-muted-foreground", "text-secondary-foreground"];
    return (
        <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[26rem] text-sm">
                <thead>
                    <tr className="text-left text-xs text-muted-foreground">
                        <th scope="col" className="w-12 px-2 pb-2 font-normal">
                            อันดับ
                        </th>
                        <th scope="col" className="px-2 pb-2 font-normal">
                            สินค้า
                        </th>
                        <th scope="col" className="px-2 pb-2 text-right font-normal">
                            ขายได้
                        </th>
                        <th scope="col" className="px-2 pb-2 text-right font-normal">
                            ยอดขาย
                        </th>
                    </tr>
                </thead>
                <tbody>
                    {items.map((p, i) => (
                        <tr key={`${p.product_name}-${p.variant_name}`} className="odd:bg-muted/50">
                            <td className="rounded-l-xl px-2 py-2.5">
                                {i < 3 ? (
                                    <Medal className={cn("size-5", medal[i])} aria-label={`อันดับ ${i + 1}`} />
                                ) : (
                                    <span className="pl-1 tabular-nums text-muted-foreground">{i + 1}</span>
                                )}
                            </td>
                            <td className="px-2 py-2.5">
                                <span className="block font-medium leading-tight">{p.product_name}</span>
                                {p.variant_name && (
                                    <span className="text-xs text-muted-foreground">{p.variant_name}</span>
                                )}
                            </td>
                            <td className="px-2 py-2.5 text-right tabular-nums">
                                {p.quantity.toLocaleString("th-TH")} ชิ้น
                            </td>
                            <td className="rounded-r-xl px-2 py-2.5 text-right font-semibold tabular-nums text-success">
                                {money(p.sales_satang)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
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
                            className="flex items-center gap-3 rounded-xl px-2 py-2.5 text-sm transition hover:bg-muted/60"
                        >
                            <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{o.order_no}</span>
                                {o.created_at && (
                                    <span className="text-xs text-muted-foreground">
                                        {new Date(o.created_at).toLocaleString("th-TH", {
                                            dateStyle: "short",
                                            timeStyle: "short",
                                            timeZone: "Asia/Bangkok",
                                        })}
                                    </span>
                                )}
                            </span>
                            <Badge tone={s.tone}>{s.label}</Badge>
                            <b className="w-24 text-right tabular-nums">{money(o.amount_satang)}</b>
                        </Link>
                    </li>
                );
            })}
        </ul>
    );
}
