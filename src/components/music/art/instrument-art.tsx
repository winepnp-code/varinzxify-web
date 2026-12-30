"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

import { findInstrument } from "../instruments";

/**
 * ภาพเครื่องดนตรีพาสเทลพื้นโปร่งใส (SVG แยกชิ้น) — ชิ้นที่ขยับมีคลาส vz-pt-* (ท่าทางอยู่ใน music.css)
 * ใช้ที่: components/music/instrument-widget.tsx + panels/ (หน้าร้าน) · features/admin/music-editor.tsx (การ์ดเลือกแบบ)
 * - สีมาจาก token ธีมผ่าน CSS (.vz-art ใน music.css) → ใช้ได้ทั้งโหมดสว่าง/มืด และเปลี่ยนตามสีปุ่มที่แอดมินตั้ง (--vz-tint)
 * - ชิ้นที่ขยับต้องไม่มี attribute transform (CSS transform จะทับ) → ห่อด้วย <g> อีกชั้นแทน
 * - ขยับเฉพาะตอนกล่องแม่ .vz-music มี data-playing="true"
 * เพิ่มเครื่องใหม่: เพิ่มฟังก์ชันวาดที่นี่ + 1 บรรทัดใน ART + 1 รายการใน instruments.ts
 */

/** จุดหมุน/จุดยืดของชิ้นที่ขยับ (พิกัดใน viewBox 64×64) */
const at = (x: number, y: number) => ({ transformOrigin: `${x}px ${y}px` });

function Gramophone() {
    return (
        <>
            <rect x="13" y="42" width="39" height="14" rx="5" className="vz-f-wood" />
            <rect x="22" y="49" width="22" height="3" rx="1.5" className="vz-f-paper" />
            <ellipse cx="32" cy="42" rx="13" ry="3.5" className="vz-f-ink" />
            <ellipse cx="32" cy="42" rx="4" ry="1.8" className="vz-f-brass" />
            <path d="M34 41v-8c0-3-2-5-6-7l3-4c6 3 8 7 8 11v8Z" className="vz-f-tint-deep" />
            <g className="vz-pt-horn" style={at(32, 25)}>
                <path d="M34 24c-9-4-12-11-14-17L7 19c9 0 16 3 24 10Z" className="vz-f-tint" />
                <ellipse cx="13" cy="13" rx="5" ry="10" transform="rotate(43 13 13)" className="vz-f-brass" />
                <ellipse cx="13" cy="13" rx="2" ry="6" transform="rotate(43 13 13)" className="vz-f-brass-deep" />
            </g>
        </>
    );
}

function RecordPlayer() {
    return (
        <>
            <rect x="11" y="8" width="42" height="17" rx="7" className="vz-f-tint" />
            <rect x="18" y="13" width="28" height="6" rx="3" className="vz-f-paper" />
            <rect x="7" y="23" width="50" height="33" rx="9" className="vz-f-wood" />
            <g className="vz-pt-spin" style={at(25, 39)}>
                <circle cx="25" cy="39" r="12" className="vz-f-ink" />
                <circle cx="25" cy="39" r="8.5" className="vz-f-tint-deep" />
                <circle cx="25" cy="39" r="4.5" className="vz-f-brass" />
                <circle cx="25" cy="32" r="1" className="vz-f-paper" />
            </g>
            <g className="vz-pt-arm" style={at(48, 31)}>
                <path d="M46 31h4v11l-9 5-2-4 7-4Z" className="vz-f-paper" />
                <circle cx="48" cy="31" r="3" className="vz-f-tint-deep" />
            </g>
        </>
    );
}

function Piano() {
    return (
        <>
            <rect x="13" y="44" width="5" height="13" rx="2.5" className="vz-f-tint-deep" />
            <rect x="46" y="44" width="5" height="13" rx="2.5" className="vz-f-tint-deep" />
            <g className="vz-pt-lid" style={at(10, 33)}>
                <path d="M10 34 23 10c2-4 16-3 24 4 6 5 9 12 10 20Z" className="vz-f-tint" />
                <path d="M22 25c4-7 11-10 18-8 2 1 1 3-1 3-6 0-11 2-14 7-2 2-4 0-3-2Z" className="vz-f-paper" />
            </g>
            <rect x="7" y="32" width="50" height="16" rx="5" className="vz-f-wood" />
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <rect
                    key={i}
                    x={12 + i * 5}
                    y="38"
                    width="4"
                    height="7"
                    rx="1.25"
                    className="vz-f-paper vz-pt-key"
                    style={{ "--i": i % 5 } as React.CSSProperties}
                />
            ))}
            {[0, 1, 3, 4, 5].map((i) => (
                <rect key={i} x={15 + i * 5} y="37" width="2.5" height="4" rx="1" className="vz-f-ink" />
            ))}
        </>
    );
}

function Violin() {
    return (
        <>
            <g className="vz-pt-tilt" style={at(34, 42)}>
                <g transform="translate(34 39) rotate(-32)">
                    <rect x="-3" y="-31" width="6" height="29" rx="3" className="vz-f-tint-deep" />
                    <circle cy="-30" r="4" className="vz-f-brass" />
                    <path
                        d="M0-12c8 0 11 4 8 9-2 3 4 4 4 11 0 6-5 10-12 10S-12 14-12 8c0-7 6-8 4-11-3-5 0-9 8-9Z"
                        className="vz-f-wood"
                    />
                    <rect x="-1" y="-24" width="2" height="34" rx="1" className="vz-f-paper" />
                    <rect x="-4" y="5" width="8" height="2" rx="1" className="vz-f-brass" />
                    <path d="M-3 10h6l-1 5h-4Z" className="vz-f-tint-deep" />
                </g>
            </g>
            <g transform="translate(30 36) rotate(-33)">
                <g className="vz-pt-bow">
                    <rect x="-25" y="-2" width="50" height="4" rx="2" className="vz-f-tint-deep" />
                    <rect x="-22" y="1" width="43" height="2" rx="1" className="vz-f-brass" />
                </g>
            </g>
        </>
    );
}

function Radio() {
    return (
        <>
            <path d="M9 50V29a23 23 0 0 1 46 0v21a6 6 0 0 1-6 6H15a6 6 0 0 1-6-6Z" className="vz-f-wood" />
            <g className="vz-pt-speaker" style={at(32, 26)}>
                <path d="M15 34v-5a17 17 0 0 1 34 0v5Z" className="vz-f-tint" />
                {[0, 1, 2, 3, 4].map((i) => (
                    <rect
                        key={i}
                        x={21 + i * 5}
                        y={23 + Math.abs(2 - i)}
                        width="2.5"
                        height={8 - Math.abs(2 - i)}
                        rx="1"
                        className="vz-f-paper"
                    />
                ))}
            </g>
            <rect x="17" y="38" width="30" height="6" rx="3" className="vz-f-paper" />
            <rect x="17" y="38" width="30" height="6" rx="3" className="vz-pt-glow" />
            <rect x="24" y="39" width="2" height="4" rx="1" className="vz-f-brass-deep vz-pt-needle" />
            <circle cx="22" cy="50" r="3" className="vz-f-brass" />
            <circle cx="42" cy="50" r="3" className="vz-f-tint-deep" />
        </>
    );
}

function MusicBox() {
    return (
        <>
            <path d="M11 32 15 14c1-4 5-7 9-7h18c5 0 8 3 9 7l3 18Z" className="vz-f-tint" />
            <path d="M18 28 21 15c0-2 2-3 4-3h16c2 0 3 1 4 3l3 13Z" className="vz-f-paper" />
            <ellipse cx="32" cy="40" rx="24" ry="9" className="vz-f-tint-deep" />
            <g className="vz-pt-twirl" style={at(33, 29)}>
                <ellipse cx="33" cy="37" rx="7" ry="2" className="vz-f-brass" />
                <rect x="32" y="27" width="2" height="10" rx="1" className="vz-f-brass-deep" />
                <path d="M33 22c2 4 4 7 8 9-4 3-12 3-16 0 4-2 6-5 8-9Z" className="vz-f-tint-deep" />
                <circle cx="33" cy="20" r="3" className="vz-f-brass" />
            </g>
            <rect x="8" y="39" width="48" height="17" rx="7" className="vz-f-wood" />
            <path d="M32 44c-3-4-8 1 0 7 8-6 3-11 0-7Z" className="vz-f-paper" />
        </>
    );
}

function Clef() {
    return (
        <>
            <g className="vz-pt-staff" style={at(32, 32)}>
                <path d="M6 32c12-9 16 7 28 3s15-8 24-2v3c-9-5-12-1-23 3S18 28 6 35Z" className="vz-f-tint" />
                <path d="M7 41c12-8 16 7 28 3s15-8 23-3v3c-9-5-12 0-23 3S18 38 7 44Z" className="vz-f-tint" />
            </g>
            <path
                d="M32 6c-8 2-8 10-6 18l1 3c-8 6-11 13-6 19 3 4 9 6 17 3 2 8-4 10-7 7 4-2 0-8-4-5-4 3-1 10 5 10 9 1 13-6 10-14 9-7 4-18-4-18-2 0-4 0-6 1l-1-3c7-7 11-13 8-18-1-3-4-4-7-3Zm2 4c3 1 0 7-4 12-2-6-1-11 4-12Zm-6 22 3 10c1 2 3 1 3-1l-2-6c8-4 13 5 7 9-6 4-12 2-14-1-3-4 0-8 3-11Z"
                className="vz-f-ink"
            />
            <path d="M49 13l4 5 5 2-5 2-4 5-2-5-5-2 5-2Z" className="vz-f-brass" />
        </>
    );
}

function Fox() {
    return (
        <g className="vz-pt-tilt" style={at(32, 56)}>
            <g className="vz-pt-ear" style={at(17, 26)}>
                <path d="M11 32C8 20 9 10 13 8s13 5 18 13Z" className="vz-f-wood" />
                <path d="M15 24c-1-6-1-10 0-11s6 3 9 7Z" className="vz-f-blush" />
            </g>
            <g className="vz-pt-ear" style={{ ...at(47, 26), "--i": 1 } as React.CSSProperties}>
                <path d="M53 32c3-12 2-22-2-24s-13 5-18 13Z" className="vz-f-wood" />
                <path d="M49 24c1-6 1-10 0-11s-6 3-9 7Z" className="vz-f-blush" />
            </g>
            <path d="M32 18c13 0 23 8 23 20 0 8-11 19-23 19S9 46 9 38c0-12 10-20 23-20Z" className="vz-f-wood" />
            <path
                d="M10 41c6-4 13-3 17 1 2 2 3 3 5 3s3-1 5-3c4-4 11-5 17-1-2 8-12 16-22 16S12 49 10 41Z"
                className="vz-f-paper"
            />
            <circle cx="18" cy="45" r="3.2" className="vz-f-blush" />
            <circle cx="46" cy="45" r="3.2" className="vz-f-blush" />
            <g className="vz-fox-open">
                <ellipse cx="23" cy="37" rx="2.4" ry="3" className="vz-f-face" />
                <ellipse cx="41" cy="37" rx="2.4" ry="3" className="vz-f-face" />
                <circle cx="24" cy="36" r="0.9" fill="#fff" />
                <circle cx="42" cy="36" r="0.9" fill="#fff" />
            </g>
            <g className="vz-fox-happy vz-s-face">
                <path d="M19.5 38.5c1.5-3.4 5.5-3.4 7 0M37.5 38.5c1.5-3.4 5.5-3.4 7 0" />
            </g>
            <path d="M29.500 46h5c1 0 1 1.200.3 1.900l-1.900 1.700c-.5.4-1.300.4-1.800 0l-1.900-1.700c-.7-.7-.7-1.900.3-1.900Z" className="vz-f-face" />
            <path d="M32 50c-.5 2.300-3 2.500-4 1m4-1c.5 2.300 3 2.500 4 1" className="vz-s-face" />
            <path d="M8 36C8 8 56 8 56 36" className="vz-s-band" />
            <rect x="3" y="31" width="9" height="16" rx="4.5" className="vz-f-cup" />
            <rect x="52" y="31" width="9" height="16" rx="4.5" className="vz-f-cup" />
        </g>
    );
}

const ART: Record<string, (p: { uid: string }) => React.ReactElement> = {
    gramophone: Gramophone,
    record: RecordPlayer,
    piano: Piano,
    violin: Violin,
    radio: Radio,
    musicbox: MusicBox,
    clef: Clef,
    fox: Fox,
};

/** ภาพเครื่องดนตรี (ไม่รู้จัก key → แกรมโมโฟน) · size = ขนาด px */
export function InstrumentArt({ k, size = 48, className }: { k: string; size?: number; className?: string }) {
    const uid = useId().replace(/:/g, "");
    const instrument = findInstrument(k).key;
    const Draw = ART[instrument] ?? Gramophone;
    const body = `vz-art-body-${uid}`;
    const detail = `vz-art-detail-${uid}`;
    return (
        <svg
            viewBox="0 0 64 64"
            width={size}
            height={size}
            aria-hidden="true"
            focusable="false"
            data-instrument={instrument}
            className={cn("vz-art", className)}
            style={
                { "--vz-body-paint": `url(#${body})`, "--vz-detail-paint": `url(#${detail})` } as React.CSSProperties
            }
        >
            <defs>
                <linearGradient id={body} x2="80%" y2="100%">
                    <stop stopColor="var(--vz-body-light)" />
                    <stop offset="1" stopColor="var(--vz-body-deep)" />
                </linearGradient>
                <linearGradient id={detail} x2="75%" y2="100%">
                    <stop stopColor="var(--vz-detail-light)" />
                    <stop offset="1" stopColor="var(--vz-detail-deep)" />
                </linearGradient>
            </defs>
            <Draw uid={uid} />
        </svg>
    );
}

/**
 * เต้นตามโน้ต (เฉพาะเมโลดี้ในตัว) ← use-audio.ts เรียกทุกโน้ตผ่าน onNote
 * เด้งภาพในปุ่มด้วย Web Animations (ไม่ re-render React) · ข้ามเมื่อหยุดแอนิเมชัน/ลูกค้าตั้งลดการเคลื่อนไหว
 */
export function bumpArt(root: HTMLElement | null) {
    if (!root || root.dataset.still === "true") return;
    const art = root.querySelector<SVGElement>(".vz-instr-btn .vz-art");
    if (!art) return;
    art.dataset.beat = String(Number(art.dataset.beat ?? 0) + 1);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    art.animate([{ transform: "scale(1)" }, { transform: "scale(1.07) translateY(-1px)" }, { transform: "scale(1)" }], {
        duration: 260,
        easing: "ease-out",
    });
}
