import { ArrowRight, BookOpen, ChevronRight, ClipboardList, Crown, Headset, MessageCircleMore, ShieldCheck, Star, Tag, Wallet } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { ProductCard, soldOutLast } from "@/components/features/products/product-card";
import { CategoryIcon } from "@/components/ui/icon";
import { channelOn, openChannels } from "@/lib/channels";
import { getHomeShelves, getProducts, type getSettings } from "@/lib/data";
import { isLocalSupabase } from "@/lib/env";
import { routeOff } from "@/lib/features";
import type { HomeLink } from "@/lib/home-blocks";
import type { HomeLook } from "@/lib/home-design";
import { publicImageUrl } from "@/lib/storage-url";
import type { HomeArt } from "@/lib/validators/home-design";
import type { ProductListItem } from "@api/modules/products";

import styles from "./designed-home.module.css";
import { SHELVES } from "./sections";

/**
 * บล็อกใต้แบนเนอร์ของเทมเพลตหน้าแรก ← designed-home.tsx
 *   ปุ่มหมวด (CategoryTiles) · ปุ่มลัด (QuickLinks) · การ์ดโปรคู่ (Promos) · ชั้นสินค้า (loadShelf + ShelfBox)
 *   ทรงของแต่ละแบบอยู่ที่ designed-home.module.css (data-tiles / data-quick / data-look)
 */
type Settings = Awaited<ReturnType<typeof getSettings>>;

/** ไอคอนหมวด: รูปที่ร้านอัปโหลด → ไอคอน 3 มิติ → ไอคอนเส้นที่เลือกในหลังบ้าน */
export function LinkIcon({ link, size = 96 }: { link: Pick<HomeLink, "art" | "image" | "icon">; size?: number }) {
    const image = publicImageUrl(link.image);
    if (image) return <Image src={image} unoptimized={isLocalSupabase} alt="" width={size} height={size} className={styles.iconPhoto} />;
    if (link.art) return <Image src={link.art} alt="" width={size} height={size} className={styles.icon3d} />;
    return <span className={styles.iconLine} aria-hidden="true"><CategoryIcon name={link.icon} /></span>;
}

export function CategoryTiles({ links, shape, anchors }: {
    links: HomeLink[];
    shape: HomeLook["tiles"];
    /** แบบแท็บ: หมวดที่มีชั้นสินค้าอยู่ในหน้านี้ → เลื่อนไปที่ชั้นนั้น */
    anchors: Set<string>;
}) {
    if (!links.length) return null;
    const heading = shape === "pills" || shape === "circles" ? "หมวดหมู่ยอดนิยม" : shape === "cards" ? "หมวดหมู่หลัก" : null;
    return (
        <nav aria-label="เมนูหมวด" className={styles.categories}>
            {heading && <h2 className={styles.heading} data-center={shape === "cards" || undefined}>{heading}</h2>}
            <ul className={styles.tiles} data-tiles={shape} data-count={links.length}>
                {links.map((link) => (
                    <li key={link.id}>
                        <Link href={shape === "tabs" && anchors.has(link.id) ? `#${shelfId(link.id)}` : link.href} prefetch={false}>
                            <LinkIcon link={link} />
                            <span><strong>{link.label}</strong><small>{link.hint}</small></span>
                            <ChevronRight aria-hidden="true" className={styles.chevron} />
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

/** เมนูหมวดด้านข้าง (คอม) / พับได้ (มือถือ) */
export function SideMenu({ links, mobile }: { links: HomeLink[]; mobile?: boolean }) {
    const channels = links.filter(({ id }) => !id.startsWith("cat:"));
    const categories = links.filter(({ id }) => id.startsWith("cat:"));
    const list = (items: HomeLink[]) => (
        <ul>
            {items.map((link) => (
                <li key={link.id}><Link href={link.href} prefetch={false}><LinkIcon link={link} size={48} />{link.label}</Link></li>
            ))}
        </ul>
    );
    return (
        <nav aria-label="เมนูหมวดสินค้า" className={styles.sideMenu}>
            {!mobile && <p>หมวดสินค้า</p>}
            {list(channels)}
            {channels.length > 0 && categories.length > 0 && <hr />}
            {list(categories)}
        </nav>
    );
}

export function QuickLinks({ settings, count }: { settings: Settings; count: 4 | 6 }) {
    const all = count === 6
        ? [
              { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ", icon: ClipboardList },
              { href: "/promotions", label: "โปรโมชั่น", icon: Tag },
              { href: "/rewards", label: "สะสมดาว", icon: Star },
              { href: "/membership", label: "สมาชิก VIP", icon: Crown },
              { href: "/support", label: "แจ้งเคลม", icon: ShieldCheck },
              { href: "/contact", label: "ติดต่อร้าน", icon: Headset },
          ]
        : [
              { href: "/contact", label: "ติดต่อร้าน", icon: MessageCircleMore },
              { href: "/membership", label: "สมาชิก VIP", icon: Crown },
              ...(channelOn(settings, "topup") ? [{ href: "/topup", label: "เติมเงิน", icon: Wallet }] : []),
              { href: "/help", label: "วิธีสั่งซื้อ", icon: BookOpen },
          ];
    const links = all.filter(({ href }) => !routeOff(settings.features, href));
    return (
        <nav aria-label="เมนูลัด">
            <ul className={styles.quick} data-quick={count}>
                {links.map(({ href, label, icon: Icon }) => (
                    <li key={href}>
                        <Link href={href} prefetch={false}>
                            <Icon aria-hidden="true" /><span>{label}</span><ChevronRight aria-hidden="true" className={styles.chevron} />
                        </Link>
                    </li>
                ))}
            </ul>
        </nav>
    );
}

const PROMO_ART: Record<string, HomeArt> = {
    apps: "foxphone", games: "games", fonts: "fonts", topup: "store", mobile: "foxwave", cards: "store",
    bills: "foxtablet", "line-stickers": "foxbox", "discord-gifts": "rewards",
};

/** การ์ดโปรโมตคู่: 2 หมวดแรกที่เลือกไว้ในเมนูหมวด */
export function Promos({ links }: { links: HomeLink[] }) {
    if (!links.length) return null;
    return (
        <ul className={styles.promos}>
            {links.slice(0, 2).map((link) => (
                <li key={link.id}>
                    <Link href={link.href} prefetch={false}>
                        <span><strong>{link.label}</strong><small>{link.hint}</small><b>ดูเพิ่มเติม <ArrowRight aria-hidden="true" /></b></span>
                        {link.image || link.id.startsWith("cat:")
                            ? <LinkIcon link={link} size={200} />
                            : <Image src={`/home-art/${PROMO_ART[link.id] ?? "store"}.webp`} alt="" width={1200} height={900} sizes="(min-width: 768px) 300px, 45vw" />}
                    </Link>
                </li>
            ))}
        </ul>
    );
}

export type Shelf = {
    id: string;
    title: string;
    hint: string;
    href: string;
    icon: Pick<HomeLink, "art" | "image" | "icon">;
    /** การ์ดปกหน้าแถว (แบบเวที) */
    cover: HomeArt;
    action: string;
    /** ว่าง = หมวดที่ไม่มีรายการสินค้าให้ดึง (เช่น LINE เติมเงิน) → แสดงเป็นแถบลิงก์ */
    products: ProductListItem[];
    banner?: boolean;
};

const art = (name: string, icon: string) => ({ art: `/home-art/icons/${name}.webp`, image: null, icon });
const COLLECTIONS = {
    ready: { shelf: "clearance", title: "ของพร้อมส่ง จัดเต็ม", hint: "พร้อมส่งทันที", href: "/promotions", icon: art("bag", "package"), cover: "foxphone" },
    popular: { shelf: "bestSellers", ...SHELVES.bestSellers, hint: SHELVES.bestSellers.subtitle, icon: art("crown", "flame"), cover: "foxcrown" },
    newest: { shelf: "newArrivals", ...SHELVES.newArrivals, hint: "อัปเดตใหม่ล่าสุด", icon: art("gift", "package-plus"), cover: "giftbox" },
    deals: { shelf: "specialOffers", ...SHELVES.specialOffers, hint: SHELVES.specialOffers.subtitle, icon: art("star", "badge-percent"), cover: "rewards" },
    featured: { shelf: "featured", ...SHELVES.featured, hint: SHELVES.featured.subtitle, icon: art("all", "star"), cover: "cakestand" },
} as const;
const KINDS: Record<string, { kind: string; action: string; cover: HomeArt }> = {
    apps: { kind: "app", action: "เลือกแพ็กเกจ", cover: "foxphone" },
    games: { kind: "game", action: "เลือกเกม", cover: "games" },
    fonts: { kind: "font", action: "ดูฟอนต์", cover: "fonts" },
};

export const shelfId = (id: string) => `home-${id.replace(":", "-")}`;

/** ข้อมูลของบล็อกสินค้า 1 บล็อก · null = ไม่มีของให้แสดง / หมวดปิดอยู่ / ไม่ใช่บล็อกสินค้า */
export async function loadShelf(id: string, count: number, settings: Settings, links: HomeLink[]): Promise<Shelf | null> {
    if (Object.hasOwn(COLLECTIONS, id)) {
        const { shelf, title, hint, href, icon, cover } = COLLECTIONS[id as keyof typeof COLLECTIONS];
        // ทุกช่องทางที่ร้านเปิดและมีสินค้าในแคตตาล็อก (รวมมือถือ บัตร บิล)
        const open = new Set<string>(openChannels(settings).flatMap(({ key, kind }) => (key === "shop" ? "app" : (kind ?? []))));
        const products = ((await getHomeShelves())[shelf] ?? []).filter((p) => open.has(p.kind));
        if (!products.length) return null;
        return {
            id, hint, icon, cover, action: "เลือกแพ็กเกจ", products: soldOutLast(products).slice(0, count),
            title: id === "ready" ? settings.stock_push?.title || title : title,
            href: routeOff(settings.features, href) ? "/products" : href,
        };
    }
    const link = links.find((l) => l.id === id);
    if (!link) return null;
    const base = { id, title: link.label, hint: link.hint, href: link.href, icon: link };
    const kind = KINDS[id];
    if (!kind && !id.startsWith("cat:")) return { ...base, cover: PROMO_ART[id] ?? "store", action: "", products: [], banner: true };
    const { items } = await getProducts(kind
        ? { kind: kind.kind, sort: "popular", pageSize: count }
        : { category: id.slice(4), sort: "manual", pageSize: count });
    if (!items.length) return null;
    return { ...base, cover: kind?.cover ?? "foxbox", action: kind?.action ?? "เลือกแพ็กเกจ", products: soldOutLast(items).slice(0, count) };
}

export function ShelfBox({ shelf, card, settings, agent, cover }: {
    shelf: Shelf;
    card: Parameters<typeof ProductCard>[0]["presentation"];
    settings: Settings;
    agent: Record<string, number | null | undefined>;
    /** แบบเวที: มีการ์ดปกนำหน้าแถวสินค้า */
    cover: boolean;
}): ReactNode {
    if (shelf.banner) {
        return (
            <Link id={shelfId(shelf.id)} href={shelf.href} prefetch={false} className={styles.linkBanner}>
                <LinkIcon link={shelf.icon} />
                <span><strong>{shelf.title}</strong><small>{shelf.hint}</small></span>
                <b>เข้าดู <ArrowRight aria-hidden="true" /></b>
            </Link>
        );
    }
    const heading = `${shelfId(shelf.id)}-title`;
    return (
        <section id={shelfId(shelf.id)} aria-labelledby={heading} className={styles.shelf}>
            <div className={styles.shelfHeading}>
                <LinkIcon link={shelf.icon} size={64} />
                <h2 id={heading}>{shelf.title}</h2>
                <small>{shelf.hint}</small>
                <Link href={shelf.href} prefetch={false} aria-label={`ดู${shelf.title}ทั้งหมด`}>ดูทั้งหมด <ChevronRight aria-hidden="true" /></Link>
            </div>
            <div className={styles.shelfBody}>
                {cover && (
                    <Link href={shelf.href} prefetch={false} className={styles.cover} tabIndex={-1} aria-hidden="true">
                        <span><strong>{shelf.title}</strong><small>{shelf.hint}</small></span>
                        <Image src={`/home-art/${shelf.cover}.webp`} alt="" width={1200} height={900} sizes="260px" />
                    </Link>
                )}
                <ul className={styles.products} data-card={card} data-count={shelf.products.length}>
                    {shelf.products.map((product) => (
                        <li key={product.id}>
                            <ProductCard product={product} presentation={card} actionLabel={shelf.action}
                                agentPrice={agent[product.id] ?? null} showStock={settings.product_display?.show_stock} />
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}
