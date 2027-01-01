"use client";

import { useEffect, useRef } from "react";

import { DEFAULT_STYLE, type EffectKey, type EffectStyle, type InteractionEffect } from "./effects-data";
import { paintLine } from "./line-art";

type Particle = {
    effect: EffectKey;
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    age: number;
    life: number;
    seed: number;
};

const random = (min: number, max: number) => min + Math.random() * (max - min);
const rises = new Set<EffectKey>(["hearts", "lanterns", "krathong", "bubbles", "clouds", "butterflies"]);
const vectors = { up: [0, -1], down: [0, 1], right: [1, 0], left: [-1, 0], diagonal: [0.7, -0.7] } as const;

export default function FestiveCanvas({
    effect,
    style = DEFAULT_STYLE,
    click,
    trail,
    preview = false,
}: {
    effect?: EffectKey | null;
    style?: EffectStyle;
    click?: InteractionEffect;
    trail?: InteractionEffect;
    preview?: boolean;
}) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const page = document.documentElement;
        // ลูกค้าตั้งลดการเคลื่อนไหว หรือแอดมินปิดการเคลื่อนไหวทั้งเว็บ (ui.motion = off) → ไม่เล่น
        const still = () => motion.matches || page.dataset.motion === "off";
        const target = preview ? canvas.parentElement : window;
        const speed = style.speed / 100;
        let w = 0,
            h = 0,
            frame = 0,
            last = 0,
            nextBurst = 0,
            lastTrail = 0;
        let color: string | undefined;
        let bursts: Particle[] = [];

        // ใช้พื้นที่ขอบหรือแถบบนเป็นค่าได้ เพื่อเหลือพื้นที่กลางให้สินค้าและข้อความ
        const bounds = () => ({
            left: style.area === "edges" ? w * 0.16 : w,
            bottom: style.area === "top" ? h * 0.24 : h,
        });
        function particle(key: EffectKey, x: number, y: number, vx: number, vy: number, life: number): Particle {
            return {
                effect: key,
                x,
                y,
                vx: vx * speed,
                vy: vy * speed,
                life,
                age: 0,
                size: style.size * random(0.72, 1.24),
                seed: Math.floor(random(0, 1000)),
            };
        }
        function createFloater(key: EffectKey) {
            const { left, bottom } = bounds();
            const band = style.area === "edges" && Math.random() < 0.5 ? w - left : 0;
            const theta = random(0, Math.PI * 2);
            const [vx, vy] =
                style.direction === "natural"
                    ? [0.2, rises.has(key) ? -1 : 1]
                    : style.direction === "random"
                      ? [Math.cos(theta), Math.sin(theta)]
                      : vectors[style.direction];
            const p = particle(key, band + random(0, left), random(0, bottom), vx * 25, vy * 25, Infinity);
            // เก็บขอบเขตของอนุภาคแต่ละตัวไว้สำหรับวนกลับเข้าพื้นที่เดิม
            return { ...p, band };
        }
        function themeColor() {
            color =
                style.palette === "pastel"
                    ? undefined
                    : style.palette === "custom"
                      ? style.color
                      : getComputedStyle(canvas!).getPropertyValue("--primary").trim() || "#dc80a7";
        }
        function draw(p: Particle) {
            ctx!.save();
            ctx!.translate(p.x, p.y);
            ctx!.rotate(Math.sin(p.age * 1.8 + p.seed) * 0.24);
            const fade = Number.isFinite(p.life) ? Math.max(0, 1 - p.age / p.life) ** 2 : 1;
            ctx!.globalAlpha = (style.opacity / 100) * fade;
            const pulse = ["stars", "heart_pulse", "bubble_burst"].includes(p.effect)
                ? 0.82 + Math.sin(p.age * 5 + p.seed) * 0.16
                : 1;
            paintLine(ctx!, p.effect, p.size * pulse, p.seed, color);
            ctx!.restore();
        }
        let flow: ReturnType<typeof createFloater>[] = [];
        function resize() {
            const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
            w = canvas!.clientWidth;
            h = canvas!.clientHeight;
            canvas!.width = Math.round(w * ratio);
            canvas!.height = Math.round(h * ratio);
            ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
            flow =
                effect && effect !== "fireworks"
                    ? Array.from({ length: Math.ceil(style.count * (w < 640 ? 0.6 : 1)) }, () => createFloater(effect))
                    : [];
            bursts = [];
            if (preview && still())
                draw(particle(effect ?? click?.effect ?? trail?.effect ?? "stars", w / 2, h / 2, 0, 0, Infinity));
        }
        function burst(key: EffectKey, x: number, y: number, count: number, mouseTrail = false) {
            for (let i = 0; i < count; i++) {
                const theta = (i / count) * Math.PI * 2 + random(-0.2, 0.2);
                const velocity = mouseTrail ? 15 : random(34, 83);
                bursts.push(
                    particle(
                        key,
                        x,
                        y,
                        Math.cos(theta) * velocity,
                        Math.sin(theta) * velocity,
                        mouseTrail ? 0.45 : 0.85,
                    ),
                );
            }
            if (bursts.length > 64) bursts.splice(0, bursts.length - 64);
        }
        // มือถือ/แท็บเล็ตวาด ~30 ภาพต่อวินาที (ของลอยช้า ตามองไม่ต่าง) เหลือแรงเครื่องให้การเลื่อนหน้า
        const gap = window.matchMedia("(pointer: coarse)").matches ? 30 : 0;
        // มีป๊อปอัป/ลิ้นชักเปิดอยู่ → หยุดวาด (ฉากหลังถูกบังอยู่แล้ว)
        const covers = document.getElementsByClassName("vz-backdrop");
        function animate(now: number) {
            frame = 0;
            if (now - last < gap || (!preview && covers.length)) {
                frame = requestAnimationFrame(animate);
                return;
            }
            const dt = Math.min(0.048, (now - last) / 1000);
            last = now;
            ctx!.clearRect(0, 0, w, h);
            if (effect === "fireworks" && now >= nextBurst) {
                const { left, bottom } = bounds();
                const band = style.area === "edges" && Math.random() < 0.5 ? w - left : 0;
                burst(
                    "fireworks",
                    band + random(left * 0.3, left * 0.7),
                    random(bottom * 0.15, bottom * 0.65),
                    Math.min(style.count, 20),
                );
                nextBurst = now + 1500 / speed;
            }
            const { left, bottom } = bounds();
            for (const p of flow) {
                p.age += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.x < p.band - p.size) p.x = p.band + left + p.size;
                if (p.x > p.band + left + p.size) p.x = p.band - p.size;
                if (p.y < -p.size) p.y = bottom + p.size;
                if (p.y > bottom + p.size) p.y = -p.size;
                draw(p);
            }
            for (const p of bursts) {
                p.age += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.age < p.life) draw(p);
            }
            bursts = bursts.filter((p) => p.age < p.life);
            if (effect || bursts.length) frame = requestAnimationFrame(animate);
        }
        function start() {
            if (frame || still() || document.hidden) return;
            last = performance.now();
            frame = requestAnimationFrame(animate);
        }
        function pointer(event: PointerEvent, settings: InteractionEffect | undefined, isTrail: boolean) {
            if (!settings?.enabled || still() || document.hidden || !event.isPrimary) return;
            if (isTrail && (event.pointerType === "touch" || event.timeStamp - lastTrail < 68)) return;
            if (!isTrail && event.button !== 0) return;
            const rect = canvas!.getBoundingClientRect();
            const x = event.clientX - rect.left,
                y = event.clientY - rect.top;
            if (x < 0 || y < 0 || x > w || y > h) return;
            if (isTrail) lastTrail = event.timeStamp;
            burst(settings.effect, x, y, isTrail ? 1 : Math.min(style.count, 12), isTrail);
            start();
        }
        const onClick = (event: Event) => pointer(event as PointerEvent, click, false);
        const onMove = (event: Event) => pointer(event as PointerEvent, trail, true);
        function sync() {
            cancelAnimationFrame(frame);
            frame = 0;
            resize();
            if (effect) start();
        }
        themeColor();
        sync();
        const observer = new ResizeObserver(sync);
        observer.observe(canvas);
        const themeObserver = new MutationObserver(themeColor);
        themeObserver.observe(page, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
        motion.addEventListener("change", sync);
        document.addEventListener("visibilitychange", sync);
        if (click?.enabled) target?.addEventListener("pointerdown", onClick, { passive: true });
        if (trail?.enabled) target?.addEventListener("pointermove", onMove, { passive: true });
        return () => {
            cancelAnimationFrame(frame);
            observer.disconnect();
            themeObserver.disconnect();
            motion.removeEventListener("change", sync);
            document.removeEventListener("visibilitychange", sync);
            target?.removeEventListener("pointerdown", onClick);
            target?.removeEventListener("pointermove", onMove);
        };
    }, [effect, style, click, trail, preview]);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            data-festive-canvas
            className={`pointer-events-none inset-0 size-full ${preview ? "absolute" : "fixed z-[25]"}`}
        />
    );
}
