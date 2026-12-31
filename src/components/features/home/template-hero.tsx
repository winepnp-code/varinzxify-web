import { Check, ChevronRight, Crown, ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { ProductLogo } from "@/components/ui/product-logo";
import { brandOf } from "@/lib/app-icons";
import { getContent, getProducts, type getSettings } from "@/lib/data";
import { isLocalSupabase } from "@/lib/env";
import { isOn, routeOff } from "@/lib/features";
import { heroLook } from "@/lib/hero-style";
import type { HomeLink } from "@/lib/home-blocks";
import { homeLook, type ResolvedHomeDesign } from "@/lib/home-design";
import { publicImageUrl } from "@/lib/storage-url";
import { formatTHB } from "@/lib/validators";
import type { HomeArt } from "@/lib/validators/home-design";

import styles from "./designed-home.module.css";
import HeroSlider from "./hero-slider";

/**
 * แบนเนอร์ของเทมเพลตหน้าแรก (ทุกแบบยกเว้น showcase/market) ← designed-home.tsx
 *   1) ร้านมีแบนเนอร์ hero (/admin/r/banners) → ใช้ของร้าน: มีรูป = โชว์รูปเต็มกรอบ · มีแต่ข้อความ = จัดคู่กับภาพตัวอย่าง
 *   2) ยังไม่มี หรือแอดมินเลือก "แบนเนอร์ตัวอย่าง" → สไลด์เริ่มต้นตามหมวดที่ร้านเปิดอยู่ (ลิงก์ไปหน้าจริงของหมวดนั้น)
 * ภาพตัวอย่าง = public/home-art/*.webp พื้นโปร่ง สีพื้นหลังมาจากธีม
 */
type Settings = Awaited<ReturnType<typeof getSettings>>;
type Slide = {
    id: string;
    title: string;
    subtitle: string | null;
    href: string | null;
    action: string;
    art: HomeArt;
    image?: string | null;
};

export const artUrl = (art: HomeArt) => `/home-art/${art}.webp`;

export function starterSlides(settings: Settings, links: HomeLink[], main: HomeArt, fontsFirst: boolean): Slide[] {
    const { hero_title, hero_subtitle } = settings.home_text;
    const link = (id: string) => links.find((item) => item.id === id)?.href;
    const fonts = link("fonts");
    const games = link("games");
    const slides: Slide[] = [{
        id: "starter-store",
        title: hero_title || settings.store.name,
        subtitle: hero_subtitle || settings.store.tagline || null,
        href: link("apps") ? "/products" : (links[0]?.href ?? null),
        action: "เลือกซื้อเลย",
        // แบบฟอนต์นำ: สไลด์ร้านใช้ภาพอื่น ไม่ให้ซ้ำกับสไลด์ฟอนต์
        art: fontsFirst && fonts ? "foxtablet" : main,
    }];
    const add = (slide: Slide) => slides.push(slide);
    if (games) add({ id: "starter-games", title: "เติมเกมที่ชอบ เลือกแพ็กได้เลย", subtitle: "เลือกเกม เลือกแพ็ก แล้วกรอก UID ของคุณ", href: games, action: "เลือกเกม", art: "games" });
    if (fonts) {
        const slide: Slide = { id: "starter-fonts", title: "ฟอนต์ไทยสวย ๆ พร้อมใช้งานทันที", subtitle: "ฟอนต์หลากสไตล์ ลองพิมพ์ดูก่อนซื้อได้", href: fonts, action: "ดูฟอนต์", art: "fonts" };
        if (fontsFirst) slides.unshift(slide);
        else add(slide);
    }
    if (isOn(settings.features, "membership"))
        add({ id: "starter-vip", title: "สมาชิก VIP ลดเพิ่มทุกครั้งที่ซื้อแอปและฟอนต์", subtitle: "รับดาวคูณพิเศษและสิทธิ์สำหรับสมาชิก", href: "/membership", action: "ดูสิทธิ์ VIP", art: "foxcrown" });
    return slides;
}

const OTHER_ARTS: HomeArt[] = ["foxphone", "games", "foxcrown", "rewards"];

export default async function TemplateHero({ settings, design, links }: {
    settings: Settings;
    design: ResolvedHomeDesign;
    links: HomeLink[];
}) {
    const look = homeLook(design.template);
    const main = design.hero_art ?? look.art;
    const [{ banners }, picks] = await Promise.all([
        getContent(),
        // ปิดช่องทางแอปอยู่ = ไม่มีแผงสินค้ายอดนิยม
        look.hero === "picks" && links.some(({ id }) => id === "apps") ? getProducts({ kind: "app", sort: "popular", pageSize: 6 }).then(({ items }) => items.slice(0, 6)) : [],
    ]);
    const own = design.hero === "starter" ? [] : banners.filter(({ placement }) => placement === "hero");
    const slides: Slide[] = own.length
        ? own.map((banner, index) => ({
              id: banner.id,
              title: banner.title,
              subtitle: banner.subtitle,
              href: banner.link && !routeOff(settings.features, banner.link) ? banner.link : null,
              action: "ดูเลย",
              art: index ? OTHER_ARTS[(index - 1) % OTHER_ARTS.length]! : main,
              image: banner.image_path?.startsWith("/") ? banner.image_path : publicImageUrl(banner.image_path),
          }))
        : starterSlides(settings, links, main, main === "fonts");
    const { autoplay, interval, caption } = heroLook(settings.home_text);
    const vip = isOn(settings.features, "membership");
    const facts = look.facts ? links.filter(({ id }) => !id.startsWith("cat:") && id !== "topup").slice(0, 3).map(({ label }) => label) : [];

    function copy(slide: Slide, index: number) {
        const Title = index ? "p" : "h1";
        return (
            <div className={styles.copy}>
                <span className={styles.kicker}>{settings.store.name}</span>
                <Title className={styles.title}>{slide.title}</Title>
                {slide.subtitle && <p className={styles.subtitle}>{slide.subtitle}</p>}
                {index === 0 && facts.length > 0 && (
                    <ul className={styles.facts} data-style={look.facts}>
                        {facts.map((fact) => <li key={fact}>{look.facts === "check" && <Check aria-hidden="true" />}{fact}</li>)}
                    </ul>
                )}
                {(slide.href || vip) && (
                    <div className={styles.actions}>
                        {slide.href && (
                            <Link href={slide.href} prefetch={false} data-main>
                                <ShoppingCart aria-hidden="true" />{slide.action}
                            </Link>
                        )}
                        {vip && slide.href !== "/membership" && (
                            <Link href="/membership" prefetch={false}><Crown aria-hidden="true" />สมัคร VIP</Link>
                        )}
                    </div>
                )}
            </div>
        );
    }
    const picture = (art: HomeArt, index: number, sizes: string) => (
        <Image
            src={artUrl(art)}
            alt=""
            width={1200}
            height={900}
            sizes={sizes}
            {...(index === 0 ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
        />
    );
    function body(slide: Slide, index: number) {
        if (slide.image) {
            const image = (
                <>
                    {/* รูปร้าน: เห็นครบทั้งรูป ช่องว่างรอบรูปเติมด้วยรูปเดิมแบบเบลอ */}
                    <Image src={slide.image} unoptimized={isLocalSupabase} alt="" fill sizes="20vw" className={styles.blur} />
                    <Image
                        src={slide.image}
                        unoptimized={isLocalSupabase}
                        alt={slide.title}
                        fill
                        sizes="(min-width: 1200px) 1200px, 100vw"
                        className="object-contain"
                        {...(index === 0 ? { loading: "eager" as const, fetchPriority: "high" as const } : {})}
                    />
                    {index === 0 && <h1 className="sr-only">{slide.title}</h1>}
                    {caption && slide.href && <span className={styles.imageAction}>ดูเลย <ChevronRight aria-hidden="true" /></span>}
                </>
            );
            return slide.href
                ? <Link href={slide.href} className={styles.imageSlide} aria-label={slide.title}>{image}</Link>
                : <div className={styles.imageSlide}>{image}</div>;
        }
        if (look.hero === "stage") {
            // จอซ้าย/ขวา = ภาพประกอบ ไม่ใช่ปุ่ม
            const sides: [HomeArt, HomeArt] = index ? [slides[index - 1]!.art, slides[(index + 1) % slides.length]!.art] : ["music", "work"];
            return (
                <div className={styles.stage}>
                    {copy(slide, index)}
                    <div className={styles.screens} aria-hidden="true">
                        <span>{picture(sides[0], 1, "(min-width: 768px) 25vw, 1px")}</span>
                        <span>{picture(slide.art, index, "(min-width: 768px) 45vw, 90vw")}</span>
                        <span>{picture(sides[1], 1, "(min-width: 768px) 25vw, 1px")}</span>
                    </div>
                </div>
            );
        }
        return (
            <div className={styles.split}>
                {copy(slide, index)}
                <div className={styles.art} aria-hidden="true">{picture(slide.art, index, "(min-width: 1200px) 560px, (min-width: 640px) 48vw, 80vw")}</div>
            </div>
        );
    }
    const slider = (
        <HeroSlider
            slides={slides.map((slide, index) => ({ id: slide.id, label: slide.title, node: body(slide, index) }))}
            autoplay={autoplay}
            interval={interval}
        />
    );

    if (look.hero === "bento") {
        const cards = [
            { href: "/membership", title: "สมาชิก VIP", text: "ส่วนลดและสิทธิพิเศษ เฉพาะสมาชิก", art: "vip" as const },
            { href: "/rewards", title: "สะสมดาว แลกรางวัล", text: "ซื้อสินค้า รับดาวสะสม แลกส่วนลดได้", art: "rewards" as const },
        ].filter(({ href }) => !routeOff(settings.features, href));
        return (
            <div className={styles.hero} data-hero="bento" data-side={cards.length || undefined}>
                {slider}
                {cards.length > 0 && (
                    <div className={styles.sideCards}>
                        {cards.map(({ href, title, text, art }) => (
                            <Link key={href} href={href} prefetch={false}>
                                <span><strong>{title}</strong><small>{text}</small></span>
                                <ChevronRight aria-hidden="true" />
                                <Image src={artUrl(art)} alt="" width={500} height={380} sizes="220px" />
                            </Link>
                        ))}
                    </div>
                )}
            </div>
        );
    }
    if (look.hero === "picks") {
        return (
            <div className={styles.hero} data-hero="picks" data-side={picks.length || undefined}>
                {slider}
                {picks.length > 0 && (
                    <section className={styles.picks} aria-labelledby="hero-picks">
                        <h2 id="hero-picks"><Crown aria-hidden="true" />สินค้ายอดนิยม</h2>
                        <ul>
                            {picks.map((product) => {
                                const image = publicImageUrl(product.image?.storage_path);
                                return (
                                    <li key={product.id}>
                                        <Link href={`/products/${product.slug}`} prefetch={false}>
                                            {image
                                                ? <Image src={image} unoptimized={isLocalSupabase} alt="" width={96} height={96} sizes="56px" />
                                                : <ProductLogo icon={product.icon || (brandOf(product) ? `brand:${brandOf(product)}` : null)} categoryIcon={product.category?.icon} className="size-9" />}
                                            <span>{product.name}</span>
                                            <strong>{product.from_price_satang === null ? "ดูราคา" : formatTHB(product.from_price_satang)}</strong>
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}
            </div>
        );
    }
    return <div className={styles.hero} data-hero={look.hero}>{slider}</div>;
}
