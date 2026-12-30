import { ChevronDown } from "lucide-react";
import { type CSSProperties, Fragment, type ReactNode } from "react";

import { getAgentPrices } from "@/lib/agent-prices";
import { getCategories, type getSettings } from "@/lib/data";
import { defaultTiles, homeLinks, pickLinks } from "@/lib/home-blocks";
import { homeLook, type ResolvedHomeDesign } from "@/lib/home-design";
import { contrast, themeVars } from "@/lib/theme";

import styles from "./designed-home.module.css";
import type { SHELVES as StoreShelves } from "./sections";
import StoreShowcase, { MarketSignup } from "./store-showcase";
import { CategoryTiles, loadShelf, Promos, QuickLinks, type Shelf, ShelfBox, SideMenu } from "./template-blocks";
import TemplateHero from "./template-hero";

/** สีของเทมเพลตหน้าแรก (primary/accent/พื้นหลังจาก home_design) แปลงเป็นตัวแปร CSS ของธีม */
function homePalette(design: ResolvedHomeDesign, settings: Awaited<ReturnType<typeof getSettings>>) {
    const mode = contrast(design.background, "#1a1320") < 4.5 ? "dark" : "light";
    const palette = themeVars({
        ...settings.theme,
        mode,
        primary: design.primary,
        accent: design.accent,
        background: design.background,
    });
    if (contrast(design.background, palette["--foreground"]!) < 4.5) {
        palette["--foreground"] = mode === "dark" ? "#ffffff" : "#000000";
        palette["--card-foreground"] = palette["--foreground"];
    }
    return palette;
}

/** แถบสมัครสมาชิกร้านแน่นที่ล่างสุดของหน้า (เรียกจาก home-content.tsx) → MarketSignup ใน store-showcase.tsx */
export function DesignedSignup({ design, settings }: {
    design: ResolvedHomeDesign;
    settings: Awaited<ReturnType<typeof getSettings>>;
}) {
    if (design.template !== "market" && design.template !== "digital") return null;
    const palette = { ...homePalette(design, settings), "--deal": design.accent } as CSSProperties;
    return <MarketSignup settings={settings} design={design} palette={palette} />;
}

export default async function DesignedHome({
    design,
    settings,
    showHero,
    showPromo,
    tabs,
}: {
    design: ResolvedHomeDesign;
    settings: Awaited<ReturnType<typeof getSettings>>;
    showHero: boolean;
    showPromo: boolean;
    tabs: (keyof typeof StoreShelves)[];
}) {
    const palette = homePalette(design, settings);
    // เปิดลายพื้นหลัง (ตกแต่งร้าน) → ย้ายสีพื้นของเทมเพลตไปไว้ที่ body แล้วให้กล่องหน้าแรกโปร่ง ลายที่อยู่หลังเนื้อหาจึงมองเห็น (effects/store-pattern.tsx)
    const patterned = settings.effects?.background?.enabled || undefined;
    // showcase และ market (ร้านแน่น) ใช้ตัวเรนเดอร์เดียวกัน → store-showcase.tsx
    if (design.template === "showcase" || design.template === "market") {
        return (
            <div
                className={styles.design}
                style={{ ...palette, "--deal": design.accent } as CSSProperties}
                data-home-template={design.template}
                data-patterned={patterned}
                data-home-font={design.font}
            >
                {/* ร้านแน่น: พื้นทั้งหน้าแรกใช้สีพื้นหลังของเทมเพลต (ค่าเริ่มต้นขาวล้วน ตั้งได้ที่หลังบ้าน) · ค่าเป็น hex ที่ผ่าน validator แล้ว */}
                {(design.template === "market" || patterned) && <style>{`body{background-color:${design.background}}`}</style>}
                <StoreShowcase {...{ settings, design, showHero, showPromo, tabs }} palette={palette as CSSProperties} />
            </div>
        );
    }
    // แบบอื่นทั้งหมด: โครงจาก homeLook() (lib/home-design.ts) + หมวด/ลิงก์จริงของร้านจาก lib/home-blocks.ts
    const look = homeLook(design.template);
    const categories = await getCategories();
    const links = homeLinks(settings, categories);
    const tiles = pickLinks(design.tiles ?? defaultTiles(design.template, links, categories), links);
    const loaded = await Promise.all(design.blocks.map((id) => loadShelf(id, look.per, settings, links)));
    const shelves = new Map(loaded.flatMap((shelf) => (shelf ? [[shelf.id, shelf] as const] : [])));
    const agent = design.card === "purchase"
        ? await getAgentPrices([...new Set([...shelves.values()].flatMap(({ products }) => products.map(({ id }) => id)))].slice(0, 60))
        : {};
    const promos = design.blocks.includes("promos") ? tiles.slice(0, 2) : [];

    // ชั้นสินค้าที่วางติดกัน = อยู่ในตารางเดียวกัน (1–4 คอลัมน์ตามเทมเพลต)
    const rows: (string | Shelf[])[] = [];
    for (const id of design.blocks) {
        const shelf = shelves.get(id);
        const last = rows.at(-1);
        if (!shelf) rows.push(id);
        else if (Array.isArray(last)) last.push(shelf);
        else rows.push([shelf]);
    }
    const render = (row: string | Shelf[]): ReactNode => {
        if (Array.isArray(row)) {
            return (
                <div key={row[0]!.id} className={styles.shelves} data-columns={Math.min(look.shelf, row.length)}>
                    {row.map((shelf) => (
                        <ShelfBox key={shelf.id} shelf={shelf} card={design.card} settings={settings} agent={agent} cover={look.hero === "stage"} />
                    ))}
                </div>
            );
        }
        if (row === "quick_actions") return <QuickLinks key={row} settings={settings} count={look.quick} />;
        if (row === "categories") return <CategoryTiles key={row} links={tiles} shape={look.tiles === "side" ? "cards" : look.tiles} anchors={new Set(shelves.keys())} />;
        if (row === "promos") return <Promos key={row} links={promos} />;
        return null;
    };

    const hero = showHero && <TemplateHero settings={settings} design={design} links={links} />;
    const side = look.tiles === "side" && tiles.length ? rows.indexOf("categories") : -1;
    return (
        <div
            className={styles.design}
            // --pop = สีรองตัวเต็มที่ร้านตั้ง ใช้ผสมพื้นแบนเนอร์และการ์ด (designed-home.module.css)
            style={{ ...palette, "--pop": design.accent } as CSSProperties}
            data-home-template={design.template}
            data-home-font={design.font}
            data-patterned={patterned}
        >
            {/* พื้นทั้งหน้าใช้สีเดียวกับเทมเพลต ส่วนที่อยู่ต่อจากนี้จึงไม่เห็นรอยต่อ */}
            <style>{`body{background-color:${design.background}}`}</style>
            {look.hero === "full" && hero}
            <div className={styles.page}>
                {side < 0 ? (
                    <>
                        {look.hero !== "full" && hero}
                        {rows.map(render)}
                    </>
                ) : (
                    <>
                        {rows.slice(0, side).map(render)}
                        <div className={styles.withSidebar}>
                            <aside className={styles.sidebar}>
                                <div className={styles.sidebarDesktop}><SideMenu links={tiles} /></div>
                                <details className={styles.sidebarMobile}>
                                    <summary>หมวดสินค้า <ChevronDown aria-hidden="true" /></summary>
                                    <SideMenu links={tiles} mobile />
                                </details>
                            </aside>
                            <div className={styles.content}>
                                {hero}
                                {rows.slice(side + 1).map((row, index) => <Fragment key={index}>{render(row)}</Fragment>)}
                            </div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}
