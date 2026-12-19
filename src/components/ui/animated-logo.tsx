"use client";

import { Store } from "lucide-react";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";

import { useUi } from "@/components/ui/ui-provider";
import { DEFAULT_LOGO_ANIM, type LogoAnimSettings } from "@/lib/theme";
import { cn } from "@/lib/utils";

/**
 * โลโก้หัวเว็บแบบมีแอนิเมชัน: สัญลักษณ์ (รูปโลโก้) กับชื่อร้าน แยกเป็นคนละเลเยอร์
 * ใช้ที่: หัวเว็บ (components/layout/site-header.tsx) และตัวอย่างสดในหน้าธีม (features/admin/theme-editor.tsx)
 * ค่าตั้ง: setting theme.logo_anim (lib/theme.ts → normalizeLogoAnim) · CSS: .vz-alogo* ใน styles/globals.css
 *
 * 1 รอบ = เผย (reveal) → ค้าง (hold) → ซ่อน (hide) → เริ่มใหม่
 * - CSS เล่นทุกท่าเอง (เวลาส่งผ่านตัวแปร --alogo-r / --alogo-h / --alogo-d)
 * - JS แค่นับเวลาครบรอบแล้วเปลี่ยน key → React สร้างเลเยอร์ใหม่ = แอนิเมชันเริ่มต้นใหม่ (จุดจบ = ซ่อนหมด = จุดเริ่ม จึงไม่กระตุก)
 * - ชี้ / แตะ / โฟกัสลิงก์ที่ครอบอยู่ → เล่นใหม่ทันที · คลิกยังเป็นลิงก์เดิม (คอมโพเนนต์นี้ไม่ดักคลิก)
 * - ปิดอยู่ · เครื่องตั้งลดการเคลื่อนไหว · ui.motion = off → แสดงนิ่งครบทันที
 */

/** เวลาพื้นฐานที่ speed = 1 (วินาที) */
const REVEAL = 1.4;
const HIDE = 0.7;
/** ช่วงว่างหลังซ่อนก่อนเริ่มรอบใหม่ (วินาที) */
const GAP = 0.35;

export function AnimatedLogo({
    name,
    logo,
    settings = DEFAULT_LOGO_ANIM,
    replay = 0,
    className,
}: {
    /** ชื่อร้าน (settings.store.name) */
    name: string;
    /** url รูปโลโก้ · ไม่มี = ไอคอนร้านสำรอง */
    logo: string | null;
    settings?: LogoAnimSettings;
    /** เปลี่ยนเลขนี้ = เล่นใหม่ (ปุ่ม "เล่นอีกครั้ง" ในหน้าตัวอย่าง) */
    replay?: number;
    className?: string;
}) {
    const ui = useUi();
    const root = useRef<HTMLSpanElement>(null);
    const [cycle, setCycle] = useState(0);
    const startedAt = useRef(0);
    const reduced = useReducedMotion();

    // calm = ช้าลง · off = ไม่ขยับ (ตาม ui.motion ที่ตั้งในหลังบ้าน)
    const playing = settings.enabled && ui.motion !== "off" && !reduced;
    const speed = settings.speed * (ui.motion === "calm" ? 0.6 : 1);
    const r = REVEAL / speed;
    const d = HIDE / speed;
    const h = settings.hold;
    const loop = settings.loop;

    // ตัวอักษรทีละตัว (Intl.Segmenter กันสระ/วรรณยุกต์ไทยแยกจากพยัญชนะ)
    const letters = useMemo(() => splitGraphemes(name), [name]);

    // นับเวลาครบรอบ → เริ่มรอบใหม่ (เฉพาะโหมดวนซ้ำ)
    useEffect(() => {
        if (!playing || !loop) return;
        startedAt.current = performance.now();
        const t = window.setTimeout(() => setCycle((c) => c + 1), (r + h + d + GAP) * 1000);
        return () => window.clearTimeout(t);
    }, [playing, loop, r, h, d, cycle]);

    // ค่าตั้งเปลี่ยน (ตัวอย่างสด) หรือกดเล่นอีกครั้ง → เริ่มรอบใหม่ทันที (ข้ามตอนเปิดหน้าครั้งแรก กันเริ่มซ้ำ)
    const mounted = useRef(false);
    useEffect(() => {
        if (!mounted.current) {
            mounted.current = true;
            return;
        }
        startedAt.current = performance.now();
        setCycle((c) => c + 1);
    }, [replay, settings.style, settings.speed, settings.hold, settings.loop]);

    // ชี้ / แตะ / โฟกัส ที่ลิงก์ซึ่งครอบโลโก้อยู่ → เล่นใหม่ (ไม่เล่นซ้ำถ้ายังเผยไม่เสร็จ)
    useEffect(() => {
        const el = root.current;
        if (!el || !playing || !settings.hover) return;
        const target: HTMLElement = el.closest("a") ?? el;
        const replayNow = (e: Event) => {
            if (e instanceof PointerEvent && e.pointerType === "touch") return; // แตะ → ใช้ touchstart แทน
            if (performance.now() - startedAt.current < r * 1000) return;
            startedAt.current = performance.now();
            setCycle((c) => c + 1);
        };
        target.addEventListener("pointerenter", replayNow);
        target.addEventListener("touchstart", replayNow, { passive: true });
        target.addEventListener("focus", replayNow);
        return () => {
            target.removeEventListener("pointerenter", replayNow);
            target.removeEventListener("touchstart", replayNow);
            target.removeEventListener("focus", replayNow);
        };
    }, [playing, settings.hover, r]);

    const vars = {
        "--alogo-r": `${r}s`,
        "--alogo-h": `${h}s`,
        "--alogo-d": `${d}s`,
        "--alogo-n": letters.length,
        ...(logo ? { "--alogo-src": `url("${logo}")` } : {}),
    } as CSSProperties;

    return (
        <span
            ref={root}
            className={cn("vz-alogo", className)}
            data-style={settings.style}
            data-play={playing ? "" : undefined}
            data-loop={playing && loop ? "" : undefined}
            style={vars}
        >
            {/* key เปลี่ยน = สร้างใหม่ = แอนิเมชัน CSS เริ่มจากต้น */}
            <span key={cycle} className="vz-alogo-inner">
                {/* เลเยอร์ 1: สัญลักษณ์โลโก้ (ขนาด/รูปทรงเดิมของหัวเว็บ) */}
                <span aria-hidden="true" className="vz-alogo-mark size-8 shrink-0 rounded-2xl sm:size-9">
                    {logo ? (
                        // eslint-disable-next-line @next/next/no-img-element -- โลโก้ย่อเป็น WebP 512px ตอนอัปโหลดแล้ว
                        <img src={logo} alt="" width={36} height={36} className="size-full object-contain" />
                    ) : (
                        <span className="grid size-full place-items-center rounded-2xl bg-pastel-pink text-primary">
                            <Store className="size-5" />
                        </span>
                    )}
                </span>
                {/* เลเยอร์ 2: ชื่อร้าน (โปรแกรมอ่านจอได้ยินชื่อเต็มจาก aria-label ของลิงก์ / sr-only) */}
                <span className="vz-alogo-word truncate">
                    {settings.style === "letters" && playing ? (
                        <>
                            <span className="sr-only">{name}</span>
                            <span aria-hidden="true">
                                {letters.map((ch, i) => (
                                    <span key={i} className="vz-alogo-ch" style={{ "--i": i } as CSSProperties}>
                                        {ch}
                                    </span>
                                ))}
                            </span>
                        </>
                    ) : (
                        name
                    )}
                </span>
            </span>
        </span>
    );
}

/** แยกข้อความเป็นตัวอักษรที่มองเห็น (ไทยมีสระบน/ล่างซ้อน ต้องไม่แตก) */
function splitGraphemes(text: string): string[] {
    if (typeof Intl !== "undefined" && "Segmenter" in Intl) {
        return Array.from(new Intl.Segmenter("th", { granularity: "grapheme" }).segment(text), (s) => s.segment);
    }
    return Array.from(text);
}

/** เครื่องตั้ง "ลดการเคลื่อนไหว" ไว้ไหม (CSS ก็กันอีกชั้น) */
function useReducedMotion() {
    const [reduced, setReduced] = useState(false);
    useEffect(() => {
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        const update = () => setReduced(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);
    return reduced;
}
