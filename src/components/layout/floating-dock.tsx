"use client";

import { Eye, EyeOff } from "lucide-react";
import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";

import { Tip } from "@/components/ui/overlay";
import { useUi } from "@/components/ui/ui-provider";
import { cn } from "@/lib/utils";

/**
 * ที่วางปุ่มลอยของหน้าร้าน ← mount ใน app/(main)/layout.tsx
 *   ซ้าย: ปุ่มเอฟเฟค (effects/festive-effects.tsx) + กล่องเพลงถ้าตั้งไว้ซ้าย (music/music-dock.tsx)
 *   ขวา: กล่องเพลงถ้าตั้งไว้ขวา + ปุ่มติดต่อ (floating-contact.tsx)
 * แต่ละฝั่งเรียงเป็นแนวตั้ง (ไม่วางข้างกันจนบังเนื้อหา) · ยกขึ้นเหนือแถบเมนูล่างบนมือถือ · เว้นขอบจอ iPhone (safe-area)
 *
 * แอดมินเลือกได้ (หลังบ้าน → ตั้งค่า → หน้าตา & การเคลื่อนไหว, setting "ui"):
 *   floating_desktop / floating_mobile = แสดงบนจอคอม (≥1024px) / มือถือ-แท็บเล็ต
 *   floating_hide = ให้ลูกค้ากดซ่อนปุ่มลอยได้ (จำไว้ในเครื่อง localStorage)
 * ซ่อน = ไม่ render ปุ่มเลย → กล่องเพลงหยุดเล่นด้วย (ไม่มีเสียงค้างโดยไม่มีปุ่มกดหยุด)
 */

const HIDDEN_KEY = "vzx-floating-hidden";
const EVENT = "vzx-floating";
const DESKTOP = "(min-width: 1024px)"; // ตรงกับ breakpoint lg ของ Tailwind (แถบเมนูล่างซ่อนที่ lg)

// ลูกค้าซ่อนปุ่มลอยไว้ไหม (แจ้งทุกจุดในหน้าเดียวกันด้วย event · ข้ามแท็บด้วย storage)
const subscribeHidden = (cb: () => void) => {
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", cb);
    return () => {
        window.removeEventListener(EVENT, cb);
        window.removeEventListener("storage", cb);
    };
};
function readHidden() {
    try {
        return localStorage.getItem(HIDDEN_KEY) === "1";
    } catch {
        return false; // โหมดส่วนตัวบางเบราว์เซอร์ห้ามใช้ localStorage
    }
}
function setHidden(hidden: boolean) {
    try {
        if (hidden) localStorage.setItem(HIDDEN_KEY, "1");
        else localStorage.removeItem(HIDDEN_KEY);
    } catch {
        /* เก็บไม่ได้ก็ใช้ได้ในหน้านี้ */
    }
    window.dispatchEvent(new Event(EVENT));
}

// ขนาดจอตอนนี้: "desktop" / "mobile" · ฝั่งเซิร์ฟเวอร์ = null (ยังไม่รู้ → ยังไม่แสดงปุ่ม กันกะพริบผิดอุปกรณ์)
const subscribeScreen = (cb: () => void) => {
    const mq = window.matchMedia(DESKTOP);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};
const readScreen = () => (window.matchMedia(DESKTOP).matches ? "desktop" : "mobile");

export default function FloatingDock({
    left,
    right,
    bottomNav,
}: {
    /** ปุ่มฝั่งซ้าย เรียงจากบนลงล่าง (null = ไม่มี) */
    left: ReactNode[];
    /** ปุ่มฝั่งขวา เรียงจากบนลงล่าง */
    right: ReactNode[];
    /** เปิดแถบเมนูล่างบนมือถืออยู่ (mobile-bottom-nav.tsx) → ยกปุ่มขึ้นเหนือแถบ */
    bottomNav: boolean;
}) {
    const ui = useUi();
    const screen = useSyncExternalStore(subscribeScreen, readScreen, () => null);
    const hiddenByCustomer = useSyncExternalStore(subscribeHidden, readHidden, () => false);
    // ซ้าย = เอฟเฟค/เพลง · ขวา = ติดต่อ (แยกฝั่งชัดเจนทุกขนาดจอ ไม่ย้ายข้าม)
    const leftItems = left.filter(Boolean);
    const rightItems = right.filter(Boolean);

    if (!screen || leftItems.length + rightItems.length === 0) return null;
    const allowed = screen === "desktop" ? ui.floating_desktop !== false : ui.floating_mobile !== false;
    if (!allowed) return null;
    // แอดมินปิดสิทธิ์ซ่อน → แสดงเสมอ (ค่าเก่าที่ลูกค้าเคยซ่อนไว้ไม่มีผล)
    const canHide = ui.floating_hide !== false;
    const hidden = canHide && hiddenByCustomer;

    // ระยะจากขอบล่าง: มือถือที่มีแถบเมนูล่าง = เหนือแถบ (สูง 3.5rem + ขอบ 0.75rem) · อื่นๆ = ชิดมุมจอ
    // แถบแบบ matte/glass มีวงกลมลอยสูงกว่าแถบ 1.75rem (mobile-bottom-nav.tsx) → ยกปุ่มขึ้นอีก
    const bottom =
        screen !== "desktop" && bottomNav
            ? ui.tab_bar === "matte" || ui.tab_bar === "glass"
                ? "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+6.25rem)]"
                : "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)]"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))] lg:bottom-6";
    const column = cn(
        // shrink-0 = ปุ่มไม่ถูกบีบจนซ้อนกันบนจอเตี้ย (มือถือแนวนอน)
        "pointer-events-none fixed z-40 flex flex-col justify-end gap-3 [&>*]:pointer-events-auto [&>*]:shrink-0",
        bottom,
    );
    // ชิดขอบจอ (ปุ่มติดต่อ/วิดีโอเพลงกางเข้าด้านในจอ ไม่ดันปุ่มอื่น)
    // ปุ่มซ่อน/แสดง = ป้ายเล็กติดมุมบนด้านนอกของปุ่มลอยบนสุด (ไม่วางใต้ปุ่มจนทับเนื้อหาหน้าเว็บ/ดูเป็นส่วนของการ์ด)
    //   อยู่ฝั่งขวาถ้ามีปุ่ม ไม่งั้นฝั่งซ้าย · ซ่อนอยู่ = เหลือปุ่มนี้ปุ่มเดียวที่ตำแหน่งเดิม
    const toggleSide = rightItems.length > 0 ? "right" : "left";
    const toggle = canHide && (
        <Tip content={hidden ? "แสดงปุ่มลอย" : "ซ่อนปุ่มลอย"}>
            <button
                type="button"
                onClick={() => setHidden(!hidden)}
                aria-label={hidden ? "แสดงปุ่มลอย" : "ซ่อนปุ่มลอย"}
                aria-pressed={hidden}
                className={cn(
                    "grid place-items-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur transition hover:text-foreground",
                    hidden
                        ? "size-9" // ซ่อนอยู่: ปุ่มเดียวที่เหลือ ให้กดง่าย
                        : cn(
                              "absolute -top-2 z-10 size-6 [&_svg]:size-3.5",
                              toggleSide === "right" ? "-right-1" : "-left-1",
                          ),
                )}
            >
                {hidden ? (
                    <Eye className="size-4" aria-hidden="true" />
                ) : (
                    <EyeOff className="size-4" aria-hidden="true" />
                )}
            </button>
        </Tip>
    );

    return (
        <>
            {/* ซ่อนอยู่ = ซ่อนแค่หน้าตา ปุ่มยังอยู่ในหน้า (กล่องเพลงไม่ถูกถอด → เพลงเล่นต่อ ← music/instrument-dock.tsx) */}
            {leftItems.length > 0 && (
                <div
                    role="group"
                    aria-label="ปุ่มลอยซ้าย"
                    className={cn(
                        column, // จอแคบกว่า 360px ชิดขอบเข้าไปอีก (0.5rem) ให้ 2 ฝั่งห่างกัน
                        "left-[max(0.5rem,env(safe-area-inset-left))] items-start min-[360px]:left-[max(1rem,env(safe-area-inset-left))]",
                        hidden && toggleSide !== "left" && "hidden",
                    )}
                >
                    <div className={hidden ? "hidden" : "contents [&>*]:shrink-0"}>{leftItems}</div>
                    {toggleSide === "left" && toggle}
                </div>
            )}
            {rightItems.length > 0 && (
                <div
                    role="group"
                    aria-label="ปุ่มลอยขวา"
                    className={cn(
                        column,
                        "right-[max(0.5rem,env(safe-area-inset-right))] items-end min-[360px]:right-[max(1rem,env(safe-area-inset-right))]",
                    )}
                >
                    <div className={hidden ? "hidden" : "contents [&>*]:shrink-0"}>{rightItems}</div>
                    {toggle}
                </div>
            )}
        </>
    );
}
