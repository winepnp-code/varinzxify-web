"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

import { useStill, useTabHidden } from "@/lib/use-still";

import styles from "./designed-home.module.css";

/**
 * ตัวเลื่อนแบนเนอร์ของเทมเพลตหน้าแรก ← template-hero.tsx (เนื้อหาแต่ละสไลด์ render มาจากเซิร์ฟเวอร์)
 * ปัดด้วยนิ้ว · ลูกศร · จุด · เล่นอัตโนมัติ (หยุดเมื่อชี้/โฟกัส/ซ่อนแท็บ/ลูกค้ากดหยุด/ตั้งลดการเคลื่อนไหว)
 * สไลด์ที่ไม่ได้แสดงอยู่ = inert กดหรือ Tab เข้าไปไม่ได้
 */
export default function HeroSlider({ slides, autoplay, interval }: {
    slides: { id: string; label: string; node: ReactNode }[];
    autoplay: boolean;
    /** วินาทีต่อสไลด์ */
    interval: number;
}) {
    const still = useStill();
    const hidden = useTabHidden();
    const track = useRef<HTMLDivElement>(null);
    const [active, setActive] = useState(0);
    const [busy, setBusy] = useState(false);
    const [stopped, setStopped] = useState(false);
    const count = slides.length;

    const goTo = useCallback((index: number) => {
        const box = track.current;
        if (!box) return;
        box.scrollTo({ left: ((index + count) % count) * box.clientWidth, behavior: still ? "auto" : "smooth" });
    }, [count, still]);

    const playing = autoplay && count > 1 && !still && !stopped && !busy && !hidden;
    useEffect(() => {
        if (!playing) return;
        const timer = window.setTimeout(() => goTo(active + 1), interval * 1000);
        return () => window.clearTimeout(timer);
    }, [playing, active, interval, goTo]);

    return (
        <section
            aria-roledescription="carousel"
            aria-label="แบนเนอร์หลัก"
            className={styles.slider}
            onPointerEnter={(e) => e.pointerType === "mouse" && setBusy(true)}
            onPointerLeave={() => setBusy(false)}
            onFocus={() => setBusy(true)}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setBusy(false)}
        >
            <div
                ref={track}
                className={styles.track}
                onScroll={(e) => {
                    const { scrollLeft, clientWidth } = e.currentTarget;
                    if (clientWidth) setActive(Math.min(count - 1, Math.round(scrollLeft / clientWidth)));
                }}
            >
                {slides.map(({ id, label, node }, index) => (
                    <div
                        key={id}
                        role="group"
                        aria-roledescription="slide"
                        aria-label={`${index + 1} จาก ${count}: ${label}`}
                        inert={index !== active}
                        className={styles.slide}
                    >
                        {node}
                    </div>
                ))}
            </div>
            {count > 1 && (
                <>
                    <button type="button" className={styles.arrow} data-side="prev" aria-label="แบนเนอร์ก่อนหน้า" onClick={() => goTo(active - 1)}>
                        <ChevronLeft aria-hidden="true" />
                    </button>
                    <button type="button" className={styles.arrow} data-side="next" aria-label="แบนเนอร์ถัดไป" onClick={() => goTo(active + 1)}>
                        <ChevronRight aria-hidden="true" />
                    </button>
                    <div className={styles.dots}>
                        {slides.map(({ id }, index) => (
                            <button
                                key={id}
                                type="button"
                                aria-label={`ไปแบนเนอร์ที่ ${index + 1}`}
                                aria-current={index === active ? "true" : undefined}
                                onClick={() => goTo(index)}
                            />
                        ))}
                        {autoplay && !still && (
                            <button
                                type="button"
                                data-pause
                                aria-label={stopped ? "เล่นแบนเนอร์อัตโนมัติ" : "หยุดเลื่อนแบนเนอร์อัตโนมัติ"}
                                onClick={() => setStopped((value) => !value)}
                            >
                                {stopped ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
                            </button>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}
