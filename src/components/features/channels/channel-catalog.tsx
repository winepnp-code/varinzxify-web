import Link from "next/link";

import { ProductGrid } from "@/components/features/products/product-card";
import ProductFilters from "@/components/features/products/product-filters";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { type ChannelKey, channelDef } from "@/lib/channels";
import { getCategories, getProducts } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

type SP = Record<string, string | string[] | undefined>;

/**
 * หน้าแคตตาล็อกของช่องทางขาย (เติมเกม /games, ฟอนต์ /fonts และช่องทางแบบสินค้าในอนาคต)
 * = หน้ารายการสินค้าเดิม แต่กรองเฉพาะชนิดสินค้าของช่องทาง (lib/channels.ts → kind)
 *   ดึงสินค้า → getProducts({ kind }) → API GET /products?kind= (varinzxify-api/src/modules/products)
 *   ช่องทางถูกปิดในหลังบ้าน → 404 (requireChannel)
 *   กดสินค้า → หน้า /products/[slug] เดิม (เลือกแพ็กเกจ / ใส่ UID / ใส่ตะกร้า / ชำระเงิน)
 */
export async function ChannelCatalog({ channel, searchParams }: { channel: ChannelKey; searchParams: SP }) {
    await requireChannel(channel);
    const def = channelDef(channel);
    const one = (k: string) => (typeof searchParams[k] === "string" ? (searchParams[k] as string) : undefined);
    const params = {
        q: one("q"),
        category: one("category"),
        // เข้าหมวด = ลำดับที่ร้านจัดไว้ (/admin/products) · หน้ารวม = ยอดนิยม · ตรงกับ product-filters.tsx
        sort: one("sort") ?? (one("category") ? "manual" : "popular"),
        page: one("page") ?? "1",
        kind: def.kind,
    };
    const [{ items, meta }, categories] = await Promise.all([getProducts(params), getCategories()]);
    // ตัวกรองหมวด: เฉพาะหมวดชนิดเดียวกับช่องทาง (ตั้งประเภทหมวดได้ที่ /admin/r/categories)
    const ownCategories = categories.filter((c) => c.kind === def.kind);

    const pageHref = (page: number) => {
        const { kind: _kind, ...rest } = params;
        const u = new URLSearchParams(
            Object.entries({ ...rest, page: String(page) }).filter(([, v]) => v) as [string, string][],
        );
        return `${def.href}?${u}`;
    };

    return (
        <div className="container-page pb-10">
            <PageTitle
                title={def.title ?? def.label}
                subtitle={`${def.subtitle ? `${def.subtitle} · ` : ""}${meta.total.toLocaleString("th-TH")} รายการ`}
            />
            <ProductFilters
                categories={ownCategories.map((c) => ({ slug: c.slug, name: c.name }))}
                placeholder={`ค้นหาใน${def.label}…`}
            />
            <div className="mt-6">
                {items.length ? (
                    <ProductGrid products={items} priorityCount={4} />
                ) : (
                    <EmptyState
                        title={params.q || params.category ? "ไม่พบรายการที่ค้นหา" : `ยังไม่มีสินค้าในหมวด${def.label}`}
                        hint={params.q || params.category ? "ลองใช้คำค้นอื่น หรือเลือกหมวดใหม่" : "กลับมาดูใหม่เร็วๆ นี้"}
                        action={{ href: def.href, label: "ล้างตัวกรอง" }}
                    />
                )}
            </div>
            {meta.totalPages > 1 && (
                <nav aria-label="แบ่งหน้า" className="mt-8 flex items-center justify-center gap-2 text-sm">
                    {meta.page > 1 && (
                        <Link
                            className="rounded-full border border-border px-4 py-2 hover:bg-muted"
                            href={pageHref(meta.page - 1)}
                        >
                            ก่อนหน้า
                        </Link>
                    )}
                    <span className="px-3 text-muted-foreground">
                        หน้า {meta.page} / {meta.totalPages}
                    </span>
                    {meta.page < meta.totalPages && (
                        <Link
                            className="rounded-full border border-border px-4 py-2 hover:bg-muted"
                            href={pageHref(meta.page + 1)}
                        >
                            ถัดไป
                        </Link>
                    )}
                </nav>
            )}
        </div>
    );
}
