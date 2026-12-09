"use client";

import { useEffect, useRef } from "react";

import type { EffectKey } from "./effects-data";
import { paintParticle } from "./particle-art";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    radius: number;
    angle: number;
    spin: number;
    age: number;
    lifetime: number;
}

const random = (min: number, max: number) => min + Math.random() * (max - min);
const motion: Record<EffectKey, { count: number; speed: number; size: number }> = {
    snow: { count: 44, speed: 0.7, size: 6 },
    sakura: { count: 28, speed: 1, size: 11 },
    hearts: { count: 22, speed: -0.8, size: 10 },
    lanterns: { count: 19, speed: -0.5, size: 14 },
    water: { count: 35, speed: 4, size: 7 },
    krathong: { count: 18, speed: -0.45, size: 13 },
    halloween: { count: 18, speed: 0.75, size: 12 },
    confetti: { count: 40, speed: 1.6, size: 7 },
    stars: { count: 28, speed: 0, size: 7 },
    fireworks: { count: 0, speed: 0, size: 4 },
};

function draw(ctx: CanvasRenderingContext2D, effect: EffectKey, p: Particle, time: number) {
    const progress = Math.min(1, p.age / p.lifetime);
    ctx.save();
    if (effect === "fireworks") {
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.atan2(p.vy, p.vx) + Math.PI / 4);
        ctx.globalAlpha = 1 - progress;
    } else {
        ctx.translate(p.x + Math.sin(time / 900 + p.x) * 8, p.y);
        ctx.rotate(p.angle);
        ctx.globalAlpha = effect === "stars" ? Math.sin(progress * Math.PI) : 0.85;
    }
    paintParticle(ctx, effect, p.radius);
    ctx.restore();
}

export default function FestiveCanvas({ effect, preview = false }: { effect: EffectKey; preview?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = ref.current;
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        const mobile = window.matchMedia("(max-width: 640px)").matches;
        const spec = motion[effect];
        const count = Math.round(spec.count * (preview ? 0.45 : mobile ? 0.55 : 1));
        let w = 0;
        let h = 0;
        let particles: Particle[] = [];
        let frameId = 0;
        let last = performance.now();
        let nextBurst = 0;

        const spawn = (initial: boolean): Particle => ({
            x: random(0, w),
            y: initial || spec.speed === 0 ? random(0, h) : spec.speed < 0 ? h + 20 : -20,
            vx: spec.speed === 0 ? 0 : random(-0.38, 0.38),
            vy: spec.speed * random(0.6, 1.4),
            radius: spec.size * random(0.6, 1.3),
            angle: random(-0.5, 0.5),
            spin: random(-0.022, 0.022),
            age: 0,
            lifetime: effect === "stars" ? random(140, 300) : Infinity,
        });

        const burst = () => {
            const x = random(w * 0.15, w * 0.85);
            const y = random(h * 0.2, h * 0.55);
            const rays = mobile || preview ? 22 : 36;
            for (let i = 0; i < rays; i++) {
                const angle = (i / rays) * 2 * Math.PI;
                const speed = random(1.3, 3.4) * (preview ? 0.55 : 1);
                particles.push({
                    ...spawn(false),
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    lifetime: random(40, 70),
                });
            }
        };

        const resize = () => {
            const ratio = Math.min(window.devicePixelRatio || 1, 2);
            w = canvas.clientWidth;
            h = canvas.clientHeight;
            canvas.width = w * ratio;
            canvas.height = h * ratio;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            particles = Array.from({ length: count }, () => spawn(true));
            if (reducedMotion.matches && preview) {
                ctx.translate(w / 2, h / 2);
                paintParticle(ctx, effect, 28);
                ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            }
        };

        const frame = (now: number) => {
            const dt = Math.min(3, (now - last) / 16.67);
            last = now;
            ctx.clearRect(0, 0, w, h);
            if (effect === "fireworks" && now >= nextBurst) {
                burst();
                nextBurst = now + random(850, 1500);
            }
            for (const p of particles) {
                p.age += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.angle += p.spin * dt;
                if (effect === "fireworks") p.vy += 0.025 * dt;
                draw(ctx, effect, p, now);
            }
            particles = particles.filter(
                (p) => p.age < p.lifetime && p.y >= -65 && p.y <= h + 65 && p.x >= -65 && p.x <= w + 65,
            );
            while (particles.length < count) particles.push(spawn(false));
            frameId = requestAnimationFrame(frame);
        };

        const syncAnimation = () => {
            cancelAnimationFrame(frameId);
            if (!document.hidden && !reducedMotion.matches) {
                last = performance.now();
                frameId = requestAnimationFrame(frame);
            }
        };
        const onMotionChange = () => {
            resize();
            syncAnimation();
        };
        resize();
        syncAnimation();
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(canvas);
        document.addEventListener("visibilitychange", syncAnimation);
        reducedMotion.addEventListener("change", onMotionChange);
        return () => {
            cancelAnimationFrame(frameId);
            resizeObserver.disconnect();
            document.removeEventListener("visibilitychange", syncAnimation);
            reducedMotion.removeEventListener("change", onMotionChange);
        };
    }, [effect, preview]);

    return (
        <canvas
            ref={ref}
            aria-hidden="true"
            className={
                preview
                    ? "pointer-events-none absolute inset-0 size-full"
                    : "pointer-events-none fixed inset-0 z-[45] size-full"
            }
        />
    );
}
