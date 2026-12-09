import { type ComponentType, Suspense } from "react";

import { Skeleton } from "@/components/ui/badge";
import type { HomeSectionKey } from "@/lib/validators/access";

import { ActivityTimelineSection, ShopStatsSection } from "./activity-sections";
import {
    AnnouncementSection,
    ClearanceSection,
    FaqSection,
    HeroSection,
    PopularCategoriesSection,
    PromoBannerSection,
    QuickActionsSection,
    ReviewsSection,
    ShelfSection,
    StarRewardsSection,
    VipMembershipSection,
} from "./sections";

/**
 * Section → component ที่ใช้แสดง
 * header / contact_footer / mobile_nav อยู่ใน (shop)/layout.tsx เพราะแสดงทุกหน้า (ยังเปิดปิดจากหลังบ้านได้)
 */
export const HOME_REGISTRY: Partial<Record<HomeSectionKey, ComponentType>> = {
    announcement: AnnouncementSection,
    hero: HeroSection,
    promo_banner: PromoBannerSection,
    quick_actions: QuickActionsSection,
    popular_categories: PopularCategoriesSection,
    featured: () => <ShelfSection shelf="featured" />,
    best_sellers: () => <ShelfSection shelf="bestSellers" />,
    new_arrivals: () => <ShelfSection shelf="newArrivals" />,
    special_offers: () => <ShelfSection shelf="specialOffers" />,
    // ของค้างสต๊อกที่ระบบดันขาย (sections.tsx → ClearanceSection)
    clearance: ClearanceSection,
    vip_membership: VipMembershipSection,
    star_rewards: StarRewardsSection,
    reviews: ReviewsSection,
    faq: FaqSection,
    shop_stats: ShopStatsSection,
    activity_timeline: ActivityTimelineSection,
};

export function SectionFallback() {
    return (
        <div className="container-page section-gap" aria-hidden="true">
            <Skeleton className="mb-5 h-7 w-40" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {Array.from({ length: 4 }, (_, i) => (
                    <Skeleton key={i} className="aspect-[4/5]" />
                ))}
            </div>
        </div>
    );
}

/** แต่ละ Section stream แยกกัน: Section ที่ช้าไม่บล็อกทั้งหน้า */
export function RenderSection({ k }: { k: HomeSectionKey }) {
    const Component = HOME_REGISTRY[k];
    if (!Component) return null;
    return (
        <Suspense fallback={k === "hero" || k === "announcement" ? null : <SectionFallback />}>
            <Component />
        </Suspense>
    );
}
