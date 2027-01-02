import { Suspense } from "react";

import DesignedHome, { DesignedSignup } from "@/components/features/home/designed-home";
import { HOME_REGISTRY, RenderSection, SectionFallback } from "@/components/features/home/registry";
import { RobuxSpotlight } from "@/components/features/game-topup/robux-spotlight";
import { PairSection } from "@/components/features/pair-deals/pair-section";
import { ShelfSection } from "@/components/features/home/sections";
import { channelOn } from "@/lib/channels";
import type { getSections, getSettings } from "@/lib/data";
import { hiddenHomeSections, isOn } from "@/lib/features";
import { parseHomeDesign, resolveHomeDesign } from "@/lib/home-design";
import { surfaceTheme } from "@/lib/theme";
import type { HomeDesign } from "@/lib/validators/home-design";

const intro = new Set(["announcement", "hero", "promo_banner"]);
const customBlocks = new Set(["quick_actions", "popular_categories"]);
const shelfKeys = new Set(["featured", "best_sellers"]);
const productShelves = new Set(["featured", "best_sellers", "new_arrivals", "special_offers", "clearance"]);
const tabShelves = {
    featured: "featured",
    best_sellers: "bestSellers",
    new_arrivals: "newArrivals",
    special_offers: "specialOffers",
} as const;

export default function HomeContent({
    settings,
    sections,
    design = parseHomeDesign(settings.home_design),
}: {
    settings: Awaited<ReturnType<typeof getSettings>>;
    sections: Awaited<ReturnType<typeof getSections>>;
    design?: HomeDesign;
}) {
    const hidden = hiddenHomeSections(settings.features);
    const mode = settings.product_display?.home_shelves ?? "separate";
    const ordered = sections
        .filter((section) => (section.enabled || (mode !== "separate" && shelfKeys.has(section.key)))
            && !hidden.includes(section.key) && HOME_REGISTRY[section.key])
        .filter(({ key }) => mode === "featured" ? key !== "best_sellers" : mode === "bestsellers" ? key !== "featured" : true)
        .sort((a, b) => a.sort - b.sort);
    const combinedAt = mode === "combined" ? ordered.find(({ key }) => shelfKeys.has(key))?.key : undefined;
    const render = ({ key }: (typeof ordered)[number]) => {
        if (combinedAt && shelfKeys.has(key)) {
            return key === combinedAt ? (
                <Suspense key={key} fallback={<SectionFallback />}>
                    <ShelfSection shelf="combined" />
                </Suspense>
            ) : null;
        }
        return <RenderSection key={key} k={key} />;
    };

    // แบนเนอร์ Robux อยู่ด้านล่าง ต่อจากชั้นสินค้า ไม่อยู่บนสุดของหน้าแรก (เจ้าของร้านสั่ง) · ยังไม่เปิดขาย = ป้าย "เร็ว ๆ นี้"
    //   แบบเดิม = หลังชั้นสินค้าสุดท้าย · showcase/market = ใต้แท็บสินค้า (store-showcase.tsx) · เทมเพลตอื่น = ใต้ DesignedHome
    const robux = channelOn(settings, "games") ? <RobuxSpotlight key="robux" className="container-page py-6" /> : null;
    // โปรซื้อคู่ (ไม่มีคู่ = ไม่แสดง) · แบบเดิม = ก่อนชั้นสินค้าแรก · showcase/market วางเองใน store-showcase.tsx · เทมเพลตอื่น = ใต้ DesignedHome
    const pairs = (
        <Suspense key="pairs" fallback={null}>
            <PairSection className="container-page py-6" limit={6} more={isOn(settings.features, "promotions") ? "/promotions#pairs" : undefined} />
        </Suspense>
    );
    if (design.template === "original") {
        const first = ordered.findIndex(({ key }) => productShelves.has(key));
        const at = ordered.findLastIndex(({ key }) => productShelves.has(key)) + 1 || ordered.length;
        if (first >= 0) return [...ordered.slice(0, first).map(render), pairs, ...ordered.slice(first, at).map(render), robux, ...ordered.slice(at).map(render)];
        return [...ordered.slice(0, at).map(render), pairs, robux, ...ordered.slice(at).map(render)];
    }

    // market (ร้านแน่น) ใช้ชั้นสินค้า/โปรโมชันแบบเดียวกับ showcase → store-market.tsx
    const showcase = design.template === "showcase" || design.template === "market";
    // รวมชั้นสินค้าที่เปิดเป็นแท็บตามลำดับเดิม เคารพการตั้งค่าแนะนำ/ขายดีแบบรวม
    const tabs = new Set<(typeof tabShelves)[keyof typeof tabShelves] | "combined">();
    if (showcase) {
        for (const { key } of ordered) {
            if (combinedAt && shelfKeys.has(key)) tabs.add("combined");
            else if (key in tabShelves) tabs.add(tabShelves[key as keyof typeof tabShelves]);
        }
    }
    const resolved = resolveHomeDesign(design, surfaceTheme(settings.theme, "store"));
    return (
        <>
            {ordered
                .filter(({ key }) => key === "announcement")
                .map(render)}
            <Suspense fallback={null}>
                <DesignedHome
                    design={resolved}
                    settings={settings}
                    tabs={[...tabs]}
                    showPromo={showcase && ordered.some(({ key }) => key === "promo_banner")}
                    showHero={ordered.some(({ key }) => key === "hero")}
                />
            </Suspense>
            {!showcase && pairs}
            {!showcase && robux}
            {/* ร้านแน่น: ส่วนท้าย (สถิติ รีวิว FAQ ฯลฯ) ระยะชิดเท่าส่วนบน → [data-home-dense] ใน styles/globals.css */}
            <div data-home-dense={design.template === "market" || undefined} className="render-later-children">
                {ordered
                    .filter(({ key }) => {
                        if (key === "promo_banner") return !showcase;
                        return !intro.has(key) && !customBlocks.has(key) && !(showcase && key in tabShelves);
                    })
                    .map(render)}
            </div>
            {/* ร้านแน่น: แถบสมัครสมาชิกอยู่ล่างสุดของหน้า → DesignedSignup (designed-home.tsx) */}
            <Suspense fallback={null}>
                <DesignedSignup design={resolved} settings={settings} />
            </Suspense>
        </>
    );
}
