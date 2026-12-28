"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { countdownText, useCountdown } from "@/components/features/products/deal-timer";
import { useStill, useTabHidden } from "@/lib/use-still";
import { cn } from "@/lib/utils";

/** วินาทีก่อนเลื่อนไปใบถัดไปเอง */
const INTERVAL = 4;

/**
 * แถว Flash Sale แบบเลื่อนข้าง ← home/store-showcase.tsx (กรอบ "ดีลพิเศษวันนี้")
 *   การ์ดข้างในคือ deal-card.tsx (เรนเดอร์ฝั่งเซิร์ฟเวอร์ ส่งมาเป็น children ที่เป็น <li>)
 *   ปัดด้วยนิ้ว · ลูกศร · จุด · เลื่อนเองทุก 4 วินาทีแล้ววนกลับใบแรก
 *   หยุดเลื่อนเองเมื่อ แตะ/ชี้เมาส์ · โฟกัสด้วยคีย์บอร์ด · แท็บถูกซ่อน · กดปุ่มหยุด · ตั้งลดการเคลื่อนไหว
 *   การ์ดพอดีจอไม่ต้องเลื่อน = ไม่มีลูกศร/จุด
 */
export default function DealRail({ children }: { children: ReactNode }) {
    const still = useStill();
    const tabHidden = useTabHidden();
    const scroller = useRef<HTMLUListElement>(null);
    const [active, setActive] = useState(0);
    const [stops, setStops] = useState(1); // จำนวนตำแหน่งที่เลื่อนไปหยุดได้ = จำนวนจุด
    const [hovering, setHovering] = useState(false);
    const [focused, setFocused] = useState(false);
    const [stopped, setStopped] = useState(false);

    // วัดตำแหน่งจริงตอนเลื่อน/ขนาดเปลี่ยน → จุดที่เลือกและจำนวนจุด
    useEffect(() => {
        const box = scroller.current;
        if (!box) return;
        let frame = 0;
        const measure = () => {
            const max = box.scrollWidth - box.clientWidth;
            const lefts = cardLefts(box);
            // ใบที่เลื่อนมาชิดซ้ายได้ + ตำแหน่งสุดท้าย (สุดขอบขวา)
            const count = max > 4 ? lefts.filter((left) => left < max - 4).length + 1 : 1;
            setStops(count);
            if (box.scrollLeft >= max - 4) return setActive(count - 1);
            const gaps = lefts.map((left) => Math.abs(left - box.scrollLeft));
            setActive(Math.min(gaps.indexOf(Math.min(...gaps)), count - 1));
        };
        const later = () => {
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(measure);
        };
        const resize = new ResizeObserver(later);
        resize.observe(box);
        box.addEventListener("scroll", later, { passive: true });
        return () => {
            resize.disconnect();
            box.removeEventListener("scroll", later);
            cancelAnimationFrame(frame);
        };
    }, [children]);

    // เลื่อนไปตำแหน่งที่ i (วนรอบ) · เลื่อนเฉพาะในแถว ไม่ขยับทั้งหน้า
    const goTo = useCallback(
        (i: number) => {
            const box = scroller.current;
            if (!box) return;
            const left = cardLefts(box)[(i + stops) % stops];
            box.scrollTo({ left, behavior: still ? "auto" : "smooth" });
        },
        [stops, still],
    );

    const many = stops > 1;
    const playing = many && !still && !stopped && !hovering && !focused && !tabHidden;
    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => goTo(active + 1), INTERVAL * 1000);
        return () => window.clearTimeout(timer);
    }, [playing, active, goTo]);

    return (
        <div
            className="@container relative"
            onPointerEnter={() => setHovering(true)}
            onPointerLeave={() => setHovering(false)}
            // คลิกเมาส์แล้วโฟกัสค้างที่ปุ่ม ไม่นับ (ไม่งั้นหยุดเลื่อนเองตลอด)
            onFocus={(e) => setFocused(e.target.matches(":focus-visible"))}
            onBlur={() => setFocused(false)}
        >
            <div className="relative">
                <ul
                    ref={scroller}
                    className={cn(
                        "relative flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain pb-3 pt-1 @xl:gap-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
                        // ความกว้างการ์ดเผื่อให้เห็นใบถัดไปโผล่ครึ่งใบเสมอ (อิงความกว้างแถว ไม่ใช่จอ)
                        "[&>li]:w-[72%] [&>li]:shrink-0 [&>li]:snap-start @xl:[&>li]:w-[42%] @3xl:[&>li]:w-[30%] @5xl:[&>li]:w-[21.5%]",
                    )}
                >
                    {children}
                </ul>
                {many && (["prev", "next"] as const).map((dir) => (
                    <button
                        key={dir}
                        type="button"
                        onClick={() => goTo(active + (dir === "next" ? 1 : -1))}
                        aria-label={dir === "next" ? "ดีลถัดไป" : "ดีลก่อนหน้า"}
                        className={cn(
                            "absolute z-10 grid size-11 -translate-y-1/2 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg transition hover:brightness-110 focus-visible:ring-[3px] focus-visible:ring-ring/50",
                            // อยู่กลางรูปสินค้า (คิดจากความกว้างการ์ดด้านบน) ไม่บังชื่อ/ราคา
                            "top-[calc(8px+20cqw)] @xl:top-[calc(8px+11.8cqw)] @3xl:top-[calc(8px+8.4cqw)] @5xl:top-[calc(8px+6cqw)]",
                            dir === "prev" ? "-left-1.5" : "-right-1.5",
                            // ลูกศรย้อน: ซ่อนบนมือถือ (บังรูป ใช้ปัดนิ้วแทน) และตอนอยู่ใบแรก
                            dir === "prev" && "hidden @xl:grid",
                            dir === "prev" && active === 0 && "invisible",
                        )}
                    >
                        {dir === "next" ? <ChevronRight className="size-5" aria-hidden="true" /> : <ChevronLeft className="size-5" aria-hidden="true" />}
                    </button>
                ))}
            </div>
            {many && (
                <div className="flex items-center justify-center gap-2">
                    <div className="flex min-w-0 flex-wrap items-center justify-center">
                        {Array.from({ length: stops }, (_, i) => (
                            <button
                                key={i}
                                type="button"
                                onClick={() => goTo(i)}
                                aria-label={`ไปดีลที่ ${i + 1}`}
                                aria-current={i === active ? "true" : undefined}
                                className="grid h-6 min-w-6 place-items-center"
                            >
                                <span className={cn("block h-2 rounded-full transition-all", i === active ? "w-7 bg-primary" : "w-2 bg-muted-foreground/30")} />
                            </button>
                        ))}
                    </div>
                    {!still && (
                        <button
                            type="button"
                            onClick={() => setStopped((v) => !v)}
                            aria-label={stopped ? "เลื่อนดีลอัตโนมัติ" : "หยุดเลื่อนดีลอัตโนมัติ"}
                            className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                            {stopped ? <Play className="size-3.5" aria-hidden="true" /> : <Pause className="size-3.5" aria-hidden="true" />}
                        </button>
                    )}
                </div>
            )}
        </div>
    );
}

/** ระยะซ้ายของการ์ดแต่ละใบในแถว (ใบแรก = 0) */
function cardLefts(box: HTMLElement) {
    return Array.from(box.children, (el) => (el as HTMLElement).offsetLeft);
}

/** "จบใน 6 วัน 09:15:49" บนการ์ด Flash Sale · หมดเวลาแล้วหายไป */
export function CardClock({ endsAt }: { endsAt: string }) {
    const { left } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    return (
        <span className="min-w-0 truncate text-muted-foreground">
            จบใน <b className="font-semibold tabular-nums text-foreground">{countdownText(left)}</b>
        </span>
    );
}
