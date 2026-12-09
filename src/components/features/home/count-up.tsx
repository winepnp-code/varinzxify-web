"use client";

import { useEffect, useRef, useState } from "react";

/** ตัวเลขนับขึ้นเมื่อเลื่อนมาเห็น (ข้ามแอนิเมชันถ้าผู้ใช้ปิดการเคลื่อนไหว) */
export default function CountUp({ value, duration = 1400 }: { value: number; duration?: number }) {
    const ref = useRef<HTMLSpanElement>(null);
    const [n, setN] = useState(0);
    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setN(value);
            return;
        }
        let raf = 0;
        const io = new IntersectionObserver(([e]) => {
            if (!e?.isIntersecting) return;
            io.disconnect();
            const t0 = performance.now();
            const step = (t: number) => {
                const p = Math.min(1, (t - t0) / duration);
                setN(Math.round(value * (1 - (1 - p) ** 3)));
                if (p < 1) raf = requestAnimationFrame(step);
            };
            raf = requestAnimationFrame(step);
        });
        io.observe(el);
        return () => {
            io.disconnect();
            cancelAnimationFrame(raf);
        };
    }, [value, duration]);
    return (
        <span ref={ref} aria-label={value.toLocaleString("th-TH")}>
            {n.toLocaleString("th-TH")}
        </span>
    );
}
