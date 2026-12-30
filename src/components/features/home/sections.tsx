import { BadgePercent, Crown, Headset, PackageSearch, ShieldCheck, Star, Ticket } from "lucide-react";
import Link from "next/link";

import { ProductGrid } from "@/components/features/products/product-card";
import { PinnedBadge, ReviewReply } from "@/components/features/reviews/review-extras";
import StarCardView from "@/components/features/rewards/star-card";
import { buttonVariants } from "@/components/ui/button";
import { CategoryCard } from "@/components/features/products/category-card";
import { Reveal } from "@/components/ui/reveal";
import { getActor } from "@/lib/auth";
import { getCategories, getContent, getHomeShelves, getReviews, getSettings } from "@/lib/data";
import { isOn, routeOff } from "@/lib/features";
import { cn } from "@/lib/utils";
import { heroLook } from "@/lib/hero-style";
import { formatTHB } from "@/lib/validators";
import { VIP_AGENT, VIP_EXCEPT, VIP_RETAIL, VIP_SCOPE } from "@/lib/vip";

import BannerArtwork from "./banner-artwork";
import HeroCarousel, { type HeroSlide } from "./hero-carousel";
import SectionHeading from "./section-heading";

/* ทุก Section เป็น component ของตัวเอง — ลำดับ/เปิดปิดมาจาก site_sections (ดู registry.tsx) */

const DEFAULT_HERO_SLIDES: HeroSlide[] = [
    {
        id: "sample-premium",
        title: "แอปพรีเมียมครบ จบในร้านเดียว",
        subtitle: null,
        image_path: "/home-banners/banner-1-premium.png",
        link: "/products",
    },
    {
        id: "sample-vip",
        title: "สมาชิก VIP ลดเพิ่มแอปพรีเมียมและฟอนต์",
        subtitle: null,
        image_path: "/home-banners/banner-2-vip-retail.png",
        link: "/membership",
    },
    {
        id: "sample-topup",
        title: "เติมเกม เติมเงิน ไวในไม่กี่นาที",
        subtitle: null,
        image_path: "/home-banners/banner-3-topup.png",
        link: "/games",
    },
];

/** 02 Announcement Bar */
export async function AnnouncementSection() {
    const { announcements } = await getContent();
    // ประกาศที่มีรูปไปอยู่ในป๊อปอัปแล้ว แถบนี้จึงใช้ประกาศข้อความก่อน
    const a = announcements.find((x) => !x.image_path) ?? announcements[0];
    if (!a) return null;
    return (
        <div className="bg-pastel-lavender text-accent-foreground">
            <p className="container-page py-2.5 text-center text-sm">
                {a.link ? (
                    <Link href={a.link} className="underline-offset-4 hover:underline">
                        {a.message}
                    </Link>
                ) : (
                    a.message
                )}
            </p>
        </div>
    );
}

/** 03 Hero Banner — แบบที่แอดมินเลือก (lib/hero-style.ts): classic = ด้านล่างนี้ · carousel/fullwidth = hero-carousel.tsx */
export async function HeroSection() {
    const [{ banners }, settings] = await Promise.all([getContent(), getSettings()]);
    const heroes = banners.filter((b) => b.placement === "hero");
    const look = heroLook(settings.home_text);
    const slides =
        heroes.length > 0
            ? heroes
            : look.style !== "classic"
              ? DEFAULT_HERO_SLIDES.filter((slide) => !routeOff(settings.features, slide.link ?? "/products"))
              : [];
    const hero = heroes[0] ?? slides[0];
    if (look.style !== "classic" && slides.length > 0)
        return (
            <div className="mx-auto w-full max-w-[1720px] px-3 pt-4 sm:px-6 sm:pt-7">
                <h1 className="sr-only">{hero?.title ?? settings.home_text.hero_title}</h1>
                <HeroCarousel
                    slides={slides}
                    variant={look.style}
                    autoplay={look.autoplay}
                    interval={look.interval}
                    caption={heroes.length > 0 ? look.caption : false}
                />
            </div>
        );
    return (
        <section className="container-page pt-6 sm:pt-10" aria-labelledby="hero-title">
            <div className="relative overflow-hidden rounded-[2rem] bg-pastel-pink px-6 py-12 sm:px-12 sm:py-20">
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-20 size-72 rounded-full bg-pastel-lavender/80 blur-2xl"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -bottom-24 right-24 size-60 rounded-full bg-pastel-mint/70 blur-2xl"
                />
                <div className={cn("relative grid items-center gap-6", hero?.image_path && "lg:grid-cols-2")}>
                    <div className="flex max-w-xl flex-col items-start gap-4">
                        <span className="rounded-full bg-card/80 px-3 py-1 text-xs font-medium text-secondary-foreground">
                            ส่งอัตโนมัติ · มีประกันทุกแพ็กเกจ
                        </span>
                        <h1 id="hero-title" className="text-4xl leading-tight sm:text-5xl">
                            {hero?.title ?? settings.home_text.hero_title}
                        </h1>
                        <p className="text-base text-muted-foreground sm:text-lg">
                            {hero?.subtitle ?? settings.home_text.hero_subtitle}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                            <Link href={hero?.link ?? "/products"} className={buttonVariants({ size: "lg" })}>
                                เลือกซื้อเลย
                            </Link>
                            {isOn(settings.features, "membership") && (
                                <Link href="/membership" className={buttonVariants({ variant: "outline", size: "lg" })}>
                                    สมัคร VIP
                                </Link>
                            )}
                        </div>
                    </div>
                    {/* รูปกดได้เฉพาะแบนเนอร์ที่ใส่ลิงก์ (ปุ่มด้านซ้ายไปที่เดียวกัน จึงไม่ให้โปรแกรมอ่านจออ่านซ้ำ) */}
                    {hero?.link && hero.image_path ? (
                        <Link href={hero.link} tabIndex={-1} aria-hidden="true">
                            <BannerArtwork path={hero.image_path} sizes="(min-width: 1024px) 45vw, 90vw" />
                        </Link>
                    ) : (
                        <BannerArtwork path={hero?.image_path} sizes="(min-width: 1024px) 45vw, 90vw" />
                    )}
                </div>
            </div>
        </section>
    );
}

/** 04 Promotional Banner */
export async function PromoBannerSection() {
    const { banners } = await getContent();
    const promo = banners.find((b) => b.placement === "promo");
    if (!promo) return null;
    const box = "flex items-center justify-between gap-4 rounded-xl bg-pastel-peach px-5 py-4 sm:px-8";
    const body = (
        <div className="min-w-0">
            <p className="font-display text-lg">{promo.title}</p>
            {promo.subtitle && <p className="text-sm text-muted-foreground">{promo.subtitle}</p>}
            <BannerArtwork
                path={promo.image_path}
                sizes="(min-width: 640px) 480px, 70vw"
                className={promo.image_path ? "mt-2 max-w-lg" : undefined}
            />
        </div>
    );
    return (
        <section className="container-page pt-4">
            {/* ไม่ใส่ลิงก์ = ป้ายเฉยๆ ไม่มีปุ่ม */}
            {promo.link ? (
                <Link href={promo.link} className={cn(box, "transition-transform hover:-translate-y-0.5")}>
                    {body}
                    <span className={cn(buttonVariants({ variant: "dark", size: "sm" }), "shrink-0")}>ดูโปร</span>
                </Link>
            ) : (
                <div className={box}>{body}</div>
            )}
        </section>
    );
}

/** 05 Quick Action */
export async function QuickActionsSection() {
    const { features } = await getSettings();
    const actions = [
        { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ", icon: PackageSearch, tint: "bg-pastel-sky" },
        { href: "/promotions", label: "โปรโมชั่น", icon: BadgePercent, tint: "bg-pastel-peach" },
        { href: "/rewards", label: "สะสมดาว", icon: Star, tint: "bg-pastel-pink" },
        { href: "/membership", label: "สมาชิก VIP", icon: Crown, tint: "bg-pastel-lavender" },
        { href: "/support", label: "แจ้งเคลม", icon: ShieldCheck, tint: "bg-pastel-mint" },
        { href: "/contact", label: "ติดต่อร้าน", icon: Headset, tint: "bg-pastel-sky" },
    ];
    return (
        <nav aria-label="เมนูลัด" className="container-page pt-8">
            <ul className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                {actions
                    .filter((a) => !routeOff(features, a.href))
                    .map(({ href, label, icon: Icon, tint }) => (
                        <li key={href}>
                            <Link
                                href={href}
                                className="flex flex-col items-center gap-2 rounded-xl p-2 text-center text-[13px] hover:bg-muted"
                            >
                                <span className={`grid size-14 place-items-center rounded-2xl ${tint}`}>
                                    <Icon className="size-6" aria-hidden="true" strokeWidth={1.75} />
                                </span>
                                {label}
                            </Link>
                        </li>
                    ))}
            </ul>
        </nav>
    );
}

/** 06 Popular Categories */
export async function PopularCategoriesSection() {
    const categories = await getCategories();
    return (
        <section className="container-page section-gap">
            <SectionHeading title="หมวดหมู่ยอดนิยม" href="/categories" />
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
                {categories.map((c,i) => <li key={c.slug}><CategoryCard category={c} index={i} /></li>)}
            </ul>
        </section>
    );
}

/** 07–10 ชั้นวางสินค้า (Featured / Best Sellers / New Arrivals / Special Offers) */
export const SHELVES = {
    combined: { title: "สินค้าน่าเลือก", subtitle: undefined, href: "/products" },
    featured: { title: "สินค้าแนะนำ", subtitle: "คัดมาให้แล้ว คุ้มทุกแพ็กเกจ", href: "/products?featured=1" },
    bestSellers: { title: "สินค้าขายดี", subtitle: "ลูกค้าเลือกซื้อมากที่สุด", href: "/products?sort=popular" },
    newArrivals: { title: "สินค้ามาใหม่", subtitle: undefined, href: "/products?sort=newest" },
    specialOffers: { title: "สินค้าลดราคา", subtitle: "ราคาพิเศษช่วงนี้เท่านั้น", href: "/promotions" },
} as const;

export async function shelfProducts(shelf: keyof typeof SHELVES) {
    const shelves = await getHomeShelves();
    // ให้สินค้าแนะนำขึ้นก่อน และใช้สินค้าขายดีเติมรายการที่เหลือ
    const products = shelf === "combined"
        ? [...new Map([...shelves.featured, ...shelves.bestSellers].map((product) => [product.id, product])).values()]
        : shelves[shelf];
    return products.slice(0, 8);
}

export async function ShelfSection({ shelf }: { shelf: keyof typeof SHELVES }) {
    const items = await shelfProducts(shelf);
    if (!items.length) return null;
    const meta = SHELVES[shelf];
    return (
        <section className="container-page section-gap">
            <Reveal>
                <SectionHeading title={meta.title} subtitle={meta.subtitle} href={meta.href} />
                <ProductGrid products={items} priorityCount={shelf === "featured" || shelf === "combined" ? 2 : 0} showCategory={shelf === "combined"} />
            </Reveal>
        </section>
    );
}

/**
 * ของพร้อมส่ง จัดเต็ม: สินค้าค้างสต๊อกที่ระบบดันขาย (ค้างมากสุดขึ้นก่อน + ราคาลดอัตโนมัติแล้ว)
 * ข้อมูล ← api /storefront/home (clearance) ← products/clearance.ts · หัวข้อ/ป้ายแอดมินตั้งที่ /admin/settings/stock_push
 * ไม่มีของค้าง หรือแอดมินปิดระบบ = ไม่แสดง
 */
export async function ClearanceSection() {
    const [{ clearance }, settings] = await Promise.all([getHomeShelves(), getSettings()]);
    if (!clearance?.length) return null;
    const push = settings.stock_push;
    return (
        <section className="container-page section-gap">
            <Reveal className="rounded-4xl bg-linear-to-br from-primary/12 via-pastel-peach/60 to-accent/12 p-4 ring-1 ring-primary/15 sm:p-6">
                <SectionHeading
                    title={push?.title || "ของพร้อมส่ง จัดเต็ม"}
                    subtitle={push?.subtitle || undefined}
                    href="/promotions"
                />
                <ProductGrid products={clearance} />
            </Reveal>
        </section>
    );
}

/** 11 VIP Membership · ตัวแทนเห็นแพ็กเกจแต่ไม่มีปุ่มสมัคร (API กันซ้ำที่ membership.service.ts) */
export async function VipMembershipSection() {
    const [{ plans }, actor] = await Promise.all([getContent(), getActor()]);
    const agent = actor?.roles.includes("reseller") ?? false;
    const vip = plans.filter((p) => p.price_satang > 0);
    if (!vip.length) return null;
    return (
        <section className="container-page section-gap">
            <Reveal className="grid gap-6 rounded-[2rem] bg-foreground px-6 py-10 text-background sm:px-10 lg:grid-cols-[1fr_1.4fr] lg:items-center">
                <div className="flex flex-col gap-3">
                    <span className="flex w-fit items-center gap-1.5 rounded-full bg-background/10 px-3 py-1 text-xs">
                        <Crown className="size-3.5" aria-hidden="true" /> VIP Membership
                    </span>
                    <h2 className="text-3xl">สมาชิกพิเศษ ลดอัตโนมัติ</h2>
                    <p className="text-background/75">{VIP_SCOPE} พร้อมดาวสะสมคูณพิเศษและสิทธิ์เคลมด่วน</p>
                    <ul className="flex flex-col gap-1 text-sm text-background/75">
                        <li>· {VIP_EXCEPT}</li>
                        <li>· {agent ? VIP_AGENT : VIP_RETAIL}</li>
                    </ul>
                </div>
                <ul className="grid gap-3 sm:grid-cols-2">
                    {vip.map((p) => (
                        <li
                            key={p.code}
                            className="flex flex-col gap-3 rounded-xl bg-background/[0.06] p-5 ring-1 ring-background/15"
                        >
                            <p className="font-display text-lg">{p.name}</p>
                            <p className="text-2xl font-semibold">
                                {formatTHB(p.price_satang)}
                                <span className="text-sm font-normal text-background/70">
                                    {" "}
                                    / {p.duration_days === 365 ? "ปี" : "เดือน"}
                                </span>
                            </p>
                            <ul className="flex flex-col gap-1 text-sm text-background/80">
                                {p.perks.map((perk) => (
                                    <li key={perk}>· {perk}</li>
                                ))}
                            </ul>
                            {!agent && (
                                <Link
                                    href={`/membership?plan=${p.code}`}
                                    className={cn(
                                        buttonVariants({ size: "sm" }),
                                        "mt-auto w-fit bg-background text-foreground hover:bg-background/90",
                                    )}
                                >
                                    สมัครเลย
                                </Link>
                            )}
                        </li>
                    ))}
                </ul>
            </Reveal>
        </section>
    );
}

/** 12 Star Rewards */
export async function StarRewardsSection() {
    const settings = await getSettings();
    return (
        <section className="container-page section-gap">
            <Reveal className="grid items-center gap-8 lg:grid-cols-2">
                <div className="flex flex-col gap-3">
                    <span className="flex w-fit items-center gap-1.5 rounded-full bg-pastel-pink px-3 py-1 text-xs text-secondary-foreground">
                        <Star className="size-3.5" aria-hidden="true" /> Star Rewards
                    </span>
                    <h2 className="text-3xl">ซื้อ รีวิว ชวนเพื่อน รับดาว</h2>
                    <p className="text-muted-foreground">
                        ทุก {formatTHB(settings.star_rules.satang_per_star)} รับ 1 ดาว สะสมครบแลกคูปอง ส่วนลด หรือแพ็กเกจฟรี
                        ดาวมีอายุ {settings.star_rules.expire_days} วัน
                    </p>
                    <div className="flex flex-wrap gap-2">
                        <Link href="/rewards" className={buttonVariants()}>
                            ดูบัตรสะสมดาว
                        </Link>
                        <Link href="/rewards/redeem" className={buttonVariants({ variant: "outline" })}>
                            <Ticket className="size-4" aria-hidden="true" />
                            แลกของรางวัล
                        </Link>
                    </div>
                </div>
                <StarCardView
                    storeName={settings.store.name}
                    customerCode="VZX-0000017"
                    filled={7}
                    slots={settings.star_rules.card_slots}
                    toNext={3}
                    sample
                />
            </Reveal>
        </section>
    );
}

/** 13 Customer Reviews */
export async function ReviewsSection() {
    const [reviews, settings] = await Promise.all([
        getReviews(6) as Promise<
            {
                id: string;
                rating: number;
                body: string | null;
                reply?: string | null;
                pinned?: boolean;
                product: { name: string } | null;
            }[]
        >,
        getSettings(),
    ]);
    if (!reviews.length) return null;
    return (
        <section className="container-page section-gap">
            <SectionHeading title="รีวิวจากลูกค้า" subtitle="ทุกรีวิวมาจากการสั่งซื้อจริง" href="/reviews" />
            <ul className="grid gap-3 sm:grid-cols-3">
                {reviews.slice(0, 3).map((r) => (
                    <li key={r.id} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-5">
                        <span className="flex text-warning" aria-label={`${r.rating} จาก 5 ดาว`}>
                            {Array.from({ length: 5 }, (_, i) => (
                                <Star
                                    key={i}
                                    className={cn("size-4", i < r.rating && "fill-current")}
                                    aria-hidden="true"
                                />
                            ))}
                        </span>
                        <PinnedBadge pinned={r.pinned} />
                        {r.body && <p className="text-[15px]">{r.body}</p>}
                        <ReviewReply reply={r.reply} storeName={settings.store.name} />
                        <p className="mt-auto text-xs text-muted-foreground">ซื้อ {r.product?.name}</p>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** 14 FAQ */
export async function FaqSection({ limit = 4 }: { limit?: number }) {
    const { faqs } = await getContent();
    if (!faqs.length) return null;
    return (
        <section className="container-page section-gap max-w-3xl">
            <SectionHeading title="คำถามที่พบบ่อย" href="/faq" />
            <div className="flex flex-col gap-2">
                {faqs.slice(0, limit).map((f) => (
                    <details
                        key={f.id}
                        className="group rounded-xl border border-border bg-card px-5 py-4 open:bg-muted/40"
                    >
                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium [&::-webkit-details-marker]:hidden">
                            {f.question}
                            <span
                                aria-hidden="true"
                                className="text-muted-foreground transition-transform group-open:rotate-45"
                            >
                                +
                            </span>
                        </summary>
                        <p className="pt-3 text-[15px] text-muted-foreground">{f.answer}</p>
                    </details>
                ))}
            </div>
        </section>
    );
}
