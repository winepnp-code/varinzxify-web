import Link from "next/link";

import type { gameTopupApi } from "@/lib/api/endpoints";
import { formatTHB } from "@/lib/validators/money";
import { cn } from "@/lib/utils";

type Report = Awaited<ReturnType<typeof gameTopupApi.report>>;

// ชื่อชนิดรายการ (products.kind ของ wePAY)
const KIND_LABEL: Record<string, string> = { game: "เติมเกม", mobile: "มือถือ", card: "บัตร", bill: "บิล" };

// เงินแบบมีเครื่องหมายลบได้ (กำไรติดลบ) — formatTHB รับเฉพาะค่าบวก
const money = (satang: number) => (satang < 0 ? `-${formatTHB(-satang)}` : formatTHB(satang));

/**
 * การ์ด "กำไรเติมเกม" ในหน้า /admin/game-topup (เฉพาะสิทธิ์ reports.financial)
 *   ข้อมูล: API GET /admin/game-topup/report?days= → varinzxify-api/src/modules/game-topup/game-topup.report.ts
 *   ยอดขาย = ที่ลูกค้าจ่ายจริงของรายการสำเร็จ · ทุน = ราคาส่ง wePAY · คืนเงิน = เข้ากระเป๋าลูกค้าแล้ว
 */
export default function GameTopupReport({ report, days, tab }: { report: Report; days: number; tab: string }) {
    const t = report.totals;
    const tiles = [
        { label: "ยอดขาย (สำเร็จ)", value: money(t.revenue_satang) },
        { label: "ทุน wePAY", value: money(t.cost_satang) },
        { label: "กำไรขั้นต้น", value: money(t.profit_satang), tone: t.profit_satang < 0 ? "bad" : "good" },
        { label: "คืนเงินลูกค้า", value: money(t.refunded_satang) },
    ];
    return (
        <section aria-labelledby="topup-report" className="mt-6 space-y-3 rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 id="topup-report" className="font-medium">
                    กำไรเติมเกม · มือถือ · บัตร
                </h2>
                {/* ช่วงวัน ?days= (เก็บแท็บเดิมไว้ด้วย) */}
                <nav aria-label="ช่วงเวลารายงาน" className="flex gap-1 text-sm">
                    {[7, 30, 90].map((d) => (
                        <Link
                            key={d}
                            href={`?tab=${tab}&days=${d}`}
                            aria-current={d === days ? "page" : undefined}
                            className={cn(
                                "rounded-full border px-3 py-1",
                                d === days ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50",
                            )}
                        >
                            {d} วัน
                        </Link>
                    ))}
                </nav>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {tiles.map((x) => (
                    <div key={x.label} className="rounded-xl border border-border p-3">
                        <p className="text-xs text-muted-foreground">{x.label}</p>
                        <p
                            className={cn(
                                "text-xl font-semibold",
                                x.tone === "good" && "text-success",
                                x.tone === "bad" && "text-destructive",
                            )}
                        >
                            {x.value}
                        </p>
                    </div>
                ))}
            </div>
            <p className="text-xs text-muted-foreground">
                สำเร็จ {t.succeeded} · คืนเงิน {t.refunded} · ยังไม่จบ {t.pending} รายการ ({report.from} ถึง {report.to} เวลาไทย ·
                ไม่นับคำสั่งซื้อทดสอบ)
            </p>

            {report.rows.length === 0 ? (
                <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
                    ยังไม่มีรายการในช่วงนี้
                </p>
            ) : (
                <div className="overflow-x-auto">
                    {/* มือถือ: แต่ละวันเป็นการ์ด (vz-card-table ใน styles/globals.css) */}
                    <table className="vz-card-table w-full text-sm">
                        <thead className="text-left text-xs text-muted-foreground">
                            <tr>
                                <th className="py-1 pr-3 font-normal">วันที่</th>
                                <th className="py-1 pr-3 font-normal">ชนิด</th>
                                <th className="py-1 pr-3 text-right font-normal">สำเร็จ</th>
                                <th className="py-1 pr-3 text-right font-normal">ยอดขาย</th>
                                <th className="py-1 pr-3 text-right font-normal">ทุน</th>
                                <th className="py-1 pr-3 text-right font-normal">กำไร</th>
                                <th className="py-1 pr-3 text-right font-normal">คืนเงิน</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                            {report.rows.map((r) => (
                                <tr key={`${r.day}-${r.kind}`}>
                                    <td className="py-1 pr-3">
                                        {new Date(`${r.day}T00:00:00`).toLocaleDateString("th-TH", { dateStyle: "medium" })}
                                    </td>
                                    <td className="py-1 pr-3" data-label="ชนิด">{KIND_LABEL[r.kind] ?? r.kind}</td>
                                    <td className="py-1 pr-3 text-right" data-label="สำเร็จ">
                                        {r.succeeded}
                                        {r.pending > 0 && <span className="text-muted-foreground"> (+{r.pending} รอ)</span>}
                                    </td>
                                    <td className="py-1 pr-3 text-right" data-label="ยอดขาย">{money(r.revenue_satang)}</td>
                                    <td className="py-1 pr-3 text-right" data-label="ทุน">{money(r.cost_satang)}</td>
                                    <td data-label="กำไร" className={cn("py-1 pr-3 text-right", r.profit_satang < 0 && "text-destructive")}>
                                        {money(r.profit_satang)}
                                    </td>
                                    <td className="py-1 pr-3 text-right" data-label="คืนเงิน">
                                        {r.refunded > 0 ? `${money(r.refunded_satang)} (${r.refunded})` : "-"}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
