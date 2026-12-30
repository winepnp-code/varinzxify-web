import { Banknote, ChevronDown, Plus, ShoppingBag, TrendingUp, UserPlus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import AutoRefresh from "@/components/features/admin/auto-refresh";
import { DashCard, Delta, KpiCard } from "@/components/features/admin/dashboard/cards";
import { changePct, money } from "@/components/features/admin/dashboard/chart-utils";
import { MonthBars, RangeTabs, RecentOrders, TopProducts } from "@/components/features/admin/dashboard/charts";
import SalesDonut from "@/components/features/admin/dashboard/sales-donut";
import ShopSummary from "@/components/features/admin/dashboard/shop-summary";
import TrendChart, { TrendLegend } from "@/components/features/admin/dashboard/trend-chart";
import WepayBalance, { WepayBalanceLoading } from "@/components/features/admin/dashboard/wepay-balance";
import TaxRequestCard from "@/components/features/admin/tax-request-card";
import { Worklist, WorkSummary } from "@/components/features/admin/worklist";
import { EmptyState } from "@/components/ui/states";
import { adminApi, taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { topupClosed } from "@/lib/channels";
import { demoMode, getSettings } from "@/lib/data";

/**
 * Dashboard หลังบ้าน (/admin) — เรียงตามความสำคัญ ภาพรวมจบในจอเดียว ใช้สีธีมร้าน (โหมดมืด/สว่างตามธีม)
 * บนลงล่าง: 1 หัวหน้า (ช่วง 7/14/30 วัน) → 2 แถบงานค้างบรรทัดเดียว → 3 ภาพรวมร้าน + ตัวเลขวันนี้
 *   → 4 แนวโน้มยอดขายเทียบช่วงก่อน (trend-chart.tsx) | ออเดอร์ล่าสุด
 *   → 5 สินค้าขายดี | สัดส่วนยอดขาย | ยอดรายเดือน
 *   → 6 (พับไว้) คำขอใบกำกับภาษี (tax-request-card.tsx) + รายการงานค้างทั้งหมด (worklist.tsx)
 *      เปิดเองเมื่อมี ?work=1 (ลิงก์จากแถบงานค้าง)
 * ข้อมูล: API /admin/dashboard (วันนี้ + เมื่อวาน) · /admin/sales-series · /admin/reports · /admin/sales-mix
 *   · /admin/game-topup/provider (ยอดเงิน wePAY → wepay-balance.tsx)
 *   · /admin/worklist · /admin/orders · /admin/tax/requests — แสดงตามสิทธิ์ของพนักงาน
 * กราฟ/การ์ด: components/features/admin/dashboard/
 */
const RANGES = [7, 14, 30];
const DEFAULT_RANGE = 30; // เปิดหน้าครั้งแรกดู 30 วันก่อน (เลือก 7/14 วันได้ที่ปุ่มด้านบน)
const iso = (d: Date) => d.toLocaleDateString("sv-SE", { timeZone: "Asia/Bangkok" });
const DAY = 86_400_000;

export default async function AdminDashboard({
    searchParams,
}: {
    searchParams: Promise<{ denied?: string; range?: string; work?: string }>;
}) {
    const actor = await requireStaff();
    const { denied, range: rangeParam, work } = await searchParams;
    const workOpen = work === "1";
    if (demoMode) return <EmptyState title="โหมดตัวอย่าง" hint="ตั้งค่า Supabase เพื่อดูข้อมูลจริง" />;
    const can = (p: Parameters<typeof actor.permissions.has>[0]) => actor.permissions.has(p);
    const reports = can("reports.read");
    const range = RANGES.includes(Number(rangeParam)) ? Number(rangeParam) : DEFAULT_RANGE;
    const TAX_SHOW = 4; // แสดงการ์ดรอตรวจบน Dashboard สูงสุดกี่ใบ

    const now = new Date();
    const today = iso(now);
    // ยอดรายเดือน 6 เดือน: ตั้งแต่วันที่ 1 ของ 5 เดือนก่อน
    const [y, m] = today.split("-").map(Number) as [number, number];
    const sixMonthsFrom = iso(new Date(Date.UTC(y, m - 6, 1, 12)));

    const [sections, summary, stats, yesterday, series, rangeReport, longReport, mix, recent, tax] = await Promise.all([
        adminApi.worklist(),
        reports ? adminApi.dashboardSummary().catch(() => null) : null,
        reports ? adminApi.dashboard() : null,
        reports ? adminApi.dashboard(iso(new Date(now.getTime() - DAY))).catch(() => null) : null,
        // 60 วัน = ช่วงที่เลือก + ช่วงก่อนหน้าเท่ากัน (ไว้เทียบในกราฟแนวโน้ม)
        reports ? adminApi.salesSeries(RANGES.at(-1)! * 2) : null,
        reports ? adminApi.salesReport({ from: iso(new Date(now.getTime() - (range - 1) * DAY)), to: today }) : null,
        reports ? adminApi.salesReport({ from: sixMonthsFrom, to: today }) : null,
        reports ? adminApi.salesMix(range).catch(() => null) : null,
        can("orders.manage") ? adminApi.orders({ pageSize: 5 }) : { items: [] },
        // คำขอใบกำกับภาษีรอตรวจ → API GET /admin/tax/requests?status=pending (สิทธิ์ payments.manage)
        can("payments.manage") ? taxApi.queue("pending") : null,
    ]);

    // ---- คำนวณตัวเลขจากข้อมูลที่ได้ ----
    const last14 = series?.slice(-14) ?? [];
    const cur = series?.slice(-range) ?? [];
    const prev = series?.slice(-range * 2, -range) ?? [];
    const curTotal = cur.reduce((n, d) => n + d.sales_satang, 0);
    const prevTotal = prev.reduce((n, d) => n + d.sales_satang, 0);
    const taxCount = tax?.items.length ?? 0;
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
        <div className="vz-dash vz-font flex flex-col gap-4">
            {denied && (
                <p role="alert" className="rounded-xl bg-warning/15 px-4 py-2 text-sm text-warning">
                    บัญชีนี้ไม่มีสิทธิ์เข้าเมนูนั้น หากต้องการสิทธิ์เพิ่มให้ติดต่อ Super Admin
                </p>
            )}

            {/* 1) หัวหน้า: ชื่อหน้า + วันที่ | ช่วงเวลา · รีเฟรช · เพิ่มสินค้า */}
            <header className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-baseline gap-x-3">
                    <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">{thaiToday}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {reports && <RangeTabs value={range} options={RANGES} />}
                    <AutoRefresh seconds={60} label="รีเฟรชรายงานและงานค้าง" />
                    {can("products.manage") && (
                        <Link
                            href="/admin/products/new"
                            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition hover:brightness-110"
                        >
                            เพิ่มสินค้า <Plus className="size-4" aria-hidden="true" />
                        </Link>
                    )}
                </div>
            </header>

            {/* 2) งานค้าง (บรรทัดเดียว) — กดแล้วเปิดรายละเอียดด้านล่างสุด */}
            {(sections.length > 0 || taxCount > 0) && (
                <WorkSummary
                    sections={sections}
                    base={`/admin?range=${range}&work=1`}
                    extra={
                        tax
                            ? [{ key: "tax", title: "ใบกำกับภาษีรอตรวจ", total: taxCount, icon: "receipt" }]
                            : undefined
                    }
                />
            )}

            {/* 3) ภาพรวมร้านและยอดเติมเงินปัจจุบัน ตามด้วยยอดขายวันนี้ */}
            {reports && (summary ? (
                <ShopSummary
                    summary={summary}
                    viewerId={actor.userId}
                    canRead={can("customers.read")}
                    canEdit={can("customers.manage") || can("wallet.manage")}
                    canCheckTopups={can("payments.manage") || can("wallet.manage")}
                />
            ) : (
                <p role="status" className="text-sm text-muted-foreground">
                    โหลดรายงานภาพรวมร้านไม่ได้ กรุณากดรีเฟรชอีกครั้ง
                </p>
            ))}
            {/* ยอดเงินร้านใน wePAY (ถามสด อาจช้า → โหลดแยก ไม่ให้หน้ารอ) */}
            {can("orders.manage") && !topupClosed(await getSettings()) && (
                <Suspense fallback={<WepayBalanceLoading />}>
                    <WepayBalance />
                </Suspense>
            )}
            {stats && (
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                    <KpiCard
                        id="sales"
                        label="ยอดขายวันนี้"
                        value={money(stats.sales_satang)}
                        icon={Banknote}
                        delta={changePct(stats.sales_satang, yesterday?.sales_satang)}
                        series={last14.map((d) => d.sales_satang)}
                        order={0}
                    />
                    <KpiCard
                        id="orders"
                        label="คำสั่งซื้อวันนี้"
                        value={stats.orders.toLocaleString("th-TH")}
                        icon={ShoppingBag}
                        delta={changePct(stats.orders, yesterday?.orders)}
                        series={last14.map((d) => d.orders)}
                        order={1}
                    />
                    <KpiCard
                        id="profit"
                        label="กำไรขั้นต้นวันนี้"
                        value={stats.gross_profit_satang === null ? "—" : money(stats.gross_profit_satang)}
                        icon={TrendingUp}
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
                        delta={changePct(stats.new_members, yesterday?.new_members)}
                        meter={stats.new_members / Math.max(stats.new_members, yesterday?.new_members ?? 0, 1)}
                        order={3}
                    />
                </div>
            )}

            {/* 4) แนวโน้มยอดขาย (เทียบช่วงก่อน) | ออเดอร์ล่าสุด */}
            {(series || recent.items.length > 0) && (
                <div className="grid grid-cols-1 gap-3 xl:grid-cols-[minmax(0,1fr)_24rem]">
                    {series && (
                        <DashCard
                            title={`ยอดขาย ${range} วันล่าสุด`}
                            hint="นับเฉพาะคำสั่งซื้อที่ชำระแล้ว · ชี้ที่กราฟเพื่อดูยอดรายวัน"
                            action={{ href: "/admin/reports", label: "รายงาน →" }}
                            order={4}
                            className={recent.items.length > 0 ? undefined : "xl:col-span-2"}
                        >
                            <dl className="mb-2 flex flex-wrap items-end gap-x-8 gap-y-2">
                                <div className="flex flex-col gap-0.5">
                                    <dt className="text-xs text-muted-foreground">ยอดรวม</dt>
                                    <dd className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                                        <span className="font-display text-2xl font-semibold leading-snug tabular-nums">
                                            {money(curTotal)}
                                        </span>
                                        <Delta pct={changePct(curTotal, prevTotal)} label={`จาก ${range} วันก่อนหน้า`} />
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">เฉลี่ย/วัน</dt>
                                    <dd className="text-lg font-semibold tabular-nums">
                                        {money(Math.round(curTotal / Math.max(cur.length, 1)))}
                                    </dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-muted-foreground">ออเดอร์</dt>
                                    <dd className="text-lg font-semibold tabular-nums">
                                        {cur.reduce((n, d) => n + d.orders, 0).toLocaleString("th-TH")}
                                    </dd>
                                </div>
                                {/* คำอธิบายเส้น อยู่ขวาสุดของแถวสรุป (ไม่เบียดหัวการ์ด) */}
                                <div className="ms-auto self-end">
                                    <TrendLegend />
                                </div>
                            </dl>
                            <TrendChart data={cur} prev={prev.length === cur.length ? prev : undefined} />
                        </DashCard>
                    )}
                    {recent.items.length > 0 && (
                        <DashCard
                            title="ออเดอร์ล่าสุด"
                            action={{ href: "/admin/orders", label: "ดูทั้งหมด →" }}
                            order={5}
                            className={series ? undefined : "xl:col-span-2"}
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
                </div>
            )}

            {/* 5) สินค้าขายดี | สัดส่วนยอดขาย | ยอดรายเดือน */}
            {rangeReport && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                    <DashCard
                        title="สินค้าขายดี"
                        hint={`${range} วันล่าสุด`}
                        action={{ href: "/admin/reports", label: "ดูทั้งหมด →" }}
                        order={6}
                    >
                        <TopProducts items={top} />
                    </DashCard>
                    {mix && (
                        <DashCard title="สัดส่วนยอดขาย" hint={`${range} วันล่าสุด`} order={7}>
                            <SalesDonut byKind={mix.by_kind} byPayment={mix.by_payment} />
                        </DashCard>
                    )}
                    <DashCard title="ยอดขายรายเดือน" hint="6 เดือนล่าสุด" order={8}>
                        {/* เดือนนี้ เทียบช่วงเดียวกันของเดือนก่อน (วันที่ 1 ถึงวันนี้) */}
                        <div className="mb-2.5 rounded-xl bg-muted/60 px-3 py-1.5">
                            <p className="text-xs text-muted-foreground">เดือนนี้ (วันที่ 1–{dayOfMonth})</p>
                            <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                <b className="font-display text-base tabular-nums">{money(thisMonth)}</b>
                                <Delta pct={changePct(thisMonth, lastMonthSame)} label="จากเดือนก่อน" />
                            </p>
                        </div>
                        <MonthBars data={monthly} />
                    </DashCard>
                </div>
            )}

            {/* 6) รายละเอียดงานค้าง + คำขอใบกำกับภาษี (พับไว้ กดป้ายงานค้างด้านบนแล้วเปิดเอง) */}
            {(sections.length > 0 || taxCount > 0) && (
                <details
                    id="work-all"
                    open={workOpen || !stats}
                    className="group rounded-2xl border border-border bg-card shadow-sm"
                >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 [&::-webkit-details-marker]:hidden">
                        <span>
                            <span className="block text-[15px] font-semibold">รายละเอียดงานที่ต้องจัดการ</span>
                            <span className="text-xs text-muted-foreground">
                                กดรายการเพื่อไปจัดการ เสร็จแล้วรายการหายเอง
                            </span>
                        </span>
                        <ChevronDown
                            className="size-5 shrink-0 text-muted-foreground transition group-open:rotate-180"
                            aria-hidden="true"
                        />
                    </summary>
                    <div className="flex flex-col gap-6 border-t border-border p-4">
                        {tax && taxCount > 0 && (
                            <section id="work-tax" aria-labelledby="tax-requests" className="flex scroll-mt-6 flex-col gap-3">
                                <div className="flex flex-wrap items-end justify-between gap-2">
                                    <div>
                                        <h2 id="tax-requests" className="text-base font-semibold">
                                            คำขอใบกำกับภาษี <span className="text-primary">({taxCount} รอตรวจ)</span>
                                        </h2>
                                        <p className="text-xs text-muted-foreground">
                                            ตรวจชื่อ เลขผู้เสียภาษี และที่อยู่ แล้วกดอนุมัติได้เลย — อนุมัติแล้วออกเลขที่จริงทันที
                                        </p>
                                    </div>
                                    <a
                                        href="/admin/tax?tab=requests&status=approved"
                                        className="text-xs text-primary hover:underline"
                                    >
                                        ดูทั้งหมด / ประวัติ →
                                    </a>
                                </div>
                                <ul className="grid gap-4 lg:grid-cols-2">
                                    {tax.items.slice(0, TAX_SHOW).map((r) => (
                                        <TaxRequestCard key={r.id} r={r} itemNames={tax.item_names} />
                                    ))}
                                </ul>
                                {taxCount > TAX_SHOW && (
                                    <a
                                        href="/admin/tax?tab=requests&status=pending"
                                        className="self-start text-sm text-primary hover:underline"
                                    >
                                        ดูอีก {taxCount - TAX_SHOW} รายการที่รอตรวจ →
                                    </a>
                                )}
                            </section>
                        )}
                        {sections.length > 0 && <Worklist sections={sections} />}
                    </div>
                </details>
            )}

            {sections.length === 0 && !stats && (
                <EmptyState title="ยินดีต้อนรับสู่หลังบ้าน" hint="เลือกเมนูด้านซ้ายที่บัญชีของคุณมีสิทธิ์ใช้งาน" />
            )}
        </div>
    );
}
