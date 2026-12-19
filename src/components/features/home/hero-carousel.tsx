"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { buttonVariants } from "@/components/ui/button";
import { useUi } from "@/components/ui/ui-provider";
import { isLocalSupabase } from "@/lib/env";
import { publicImageUrl } from "@/lib/storage-url";
import { cn } from "@/lib/utils";

/**
 * แบนเนอร์หลักแบบสไลด์ ← home/sections.tsx (HeroSection) เมื่อแอดมินเลือกแบบ carousel / fullwidth
 * และพรีวิวในหลังบ้าน ← admin/hero-banner-editor.tsx (preview = กดแล้วไม่ไปหน้าอื่น)
 *
 * สไลด์ = แบนเนอร์ตำแหน่ง "hero" ทุกอันที่เปิดอยู่ (หลังบ้าน → เนื้อหา → แบนเนอร์) เรียงตาม sort
 *   carousel  = รูปกลางใหญ่ เห็นรูปก่อน/ถัดไปจางๆ สองข้าง (กดรูปข้างๆ = เลื่อนไปรูปนั้น)
 *   fullwidth = รูปเต็มกว้างทีละรูป
 * เลื่อนด้วยนิ้ว (scroll-snap ของเบราว์เซอร์) · ลูกศร · จุด · ปุ่มลูกศรบนคีย์บอร์ด
 * เล่นอัตโนมัติ: หยุดเมื่อเอาเมาส์ชี้/โฟกัสอยู่ · แท็บถูกซ่อน · ลูกค้ากดหยุด · ตั้ง "ลดการเคลื่อนไหว"
 */

export type HeroSlide = {
    id: string;
    title: string;
    subtitle: string | null;
    image_path: string | null;
    link: string | null;
    /** แบนเนอร์ข้อความที่จัดด้วยข้อมูลร้าน กรณีไม่มีรูปอัปโหลด */
    fallback?: ReactNode;
};

// ลูกค้าตั้ง "ลดการเคลื่อนไหว" ในเครื่องไหม
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
    const mq = window.matchMedia(REDUCE);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};
// แท็บถูกซ่อนอยู่ไหม (ไม่ต้องเลื่อนสไลด์ให้เปลืองแบต)
const subscribeVisibility = (cb: () => void) => {
    document.addEventListener("visibilitychange", cb);
    return () => document.removeEventListener("visibilitychange", cb);
};

const heroImageUrl = (path: string | null | undefined) =>
    path?.startsWith("/") ? path : publicImageUrl(path);

export default function HeroCarousel({
    slides,
    variant,
    autoplay,
    interval,
    caption,
    preview = false,
    short = false,
}: {
    slides: HeroSlide[];
    variant: "carousel" | "fullwidth" | "showcase";
    autoplay: boolean;
    /** วินาทีต่อสไลด์ */
    interval: number;
    /** แสดงหัวข้อ/ปุ่มทับบนรูป */
    caption: boolean;
    /** พรีวิวในหลังบ้าน: กดสไลด์ไม่พาไปหน้าอื่น */
    preview?: boolean;
    /** เทมเพลต market (store-showcase.tsx): จอใหญ่ใช้ 8:3 เต็มรูปที่แนะนำ (แบบอื่นใช้ 7:3 ที่สูงกว่า) */
    short?: boolean;
}) {
    const ui = useUi();
    const reduce = useSyncExternalStore(
        subscribeReduce,
        () => window.matchMedia(REDUCE).matches,
        () => false,
    );
    const tabHidden = useSyncExternalStore(
        subscribeVisibility,
        () => document.hidden,
        () => false,
    );
    const still = reduce || ui.motion === "off";
    const scroller = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const [hovering, setHovering] = useState(false);
    const [focused, setFocused] = useState(false);
    const [stopped, setStopped] = useState(false); // ลูกค้ากดปุ่มหยุดเอง
    const count = slides.length;
    const many = count > 1;
    const large = variant === "showcase";
    const peek = variant === "carousel" || (large && many);

    // เลื่อนไปสไลด์ที่ i ให้อยู่กลางกล่อง (วนรอบ: ถัดจากอันสุดท้าย = อันแรก)
    const goTo = useCallback(
        (i: number) => {
            const box = scroller.current;
            const el = box?.children[((i % count) + count) % count] as HTMLElement | undefined;
            if (!box || !el) return;
            box.scrollTo({
                left: el.offsetLeft - (box.clientWidth - el.clientWidth) / 2,
                behavior: still ? "auto" : "smooth",
            });
        },
        [count, still],
    );

    // หาสไลด์ที่อยู่กลางกล่องตอนเลื่อน (นิ้ว/ลูกศร/อัตโนมัติ) → อัปเดตจุดและความจางของรูปข้างๆ
    useEffect(() => {
        const box = scroller.current;
        if (!box) return;
        let frame = 0;
        const onScroll = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
                const center = box.scrollLeft + box.clientWidth / 2;
                let best = 0;
                let bestGap = Infinity;
                Array.from(box.children).forEach((child, i) => {
                    const el = child as HTMLElement;
                    const gap = Math.abs(el.offsetLeft + el.offsetWidth / 2 - center);
                    if (gap < bestGap) [best, bestGap] = [i, gap];
                });
                setActive(best);
            });
        };
        box.addEventListener("scroll", onScroll, { passive: true });
        return () => {
            box.removeEventListener("scroll", onScroll);
            cancelAnimationFrame(frame);
        };
    }, []);

    // เล่นอัตโนมัติ: นับใหม่ทุกครั้งที่เปลี่ยนสไลด์ (ลูกค้าเลื่อนเอง = เริ่มนับใหม่ ไม่กระตุกแซง)
    const playing = autoplay && many && !still && !stopped && !hovering && !focused && !tabHidden;
    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => goTo(active + 1), interval * 1000);
        return () => window.clearTimeout(timer);
    }, [playing, active, interval, goTo]);

    if (count === 0) return null;

    return (
        <section
            aria-roledescription="carousel"
            aria-label="แบนเนอร์หลัก"
            className="relative isolate grid @container"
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
            {peek && many && (
                <div
                    aria-hidden="true"
                    className="pointer-events-none relative hidden overflow-hidden [grid-area:1/1] @4xl:block"
                >
                    {([-1, 1] as const).map((direction) => {
                        const neighbor = slides[(active + direction + count) % count];
                        const src = heroImageUrl(neighbor?.image_path);
                        return (
                            <div
                                key={direction}
                                className={cn(
                                    "absolute inset-y-[14%] w-[39%] overflow-hidden rounded-[2rem] bg-pastel-lavender opacity-75 blur-[3px]",
                                    direction === -1
                                        ? "left-0 mask-l-from-80% [transform:perspective(900px)_rotateY(14deg)]"
                                        : "right-0 mask-r-from-80% [transform:perspective(900px)_rotateY(-14deg)]",
                                )}
                            >
                                {src ? (
                                    <Image
                                        src={src}
                                        unoptimized={isLocalSupabase}
                                        alt=""
                                        width={672}
                                        height={448}
                                        sizes="(min-width: 1720px) 672px, 39vw"
                                        className="size-full object-cover"
                                    />
                                ) : neighbor?.fallback}
                                <span className="absolute inset-0 bg-background/15" />
                            </div>
                        );
                    })}
                </div>
            )}
            <div
                ref={scroller}
                className={cn(
                    // scroll-snap = เลื่อนด้วยนิ้วแล้วหยุดตรงกลางสไลด์เอง · ซ่อนแถบเลื่อน
                    "relative flex min-w-0 snap-x snap-mandatory overflow-x-auto overscroll-x-contain [grid-area:1/1] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                    // carousel: เว้นขอบให้สไลด์แรก/สุดท้ายอยู่กลางได้ (หน่วย cqw = % ของความกว้างกล่องนอก)
                    peek
                        ? "gap-2.5 px-[5cqw] py-3 @4xl:mx-[8.75cqw] @4xl:gap-[2.5cqw] @4xl:px-[1.25cqw] @4xl:py-6"
                        : "rounded-[2rem]",
                )}
            >
                {slides.map((s, i) => {
                    const current = i === active;
                    const src = heroImageUrl(s.image_path);
                    const showCaption = caption || !src; // ไม่มีรูป = ต้องแสดงข้อความเสมอ
                    const body = (
                        <>
                            {src && large && (
                                <Image
                                    src={src}
                                    unoptimized={isLocalSupabase}
                                    alt=""
                                    fill
                                    sizes="20vw"
                                    loading={i === 0 ? "eager" : undefined}
                                    className="scale-110 object-cover opacity-45 blur-xl"
                                />
                            )}
                            {src ? (
                                <Image
                                    src={src}
                                    unoptimized={isLocalSupabase}
                                    alt={s.title}
                                    fill
                                    preload={i === 0}
                                    // สไลด์แรกคือรูปใหญ่สุดเหนือขอบจอ (LCP) → โหลดทันที ไม่ lazy · สไลด์อื่น lazy ตามเดิม
                                    loading={i === 0 ? "eager" : undefined}
                                    fetchPriority={i === 0 ? "high" : undefined}
                                    sizes={peek ? "(min-width: 1720px) 1376px, (min-width: 896px) 80vw, 94vw" : "100vw"}
                                    className={large ? "object-contain" : "object-cover"}
                                />
                            ) : (
                                // ไม่มีรูป → พื้นไล่สีพาสเทลตามธีม
                                <span
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-linear-to-br from-pastel-pink via-pastel-lavender to-pastel-mint"
                                />
                            )}
                            {!src && s.fallback ? s.fallback : showCaption && (
                                <>
                                    {src && (
                                        <span
                                            aria-hidden="true"
                                            className="absolute inset-0 bg-linear-to-t from-black/75 via-black/10 to-transparent"
                                        />
                                    )}
                                    <span
                                        className={cn(
                                            "absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-10 sm:bottom-9",
                                            !src && "inset-y-3 items-center sm:inset-y-6",
                                        )}
                                    >
                                        <span className={cn("min-w-0", src && "max-w-3xl text-white")}>
                                            <span
                                                className={cn(
                                                    "block font-display leading-tight",
                                                    src
                                                        ? "line-clamp-2 text-2xl drop-shadow sm:text-4xl lg:text-5xl"
                                                        : "text-2xl text-foreground sm:text-4xl",
                                                )}
                                            >
                                                {s.title}
                                            </span>
                                            {s.subtitle && (
                                                <span
                                                    className={cn(
                                                        "mt-1 line-clamp-2 block text-xs sm:mt-2 sm:text-base",
                                                        src ? "text-white/85" : "text-muted-foreground",
                                                    )}
                                                >
                                                    {s.subtitle}
                                                </span>
                                            )}
                                        </span>
                                        {src && (
                                            <span
                                                aria-hidden="true"
                                                className={cn(
                                                    buttonVariants({ size: "sm" }),
                                                    "hidden shrink-0 rounded-full shadow-lg sm:inline-flex",
                                                )}
                                            >
                                                ดูเลย
                                            </span>
                                        )}
                                    </span>
                                </>
                            )}
                        </>
                    );
                    const box = cn(
                        "relative block size-full overflow-hidden bg-muted",
                        peek ? "rounded-[1.5rem] ring-1 ring-inset ring-foreground/15 sm:rounded-[2rem]" : "",
                    );
                    return (
                        <div
                            key={s.id}
                            role="group"
                            aria-roledescription="slide"
                            aria-label={`${i + 1} จาก ${count}: ${s.title}`}
                            className={cn(
                                "relative shrink-0 snap-center",
                                // สัดส่วนตรงกับรูปที่แนะนำในหลังบ้าน 1600×600 (8:3) · มือถือ 16:9 (admin/hero-banner-editor.tsx)
                                "aspect-[16/9] sm:aspect-[8/3]",
                                peek ? "w-[90cqw] @4xl:w-[80cqw]" : "w-full",
                                peek && (short ? "@4xl:aspect-[8/3]" : "@4xl:aspect-[7/3]"),
                                peek && !still && "transition-[filter,opacity,scale] duration-500 ease-out",
                                peek && !current && "scale-90 opacity-45 blur-[1px] @4xl:scale-100 @4xl:opacity-100 @4xl:blur-none",
                                peek && current && "drop-shadow-[0_10px_12px_color-mix(in_oklab,var(--foreground)_22%,transparent)]",
                            )}
                            // กดรูปข้างๆ = เลื่อนไปรูปนั้นก่อน (ยังไม่เปิดลิงก์)
                            onClickCapture={(e) => {
                                if (!current) {
                                    e.preventDefault();
                                    goTo(i);
                                }
                            }}
                        >
                            {preview ? (
                                <div className={box}>{body}</div>
                            ) : (
                                <Link
                                    href={s.link || "/products"}
                                    tabIndex={current ? undefined : -1}
                                    aria-label={s.title}
                                    className={cn(box, "outline-none focus-visible:ring-[3px] focus-visible:ring-ring")}
                                >
                                    {body}
                                </Link>
                            )}
                        </div>
                    );
                })}
            </div>

            {many && (
                <>
                    {/* ลูกศรซ้าย/ขวา (carousel อยู่บนรูปข้างๆ · fullwidth อยู่ในรูป) · มือถือซ่อน (ปัดด้วยนิ้ว) ไม่บังข้อความ */}
                    {(["prev", "next"] as const).map((dir) => (
                        <button
                            key={dir}
                            type="button"
                            onClick={() => goTo(active + (dir === "next" ? 1 : -1))}
                            aria-label={dir === "next" ? "แบนเนอร์ถัดไป" : "แบนเนอร์ก่อนหน้า"}
                            className={cn(
                                "relative z-10 hidden size-11 place-items-center self-center rounded-full border border-border bg-card/90 text-foreground shadow-md backdrop-blur transition hover:bg-card [grid-area:1/1] sm:grid",
                                dir === "prev" ? "ml-4 justify-self-start" : "mr-4 justify-self-end",
                                peek &&
                                    "@4xl:size-12 @4xl:after:absolute @4xl:after:top-1/2 @4xl:after:h-[25cqw] @4xl:after:w-[8.75cqw] @4xl:after:-translate-y-1/2",
                                peek && (dir === "prev" ? "@4xl:after:-left-4" : "@4xl:after:-right-4"),
                            )}
                        >
                            {dir === "next" ? (
                                <ChevronRight className="size-5" aria-hidden="true" />
                            ) : (
                                <ChevronLeft className="size-5" aria-hidden="true" />
                            )}
                        </button>
                    ))}

                    {/* จุดบอกลำดับ + ปุ่มหยุด/เล่น (WCAG: ของที่เลื่อนเองต้องหยุดได้) */}
                    <div className={cn("mt-4 flex items-center justify-center gap-3", peek && "mt-1")}>
                        <div className="flex min-w-0 flex-wrap items-center justify-center gap-1.5">
                            {slides.map((s, i) => (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => goTo(i)}
                                    aria-label={`ไปแบนเนอร์ที่ ${i + 1}`}
                                    aria-current={i === active ? "true" : undefined}
                                    className="grid h-6 min-w-6 place-items-center"
                                >
                                    <span
                                        className={cn(
                                            "block h-2 rounded-full transition-all",
                                            i === active ? "w-6 bg-primary" : "w-2 bg-muted-foreground/30",
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                        {autoplay && !still && (
                            <button
                                type="button"
                                onClick={() => setStopped((v) => !v)}
                                aria-label={stopped ? "เล่นแบนเนอร์อัตโนมัติ" : "หยุดเลื่อนแบนเนอร์อัตโนมัติ"}
                                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                {stopped ? (
                                    <Play className="size-3.5" aria-hidden="true" />
                                ) : (
                                    <Pause className="size-3.5" aria-hidden="true" />
                                )}
                            </button>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
