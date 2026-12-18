import {
    ArrowRight, BadgePercent, ChevronDown, CircleHelp, Crown, Flame, Gift,
    House, LayoutGrid, PackagePlus, Receipt, ShoppingCart, TicketPercent, UserRoundPlus,
} from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";

import { DealTimer } from "@/components/features/products/deal-timer";
import { ProductCard, soldOutLast } from "@/components/features/products/product-card";
import { getAgentPrices } from "@/lib/agent-prices";
import { HotBadge, isHot } from "@/components/ui/hot-badge";
import { APP_LOGOS } from "@/components/ui/app-logos";
import { CategoryIcon } from "@/components/ui/icon";
import { Popover, PopoverClose } from "@/components/ui/overlay";
import { ProductLogo } from "@/components/ui/product-logo";
import { getActor } from "@/lib/auth";
import { openChannels } from "@/lib/channels";
import { getContent, getHomeShelves, getProducts, type getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";
import { heroLook } from "@/lib/hero-style";
import { DEFAULT_SIGNUP_IMAGE, type ResolvedHomeDesign, signupImageUrl } from "@/lib/home-design";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";
import type { ProductListItem } from "@api/modules/products";

import HeroCarousel, { type HeroSlide } from "./hero-carousel";
import { SHELVES, shelfProducts } from "./sections";
import ShowcaseSidebar from "./showcase-sidebar";
import ShelfTabs, { DealClock } from "./shelf-tabs";
import styles from "./store-showcase.module.css";

type Settings = Awaited<ReturnType<typeof getSettings>>;

// เมื่อร้านใส่เฉพาะข้อความ ใช้โลโก้ร้านกับไอคอนช่องทางที่เปิด แทนรูปตัวอย่าง
function StoreMessage({ settings, banner }: { settings: Settings; banner: HeroSlide }) {
    const logo = publicImageUrl(settings.store.logo_path);
    const channels = openChannels(settings).slice(0, 5);
    return (
        <span className={styles.message}>
            <span className={styles.copy}>
                <span className={styles.brand}>{settings.store.name}</span>
                <span className={styles.title}>{banner.title}</span>
                {banner.subtitle && <span className={styles.subtitle}>{banner.subtitle}</span>}
                <span className={styles.action}>ดูเลย <ArrowRight aria-hidden="true" className="size-[1em]" /></span>
            </span>
            <span className={styles.art} aria-hidden="true">
                {channels.map(({ key, icon }, index) => (
                    <span key={key}>
                        {index === 0 && logo ? (
                            <img src={logo} width={240} height={240} alt="" className="size-full object-contain" />
                        ) : (
                            <CategoryIcon name={icon} className="size-3/5" />
                        )}
                    </span>
                ))}
            </span>
        </span>
    );
}

async function StoreHero({ settings, short }: { settings: Settings; short: boolean }) {
    const { banners } = await getContent();
    const look = heroLook(settings.home_text);
    const slides: HeroSlide[] = banners.filter(({ placement }) => placement === "hero");
    if (!slides.length) {
        const { hero_title, hero_subtitle } = settings.home_text;
        if (!hero_title && !hero_subtitle) return null;
        slides.push({
            id: "home-text",
            title: hero_title || settings.store.name,
            subtitle: hero_subtitle,
            image_path: null,
            link: "/products",
        });
    }
    return (
        <div className={slides.length > 1 ? styles.stage : styles.single}>
            <h1 className="sr-only">{slides[0]!.title}</h1>
            <HeroCarousel
                slides={slides.map((banner) => banner.image_path ? banner : {
                    ...banner,
                    fallback: <StoreMessage settings={settings} banner={banner} />,
                })}
                variant="showcase"
                autoplay={look.autoplay}
                interval={look.interval}
                caption={look.caption}
                short={short}
            />
        </div>
    );
}

function StoreMenu({ settings, quick, palette, mascot }: {
    settings: Settings;
    quick: boolean;
    palette: CSSProperties;
    /** รูปการ์ดสมาชิกในเมนูซ้าย (null = ไม่มีรูป) */
    mascot: string | null;
}) {
    const { features } = settings;
    const channels = openChannels(settings).filter(({ key }) => key !== "topup").map(channel =>
        channel.key === "shop" ? { ...channel, icon: "crown", label: "แอปพรีเมียม", href: "/products?kind=app" } : channel,
    );
    const menu = (
        <nav aria-label="เมนูหมวด" className={styles.menu}>
            <Link href="/" aria-current="page"><House fill="currentColor" />หน้าแรก</Link>
            <hr />
            <Link href="/categories"><LayoutGrid />หมวดหมู่</Link>
            <div className={styles.channels}>
                {channels.map(({ key, icon, label, href }) => (
                    <Link key={key} href={href} prefetch={false}>
                        <CategoryIcon name={icon} />{label}
                    </Link>
                ))}
            </div>
            {quick && (
                <>
                    <hr />
                    {isOn(features, "promotions") && <Link href="/promotions"><BadgePercent />โปรโมชัน</Link>}
                    <Link href="/products?sort=popular"><Flame />สินค้าขายดี</Link>
                    <Link href="/products?sort=newest"><PackagePlus />สินค้าใหม่</Link>
                    {isOn(features, "order_lookup") && (
                        <><hr /><Link href="/orders"><Receipt />ตรวจสอบคำสั่งซื้อ</Link></>
                    )}
                </>
            )}
            {isOn(features, "membership") && (
                <Link href="/membership" className={styles.vip}>
                    <Crown aria-hidden="true" fill="currentColor" />
                    {mascot && <img src={mascot} alt="" width={132} height={132} />}
                    <strong>สมาชิกพรีเมียม</strong>
                    <span>สิทธิพิเศษเพียบ!</span>
                    <span className={styles.action}>สมัครเลย <ArrowRight /></span>
                </Link>
            )}
            {quick && !routeOff(features, "/contact") && <Link href="/contact"><CircleHelp />ช่วยเหลือ / ติดต่อเรา</Link>}
        </nav>
    );
    const bar = (
        <nav className={styles.bar} aria-label="เมนูแนวนอน">
            <Link href="/" aria-current="page"><House fill="currentColor" />หน้าหลัก</Link>
            {channels.map(({ key, href, label }) => (
                <Link key={key} href={href} prefetch={false}>{label}</Link>
            ))}
            <Popover
                align="end"
                label="บริการอื่น ๆ"
                trigger={<button type="button">บริการอื่น ๆ <ChevronDown aria-hidden="true" /></button>}
                className="grid max-h-[70vh] w-56 gap-1 overflow-y-auto p-2"
            >
                {[
                    { href: "/categories", label: "ทุกหมวดหมู่" },
                    { href: "/products", label: "สินค้าทั้งหมด" },
                    ...openChannels(settings).filter(({ key }) => key === "topup"),
                    ...(quick ? [
                        { href: "/products?sort=popular", label: "สินค้าขายดี" },
                        { href: "/products?sort=newest", label: "สินค้าใหม่" },
                    ] : []),
                    { href: "/promotions", label: "โปรโมชัน" },
                    { href: "/membership", label: "สมาชิกพรีเมียม" },
                    { href: "/rewards", label: "สะสมดาว" },
                    { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ" },
                    { href: "/faq", label: "คำถามที่พบบ่อย" },
                    { href: "/support", label: "แจ้งปัญหา / เคลม" },
                    { href: "/contact", label: "ช่วยเหลือ / ติดต่อเรา" },
                ].filter(({ href }) => !routeOff(features, href)).map(({ href, label }) => (
                    <PopoverClose asChild key={href}>
                        <Link href={href} className="rounded-lg px-3 py-2 text-sm hover:bg-muted">{label}</Link>
                    </PopoverClose>
                ))}
            </Popover>
        </nav>
    );
    return <ShowcaseSidebar bar={bar} palette={palette}>{menu}</ShowcaseSidebar>;
}

/** แถบสมัครสมาชิก: รูป/ข้อความตั้งที่ /admin/settings/home_design (signup_* ใน home_design) */
async function Signup({ settings, image, title, text }: {
    settings: Settings;
    image: string | null;
    title: string;
    text: string;
}) {
    const loggedIn = Boolean(await getActor());
    const vip = isOn(settings.features, "membership");
    if (loggedIn && !vip) return null;
    return (
        <Link className={styles.signup} href={loggedIn ? "/membership" : "/register"} data-image={Boolean(image)}>
            {image && <img src={image} alt="" width={140} height={140} />}
            <span>
                <strong>{loggedIn ? "สมาชิกพรีเมียม" : title}</strong>
                <span>{loggedIn ? "ดูแพ็กเกจและสิทธิพิเศษสำหรับสมาชิก" : text}</span>
            </span>
            <span className={styles.action}>
                <UserRoundPlus />{loggedIn ? "ดูสิทธิพิเศษ" : "สมัครสมาชิกฟรี"}<ArrowRight />
            </span>
            <Gift className={styles.gift} aria-hidden="true" />
        </Link>
    );
}

async function StorePromo({ settings }: { settings: Settings }) {
    const { banners } = await getContent();
    const promo = banners.find(({ placement }) => placement === "promo");
    if (!promo) return null;
    const href = promo.link || "/promotions";
    if (routeOff(settings.features, href)) return null;
    const image = publicImageUrl(promo.image_path);
    return (
        <Link href={href} className={styles.promo}>
            {image ? (
                <img alt="" src={image} loading="lazy" className="max-h-32 w-1/3 rounded-xl object-contain" />
            ) : (
                <Gift className="size-8 shrink-0 text-accent-foreground sm:size-12" aria-hidden="true" />
            )}
            <span className="min-w-0 wrap-anywhere">
                {promo.title}
                {promo.subtitle && <small className="block font-normal">{promo.subtitle}</small>}
            </span>
            <span className={styles.action}>ดูโปร <ArrowRight className="size-4" aria-hidden="true" /></span>
        </Link>
    );
}

function Tile({ product, deal, endsAt }: { product: ProductListItem; deal: boolean; endsAt: string | null }) {
    const { slug, name, short_description, from_price_satang: price, original_price_satang: original } = product;
    const discount = deal && original && price !== null && price < original
        ? Math.round((1 - price / original) * 100) : null;
    const image = publicImageUrl(product.image?.storage_path);
    const logoKey = slug === "canva-pro" ? "canva" : slug;
    const icon = product.icon || (Object.hasOwn(APP_LOGOS, logoKey) ? `brand:${logoKey}` : null);
    const soldOut = product.status === "out_of_stock" || product.stock_total === 0;
    return (
        <Link href={`/products/${slug}`} prefetch={false} className={styles.tile} data-sold-out={soldOut || undefined}>
            <span className={styles.logo} data-icon={image ? "image" : icon}>
                {image ? <img src={image} width={96} height={96} alt="" /> : (
                    <ProductLogo icon={icon} categoryIcon={product.category?.icon} className="size-[74%]" />
                )}
            </span>
            {discount ? <span className={styles.discount}>-{discount}%</span> : null}
            {/* ป้าย HOT ลูกไฟมุมขวาบน (ขายถึงเกณฑ์ หรือแถวดีลพิเศษ + ยังไม่หมด) ← ui/hot-badge.tsx · ป้าย -% ซ้ายบน */}
            {(isHot(product) || (deal && !soldOut)) && <HotBadge className={styles.hot} />}
            <h3>{name}</h3>
            {short_description && <span className={styles.detail}>{short_description}</span>}
            <span className={styles.price}>
                {soldOut ? "สินค้าหมด" : price === null ? "ดูราคา" : formatTHB(price)}
                {!!discount && original && !soldOut && <del>{formatTHB(original)}</del>}
                {!soldOut && <span className={styles.cart}><ShoppingCart aria-hidden="true" /></span>}
            </span>
            {/* แถวดีล: ไอคอนนาฬิกา + นับถอยหลัง (ไม่มีวันจบ = "ดีลพิเศษ") ← products/deal-timer.tsx */}
            {deal && !soldOut && <DealTimer endsAt={endsAt} />}
        </Link>
    );
}

/**
 * ปุ่มหมวดแบบไอคอนวงกลม (เฉพาะ market) ใต้แบนเนอร์
 * ช่องทางจาก openChannels() (lib/channels.ts) + ลิงก์ลัดที่ร้านเปิดฟังก์ชันไว้ (lib/features.ts)
 */
function CategoryChips({ settings }: { settings: Settings }) {
    const { features } = settings;
    const links = [
        ...openChannels(settings).map(channel => channel.key === "shop"
            ? { href: "/products?kind=app", label: "แอปพรีเมียม", icon: <Crown /> }
            : { href: channel.href, label: channel.label, icon: <CategoryIcon name={channel.icon} /> }),
        { href: "/products?sort=popular", label: "ขายดี", icon: <Flame /> },
        { href: "/products?sort=newest", label: "มาใหม่", icon: <PackagePlus /> },
        ...(isOn(features, "promotions") ? [{ href: "/promotions", label: "โปรโมชัน", icon: <BadgePercent /> }] : []),
        ...(isOn(features, "coupons") ? [{ href: "/account/coupons", label: "แจกโค้ด", icon: <TicketPercent /> }] : []),
        { href: "/categories", label: "ทุกหมวด", icon: <LayoutGrid /> },
    ].filter(({ href }) => !routeOff(features, href));
    return (
        <nav aria-label="หมวดสินค้า" className={styles.chips}>
            {links.map(({ href, label, icon }) => (
                <Link key={href} href={href} prefetch={false}>
                    <span aria-hidden="true">{icon}</span>
                    {label}
                </Link>
            ))}
        </nav>
    );
}

/**
 * แถบสมัครสมาชิกของร้านแน่น วางไว้ล่างสุดของหน้าแรก (ต่อจากสถิติ รีวิว FAQ)
 * ห่อด้วย .layout[data-variant="market"] เพื่อใช้สไตล์พาสเทลชุดเดียวกับบล็อกร้านแน่น
 * palette มาจาก homePalette() ใน designed-home.tsx · รูป/ข้อความตั้งที่ /admin/settings/home_design
 */
export function MarketSignup({ settings, design, palette }: {
    settings: Settings;
    design: ResolvedHomeDesign;
    palette: CSSProperties;
}) {
    if (!design.blocks.includes("quick_actions")) return null;
    return (
        <div className={styles.layout} data-variant="market" style={palette}>
            <div className={styles.main}>
                <Signup
                    settings={settings}
                    image={signupImageUrl(design.signup_image_path)}
                    title={design.signup_title}
                    text={design.signup_text}
                />
            </div>
        </div>
    );
}

const blocks: Partial<Record<ProductListItem["kind"], ResolvedHomeDesign["blocks"][number]>> = {
    app: "apps", game: "games", font: "fonts",
};

export default async function StoreShowcase({ settings, design, showHero, showPromo, tabs, palette }: {
    settings: Settings;
    design: ResolvedHomeDesign;
    palette: CSSProperties;
    showHero: boolean;
    showPromo: boolean;
    tabs: (keyof typeof SHELVES)[];
}) {
    // market = ร้านแน่น: ตารางสินค้าชิดกัน จำนวนตาม design.items · showcase = แถวเลื่อนข้าง 6 ใบ
    const market = design.template === "market";
    const perRow = market ? design.items : 6;
    const categories = design.blocks.includes("categories");
    const quick = design.blocks.includes("quick_actions");
    const channels = openChannels(settings).flatMap(({ key, kind, title, label }) => {
        const type = key === "shop" ? "app" : kind;
        if (!type) return [];
        const block = blocks[type];
        if (block ? !design.blocks.includes(block) : !categories) return [];
        return [{ type, label: key === "shop" ? "แอปพรีเมียม" : title || label,
            order: block ? design.blocks.indexOf(block) : design.blocks.length }];
    }).sort((a, b) => a.order - b.order);
    const allowed = (product: ProductListItem) => channels.some(({ type }) => type === product.kind);
    const [shelves, catalogs, picks, newest] = await Promise.all([
        getHomeShelves(),
        Promise.all(channels.map(async ({ type, label }) => ({
            key: type, title: label, items: (await getProducts({ kind: type, sort: "popular", pageSize: perRow })).items,
        }))),
        Promise.all(tabs.filter(key => key !== "specialOffers").map(shelfProducts)),
        // สินค้ามาใหม่ทุกหมวดที่เปิด (เฉพาะ market) → api /products?sort=newest
        market ? getProducts({ sort: "newest", pageSize: perRow * 2 }).then(({ items }) => items) : [],
    ]);

    const deals = tabs.includes("specialOffers") ? shelves.specialOffers.filter(allowed) : [];
    const endsAt = "flashSaleEndsAt" in shelves ? shelves.flashSaleEndsAt : null;
    // อิงลำดับชั้นที่ร้านเปิดก่อน เติมช่องว่างด้วยสินค้ายอดนิยมโดยไม่ซ้ำกัน
    const items = [...picks.flat().filter(allowed), ...catalogs.flatMap(group => group.items)];
    const all = [...new Map(items.map(product => [product.id, product])).values()];
    const fresh = newest.filter(allowed);
    // ราคาตัวแทนบนการ์ด (เฉพาะคนที่เป็นตัวแทน) ← lib/agent-prices.ts
    const agent = design.card === "standard" ? {} : await getAgentPrices([...new Set([...deals, ...all, ...fresh].map(p => p.id))].slice(0, 60));

    // เวลาจบดีลของแต่ละใบ: โปรโมชันที่สินค้านั้นอยู่ (api homeShelves dealEndsAt) → ไม่มีก็ใช้เวลาจบ Flash Sale
    const dealEnd = (id: string) => ("dealEndsAt" in shelves ? shelves.dealEndsAt[id] : undefined) ?? endsAt;
    // ตัวเลขนับถอยหลังบนหัวข้อดีล: Flash Sale ของร้าน → ไม่มีก็ใช้ดีลที่จะจบเร็วที่สุด (ที่ยังไม่หมดเวลา) · ไม่มีเลย = ไม่แสดง
    const now = Date.now();
    const headEnd = endsAt ?? deals
        .map(p => dealEnd(p.id))
        .filter((t): t is string => !!t && Date.parse(t) > now)
        .sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null;

    function row(items: ProductListItem[], deal = false) {
        const limit = deal ? (market ? 10 : 5) : perRow;
        return (
            <ul className={styles.row} data-deals={deal} data-card={design.card}>
                {soldOutLast(items).slice(0, limit).map(product => (
                    <li key={product.id}>
                        {design.card === "standard" ? <Tile product={product} deal={deal} endsAt={dealEnd(product.id)} /> : (
                            <ProductCard product={product} presentation={design.card}
                                agentPrice={agent[product.id] ?? null} dealEndsAt={deal ? dealEnd(product.id) : undefined}
                                showStock={settings.product_display?.show_stock} />
                        )}
                    </li>
                ))}
            </ul>
        );
    }
    const groups = [{ key: "all", title: "ทั้งหมด", items: all }, ...catalogs]
        .filter(group => group.items.length)
        .map(({ key, title, items }) => ({ key, title, content: row(items) }));
    return (
        <div className={styles.layout} data-variant={market ? "market" : "showcase"}>
            {/* ร้านแน่นไม่มีเมนูข้าง: คอมใช้แถวเมนูหมวดในหัวเว็บ (layout/market-nav.tsx) · มือถือใช้ลิ้นชัก ☰ (layout/market-menu.tsx) */}
            {categories && !market && <StoreMenu settings={settings} quick={quick} palette={palette} mascot={DEFAULT_SIGNUP_IMAGE} />}
            <div className={styles.main}>
                {showHero && <StoreHero settings={settings} short={market} />}
                {market && <CategoryChips settings={settings} />}
                {!!deals.length && (
                    <section aria-labelledby="deals-heading">
                        <div className={styles.heading}>
                            {/* ไอคอน HOT ลูกไฟหน้าหัวข้อ (ui/hot-badge.tsx แบบเดียวกับป้ายบนการ์ด) */}
                            <h2 id="deals-heading"><HotBadge decorative className={styles.dealHot} />ดีลพิเศษวันนี้</h2>
                            {headEnd && <DealClock endsAt={headEnd} />}
                            {isOn(settings.features, "promotions") && (
                                <Link href="/promotions">ดูทั้งหมด <ArrowRight aria-hidden="true" /></Link>
                            )}
                        </div>
                        {row(deals, true)}
                    </section>
                )}
                <ShelfTabs groups={groups} />
                {market && !!fresh.length && (
                    <section aria-labelledby="new-heading">
                        <div className={styles.heading}>
                            <h2 id="new-heading"><PackagePlus aria-hidden="true" />สินค้ามาใหม่</h2>
                            <Link href="/products?sort=newest">ดูทั้งหมด <ArrowRight aria-hidden="true" /></Link>
                        </div>
                        {row(fresh)}
                    </section>
                )}
                {/* ร้านแน่นย้ายแถบสมัครสมาชิกไปล่างสุดของหน้า → MarketSignup (เรียกจาก home-content.tsx) */}
                {quick && !market && (
                    <Signup settings={settings} image={DEFAULT_SIGNUP_IMAGE} title="สมัครสมาชิก" text="รับสิทธิพิเศษและโปรโมชันก่อนใคร" />
                )}
                {showPromo && <StorePromo settings={settings} />}
            </div>
        </div>
    );
}
