import Link from "next/link";

import { AdminHeader } from "@/components/features/admin/ui";
import { LineCreditCard } from "@/components/features/line-stickers/line-credit-card";
import { LinePriceCheckPanel, type PriceCheckSearch } from "@/components/features/line-stickers/line-price-check-panel";
import { LineStickerAdmin } from "@/components/features/line-stickers/line-sticker-admin";
import { buttonVariants } from "@/components/ui/button";
import { adminApi } from "@/lib/api/endpoints";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "จัดการสติกเกอร์ LINE" };

const views = { rates: "เรทราคา", products: "สินค้า", checks: "คิวตรวจราคา", orders: "คำสั่งซื้อ" } as const;
const base = "/admin/line-stickers";

export default async function AdminLineStickers({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
    const actor = await requireStaff("settings.manage");
    const params = await searchParams;
    const product = typeof params.product === "string" && /^[1-9]\d{0,11}$/.test(params.product) ? params.product : undefined;
    const view = typeof params.view === "string" && Object.hasOwn(views, params.view) ? params.view as keyof typeof views : product ? "products" : "rates";
    const query: PriceCheckSearch = {
        q: view === "checks" && typeof params.q === "string" ? params.q.trim().slice(0, 120) : "",
        kind: view === "checks" && (params.kind === "sticker" || params.kind === "theme") ? params.kind : "all",
        filter: view === "rates" ? "attention" : params.filter === "attention" || params.filter === "waiting" || params.filter === "unavailable" ? params.filter : "all",
    };
    const page = view === "checks" && typeof params.page === "string" && /^[1-9]\d{0,3}$/.test(params.page) ? Number(params.page) : 1;
    const coins = view === "rates" && typeof params.coins === "string" && /^[1-9]\d{0,5}$/.test(params.coins) ? Number(params.coins) : undefined;
    // ยอดเครดิต Nethinat ดูได้เฉพาะผู้ดูแลสูงสุด (API ตรวจสิทธิ์ซ้ำใน nethinat.connection.ts)
    const owner = actor.roles.includes("super_admin");
    const [data, checks, connection] = await Promise.all([
        view !== "checks" ? adminApi.lineStickers() : null,
        view === "checks" || view === "rates" ? adminApi.linePriceChecks({ ...query, page }) : null,
        owner ? adminApi.nethinatConnection().catch(() => null) : null,
    ]);
    const existing = view === "products" ? data?.products.find((row) => row.product_code === product) : null;
    const incoming = view === "products" && !existing && product
        ? await adminApi.lookupLineSticker(product).catch(() => null) : null;
    const initialProduct = existing ?? (incoming ? { ...incoming, active: false, linked_catalog: true, catalog_auto: false } : null);
    return (
        <div className="min-w-0 space-y-4">
            <AdminHeader title="จัดการสติกเกอร์ LINE" actions={
                <div className="flex flex-wrap gap-2">
                    <Link href="/admin/settings?group=system#nethinat" className={buttonVariants({ variant: "outline" })}>เครดิตและการเชื่อมต่อ Nethinat</Link>
                    <Link href="/line-stickers" className={buttonVariants()}>เปิดหน้าร้าน</Link>
                </div>
            } />
            {connection && <LineCreditCard configured={connection.configured} lowBalanceBaht={connection.low_balance_baht} />}
            <nav aria-label="ส่วนจัดการ LINE" className="flex flex-wrap gap-2">
                {Object.entries(views).map(([key, label]) => <Link key={key} href={key === "rates" ? base : `${base}?view=${key}`}
                    aria-current={key === view ? "page" : undefined}
                    className={buttonVariants({ size: "sm", variant: key === view ? "default" : "outline" })}>{label}</Link>)}
            </nav>
            {checks && <LinePriceCheckPanel data={checks} query={query} summary={view === "rates"} />}
            {view !== "checks" && data && <LineStickerAdmin key={`${view}:${product ?? ""}`} data={data} view={view}
                initialProduct={initialProduct} selectedCode={product} focusedCoins={coins} canRefresh={actor.roles.includes("super_admin")}
                canRecheckOrders={actor.permissions.has("orders.manage")} />}
        </div>
    );
}
