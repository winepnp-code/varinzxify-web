"use client";

import { useEffect, useRef } from "react";

import type { EffectKey } from "./effects-data";

/**
 * วาดเอฟเฟคบน canvas เดียวทั้งหน้า (ไม่บังการคลิก) — เบา: จำกัดจำนวนอนุภาค หยุดเมื่อสลับแท็บ
 * ผู้ใช้ที่ตั้งค่าลดการเคลื่อนไหว (prefers-reduced-motion) จะไม่เห็นเอฟเฟค
 */
interface P {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    rot: number;
    vr: number;
    life: number;
    max: number;
    glyph?: string;
    color?: string;
    phase: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!;
const CONFETTI = ["#f472b6", "#a78bfa", "#60a5fa", "#34d399", "#fbbf24", "#fb7185"];
const FIREWORK = ["#fde047", "#f472b6", "#60a5fa", "#4ade80", "#f97316", "#c084fc"];

interface Spec {
    count: number;
    spawn: (w: number, h: number, initial: boolean) => P;
    draw: (ctx: CanvasRenderingContext2D, p: P, t: number) => void;
}

const base = (o: Partial<P>): P => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    r: 10,
    rot: 0,
    vr: 0,
    life: 0,
    max: Infinity,
    phase: Math.random() * Math.PI * 2,
    ...o,
});

const fall =
    (glyphs: readonly string[], size: [number, number], speed: [number, number], sway = 0.6) =>
    (w: number, h: number, initial: boolean): P =>
        base({
            x: rand(0, w),
            y: initial ? rand(-h, h) : rand(-60, -20),
            vx: rand(-sway, sway),
            vy: rand(speed[0], speed[1]),
            r: rand(size[0], size[1]),
            vr: rand(-0.02, 0.02),
            glyph: pick(glyphs),
        });

const rise =
    (glyphs: readonly string[], size: [number, number], speed: [number, number]) =>
    (w: number, h: number, initial: boolean): P =>
        base({
            x: rand(0, w),
            y: initial ? rand(0, h * 1.5) : h + rand(20, 60),
            vx: rand(-0.3, 0.3),
            vy: -rand(speed[0], speed[1]),
            r: rand(size[0], size[1]),
            glyph: pick(glyphs),
        });

const drawGlyph = (ctx: CanvasRenderingContext2D, p: P, t: number, alpha = 0.9) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(p.x + Math.sin(t / 900 + p.phase) * 12, p.y);
    ctx.rotate(p.rot);
    ctx.font = `${p.r * 2}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.glyph ?? "•", 0, 0);
    ctx.restore();
};

const SPECS: Record<EffectKey, Spec> = {
    snow: {
        count: 60,
        spawn: (w, h, i) => ({ ...fall(["•"], [1.5, 4], [0.4, 1.4], 0.4)(w, h, i), color: "#ffffff" }),
        draw: (ctx, p, t) => {
            ctx.beginPath();
            ctx.fillStyle = "rgba(255,255,255,0.9)";
            ctx.shadowColor = "rgba(160,190,230,0.9)";
            ctx.shadowBlur = 4;
            ctx.arc(p.x + Math.sin(t / 1200 + p.phase) * 18, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        },
    },
    sakura: {
        count: 28,
        spawn: (w, h, i) => ({ ...fall(["🌸"], [7, 12], [0.6, 1.4], 1)(w, h, i), vr: rand(-0.03, 0.03) }),
        draw: (ctx, p, t) => drawGlyph(ctx, p, t, 0.85),
    },
    hearts: {
        count: 22,
        spawn: rise(["💖", "💗", "💕", "❤️"], [7, 13], [0.5, 1.3]),
        draw: (ctx, p, t) => drawGlyph(ctx, p, t, 0.8),
    },
    lanterns: {
        count: 22,
        spawn: (w, h, i) =>
            Math.random() < 0.5
                ? fall(["🪙", "🧧"], [7, 11], [0.8, 1.8], 0.3)(w, h, i)
                : rise(["🏮"], [10, 15], [0.3, 0.7])(w, h, i),
        draw: (ctx, p, t) => drawGlyph(ctx, p, t, 0.9),
    },
    water: {
        count: 45,
        spawn: (w, h, i) => base({ ...fall(["💧"], [2, 4], [5, 9], 0)(w, h, i), vx: rand(-1.5, -0.5) }),
        draw: (ctx, p) => {
            ctx.strokeStyle = "rgba(96,165,250,0.6)";
            ctx.lineWidth = p.r / 1.5;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 3, p.y - p.vy * 2.2);
            ctx.stroke();
        },
    },
    krathong: {
        count: 18,
        spawn: (w, h, i) => rise(["🏮", "✨", "🪷"], [8, 13], [0.25, 0.6])(w, h, i),
        draw: (ctx, p, t) => drawGlyph(ctx, p, t, 0.85),
    },
    halloween: {
        count: 16,
        spawn: (w, h, i) =>
            base({
                ...fall(["🦇", "🎃", "👻", "🕸️"], [9, 14], [0.4, 1], 1.2)(w, h, i),
                vx: rand(-1.2, 1.2),
            }),
        draw: (ctx, p, t) => drawGlyph(ctx, p, t, 0.85),
    },
    confetti: {
        count: 55,
        spawn: (w, h, i) => ({
            ...fall(["▮"], [3, 6], [1.2, 2.6], 1)(w, h, i),
            color: pick(CONFETTI),
            vr: rand(-0.12, 0.12),
        }),
        draw: (ctx, p) => {
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.rot);
            ctx.fillStyle = p.color!;
            ctx.globalAlpha = 0.85;
            ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
            ctx.restore();
        },
    },
    stars: {
        count: 35,
        spawn: (w, h) => base({ x: rand(0, w), y: rand(0, h), r: rand(1, 2.6), vy: 0, max: rand(180, 420) }),
        draw: (ctx, p) => {
            const a = Math.sin((p.life / p.max) * Math.PI);
            ctx.fillStyle = `rgba(250,220,120,${a * 0.9})`;
            ctx.beginPath();
            for (let k = 0; k < 4; k++) {
                const ang = (k * Math.PI) / 2;
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x + Math.cos(ang) * p.r * 3, p.y + Math.sin(ang) * p.r * 3);
            }
            ctx.strokeStyle = ctx.fillStyle;
            ctx.lineWidth = 1;
            ctx.stroke();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
        },
    },
    // พลุ: จุดระเบิดเป็นประกาย (สร้างเป็นชุดในลูปด้านล่าง)
    fireworks: {
        count: 0,
        spawn: () => base({}),
        draw: (ctx, p) => {
            const a = 1 - p.life / p.max;
            ctx.fillStyle = p.color!;
            ctx.globalAlpha = Math.max(0, a);
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * a + 0.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
        },
    },
};

export default function FestiveCanvas({ effect }: { effect: EffectKey }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        if (!canvas) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const spec = SPECS[effect];
        const mobile = window.matchMedia("(max-width: 640px)").matches;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        let w = 0;
        let h = 0;
        const resize = () => {
            w = window.innerWidth;
            h = window.innerHeight;
            canvas.width = w * dpr;
            canvas.height = h * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        resize();
        const count = Math.round(spec.count * (mobile ? 0.55 : 1));
        let parts: P[] = Array.from({ length: count }, () => spec.spawn(w, h, true));
        let raf = 0;
        let last = performance.now();
        let nextBurst = 0;

        const burst = () => {
            const cx = rand(w * 0.15, w * 0.85);
            const cy = rand(h * 0.12, h * 0.45);
            const color = pick(FIREWORK);
            const n = mobile ? 26 : 42;
            for (let k = 0; k < n; k++) {
                const ang = (k / n) * Math.PI * 2;
                const sp = rand(1.5, 3.6);
                parts.push(
                    base({
                        x: cx,
                        y: cy,
                        vx: Math.cos(ang) * sp,
                        vy: Math.sin(ang) * sp,
                        r: 2.4,
                        max: rand(55, 85),
                        color,
                    }),
                );
            }
        };

        const frame = (now: number) => {
            const dt = Math.min(3, (now - last) / 16.67);
            last = now;
            ctx.clearRect(0, 0, w, h);
            if (effect === "fireworks" && now > nextBurst) {
                burst();
                nextBurst = now + rand(700, 1600);
            }
            for (const p of parts) {
                p.life += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.rot += p.vr * dt;
                if (effect === "fireworks") {
                    p.vy += 0.035 * dt;
                    p.vx *= 0.985;
                    p.vy *= 0.985;
                }
                spec.draw(ctx, p, now);
            }
            parts = parts.filter((p) => {
                if (p.life > p.max) return false;
                const out = p.y > h + 80 || p.y < -100 || p.x < -100 || p.x > w + 100;
                return !out;
            });
            while (parts.length < count) parts.push(spec.spawn(w, h, false));
            raf = requestAnimationFrame(frame);
        };

        const onVisibility = () => {
            cancelAnimationFrame(raf);
            if (!document.hidden) {
                last = performance.now();
                raf = requestAnimationFrame(frame);
            }
        };
        raf = requestAnimationFrame(frame);
        window.addEventListener("resize", resize);
        document.addEventListener("visibilitychange", onVisibility);
        return () => {
            cancelAnimationFrame(raf);
            window.removeEventListener("resize", resize);
            document.removeEventListener("visibilitychange", onVisibility);
        };
    }, [effect]);

    return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[45] size-full" />;
}
