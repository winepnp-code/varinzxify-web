"use client";

import { useId } from "react";

import { cn } from "@/lib/utils";

import { findInstrument } from "../instruments";

/**
 * ภาพเครื่องดนตรีลายเส้นวินเทจ พื้นโปร่งใส (SVG แยกชิ้น) — ชิ้นที่ขยับมีคลาส vz-pt-* (ท่าทางอยู่ใน music.css)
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
            {/* ฐานไม้ + ขา + เส้นแกะลาย */}
            <rect x="15" y="56" width="4" height="3.5" rx="1" className="vz-f-wood" />
            <rect x="40" y="56" width="4" height="3.5" rx="1" className="vz-f-wood" />
            <rect x="12" y="44" width="35" height="12.5" rx="2" className="vz-f-wood" />
            <path d="M15 48h29M15 53h29" className="vz-thin" />
            <path d="M25 50.5c2-2 4 2 6 0s4 2 6 0" className="vz-thin" />
            {/* แผ่นเสียงบนจาน: ร่องวิ่งเป็นวงตอนเล่น */}
            <ellipse cx="29.5" cy="43" rx="14" ry="2.8" className="vz-f-ink" />
            <ellipse cx="29.5" cy="43" rx="10.5" ry="1.9" className="vz-groove vz-pt-groove" />
            <ellipse cx="29.5" cy="43" rx="3" ry="0.8" className="vz-f-tint" />
            {/* มือหมุนข้างกล่อง */}
            <g className="vz-pt-crank" style={at(48.5, 50)}>
                <path d="M47 50h4v-4.5h2.5" />
            </g>
            {/* แขนเข็ม */}
            <path d="M41 43V31.5" className="vz-thick" />
            <path d="M41 31.5c0-4-2.5-5.5-6-6" />
            {/* ปากแตรทองเหลืองแกะลาย: พองตามจังหวะ (จุดยึดที่คอแตร) */}
            <g className="vz-pt-horn" style={at(35, 24.5)}>
                <path
                    d="M35.5 22.5C29 20.5 22.5 13 19.5 3.5 13.5 4.5 7 11 6.5 19c9.5.8 21 4.2 29 7.2z"
                    className="vz-f-brass"
                />
                <ellipse
                    cx="13"
                    cy="11.3"
                    rx="10"
                    ry="4.2"
                    transform="rotate(-53 13 11.3)"
                    className="vz-f-brass-deep"
                />
                <path d="M35.5 24.2C29 22 20 15.5 15.5 7.6M35.5 25.4C28 24 17.5 20.2 9.6 15.3" className="vz-thin" />
                <path d="M30 22.6c-2.2-1.3-4.3-3.2-6-5.2" className="vz-thin vz-shine" />
            </g>
        </>
    );
}

function RecordPlayer() {
    return (
        <>
            {/* ฝากระเป๋าเปิดด้านหลัง + หูหิ้ว */}
            <path d="M26.5 7V4.5h11V7" className="vz-thick" />
            <rect x="8" y="7" width="48" height="16" rx="3.5" className="vz-f-tint" />
            <rect x="12" y="10" width="40" height="10" rx="2" className="vz-thin vz-f-soft" />
            {/* ตัวเครื่อง */}
            <rect x="5.5" y="22.5" width="53" height="36" rx="5" className="vz-f-tint" />
            <rect x="8.5" y="25.5" width="47" height="30" rx="3" className="vz-f-soft" />
            {/* แผ่นเสียง: ร่อง + ฉลาก มีขีดบอกการหมุน */}
            <g className="vz-pt-spin" style={at(26, 40.5)}>
                <circle cx="26" cy="40.5" r="13" className="vz-f-ink" />
                <circle cx="26" cy="40.5" r="10.6" className="vz-groove" />
                <circle cx="26" cy="40.5" r="8.4" className="vz-groove" />
                <circle cx="26" cy="40.5" r="6.4" className="vz-groove" />
                <circle cx="26" cy="40.5" r="4" className="vz-f-brass" />
                <path d="M26 37.2v2" className="vz-thin" />
                <circle cx="26" cy="40.5" r="0.7" className="vz-f-ink" />
            </g>
            {/* แสงสะท้อนบนแผ่น (ไม่หมุนตาม) */}
            <path d="M17 34.5a11 11 0 0 1 6-4.6" className="vz-shine" />
            {/* แขนเข็ม: สั่นเบาๆ ตอนเล่น */}
            <g className="vz-pt-arm" style={at(48.5, 30.5)}>
                <path d="M48.5 30.5 47 45l-6 3.2" className="vz-thick" />
                <rect
                    x="38"
                    y="46.5"
                    width="4.5"
                    height="3"
                    rx="0.8"
                    transform="rotate(-28 40 48)"
                    className="vz-f-ink"
                />
            </g>
            <circle cx="48.5" cy="30.5" r="2.8" className="vz-f-brass" />
            <circle cx="49.5" cy="51.5" r="2" className="vz-f-brass" />
            <circle cx="43.5" cy="52.5" r="1.4" className="vz-f-brass" />
        </>
    );
}

function Piano() {
    // คีย์ขาว 10 ตัว (ตัวที่มี --i จะกดสลับกันตอนเล่น) + คีย์ดำ
    const whites = Array.from({ length: 10 }, (_, i) => i);
    const pressed: Record<number, number> = { 1: 0, 3: 2, 4: 4, 6: 1, 8: 3 };
    return (
        <>
            {/* ขา + แป้นเหยียบ */}
            <path d="M12 46v13M52 46v13" className="vz-thick" />
            <path d="M29 46v7h6v-7" />
            <rect x="28.5" y="53" width="7" height="2" rx="1" className="vz-f-brass" />
            {/* ฝาเปิด + ไม้ค้ำ: ฝาโยกขึ้นลงเล็กน้อย */}
            <g className="vz-pt-lid" style={at(8, 30)}>
                <path d="M8 30 21 9.5C31 5.5 47 10 57 30z" className="vz-f-tint" />
                <path d="M14 28.5 23 13.5M24 28.5l5.5-14" className="vz-thin" />
            </g>
            <path d="M33 30 40 16.5" className="vz-thick" />
            {/* ที่วางโน้ต */}
            <rect x="23" y="22.5" width="15" height="7" rx="1" className="vz-f-paper" />
            <path d="M25 25h11M25 27.2h11" className="vz-thin" />
            {/* ตัวเปียโน */}
            <rect x="5.5" y="30" width="53" height="8.5" rx="2" className="vz-f-wood" />
            <path d="M8 34h48" className="vz-thin" />
            {/* แป้นคีย์ */}
            <rect x="9.5" y="38.5" width="45" height="8" rx="1" className="vz-f-ink" />
            {whites.map((i) => (
                <rect
                    key={i}
                    x={10 + i * 4.4}
                    y="38.5"
                    width="4"
                    height="7.5"
                    rx="0.6"
                    className={cn("vz-f-paper vz-thin", i in pressed && "vz-pt-key")}
                    style={i in pressed ? ({ "--i": pressed[i] } as React.CSSProperties) : undefined}
                />
            ))}
            {[1, 2, 4, 5, 6, 8, 9].map((i) => (
                <rect key={i} x={8.9 + i * 4.4} y="38.5" width="2.4" height="4.6" rx="0.5" className="vz-f-ink" />
            ))}
        </>
    );
}

function Violin() {
    // ตัวไวโอลินวาดตั้งตรงรอบจุด (0,0) แล้วเอียง · คันชักวาดตามแกนตัวเอง แล้วสีไปมาตามแกนนั้น
    return (
        <>
            <g className="vz-pt-tilt" style={at(31, 52)}>
                <g transform="translate(30 34) rotate(-28)">
                    <path
                        d="M0-14c6 0 9 2 9 7 0 3-3 4-3 7s4 4 4 10c0 6-5 8-10 8s-10-2-10-8c0-6 4-7 4-10s-3-4-3-7c0-5 3-7 9-7z"
                        className="vz-f-wood"
                    />
                    <path d="M0-11.5c4.5 0 6.6 1.6 6.6 4.8" className="vz-thin vz-shine" />
                    <path d="M-4 1.5c-1.2 3 .8 5.3-.4 8.5M4 1.5c1.2 3-.8 5.3.4 8.5" className="vz-thin" />
                    <rect x="-1.7" y="-30" width="3.4" height="31" rx="1.2" className="vz-f-ink" />
                    <circle cx="0" cy="-32" r="2.6" className="vz-f-wood" />
                    <path d="M-2.6-27.5h-2M2.6-25.5h2M-2.6-23.5h-2" className="vz-thick" />
                    <path d="M-1-29V11M-.35-29V11M.35-29V11M1-29V11" className="vz-string" />
                    <path d="M-4 6h8" className="vz-thick" />
                    <path d="M-2.2 10.5h4.4l-.8 6.5h-2.8z" className="vz-f-ink" />
                </g>
            </g>
            {/* คันชัก: สีไปมา (ชั้นในไม่มี transform attribute) */}
            <g transform="translate(32 36) rotate(-30)">
                <g className="vz-pt-bow">
                    <path d="M-25-1.6Q0-3.4 25-1.6" className="vz-thick" />
                    <path d="M-23 0h46" className="vz-string vz-hair" />
                    <rect x="-26.5" y="-3" width="4.5" height="4" rx="1" className="vz-f-ink" />
                    <path d="M25-1.6 23.5 0" className="vz-thick" />
                </g>
            </g>
        </>
    );
}

function Radio({ uid }: { uid: string }) {
    const grille = `vz-grille-${uid}`;
    return (
        <>
            <clipPath id={grille}>
                <path d="M16 36v-6c0-10 7-15 16-15s16 5 16 15v6z" />
            </clipPath>
            <rect x="12" y="56" width="5" height="3.5" rx="1" className="vz-f-wood" />
            <rect x="47" y="56" width="5" height="3.5" rx="1" className="vz-f-wood" />
            {/* ตัววิทยุโค้งลายไม้ */}
            <path d="M8 56.5V30C8 15 19 8 32 8s24 7 24 22v26.5z" className="vz-f-wood" />
            <path d="M11.5 54V31c0-12.5 9-19.5 20.5-19.5S52.5 18.5 52.5 31v23" className="vz-thin" />
            <path d="M9.6 40c1 4 .4 8 1 12M54.4 38c-.8 4-.2 9-.8 13" className="vz-thin vz-shine" />
            {/* ลำโพงผ้า + ซี่ไม้: เต้นตามเพลง */}
            <g className="vz-pt-speaker" style={at(32, 27)}>
                <path d="M16 36v-6c0-10 7-15 16-15s16 5 16 15v6z" className="vz-f-tint" />
                <g clipPath={`url(#${grille})`} className="vz-thin">
                    <path d="M20 12v26M24 12v26M28 12v26M32 12v26M36 12v26M40 12v26M44 12v26" />
                </g>
            </g>
            {/* หน้าปัด: ไฟเรืองแสง + เข็มกวาด */}
            <rect x="17" y="39" width="30" height="7.5" rx="3.75" className="vz-f-paper" />
            <rect x="17" y="39" width="30" height="7.5" rx="3.75" className="vz-pt-glow" />
            <path d="M21 42.5v1.5M25 42v2M29 42.5v1.5M33 42v2M37 42.5v1.5M41 42v2" className="vz-thin" />
            <g className="vz-pt-needle">
                <path d="M26 40v5.5" className="vz-needle" />
            </g>
            {/* ปุ่มหมุน */}
            <circle cx="22" cy="51" r="3" className="vz-f-brass" />
            <g className="vz-pt-knob" style={at(42, 51)}>
                <circle cx="42" cy="51" r="3" className="vz-f-brass" />
                <path d="M42 48.6v2" className="vz-thin" />
            </g>
        </>
    );
}

function MusicBox() {
    return (
        <>
            {/* ฝาเปิด + กระจกด้านใน */}
            <path d="M15.5 32 18 10h30l2.5 22z" className="vz-f-wood" />
            <path d="M21 14h24l1.8 15.5H19.2z" className="vz-f-paper" />
            <path d="M23 17.5l3-2.5M24 21l5-4.5" className="vz-thin vz-shine" />
            {/* พื้นกำมะหยี่ด้านบนกล่อง */}
            <path d="M10 38.5 15.5 32h35l5.5 6.5z" className="vz-f-tint" />
            {/* นักบัลเลต์: หมุนรอบตัว (หน้า-หลังสลับ) */}
            <ellipse cx="33" cy="35.5" rx="3.5" ry="1.1" className="vz-f-brass" />
            <g className="vz-pt-twirl" style={at(33, 28)}>
                <path d="M33 35V29" />
                <path d="M33 29 35 34" className="vz-thin" />
                <path d="M27.5 28.8Q33 25 38.5 28.8 33 30.6 27.5 28.8z" className="vz-f-tint-deep" />
                <path d="M33 28.4V23" className="vz-thick" />
                <circle cx="33" cy="21" r="1.7" className="vz-f-paper" />
                <path d="M33 24c-2-1.4-2.7-3.6-1.2-4.8M33 24c2-1.4 2.7-3.6 1.2-4.8" className="vz-thin" />
            </g>
            {/* ตัวกล่องไม้แกะลาย */}
            <rect x="10" y="38.5" width="46" height="18.5" rx="1.8" className="vz-f-wood" />
            <rect x="14" y="41.5" width="38" height="12.5" rx="1" className="vz-thin" />
            <path d="M22 46.5c2.5-3 4.5 3 7 0s4.5 3 7 0 4.5 3 7 0" className="vz-thin" />
            <path d="M33 49.5v2.5" className="vz-thick" />
            <circle cx="33" cy="49.3" r="0.9" className="vz-f-ink" />
            <path d="M11.5 41c1.2 4 .3 8 1 13M54.5 41c-1 4-.3 8-1 13" className="vz-thin vz-shine" />
            {/* กุญแจไขลาน */}
            <path d="M56 47.5h2.5" className="vz-thick" />
            <g className="vz-pt-wind" style={at(60.5, 47.5)}>
                <path d="M58.5 47.5c0-2.6 4-2.6 4 0s-4 2.6-4 0" className="vz-f-brass" />
            </g>
        </>
    );
}

function Clef() {
    // กุญแจซอล + บรรทัดห้าเส้นพันรอบ + โน้ตบนบรรทัด (ตามภาพอ้างอิงของเจ้าของ)
    const staff = [0, 2.3, 4.6, 6.9, 9.2];
    return (
        <>
            <g className="vz-pt-staff" style={at(32, 36)}>
                {staff.map((d) => (
                    <path
                        key={d}
                        d={`M2 ${30 + d}C14 ${20 + d} 22 ${42 + d} 32 ${33 + d}S50 ${26 + d} 62 ${36 + d}`}
                        className="vz-string vz-staff-line"
                    />
                ))}
            </g>
            {/* โน้ตบนบรรทัด: เด้งสลับกัน */}
            <g className="vz-pt-key" style={{ "--i": 0 } as React.CSSProperties}>
                <ellipse cx="10" cy="31" rx="2" ry="1.5" transform="rotate(-20 10 31)" className="vz-f-ink" />
                <path d="M11.8 30.5v-7" className="vz-thin" />
            </g>
            <g className="vz-pt-key" style={{ "--i": 2 } as React.CSSProperties}>
                <ellipse cx="47" cy="34" rx="2" ry="1.5" transform="rotate(-20 47 34)" className="vz-f-ink" />
                <ellipse cx="53" cy="36" rx="2" ry="1.5" transform="rotate(-20 53 36)" className="vz-f-ink" />
                <path d="M48.8 33.5v-7l6 2v7" className="vz-thin" />
            </g>
            {/* กุญแจซอล: โยกเบาๆ */}
            <g className="vz-pt-tilt" style={at(32, 54)}>
                <path
                    d="M29 53.5c1.5 4.5 8 3.5 6.5-3.5L31.5 14c-.5-6 5-9 5.5-4 .5 6-10 12-12.5 20-2.5 8 3.5 14.5 10 13.5 6.5-1 7.5-10-.5-11.5-5.5-1-8 5-3.5 7.5"
                    className="vz-clef"
                />
                <circle cx="28" cy="52" r="2.9" className="vz-f-ink" />
            </g>
        </>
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
};

/** ภาพเครื่องดนตรี (ไม่รู้จัก key → แกรมโมโฟน) · size = ขนาด px */
export function InstrumentArt({ k, size = 48, className }: { k: string; size?: number; className?: string }) {
    const uid = useId().replace(/:/g, "");
    const Draw = ART[findInstrument(k).key] ?? Gramophone;
    return (
        <svg
            viewBox="0 0 64 64"
            width={size}
            height={size}
            aria-hidden="true"
            focusable="false"
            className={cn("vz-art", className)}
        >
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
