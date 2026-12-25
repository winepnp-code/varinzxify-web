import type { Metadata } from "next";
import Link from "next/link";

import { ProductGrid } from "@/components/features/products/product-card";
import ProductFilters from "@/components/features/products/product-filters";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getCategories, getProducts } from "@/lib/data";
import { requireChannel } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "สินค้าทั้งหมด", alternates: { canonical: "/products" } };

type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function ProductsPage({ searchParams }: { searchParams: SP }) {
    // ช่องทาง "ร้านค้า" ถูกปิด (หลังบ้าน /admin/settings/channels) → 404 · หน้าสินค้าเดี่ยว /products/[slug] ยังเปิดได้ (ช่องทางอื่นใช้)
    await requireChannel("shop");
    const sp = await searchParams;
    const one = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
    const kind = one("kind") === "app" ? "app" : undefined;
    const params = {
        q: one("q"),
        category: one("category"),
        // เข้าหมวด/สินค้าแนะนำ = ลำดับที่ร้านจัดไว้ (/admin/products) · หน้ารวม = ยอดนิยม · ตรงกับ product-filters.tsx
        sort: one("sort") ?? (one("category") || one("featured") ? "manual" : "popular"),
        featured: one("featured"),
        kind,
        page: one("page") ?? "1",
    };
    const [{ items, meta }, categories] = await Promise.all([getProducts(params), getCategories()]);
    const visibleCategories = kind ? categories.filter((category) => category.kind === kind) : categories;

    const pageHref = (page: number) => {
        const u = new URLSearchParams(
            Object.entries({ ...params, page: String(page) }).filter(([, v]) => v) as [string, string][],
        );
        return `/products?${u}`;
    };

    return (
        <div className="container-page pb-10">
            <PageTitle title={kind ? "แอปพรีเมียม" : "สินค้าทั้งหมด"} subtitle={`${meta.total.toLocaleString("th-TH")} รายการ`} />
            <ProductFilters categories={visibleCategories.map((c) => ({ slug: c.slug, name: c.name }))} />
            <div className="mt-6">
                {items.length ? (
                    <ProductGrid products={items} priorityCount={4} />
                ) : (
                    <EmptyState
                        title="ไม่พบสินค้าที่ค้นหา"
                        hint="ลองใช้คำค้นอื่น หรือเลือกหมวดหมู่ใหม่"
                            action={{ href: kind ? "/products?kind=app" : "/products", label: "ล้างตัวกรอง" }}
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
