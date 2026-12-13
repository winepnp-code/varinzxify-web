import { Suspense } from "react";

import DesignedHome from "@/components/features/home/designed-home";
import { HOME_REGISTRY, RenderSection, SectionFallback } from "@/components/features/home/registry";
import { ShelfSection } from "@/components/features/home/sections";
import type { getSections, getSettings } from "@/lib/data";
import { hiddenHomeSections } from "@/lib/features";
import { parseHomeDesign, resolveHomeDesign } from "@/lib/home-design";
import { normalizeTheme } from "@/lib/theme";
import type { HomeDesign } from "@/lib/validators/home-design";

const intro = new Set(["announcement", "hero", "promo_banner"]);
const customBlocks = new Set(["quick_actions", "popular_categories"]);
const shelfKeys = new Set(["featured", "best_sellers"]);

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

    if (design.template === "original") return ordered.map(render);

    return (
        <>
            {ordered
                .filter(({ key }) => key === "announcement")
                .map(render)}
            <Suspense fallback={null}>
                <DesignedHome design={resolveHomeDesign(design, normalizeTheme(settings.theme))} settings={settings}
                    showHero={ordered.some(({ key }) => key === "hero")} />
            </Suspense>
            {ordered
                .filter(({ key }) => (key === "promo_banner" || !intro.has(key)) && !customBlocks.has(key))
                .map(render)}
        </>
    );
}
