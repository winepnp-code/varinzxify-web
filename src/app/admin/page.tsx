import { ORDER_STATUS } from "@/components/features/account/order-list";
import AutoRefresh from "@/components/features/admin/auto-refresh";
import SalesChart from "@/components/features/admin/sales-chart";
import TaxRequestCard from "@/components/features/admin/tax-request-card";
import { Worklist, WorkSummary } from "@/components/features/admin/worklist";
import { EmptyState } from "@/components/ui/states";
import { adminApi, taxApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { demoMode } from "@/lib/data";
import { formatTHB } from "@/lib/validators";

/**
 * Dashboard: งานค้างทุกเรื่อง (กดไปจัดการได้ทันที จัดการเสร็จแล้วหายเอง) + คำขอใบกำกับภาษีรอตรวจ + ภาพรวมยอดขาย
 *   ใบกำกับภาษี: ตรวจได้ในหน้านี้เลย (การ์ด tax-request-card.tsx) · ทุกสถานะ/ประวัติที่ /admin/tax-requests
 */
export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
    const actor = await requireStaff();
    const { denied } = await searchParams;
    if (demoMode) return <EmptyState title="โหมดตัวอย่าง" hint="ตั้งค่า Supabase เพื่อดูข้อมูลจริง" />;
    const reports = actor.permissions.has("reports.read");
    const TAX_SHOW = 4; // แสดงการ์ดรอตรวจบน Dashboard สูงสุดกี่ใบ
    const [sections, stats, series, recent, tax] = await Promise.all([
        adminApi.worklist(),
        reports ? adminApi.dashboard() : Promise.resolve(null),
        reports ? adminApi.salesSeries(14) : Promise.resolve(null),
        actor.permissions.has("orders.manage") ? adminApi.orders({ pageSize: 6 }) : Promise.resolve({ items: [] }),
        // คำขอใบกำกับภาษีรอตรวจ → API GET /admin/tax/requests?status=pending (สิทธิ์ payments.manage)
        actor.permissions.has("payments.manage") ? taxApi.queue("pending") : Promise.resolve(null),
    ]);
    const cards = stats && [
        { label: "ยอดขายวันนี้", value: formatTHB(stats.sales_satang) },
        { label: "คำสั่งซื้อ", value: stats.orders.toLocaleString("th-TH") },
        { label: "กำไรขั้นต้น", value: stats.gross_profit_satang === null ? "—" : formatTHB(stats.gross_profit_satang) },
        { label: "สมาชิกใหม่", value: stats.new_members.toLocaleString("th-TH") },
    ];

    return (
        <div className="flex flex-col gap-6">
            {denied && (
                <p role="alert" className="rounded-xl bg-warning/15 px-4 py-2 text-sm text-warning">
                    บัญชีนี้ไม่มีสิทธิ์เข้าเมนูนั้น หากต้องการสิทธิ์เพิ่มให้ติดต่อ Super Admin
                </p>
            )}
            <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-3xl">Dashboard</h1>
                    <p className="text-sm text-muted-foreground">
                        งานที่ต้องจัดการ · กดรายการเพื่อไปจัดการ เสร็จแล้วรายการหายเอง
                    </p>
                </div>
                <AutoRefresh seconds={60} />
            </div>

            {sections.length > 0 ? (
                <>
                    <WorkSummary sections={sections} />
                    <Worklist sections={sections} />
                </>
            ) : (
                <EmptyState title="ยินดีต้อนรับสู่หลังบ้าน" hint="เลือกเมนูด้านซ้ายที่บัญชีของคุณมีสิทธิ์ใช้งาน" />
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
                        <a href="/admin/tax-requests?status=pending" className="self-start text-sm text-primary hover:underline">
                            ดูอีก {tax.items.length - TAX_SHOW} รายการที่รอตรวจ →
                        </a>
                    )}
                </section>
            )}

            {cards && (
                <>
                    <h2 className="mt-2 text-xl">ภาพรวมยอดขาย</h2>
                    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        {cards.map((c) => (
                            <div key={c.label} className="rounded-xl border border-border bg-card p-5">
                                <dt className="text-sm text-muted-foreground">{c.label}</dt>
                                <dd className="mt-1 font-display text-2xl">{c.value}</dd>
                            </div>
                        ))}
                    </dl>
                </>
            )}
            <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
                {series && (
                    <section className="rounded-xl border border-border bg-card p-5">
                        <h2 className="mb-4 text-lg">Sales Overview (14 วัน)</h2>
                        <SalesChart data={series} />
                    </section>
                )}
                {recent.items.length > 0 && (
                    <section className="rounded-xl border border-border bg-card p-5">
                        <h2 className="mb-4 text-lg">Recent Orders</h2>
                        <ul className="divide-y divide-border text-sm">
                            {(
                                recent.items as {
                                    id: string;
                                    order_no: string;
                                    status: string;
                                    amount_satang: number;
                                }[]
                            ).map((o) => (
                                <li key={o.id}>
                                    <a
                                        href={`/admin/orders/${o.id}`}
                                        className="flex items-center justify-between gap-3 py-2.5 hover:text-primary"
                                    >
                                        <span>{o.order_no}</span>
                                        <span className="text-muted-foreground">
                                            {ORDER_STATUS[o.status]?.label ?? o.status}
                                        </span>
                                        <b className="tabular-nums">{formatTHB(o.amount_satang)}</b>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}
            </div>
        </div>
    );
}
