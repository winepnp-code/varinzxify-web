import { Banknote, CalendarRange, Plus, ShoppingBag, TrendingUp, UserPlus } from "lucide-react";
import Link from "next/link";

import AutoRefresh from "@/components/features/admin/auto-refresh";
import { DashCard, Delta, KpiCard } from "@/components/features/admin/dashboard/cards";
import { changePct, money } from "@/components/features/admin/dashboard/chart-utils";
import {
    MonthBars,
    RangeTabs,
    RecentOrders,
    SalesBars,
    TopProducts,
} from "@/components/features/admin/dashboard/charts";
import SalesDonut from "@/components/features/admin/dashboard/sales-donut";
import TaxRequestCard from "@/components/features/admin/tax-request-card";
import { Worklist, WorkSummary } from "@/components/features/admin/worklist";
import { EmptyState } from "@/components/ui/states";
import { adminApi, taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { demoMode } from "@/lib/data";

/**
 * Dashboard หลังบ้าน (/admin) — ออกแบบตามภาพอ้างอิงของเจ้าของ ใช้สีธีมร้าน (โหมดมืด/สว่างตามธีม)
 * บนลงล่าง: หัวหน้า (ช่วง 7/14/30 วัน) → แถบงานค้าง → การ์ดตัวเลข 4 ใบ (กราฟคลื่น)
 *   → ยอดขายรายวัน | ยอดขายเดือนนี้ → สินค้าขายดี | ยอดรายเดือน → ออเดอร์ล่าสุด | กราฟวงกลมสัดส่วน
 *   → คำขอใบกำกับภาษี (ตรวจได้ในหน้านี้ tax-request-card.tsx) → รายการงานค้างทั้งหมด (worklist.tsx)
 * ข้อมูล: API /admin/dashboard (วันนี้ + เมื่อวาน) · /admin/sales-series · /admin/reports · /admin/sales-mix
 *   · /admin/worklist · /admin/orders · /admin/tax/requests — แสดงตามสิทธิ์ของพนักงาน
 * กราฟ/การ์ด: components/features/admin/dashboard/
 */
const RANGES = [7, 14, 30];
const iso = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
const DAY = 86_400_000;

export default async function AdminDashboard({
    searchParams,
}: {
    searchParams: Promise<{ denied?: string; range?: string }>;
}) {
    const actor = await requireStaff();
    const { denied, range: rangeParam } = await searchParams;
    if (demoMode) return <EmptyState title="โหมดตัวอย่าง" hint="ตั้งค่า Supabase เพื่อดูข้อมูลจริง" />;
    const can = (p: Parameters<typeof actor.permissions.has>[0]) => actor.permissions.has(p);
    const reports = can("reports.read");
    const range = RANGES.includes(Number(rangeParam)) ? Number(rangeParam) : 14;
    const TAX_SHOW = 4; // แสดงการ์ดรอตรวจบน Dashboard สูงสุดกี่ใบ

    const now = new Date();
    const today = iso(now);
    // ยอดรายเดือน 6 เดือน: ตั้งแต่วันที่ 1 ของ 5 เดือนก่อน
    const [y, m] = today.split("-").map(Number) as [number, number];
    const sixMonthsFrom = iso(new Date(Date.UTC(y, m - 6, 1, 12)));

    const [sections, stats, yesterday, series, rangeReport, longReport, mix, recent, tax] = await Promise.all([
        adminApi.worklist(),
        reports ? adminApi.dashboard() : null,
        reports ? adminApi.dashboard(iso(new Date(now.getTime() - DAY))).catch(() => null) : null,
        reports ? adminApi.salesSeries(30) : null,
        reports ? adminApi.salesReport({ from: iso(new Date(now.getTime() - (range - 1) * DAY)), to: today }) : null,
        reports ? adminApi.salesReport({ from: sixMonthsFrom, to: today }) : null,
        reports ? adminApi.salesMix(range).catch(() => null) : null,
        can("orders.manage") ? adminApi.orders({ pageSize: 6 }) : { items: [] },
        // คำขอใบกำกับภาษีรอตรวจ → API GET /admin/tax/requests?status=pending (สิทธิ์ payments.manage)
        can("payments.manage") ? taxApi.queue("pending") : null,
    ]);

    // ---- คำนวณตัวเลขจากข้อมูลที่ได้ ----
    const last14 = series?.slice(-14) ?? [];
    const daily = longReport?.daily ?? [];
    const profitSeries = longReport?.showCost
        ? daily.slice(-14).map((d) => Math.max(0, d.sales_satang - (d.cost_satang ?? 0)))
        : undefined;
    // ยอดรายเดือน (รวมรายวันเป็นรายเดือน ครบ 6 เดือนแม้เดือนที่ไม่มียอด)
    const months = Array.from({ length: 6 }, (_, i) => iso(new Date(Date.UTC(y, m - 6 + i, 1, 12))).slice(0, 7));
    const monthly = months.map((month) => ({
        month,
        sales_satang: daily.filter((d) => d.day.startsWith(month)).reduce((n, d) => n + d.sales_satang, 0),
    }));
    // เดือนนี้ เทียบช่วงเดียวกันของเดือนก่อน (วันที่ 1 ถึงวันนี้)
    const dayOfMonth = Number(today.slice(8));
    const thisMonth = monthly[5]?.sales_satang ?? 0;
    const lastMonthSame = daily
        .filter((d) => d.day.startsWith(months[4]!) && Number(d.day.slice(8)) <= dayOfMonth)
        .reduce((n, d) => n + d.sales_satang, 0);
    const top = [...(rangeReport?.products ?? [])].sort((a, b) => b.sales_satang - a.sales_satang).slice(0, 5);
    const thaiToday = now.toLocaleDateString("th-TH", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Bangkok",
    });

    return (
        <div className="vz-dash flex flex-col gap-6">
            {denied && (
                <p role="alert" className="rounded-xl bg-warning/15 px-4 py-2 text-sm text-warning">
                    บัญชีนี้ไม่มีสิทธิ์เข้าเมนูนั้น หากต้องการสิทธิ์เพิ่มให้ติดต่อ Super Admin
                </p>
            )}

            {/* หัวหน้า */}
            <header className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p className="text-sm text-muted-foreground">{thaiToday}</p>
                    <h1 className="text-3xl font-semibold tracking-tight">Dashboard</h1>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {reports && <RangeTabs value={range} options={RANGES} />}
                    <AutoRefresh seconds={60} />
                    {can("products.manage") && (
                        <Link
                            href="/admin/products/new"
                            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:brightness-110"
                        >
                            เพิ่มสินค้า <Plus className="size-4" aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </header>

            {/* แถบงานค้าง (กดแล้วเลื่อนไปรายการด้านล่าง) */}
            {sections.length > 0 && <WorkSummary sections={sections} />}

            {/* การ์ดตัวเลข 4 ใบ */}
            {stats && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <KpiCard
                        id="sales"
                        label="ยอดขายวันนี้"
                        value={money(stats.sales_satang)}
                        icon={Banknote}
                        color={0}
                        delta={changePct(stats.sales_satang, yesterday?.sales_satang)}
                        series={last14.map((d) => d.sales_satang)}
                        order={0}
                    />
                    <KpiCard
                        id="orders"
                        label="คำสั่งซื้อวันนี้"
                        value={stats.orders.toLocaleString("th-TH")}
                        icon={ShoppingBag}
                        color={1}
                        delta={changePct(stats.orders, yesterday?.orders)}
                        series={last14.map((d) => d.orders)}
                        order={1}
                    />
                    <KpiCard
                        id="profit"
                        label="กำไรขั้นต้นวันนี้"
                        value={stats.gross_profit_satang === null ? "—" : money(stats.gross_profit_satang)}
                        icon={TrendingUp}
                        color={2}
                        delta={
                            stats.gross_profit_satang === null
                                ? null
                                : changePct(stats.gross_profit_satang, yesterday?.gross_profit_satang)
                        }
                        series={profitSeries}
                        meter={0}
                        order={2}
                    />
                    <KpiCard
                        id="members"
                        label="สมาชิกใหม่วันนี้"
                        value={stats.new_members.toLocaleString("th-TH")}
                        icon={UserPlus}
                        color={3}
                        delta={changePct(stats.new_members, yesterday?.new_members)}
                        meter={stats.new_members / Math.max(stats.new_members, yesterday?.new_members ?? 0, 1)}
                        order={3}
                    />
                </div>
            )}

            {series && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    <DashCard
                        title={`ยอดขาย ${range} วันล่าสุด`}
                        hint="นับเฉพาะคำสั่งซื้อที่ชำระแล้ว · ชี้ที่แท่งเพื่อดูยอด"
                        action={{ href: "/admin/reports", label: "ดูรายงาน →" }}
                        order={4}
                    >
                        <SalesBars data={series.slice(-range)} />
                    </DashCard>
                    <DashCard
                        title="ยอดขายเดือนนี้"
                        hint={`1 – ${dayOfMonth} ${now.toLocaleDateString("th-TH", { month: "long", timeZone: "Asia/Bangkok" })}`}
                        order={5}
                    >
                        <div className="flex flex-1 flex-col items-center justify-center gap-3 py-4 text-center">
                            <span
                                className="grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary"
                                aria-hidden="true"
                            >
                                <CalendarRange className="size-6" />
                            </span>
                            <p className="font-display text-4xl font-semibold tabular-nums text-primary">
                                {money(thisMonth)}
                            </p>
                            <Delta pct={changePct(thisMonth, lastMonthSame)} label="จากช่วงเดียวกันเดือนก่อน" />
                            <Link
                                href="/admin/reports"
                                className="mt-2 rounded-xl border border-border px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
                            >
                                ดูรายงานยอดขาย
                            </Link>
                        </div>
                    </DashCard>
                </div>
            )}

            {rangeReport && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    <DashCard
                        title="สินค้าขายดี"
                        hint={`${range} วันล่าสุด · เรียงตามยอดขาย`}
                        action={{ href: "/admin/reports", label: "ดูทั้งหมด →" }}
                        order={6}
                    >
                        <TopProducts items={top} />
                    </DashCard>
                    <DashCard title="ยอดขายรายเดือน" hint="6 เดือนล่าสุด" order={7}>
                        <MonthBars data={monthly} />
                    </DashCard>
                </div>
            )}

            {(recent.items.length > 0 || mix) && (
                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                    {recent.items.length > 0 && (
                        <DashCard
                            title="ออเดอร์ล่าสุด"
                            action={{ href: "/admin/orders", label: "ดูทั้งหมด →" }}
                            order={8}
                            className={mix ? undefined : "xl:col-span-2"}
                        >
                            <RecentOrders
                                items={
                                    recent.items as {
                                        id: string;
                                        order_no: string;
                                        status: string;
                                        amount_satang: number;
                                        created_at?: string;
                                    }[]
                                }
                            />
                        </DashCard>
                    )}
                    {mix && (
                        <DashCard
                            title="สัดส่วนยอดขาย"
                            hint={`${range} วันล่าสุด`}
                            order={9}
                            className={recent.items.length > 0 ? undefined : "xl:col-start-2"}
                        >
                            <SalesDonut byKind={mix.by_kind} byPayment={mix.by_payment} />
                        </DashCard>
                    )}
                </div>
            )}

            {tax && tax.items.length > 0 && (
                <section aria-labelledby="tax-requests" className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-end justify-between gap-2">
                        <div>
                            <h2 id="tax-requests" className="text-xl">
                                คำขอใบกำกับภาษี <span className="text-primary">({tax.items.length} รอตรวจ)</span>
                            </h2>
                            <p className="text-sm text-muted-foreground">
                                ตรวจชื่อ เลขผู้เสียภาษี และที่อยู่ แล้วกดอนุมัติได้เลย — อนุมัติแล้วออกเลขที่จริงทันที
                            </p>
                        </div>
                        <a href="/admin/tax-requests?status=approved" className="text-sm text-primary hover:underline">
                            ดูทั้งหมด / ประวัติ →
                        </a>
                    </div>
                    <ul className="grid gap-4 lg:grid-cols-2">
                        {tax.items.slice(0, TAX_SHOW).map((r) => (
                            <TaxRequestCard key={r.id} r={r} itemNames={tax.item_names} />
                        ))}
                    </ul>
                    {tax.items.length > TAX_SHOW && (
                        <a
                            href="/admin/tax-requests?status=pending"
                            className="self-start text-sm text-primary hover:underline"
                        >
                            ดูอีก {tax.items.length - TAX_SHOW} รายการที่รอตรวจ →
                        </a>
                    )}
                </section>
            )}

            {/* รายการงานค้างทั้งหมด (กดไปจัดการได้ทันที จัดการเสร็จแล้วหายเอง) */}
            {sections.length > 0 ? (
                <section aria-labelledby="work-all" className="flex flex-col gap-3">
                    <div>
                        <h2 id="work-all" className="text-xl">
                            งานที่ต้องจัดการ
                        </h2>
                        <p className="text-sm text-muted-foreground">กดรายการเพื่อไปจัดการ เสร็จแล้วรายการหายเอง</p>
                    </div>
                    <Worklist sections={sections} />
                </section>
            ) : (
                !stats && <EmptyState title="ยินดีต้อนรับสู่หลังบ้าน" hint="เลือกเมนูด้านซ้ายที่บัญชีของคุณมีสิทธิ์ใช้งาน" />
            )}
        </div>
    );
}
