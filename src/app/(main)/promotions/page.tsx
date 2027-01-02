import type { Metadata } from "next";

import { PairSection } from "@/components/features/pair-deals/pair-section";
import { ProductGrid } from "@/components/features/products/product-card";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getHomeShelves, getSettings } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "โปรโมชั่น", alternates: { canonical: "/promotions" } };

export default async function PromotionsPage() {
    await requireFeature("promotions");
    const [{ specialOffers, clearance = [] }, settings] = await Promise.all([getHomeShelves(), getSettings()]);
    // ของค้างสต๊อกที่ระบบดันขาย ขึ้นก่อน แล้วตามด้วยสินค้าลดราคาอื่น (ไม่ซ้ำกัน)
    const pushed = new Set(clearance.map((p) => p.id));
    const others = specialOffers.filter((p) => !pushed.has(p.id));
    return (
        <div className="container-page pb-10">
            <PageTitle title="โปรโมชั่น" subtitle="แพ็กเกจราคาพิเศษ คูปอง และ Flash Sale" />
            <PairSection className="mb-8" />
            {clearance.length > 0 && (
                <section className="mb-8">
                    <h2 className="mb-1 text-xl">{settings.stock_push?.title || "ของพร้อมส่ง จัดเต็ม"}</h2>
                    {settings.stock_push?.subtitle && (
                        <p className="mb-4 text-sm text-muted-foreground">{settings.stock_push.subtitle}</p>
                    )}
                    <ProductGrid products={clearance} priorityCount={4} />
                </section>
            )}
            {others.length ? (
                <ProductGrid products={others} priorityCount={clearance.length ? 0 : 4} />
            ) : clearance.length ? null : (
                <EmptyState title="ยังไม่มีโปรโมชั่นตอนนี้" hint="ติดตามประกาศร้านเพื่อไม่พลาดดีลถัดไป" />
            )}
        </div>
    );
}
