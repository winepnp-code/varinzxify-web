import { ArrowRight, BookOpen, ChevronDown, Gamepad2, Headset, LifeBuoy, Play, Type, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { ProductCard } from "@/components/features/products/product-card";
import { channelOn } from "@/lib/channels";
import { getProducts, type getSettings } from "@/lib/data";
import { routeOff } from "@/lib/features";
import { HOME_BLOCK_LABELS, type ResolvedHomeDesign } from "@/lib/home-design";
import { contrast, themeVars } from "@/lib/theme";
import type { HomeDesignBlock } from "@/lib/validators/home-design";

import styles from "./designed-home.module.css";
import type { SHELVES as StoreShelves } from "./sections";
import StoreShowcase, { MarketSignup } from "./store-showcase";

const SHELVES = {
    apps: { channel: "shop", kind: "app", href: "/products?kind=app", icon: Play, action: "เลือกแพ็กเกจ" },
    games: { channel: "games", kind: "game", href: "/games?all=1", icon: Gamepad2, action: "เลือกเกม" },
    fonts: { channel: "fonts", kind: "font", href: "/fonts", icon: Type, action: "ดูฟอนต์" },
} as const;

type Shelf = keyof typeof SHELVES;
const shelfKeys = Object.keys(SHELVES) as Shelf[];
const isShelf = (block: HomeDesignBlock): block is Shelf => block in SHELVES;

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
    // สีรองตัวเต็ม (--accent ของธีมเป็นสีพื้นอ่อน) → ไอคอนหมวด ui/shop-icons.module.css
    palette["--icon-accent"] = design.accent;
    return palette;
}

/** แถบสมัครสมาชิกร้านแน่นที่ล่างสุดของหน้า (เรียกจาก home-content.tsx) → MarketSignup ใน store-showcase.tsx */
export function DesignedSignup({ design, settings }: {
    design: ResolvedHomeDesign;
    settings: Awaited<ReturnType<typeof getSettings>>;
}) {
    if (design.template !== "market") return null;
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
    const enabled = shelfKeys.filter((key) => channelOn(settings, SHELVES[key].channel));
    const included = enabled.filter((key) => design.blocks.includes(key) || design.blocks.includes("categories"));
    const shelves = new Map(
        await Promise.all(
            included.map(async (key) => {
                const { items } = await getProducts({ kind: SHELVES[key].kind, sort: "popular", pageSize: 3 });
                return [key, items.slice(0, 3)] as const;
            }),
        ),
    );
    const visibleShelves = design.blocks.filter(isShelf).filter((key) => shelves.get(key)?.length);
    const navigation = [...new Set([...visibleShelves, ...enabled])].filter((key) => shelves.get(key)?.length);
    if (
        !visibleShelves.length &&
        !design.blocks.includes("quick_actions") &&
        !(design.blocks.includes("categories") && navigation.length) && !showHero
    )
        return null;

    function categoryLinks() {
        return navigation.map((key) => {
            const { icon: Icon, href } = SHELVES[key];
            return (
                <li key={key}>
                    <Link
                        href={visibleShelves.includes(key) ? `#home-${key}` : href}
                        prefetch={false}
                        className={styles.categoryLink}
                    >
                        <span className={styles.categoryIcon}>
                            <Icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="flex-1">{HOME_BLOCK_LABELS[key]}</span>
                        <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                </li>
            );
        });
    }

    function block(key: HomeDesignBlock) {
        if (key === "quick_actions") return <QuickLinks key={key} settings={settings} />;
        if (key === "categories") {
            if (!navigation.length) return null;
            return (
                <nav key={key} aria-label={HOME_BLOCK_LABELS.categories} className={styles.wide}>
                    <ul className={styles.categoryList}>{categoryLinks()}</ul>
                </nav>
            );
        }
        const products = shelves.get(key);
        if (!products?.length) return null;
        const { href, icon: Icon, action } = SHELVES[key];
        return (
            <section id={`home-${key}`} key={key} aria-labelledby={`home-title-${key}`} className={styles.shelf}>
                <div className={styles.shelfHeading}>
                    <h2
                        id={`home-title-${key}`}
                        className="flex min-w-0 items-center gap-2 text-xl font-semibold sm:text-2xl"
                    >
                        <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                        {HOME_BLOCK_LABELS[key]}
                    </h2>
                    <Link
                        href={href}
                        prefetch={false}
                        aria-label={`ดู${HOME_BLOCK_LABELS[key]}ทั้งหมด`}
                        className={styles.browseLink}
                    >
                        ดูทั้งหมด <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                </div>
                <ul className={styles.products}>
                    {products.map((product) => (
                        <li key={product.id} className="min-w-0">
                            <ProductCard product={product} presentation={design.card} actionLabel={action}
                                showStock={settings.product_display?.show_stock} />
                        </li>
                    ))}
                </ul>
            </section>
        );
    }

    const focus = design.template === "lavender" && visibleShelves.includes("fonts") ? "fonts"
        : design.template === "mint" && visibleShelves.includes("games") ? "games" : null;
    const heroDestination = focus ?? visibleShelves[0] ?? enabled[0];
    const hero = showHero && (
        <section className={styles.hero} aria-labelledby="home-design-title">
            <div className={styles.heroText}>
                <h1 id="home-design-title">{focus === "fonts" ? "ฟอนต์ไทยสำหรับงานของคุณ"
                    : focus === "games" ? "เติมเกม เลือกแพ็กเกจที่ใช่" : settings.home_text.hero_title}</h1>
                <p>{focus === "fonts" ? "ดูตัวอย่างตัวอักษรและสิทธิ์ใช้งานก่อนเลือกซื้อ"
                    : focus === "games" ? "เลือกเกมและแพ็กเกจที่เปิดขายจากแคตตาล็อกของร้าน" : settings.home_text.hero_subtitle}</p>
                {heroDestination && (
                    <Link className={styles.heroButton} href={SHELVES[heroDestination].href}>
                        {focus ? SHELVES[focus].action : "เลือกสินค้า"}<ArrowRight className="size-4" aria-hidden="true" />
                    </Link>
                )}
            </div>
            <Image alt="" src={`/home-designs/${design.template}-hero.webp`} width={520} height={300} preload className={styles.heroArt} />
        </section>
    );

    const sidebarIndex =
        design.template === "pastel-sidebar" && navigation.length ? design.blocks.indexOf("categories") : -1;
    return (
        <div
            className={styles.design}
            style={palette as CSSProperties}
            data-home-template={design.template}
            data-home-font={design.font}
            data-patterned={patterned}
        >
            {patterned && <style>{`body{background-color:${design.background}}`}</style>}
            <div className="container-page">
                {sidebarIndex < 0 ? (
                    <div className={styles.blocks}>
                        {hero && <div className={styles.wide}>{hero}</div>}
                        {design.blocks.map(block)}
                    </div>
                ) : (
                    <>
                        {sidebarIndex > 0 && (
                            <div className={`${styles.blocks} mb-6`}>
                                {design.blocks.slice(0, sidebarIndex).map(block)}
                            </div>
                        )}
                        <div className={styles.withSidebar}>
                            <aside className={styles.sidebar}>
                                <nav aria-label="เมนูหมวดสินค้า" className={styles.sidebarDesktop}>
                                    <p className="mb-2 px-2 font-semibold">หมวดสินค้า</p>
                                    <ul>{categoryLinks()}</ul>
                                </nav>
                                <details className={styles.sidebarMobile}>
                                    <summary className="flex cursor-pointer items-center justify-between font-semibold">
                                        หมวดสินค้า <ChevronDown className="size-4" aria-hidden="true" />
                                    </summary>
                                    <nav aria-label="เมนูหมวดสินค้า">
                                        <ul className="mt-2">{categoryLinks()}</ul>
                                    </nav>
                                </details>
                            </aside>
                            <div className={styles.blocks}>{hero}{design.blocks.slice(sidebarIndex + 1).map(block)}</div>
                        </div>
                    </>
                )}
            </div>
        </div>
    );
}

function QuickLinks({ settings }: { settings: Awaited<ReturnType<typeof getSettings>> }) {
    const links = [
        { href: "/contact", label: "ติดต่อร้าน", icon: Headset },
        { href: "/support", label: "ศูนย์ช่วยเหลือ", icon: LifeBuoy },
        { href: "/topup", label: "เติมเงิน", icon: Wallet, enabled: channelOn(settings, "topup") },
        { href: "/faq", label: "คำถามที่พบบ่อย", icon: BookOpen },
    ].filter(({ enabled, href }) => enabled !== false && !routeOff(settings.features, href));
    if (!links.length) return null;
    return (
        <nav aria-label="เมนูลัด" className={styles.wide}>
            <ul className={styles.quickLinks}>
                {links.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                        <Link href={href} className={styles.quickLink}>
                            <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                            <span>{label}</span>
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}
