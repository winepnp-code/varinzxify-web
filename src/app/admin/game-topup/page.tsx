import Link from "next/link";

import GameCatalog from "@/components/features/admin/game-topup-catalog";
import GameTopupReport from "@/components/features/admin/game-topup-report";
import { TAB_TEXT } from "@/components/features/admin/game-topup-text";
import TopupPricingCard from "@/components/features/admin/topup-pricing-card";
import TopupRouteCard from "@/components/features/admin/topup-route-card";
import { AdminHeader } from "@/components/features/admin/ui";
import { Badge } from "@/components/ui/badge";
import { gameTopupApi, type WepayTab } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";
import { requireTopup } from "@/lib/feature-guard";
import { getCategories } from "@/lib/data";
import { cn } from "@/lib/utils";

export const metadata = { title: "เติมเกม · มือถือ · บัตร (wePAY)" };

// แท็บ 4 ประเภทของ wePAY (?tab=) → ชนิดสินค้า/หมวดที่แนะนำ
const TABS: { key: WepayTab; label: string; kind: string }[] = [
    { key: "gtopup", label: "เติมเกม", kind: "game" },
    { key: "mtopup", label: "เติมเงินมือถือ", kind: "mobile" },
    { key: "cashcard", label: "บัตรเงินสด/บัตรเกม", kind: "card" },
    { key: "billpay", label: "จ่ายบิล", kind: "bill" },
];

/**
 * หลังบ้านเติมเกมผ่าน wePAY (สิทธิ์ orders.manage + products.manage สำหรับนำเข้า)
 *   สถานะเชื่อมต่อ/ยอดเงิน: API GET /admin/game-topup/provider
 *   ตั้ง ชื่อผู้ใช้/รหัสผ่าน/IP wePAY เอง → ย้ายไป /admin/money
 *   แท็บ ?tab=gtopup|mtopup|cashcard|billpay: รายชื่อจาก wePAY + นำเข้าเป็นสินค้า: GET /admin/game-topup/catalog?type= · POST /admin/game-topup/import
 *   กฎกำไร/ส่วนลด/ซิงก์ราคา: GET/PUT /admin/game-topup/pricing, PUT /rates, POST /sync, GET /sync-log → topup-pricing-card.tsx
 *   ช่องทางเติมรายเกม wePAY ↔ เซลล์ Garena: GET /admin/game-topup/routes, PUT /route → topup-route-card.tsx
 *   กำไรรายวัน (?days=7|30|90, สิทธิ์ reports.financial): GET /admin/game-topup/report → game-topup-report.tsx
 *   เปิด/ปิดขายจริง + % กำไร + แจ้งยอด wePAY ต่ำ: /admin/settings/game_topup · งานค้างตรวจ: /admin/game-delivery
 * คู่มือเชื่อมต่อ: varinzxify-api/src/modules/game-topup/README.md
 */
export default async function AdminGameTopup({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const actor = await requireStaff("orders.manage");
    await requireTopup();
    const canImport = actor.permissions.has("products.manage");
    const sp = await searchParams;
    const tab = TABS.find((t) => t.key === sp.tab) ?? TABS[0]!;
    const canSeeProfit = actor.permissions.has("reports.financial");
    const days = [7, 30, 90].includes(Number(sp.days)) ? Number(sp.days) : 30;
    const [p, catalog, categories, pricing, log, report, routes] = await Promise.all([
        gameTopupApi.provider(),
        canImport ? gameTopupApi.catalog(tab.key).catch(() => null) : Promise.resolve(null),
        getCategories(),
        canImport ? gameTopupApi.pricing().catch(() => null) : Promise.resolve(null),
        canImport ? gameTopupApi.syncLog().catch(() => []) : Promise.resolve([]),
        canSeeProfit ? gameTopupApi.report(days).catch(() => null) : Promise.resolve(null),
        canImport && tab.key === "gtopup" ? gameTopupApi.routes().catch(() => null) : Promise.resolve(null),
    ]);

    return (
        <>
            <AdminHeader
                title="เติมเกม · มือถือ · บัตร (wePAY)"
                subtitle="ลูกค้าเลือกรายการ จ่ายด้วยยอดเงิน → ระบบส่งให้ wePAY อัตโนมัติ → ไม่สำเร็จคืนเงินเข้ากระเป๋าเอง · ราคาส่งอัปเดตเองทุก 10 นาที"
                actions={
                    <Link href="/admin/game-delivery" className="text-sm text-primary hover:underline">
                        คิวเติมเกม →
                    </Link>
                }
            />

            <section aria-labelledby="conn" className="mb-6 grid gap-4 md:grid-cols-3">
                <div className="space-y-2 rounded-2xl border border-border bg-card shadow-sm p-4">
                    <h2 id="conn" className="font-medium">
                        การเชื่อมต่อ
                    </h2>
                    {p.configured ? (
                        <Badge tone="mint">
                            ตั้งค่า wePAY ครบแล้ว{p.source === "env" ? " (env เซิร์ฟเวอร์)" : " (หลังบ้าน)"}
                        </Badge>
                    ) : (
                        <>
                            <Badge tone="peach">ยังตั้งค่าไม่ครบ</Badge>
                            <p className="text-sm text-muted-foreground">
                                กรอกชื่อผู้ใช้/รหัสผ่าน/IP ที่ศูนย์การเงิน
                            </p>
                        </>
                    )}
                    <Link href="/admin/money#wepay" className="block w-fit text-sm text-primary hover:underline">
                        ตั้งค่าการเชื่อมต่อ wePAY →
                    </Link>
                    {p.main_shop && (
                        <p className="text-sm">งานเติมเกมของเว็บนี้ส่งให้ร้านหลัก ไม่ต้องมี wePAY ของตัวเอง</p>
                    )}
                    <p className="text-sm">
                        ขายจริง: {p.live ? <Badge tone="mint">เปิด</Badge> : <Badge tone="neutral">ปิด</Badge>}{" "}
                        <Link href="/admin/settings/game_topup" className="text-primary hover:underline">
                            เปิด/ปิด
                        </Link>{" "}
                        ·{" "}
                        <Link href="/admin/settings/channels" className="text-primary hover:underline">
                            ช่องทางหน้าเว็บ
                        </Link>
                    </p>
                </div>
                <div className="space-y-1 rounded-2xl border border-border bg-card shadow-sm p-4">
                    <h2 className="font-medium">ยอดเงินใน wePAY</h2>
                    <p className="text-2xl font-semibold">
                        {p.balance_baht !== null
                            ? `฿${p.balance_baht.toLocaleString("th-TH", { minimumFractionDigits: 2 })}`
                            : "-"}
                    </p>
                    {p.balance_error && <p className="text-sm text-destructive">{p.balance_error}</p>}
                    <p className="text-xs text-muted-foreground">
                        ยอดไม่พอ งานจะค้างตรวจ — เติมเงิน wePAY แล้วกด “ลองใหม่” ที่คิวเติมเกม · แจ้งเตือนเมื่อต่ำกว่า ฿
                        {p.settings.low_balance_baht.toLocaleString("th-TH")} (0 = ไม่แจ้ง ·{" "}
                        <Link href="/admin/settings/game_topup" className="text-primary hover:underline">
                            ตั้งค่า
                        </Link>
                        )
                    </p>
                </div>
                <div className="space-y-1 rounded-2xl border border-border bg-card shadow-sm p-4">
                    <h2 className="font-medium">Callback URL</h2>
                    <p className="text-sm break-all text-muted-foreground">{p.callback_url}</p>
                    <p className="text-xs text-muted-foreground">
                        ระบบส่ง URL นี้ (พร้อมรหัสลับที่สุ่มเก็บไว้) ให้ wePAY ทุกรายการเอง ไม่ต้องตั้งที่ wePAY
                    </p>
                </div>
            </section>

            {report && <GameTopupReport report={report} days={days} tab={tab.key} />}

            {/* แท็บประเภท wePAY: เกม / มือถือ / บัตร (?tab=) */}
            {canImport && (
                <nav aria-label="ประเภท wePAY" className="mt-6 mb-4 flex flex-wrap gap-2">
                    {TABS.map((t) => (
                        <Link
                            key={t.key}
                            href={`/admin/game-topup?tab=${t.key}`}
                            aria-current={t.key === tab.key ? "page" : undefined}
                            className={cn(
                                "rounded-full border px-4 py-1.5 text-sm transition",
                                t.key === tab.key
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border bg-card hover:border-primary/50",
                            )}
                        >
                            {t.label}
                        </Link>
                    ))}
                </nav>
            )}

            {/* สลับ wePAY ↔ เซลล์ Garena รายเกม (เฉพาะแท็บเติมเกม) */}
            {routes && <TopupRouteCard games={routes} />}

            {canImport && pricing && (
                <TopupPricingCard
                    key={`pricing-${tab.key}`}
                    type={tab.key}
                    rules={pricing.rules}
                    rates={pricing.rates}
                    log={log.filter((l) => l.type === tab.key).slice(0, 50)}
                    companies={(catalog ?? []).map((g) => ({ company_id: g.company_id, name: g.name }))}
                />
            )}

            {canImport &&
                (catalog ? (
                    <GameCatalog
                        key={`catalog-${tab.key}`}
                        type={tab.key}
                        games={catalog}
                        categories={categories
                            .filter((c) => c.kind === tab.kind)
                            .map((c) => ({ id: c.id, name: c.name }))}
                        allCategories={categories.map((c) => ({ id: c.id, name: c.name }))}
                    />
                ) : (
                    <p className="rounded-xl border border-dashed border-border bg-card p-6 text-sm text-muted-foreground">
                        โหลดรายชื่อ{TAB_TEXT[tab.key].noun}จาก wePAY ไม่ได้ ลองใหม่ภายหลัง
                    </p>
                ))}
        </>
    );
}
