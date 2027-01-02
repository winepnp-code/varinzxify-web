import { Banknote, Percent, ShoppingBag, Tag, TrendingUp, Wallet } from "lucide-react";

import { DashCard, KpiCard } from "@/components/features/admin/dashboard/cards";
import { changePct, money } from "@/components/features/admin/dashboard/chart-utils";
import { PillTabs, TopProducts } from "@/components/features/admin/dashboard/charts";
import SalesPeriods from "@/components/features/admin/dashboard/sales-periods";
import TrendChart, { TrendLegend } from "@/components/features/admin/dashboard/trend-chart";
import { DataTable, ExportButton, flat, type SP, thb } from "@/components/features/admin/ui";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff, staffData } from "@/lib/auth";

export const metadata = { title: "รายงานยอดขาย" };

/**
 * รายงานยอดขาย (/admin/reports) — ระบบหน้าตาเดียวกับ Dashboard (components/features/admin/dashboard/)
 * บนลงล่าง: หัวหน้า → แถบสรุปยอดขาย วันนี้/สัปดาห์/เดือน/สะสม (sales-periods.tsx) → ปุ่มช่วงด่วน/เลือกวันเอง → การ์ดตัวเลข (เทียบช่วงก่อนหน้าความยาวเท่ากัน)
 *   → กราฟยอดขายรายวัน (เส้นประ = ช่วงก่อน) | สินค้าขายดี 5 อันดับ → ตารางรายวัน → ตารางตามสินค้า
 * ข้อมูล: API GET /admin/reports?from&to (opsService.salesReport) เรียก 2 ครั้ง = ช่วงนี้ + ช่วงก่อนหน้า
 * ต้นทุน/กำไรแสดงเฉพาะคนที่มีสิทธิ์ reports.financial (API ส่ง showCost มาให้)
 */
const TZ = "Asia/Bangkok";
const DAY = 86_400_000;
const MAX_DAYS = 366; // ช่วงยาวสุดที่ให้ดูในหน้าเดียว
const iso = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: TZ });
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
/** "YYYY-MM-DD" → เวลาเที่ยงวัน UTC (บวก/ลบวันได้ไม่เพี้ยนเพราะเขตเวลา) */
const at = (d: string) => new Date(`${d}T12:00:00Z`);
const shift = (d: string, days: number) => at(d).getTime() + days * DAY;
const add = (d: string, days: number) => new Date(shift(d, days)).toISOString().slice(0, 10);
const thaiDate = (d: string) =>
    at(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "2-digit", timeZone: "UTC" });

type Day = {
    day: string;
    orders: number;
    items: number;
    sales_satang: number;
    discount_satang: number;
    cost_satang: number | null;
};

/** เติมวันที่ไม่มียอดให้ครบทุกวัน (API ส่งมาเฉพาะวันที่มีขาย) → กราฟไม่ข้ามวัน */
function fillDays(rows: Day[], from: string, n: number): Day[] {
    const byDay = new Map(rows.map((r) => [r.day.slice(0, 10), r]));
    return Array.from({ length: n }, (_, i) => {
        const day = add(from, i);
        return (
            byDay.get(day) ?? { day, orders: 0, items: 0, sales_satang: 0, discount_satang: 0, cost_satang: 0 }
        );
    });
}

const sumOf = (rows: Day[]) =>
    rows.reduce(
        (a, d) => ({
            sales: a.sales + d.sales_satang,
            orders: a.orders + d.orders,
            discount: a.discount + d.discount_satang,
            cost: a.cost + (d.cost_satang ?? 0),
        }),
        { sales: 0, orders: 0, discount: 0, cost: 0 },
    );

export default async function AdminReports({ searchParams }: { searchParams: SP }) {
    const sp = flat(await searchParams);
    const today = iso(new Date());

    // ---- ช่วงวันที่ (กลับด้านให้ถ้ากรอกสลับ · ยาวสุด MAX_DAYS) ----
    let to = ISO_RE.test(sp.to ?? "") ? sp.to! : today;
    let from = ISO_RE.test(sp.from ?? "") ? sp.from! : add(to, -29);
    if (from > to) [from, to] = [to, from];
    if ((shift(to, 0) - shift(from, 0)) / DAY + 1 > MAX_DAYS) from = add(to, -(MAX_DAYS - 1));
    const n = Math.round((shift(to, 0) - shift(from, 0)) / DAY) + 1;
    // ช่วงก่อนหน้า = ยาวเท่ากัน ต่อท้ายก่อนวันแรก
    const prevFrom = add(from, -n);
    const prevTo = add(from, -1);

    const [r, before, periods] = await staffData("reports.read", Promise.all([
        adminApi.salesReport({ from, to }),
        adminApi.salesReport({ from: prevFrom, to: prevTo }).catch(() => null),
        // แถบสรุป 4 ช่อง (ไม่สำคัญถึงขั้นทำให้ทั้งหน้าพัง ถ้าโหลดไม่ได้ก็ซ่อนแถบ)
        adminApi.salesPeriods().catch(() => null),
    ]));
    const actor = await requireStaff("reports.read");
    const days = fillDays(r.daily as Day[], from, n);
    const prevDays = before ? fillDays(before.daily as Day[], prevFrom, n) : null;
    const sum = sumOf(days);
    const prev = prevDays ? sumOf(prevDays) : null;
    const profit = sum.sales - sum.cost;
    const prevProfit = prev ? prev.sales - prev.cost : null;
    const margin = sum.sales ? (profit / sum.sales) * 100 : null;
    const prevMargin = prev?.sales && prevProfit !== null ? (prevProfit / prev.sales) * 100 : null;
    const deltaLabel = `จาก ${n} วันก่อนหน้า`;
    const products = [...r.products].sort((a, b) => b.sales_satang - a.sales_satang);

    // ---- ปุ่มช่วงด่วน ----
    const monthStart = `${today.slice(0, 8)}01`;
    const lastMonthEnd = add(monthStart, -1);
    const lastMonthStart = `${lastMonthEnd.slice(0, 8)}01`;
    const presets = [
        { label: "7 วัน", from: add(today, -6), to: today },
        { label: "30 วัน", from: add(today, -29), to: today },
        { label: "90 วัน", from: add(today, -89), to: today },
        { label: "เดือนนี้", from: monthStart, to: today },
        { label: "เดือนก่อน", from: lastMonthStart, to: lastMonthEnd },
    ];

    const chart = days.map((d) => ({ date: d.day, sales_satang: d.sales_satang, orders: d.orders }));
    const prevChart = prevDays?.map((d) => ({ date: d.day, sales_satang: d.sales_satang, orders: d.orders }));
    const num = "text-right tabular-nums";

    return (
        <div className="vz-dash vz-font flex flex-col gap-4">
            {/* 1) หัวหน้า: ชื่อหน้า + ช่วงที่ดู | ส่งออก */}
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-x-3">
                    <h1 className="text-2xl font-semibold tracking-tight">
                        {r.showCost ? "รายงานยอดขาย ต้นทุน และกำไร" : "รายงานยอดขาย"}
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        {thaiDate(from)} – {thaiDate(to)} ({n} วัน) · นับเฉพาะคำสั่งซื้อที่ชำระแล้ว
                    </p>
                </div>
                {actor.permissions.has("orders.manage") && (
                    <ExportButton href={`/admin/export/orders?from=${from}&to=${to}`} />
                )}
            </header>

            {/* 1.5) สรุปยอดขาย วันนี้/สัปดาห์/เดือน/สะสม (คงที่ กดเพื่อเปลี่ยนช่วงด้านล่าง) */}
            {periods && <SalesPeriods periods={periods} from={from} to={to} />}

            {/* 2) ช่วงด่วน + เลือกวันเอง (ฟอร์ม GET ไม่ต้องใช้ JS) */}
            <div className="flex flex-wrap items-center gap-2">
                <PillTabs
                    items={presets.map((p) => ({
                        href: `/admin/reports?from=${p.from}&to=${p.to}`,
                        label: p.label,
                        active: p.from === from && p.to === to,
                    }))}
                />
                <form className="flex flex-wrap items-center gap-1.5 rounded-full border border-border bg-card p-1 ps-3 text-sm shadow-sm">
                    <label className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">ตั้งแต่</span>
                        <input
                            type="date"
                            name="from"
                            defaultValue={from}
                            max={today}
                            className="h-8 rounded-full bg-muted/60 px-2.5"
                        />
                    </label>
                    <label className="flex items-center gap-1.5">
                        <span className="text-muted-foreground">ถึง</span>
                        <input
                            type="date"
                            name="to"
                            defaultValue={to}
                            max={today}
                            className="h-8 rounded-full bg-muted/60 px-2.5"
                        />
                    </label>
                    <button
                        type="submit"
                        className="h-8 rounded-full bg-primary px-4 font-medium text-primary-foreground transition hover:brightness-110"
                    >
                        ดูรายงาน
                    </button>
                </form>
            </div>

            {/* 3) การ์ดตัวเลข (เทียบช่วงก่อนหน้า) */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                <KpiCard
                    id="r-sales"
                    label="ยอดขาย"
                    value={money(sum.sales)}
                    icon={Banknote}
                    delta={changePct(sum.sales, prev?.sales)}
                    deltaLabel={deltaLabel}
                    series={days.map((d) => d.sales_satang)}
                    order={0}
                />
                <KpiCard
                    id="r-orders"
                    label="คำสั่งซื้อ"
                    value={sum.orders.toLocaleString("th-TH")}
                    icon={ShoppingBag}
                    delta={changePct(sum.orders, prev?.orders)}
                    deltaLabel={deltaLabel}
                    series={days.map((d) => d.orders)}
                    order={1}
                />
                <KpiCard
                    id="r-discount"
                    label="ส่วนลดรวม"
                    value={money(sum.discount)}
                    icon={Tag}
                    delta={changePct(sum.discount, prev?.discount)}
                    deltaLabel={deltaLabel}
                    inverse
                    series={days.map((d) => d.discount_satang)}
                    order={2}
                />
                {r.showCost && (
                    <>
                        <KpiCard
                            id="r-cost"
                            label="ต้นทุน"
                            value={money(sum.cost)}
                            icon={Wallet}
                            delta={changePct(sum.cost, prev?.cost)}
                            deltaLabel={deltaLabel}
                            inverse
                            series={days.map((d) => d.cost_satang ?? 0)}
                            order={3}
                        />
                        <KpiCard
                            id="r-profit"
                            label="กำไรขั้นต้น"
                            value={money(profit)}
                            icon={TrendingUp}
                            delta={changePct(profit, prevProfit)}
                            deltaLabel={deltaLabel}
                            series={days.map((d) => Math.max(0, d.sales_satang - (d.cost_satang ?? 0)))}
                            order={4}
                        />
                        <KpiCard
                            id="r-margin"
                            label="อัตรากำไร"
                            value={margin === null ? "—" : `${margin.toFixed(1)}%`}
                            icon={Percent}
                            delta={margin === null ? null : changePct(margin, prevMargin)}
                            deltaLabel={deltaLabel}
                            meter={margin === null ? 0 : Math.max(0, margin) / 100}
                            order={5}
                        />
                    </>
                )}
            </div>

            {/* 4) กราฟยอดขายรายวัน | สินค้าขายดี */}
            <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_24rem]">
                <DashCard
                    title="ยอดขายรายวัน"
                    hint="ชี้ที่กราฟเพื่อดูยอดแต่ละวัน · เส้นประ = ช่วงก่อนหน้าที่ยาวเท่ากัน"
                    extra={prevChart ? <TrendLegend /> : undefined}
                    order={6}
                >
                    <TrendChart data={chart} prev={prevChart} />
                </DashCard>
                <DashCard
                    title="สินค้าขายดี"
                    hint="5 อันดับแรก · เรียงตามยอดขาย"
                    action={products.length > 5 ? { href: "#by-product", label: "ดูทั้งหมด ↓" } : undefined}
                    order={7}
                >
                    <TopProducts items={products.slice(0, 5)} />
                </DashCard>
            </div>

            {/* 5) ตารางรายวัน (ล่าสุดขึ้นก่อน เฉพาะวันที่มีขาย) */}
            <DashCard title="รายวัน" hint="เฉพาะวันที่มียอดขาย · ล่าสุดขึ้นก่อน" order={8}>
                <DataTable
                    rows={[...r.daily].reverse()}
                    empty="ไม่มียอดขายในช่วงนี้"
                    columns={[
                        { label: "วันที่", cell: (d) => thaiDate(d.day.slice(0, 10)) },
                        { label: "คำสั่งซื้อ", cell: (d) => d.orders.toLocaleString("th-TH"), className: num },
                        { label: "ชิ้น", cell: (d) => d.items.toLocaleString("th-TH"), className: num },
                        { label: "ยอดขาย", cell: (d) => <b>{thb(d.sales_satang)}</b>, className: num },
                        { label: "ส่วนลด", cell: (d) => thb(d.discount_satang), className: num },
                        ...(r.showCost
                            ? [
                                  {
                                      label: "ต้นทุน",
                                      cell: (d: (typeof r.daily)[number]) => thb(d.cost_satang),
                                      className: num,
                                  },
                                  {
                                      label: "กำไร",
                                      cell: (d: (typeof r.daily)[number]) => thb(d.sales_satang - (d.cost_satang ?? 0)),
                                      className: num,
                                  },
                              ]
                            : []),
                    ]}
                />
            </DashCard>

            {/* 6) ตารางตามสินค้า (เรียงตามยอดขาย + สัดส่วน) */}
            <div id="by-product" className="scroll-mt-6">
                <DashCard title="ตามสินค้า" hint="เรียงตามยอดขาย · สัดส่วน = % ของยอดขายรวมช่วงนี้" order={9}>
                    <DataTable
                        rows={products}
                        empty="ไม่มียอดขายในช่วงนี้"
                        columns={[
                            {
                                label: "สินค้า",
                                cell: (p) => (
                                    <>
                                        <span className="font-medium">{p.product_name}</span>
                                        {p.variant_name && (
                                            <span className="text-muted-foreground"> · {p.variant_name}</span>
                                        )}
                                    </>
                                ),
                            },
                            { label: "จำนวน", cell: (p) => p.quantity.toLocaleString("th-TH"), className: num },
                            { label: "ยอดขาย", cell: (p) => <b>{thb(p.sales_satang)}</b>, className: num },
                            {
                                label: "สัดส่วน",
                                cell: (p) => (
                                    <span className="inline-flex items-center gap-2">
                                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                                            <span
                                                className="block h-full rounded-full"
                                                style={{
                                                    width: `${sum.sales ? Math.max(2, (p.sales_satang / sum.sales) * 100) : 0}%`,
                                                    background: "var(--vz-c1)",
                                                }}
                                            />
                                        </span>
                                        <span className="w-10 text-right">
                                            {sum.sales ? Math.round((p.sales_satang / sum.sales) * 100) : 0}%
                                        </span>
                                    </span>
                                ),
                                className: num,
                            },
                            ...(r.showCost
                                ? [
                                      {
                                          label: "ต้นทุน",
                                          cell: (p: (typeof r.products)[number]) => thb(p.cost_satang),
                                          className: num,
                                      },
                                      {
                                          label: "กำไร",
                                          cell: (p: (typeof r.products)[number]) =>
                                              thb(p.sales_satang - (p.cost_satang ?? 0)),
                                          className: num,
                                      },
                                  ]
                                : []),
                        ]}
                    />
                </DashCard>
            </div>
        </div>
    );
}
