"use client";

import { useEffect, useRef, useState } from "react";

import { DEFAULT_STYLE, type EffectKey, type EffectStyle } from "./effects-data";
import { paintLine } from "./line-art";

const SECONDS = 2.8;
const random = (min: number, max: number) => min + Math.random() * (max - min);

/**
 * ฉลอง 1 รอบ (~3 วินาที): ลายพุ่งจากมุมล่างซ้าย/ขวาแล้วร่วงลง จบแล้วเอาออกเอง
 * อยู่เหนือกล่อง Modal (z-50) เพราะเติมเงินสำเร็จแสดงในกล่อง แต่ไม่รับการคลิก กดปุ่มข้างใต้ได้ตลอด
 * ใช้ที่: celebrate-layer.tsx (หน้าร้าน) · admin/effects-extras.tsx (ปุ่ม "ลองดู")
 */
export default function CelebrationCanvas({
    effect,
    style: initialStyle = DEFAULT_STYLE,
    onDone,
}: {
    effect: EffectKey;
    style?: EffectStyle;
    onDone: () => void;
}) {
    const ref = useRef<HTMLCanvasElement>(null);
    // จำค่าตอนเริ่มไว้: router.refresh() ระหว่างเล่นส่ง object ใหม่มา ต้องไม่เริ่มเล่นใหม่
    const [style] = useState(initialStyle);
    const done = useRef(onDone);
    useEffect(() => {
        done.current = onDone;
    });

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        const still =
            window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
            document.documentElement.dataset.motion === "off";
        if (!canvas || !ctx || still) return done.current();

        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(w * ratio);
        canvas.height = Math.round(h * ratio);
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

        const color =
            style.palette === "custom"
                ? style.color
                : style.palette === "theme"
                  ? getComputedStyle(canvas).getPropertyValue("--primary").trim() || undefined
                  : undefined;
        // ความสูงที่พุ่งขึ้นอิงความสูงจอ ให้ถึงกลางจอทั้งมือถือและคอม
        const gravity = h * 0.95;
        const pieces = Array.from({ length: w < 640 ? 44 : 80 }, (_, i) => {
            const left = i % 2 === 0;
            return {
                x: left ? -10 : w + 10,
                y: h * random(0.8, 1),
                vx: (left ? 1 : -1) * w * random(0.08, 0.5),
                vy: -h * random(0.85, 1.35),
                size: random(16, 32),
                spin: random(-3, 3),
                seed: Math.floor(random(0, 1000)),
                wait: random(0, 0.35),
            };
        });

        let frame = 0;
        const begin = performance.now();
        function animate(now: number) {
            const t = Math.max(0, now - begin) / 1000;
            if (t >= SECONDS) return done.current();
            ctx!.clearRect(0, 0, w, h);
            // จางลงช่วงท้าย
            const fade = Math.min(1, (SECONDS - t) / 0.8);
            for (const p of pieces) {
                const age = t - p.wait;
                if (age < 0) continue;
                ctx!.save();
                ctx!.globalAlpha = fade * 0.9;
                ctx!.translate(p.x + p.vx * age, p.y + p.vy * age + (gravity * age * age) / 2);
                ctx!.rotate(p.spin * age);
                paintLine(ctx!, effect, p.size, p.seed, color);
                ctx!.restore();
            }
            frame = requestAnimationFrame(animate);
        }
        frame = requestAnimationFrame(animate);
        // แท็บถูกซ่อน = เฟรมหยุด → เอาออกเลย ไม่ค้างไว้เล่นตอนกลับมา
        const hide = () => document.hidden && done.current();
        document.addEventListener("visibilitychange", hide);
        return () => {
            cancelAnimationFrame(frame);
            document.removeEventListener("visibilitychange", hide);
        };
    }, [effect, style]);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            data-celebration
            className="pointer-events-none fixed inset-0 z-[65] size-full"
        />
    );
}
