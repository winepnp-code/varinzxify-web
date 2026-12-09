import type { Metadata } from "next";

import { ProductGrid } from "@/components/features/products/product-card";
import { EmptyState, PageTitle } from "@/components/ui/states";
import { getHomeShelves } from "@/lib/data";
import { requireFeature } from "@/lib/feature-guard";

export const metadata: Metadata = { title: "โปรโมชั่น", alternates: { canonical: "/promotions" } };

export default async function PromotionsPage() {
    await requireFeature("promotions");
    const { specialOffers } = await getHomeShelves();
    return (
        <div className="container-page pb-10">
            <PageTitle title="โปรโมชั่น" subtitle="แพ็กเกจราคาพิเศษ คูปอง และ Flash Sale" />
            {specialOffers.length ? (
                <ProductGrid products={specialOffers} priorityCount={4} />
            ) : (
                <EmptyState title="ยังไม่มีโปรโมชั่นตอนนี้" hint="ติดตามประกาศร้านเพื่อไม่พลาดดีลถัดไป" />
            )}
        </div>
    );
}
