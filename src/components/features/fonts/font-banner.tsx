"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useUi } from "@/components/ui/ui-provider";
import { isLocalSupabase } from "@/lib/env";
import { familyBg } from "@/lib/fonts";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";
import type { FontBanner } from "@api/modules/fonts";

import { useFontFace } from "./use-font-face";

/**
 * แบนเนอร์โปรร้านฟอนต์ (สไลด์บนสุดของหน้า /fonts เท่านั้น) ← font-store.tsx
 * ข้อมูล ← API fonts/home `banners` (ตาราง font_banners · แอดมินตั้งที่ /admin/r/font_banners)
 *   ราคา / ราคาเต็ม / "ประหยัด X.-" คำนวณที่ API จากแพ็กเกจจริง (font.service.ts activeBanners)
 * เลื่อนด้วยนิ้ว (scroll-snap) · ลูกศร · จุด · ปุ่มลูกศรบนคีย์บอร์ด
 * เล่นอัตโนมัติ: หยุดเมื่อเอาเมาส์ชี้/โฟกัส · แท็บถูกซ่อน · ตั้ง "ลดการเคลื่อนไหว" (แบบเดียวกับ home/hero-carousel.tsx)
 */

const AUTOPLAY_SECONDS = 6;
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
    const mq = window.matchMedia(REDUCE);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};
const subscribeVisibility = (cb: () => void) => {
    document.addEventListener("visibilitychange", cb);
    return () => document.removeEventListener("visibilitychange", cb);
};

/** ราคาแบบป้ายร้าน เช่น 699.- / 1,539.- */
const baht = (satang: number) => `${(satang / 100).toLocaleString("th-TH", { maximumFractionDigits: 2 })}.-`;

const thaiDate = (iso: string) =>
    new Date(iso).toLocaleDateString("th-TH", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Bangkok",
    });

/** ข้อความรองอัตโนมัติ: "ชุด 10 ฟอนต์ · สำหรับ Commercial · ถึง 28 ธ.ค. 2569" */
function autoSubtitle(b: FontBanner) {
    return [
        b.font.is_bundle && b.font.bundle_count > 0 ? `ชุด ${b.font.bundle_count} ฟอนต์` : null,
        b.tier_name ? `สำหรับ ${b.tier_name}` : null,
        b.ends_at ? `ถึง ${thaiDate(b.ends_at)}` : null,
    ]
        .filter(Boolean)
        .join(" · ");
}

export function FontBannerCarousel({ banners }: { banners: FontBanner[] }) {
    const ui = useUi();
    const reduce = useSyncExternalStore(subscribeReduce, () => window.matchMedia(REDUCE).matches, () => false);
    const tabHidden = useSyncExternalStore(subscribeVisibility, () => document.hidden, () => false);
    const still = reduce || ui.motion === "off";
    const scroller = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const [hovering, setHovering] = useState(false);
    const [focused, setFocused] = useState(false);
    const count = banners.length;
    const many = count > 1;

    // เลื่อนไปสไลด์ที่ i (วนรอบ: ถัดจากอันสุดท้าย = อันแรก)
    const goTo = useCallback(
        (i: number) => {
            const box = scroller.current;
            const el = box?.children[((i % count) + count) % count] as HTMLElement | undefined;
            if (!box || !el) return;
            box.scrollTo({ left: el.offsetLeft - box.offsetLeft, behavior: still ? "auto" : "smooth" });
        },
        [count, still],
    );

    // สไลด์ที่เห็นอยู่ (หลังเลื่อนด้วยนิ้ว/ลูกศร/อัตโนมัติ) → อัปเดตจุด
    useEffect(() => {
        const box = scroller.current;
        if (!box) return;
        let frame = 0;
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => setActive(Math.round(box.scrollLeft / Math.max(1, box.clientWidth))));
        };
        box.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            box.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    // เล่นอัตโนมัติ: นับใหม่ทุกครั้งที่เปลี่ยนสไลด์
    const playing = many && !still && !hovering && !focused && !tabHidden;
    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => goTo(active + 1), AUTOPLAY_SECONDS * 1000);
        return () => window.clearTimeout(timer);
    }, [playing, active, goTo]);

    if (count === 0) return null;

    const arrow =
        "absolute top-1/2 z-10 hidden size-12 -translate-y-1/2 place-items-center rounded-full border-[3px] border-foreground bg-card shadow-sm transition hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:grid";

    return (
        <section
            aria-roledescription="carousel"
            aria-label="โปรโมชั่นร้านฟอนต์"
            className="relative space-y-3"
            onPointerEnter={() => setHovering(true)}
            onPointerLeave={() => setHovering(false)}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
            }}
            onKeyDown={(e) => {
                if (!many || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
                e.preventDefault();
                goTo(active + (e.key === "ArrowRight" ? 1 : -1));
            }}
        >
            <div className="relative sm:px-8">
                <div
                    ref={scroller}
                    className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain pt-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    {banners.map((b, i) => (
                        <Slide key={b.id} banner={b} index={i} count={count} current={i === active} />
                    ))}
                </div>
                {many && (
                    <>
                        <button type="button" aria-label="โปรก่อนหน้า" onClick={() => goTo(active - 1)} className={cn(arrow, "left-0")}>
                            <ChevronLeft className="size-6" aria-hidden="true" />
                        </button>
                        <button type="button" aria-label="โปรถัดไป" onClick={() => goTo(active + 1)} className={cn(arrow, "right-0")}>
                            <ChevronRight className="size-6" aria-hidden="true" />
                        </button>
                    </>
                )}
            </div>
            {many && (
                <div className="flex justify-center gap-2">
                    {banners.map((b, i) => (
                        <button
                            key={b.id}
                            type="button"
                            aria-label={`โปรที่ ${i + 1}: ${b.title}`}
                            aria-current={i === active}
                            onClick={() => goTo(i)}
                            className={cn(
                                "h-2.5 rounded-full border-2 border-foreground transition-all",
                                i === active ? "w-7 bg-foreground" : "w-2.5 bg-card",
                            )}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}

/** การ์ดโปร 1 ใบ: ป้ายประหยัด · รูป · หัวข้อด้วยฟอนต์จริง · ราคาเต็มขีดฆ่า + ราคาโปร · ปุ่มดูฟอนต์ */
function Slide({ banner: b, index, count, current }: { banner: FontBanner; index: number; count: number; current: boolean }) {
    const ref = useRef<HTMLDivElement>(null);
    const family = useFontFace(b.preview_path, ref);
    const src = publicImageUrl(b.image_path);
    const subtitle = b.subtitle ?? autoSubtitle(b);
    const badge = b.badge ?? (b.saving_satang > 0 ? `ประหยัด ${baht(b.saving_satang)}` : null);
    const href = `/fonts/${b.font.slug}`;

    return (
        <div
            ref={ref}
            role="group"
            aria-roledescription="slide"
            aria-label={`${index + 1} จาก ${count}`}
            aria-hidden={!current}
            inert={!current}
            className="w-full shrink-0 snap-center px-1 pb-1"
        >
            <article
                className={cn(
                    "relative grid gap-5 rounded-[2rem] border-[3px] border-foreground p-5 sm:p-7 md:grid-cols-[1.15fr_1fr] md:items-center",
                    familyBg(b.color, index),
                )}
            >
                {badge && (
                    <span className="absolute -left-2 -top-3 z-10 -rotate-6 rounded-xl border-[3px] border-foreground bg-primary px-3 py-1 text-sm font-bold text-primary-foreground shadow-sm sm:text-base">
                        {badge}
                    </span>
                )}
                <Link
                    href={href}
                    tabIndex={-1}
                    aria-hidden="true"
                    className="relative block aspect-[4/3] overflow-hidden rounded-[1.5rem] border-[3px] border-foreground bg-card"
                >
                    {src ? (
                        <Image
                            src={src}
                            unoptimized={isLocalSupabase}
                            alt=""
                            fill
                            sizes="(min-width: 1024px) 560px, 92vw"
                            className="object-cover"
                            priority={index === 0}
                        />
                    ) : (
                        // ไม่มีรูป → ชื่อฟอนต์ตัวใหญ่ด้วยฟอนต์จริง
                        <span
                            className="grid size-full place-items-center p-6 text-center text-5xl leading-tight"
                            style={family ? { fontFamily: `"${family}"` } : undefined}
                        >
                            {b.font.name}
                        </span>
                    )}
                </Link>
                <div className="flex flex-col items-center gap-3 text-center md:items-start md:text-left">
                    <h2
                        className="text-4xl leading-tight sm:text-5xl"
                        style={family ? { fontFamily: `"${family}"` } : undefined}
                    >
                        {b.title}
                    </h2>
                    {subtitle && <p className="text-sm font-medium text-muted-foreground sm:text-base">{subtitle}</p>}
                    {b.price_satang != null && (
                        <p className="flex items-baseline gap-3">
                            {b.original_satang != null && (
                                <s className="text-lg text-muted-foreground">
                                    <span className="sr-only">ราคาเต็ม </span>
                                    {baht(b.original_satang)}
                                </s>
                            )}
                            <span className="text-4xl font-bold sm:text-5xl">
                                <span className="sr-only">ราคาโปร </span>
                                {baht(b.price_satang)}
                            </span>
                        </p>
                    )}
                    <Link href={href} className={cn(buttonVariants({ variant: "dark", size: "lg" }), "rounded-full")}>
                        {b.button_label ?? (b.font.is_bundle ? "ดูฟอนต์ในชุด" : "ดูฟอนต์")}
                    </Link>
                </div>
            </article>
        </div>
    );
}
