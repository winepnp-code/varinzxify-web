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
// จอแคบมาก (เช่น หน้าต่างเบราว์เซอร์ที่ย่อเล็ก / แผงข้างใน VS Code) → ซ้าย-ขวาชนกัน → รวมเป็นคอลัมน์เดียวฝั่งขวา
const NARROW = "(max-width: 359px)";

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

// ขนาดจอตอนนี้: "desktop" / "mobile" / "narrow" (มือถือจอแคบมาก) · ฝั่งเซิร์ฟเวอร์ = null (ยังไม่รู้ → ยังไม่แสดงปุ่ม กันกะพริบผิดอุปกรณ์)
const subscribeScreen = (cb: () => void) => {
    const queries = [window.matchMedia(DESKTOP), window.matchMedia(NARROW)];
    queries.forEach((mq) => mq.addEventListener("change", cb));
    return () => queries.forEach((mq) => mq.removeEventListener("change", cb));
};
const readScreen = () =>
    window.matchMedia(DESKTOP).matches ? "desktop" : window.matchMedia(NARROW).matches ? "narrow" : "mobile";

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
    let leftItems = left.filter(Boolean);
    let rightItems = right.filter(Boolean);
    // จอแคบมาก: ย้ายปุ่มฝั่งซ้ายมาต่อด้านบนของฝั่งขวา (คอลัมน์เดียว ไม่ชนกัน)
    if (screen === "narrow") {
        rightItems = [...leftItems, ...rightItems];
        leftItems = [];
    }

    if (!screen || leftItems.length + rightItems.length === 0) return null;
    const allowed = screen === "desktop" ? ui.floating_desktop !== false : ui.floating_mobile !== false; // narrow = มือถือ
    if (!allowed) return null;
    // แอดมินปิดสิทธิ์ซ่อน → แสดงเสมอ (ค่าเก่าที่ลูกค้าเคยซ่อนไว้ไม่มีผล)
    const canHide = ui.floating_hide !== false;
    const hidden = canHide && hiddenByCustomer;

    // ระยะจากขอบล่าง: มือถือที่มีแถบเมนูล่าง = เหนือแถบ (สูง 3.5rem + ขอบ 0.75rem) · อื่นๆ = ชิดมุมจอ
    const bottom =
        screen !== "desktop" && bottomNav
            ? "bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.5rem)]"
            : "bottom-[max(1rem,env(safe-area-inset-bottom))] lg:bottom-6";
    const column = cn(
        // shrink-0 = ปุ่มไม่ถูกบีบจนซ้อนกันบนจอเตี้ย (มือถือแนวนอน)
        "pointer-events-none fixed z-40 flex flex-col justify-end gap-3 [&>*]:pointer-events-auto [&>*]:shrink-0",
        bottom,
    );
    // ชิดขอบจอ (ปุ่มติดต่อ/วิดีโอเพลงกางเข้าด้านในจอ ไม่ดันปุ่มอื่น) · ปุ่มซ่อน/แสดง อยู่ล่างสุดของฝั่งขวา
    // ขยับเข้าให้อยู่กึ่งกลางใต้ปุ่มติดต่อ (กว้าง 48px มือถือ / 56px จอคอม) (ถ้าฝั่งขวาว่าง ไปฝั่งซ้าย)
    const toggleSide = rightItems.length > 0 ? "right" : "left";
    const toggle = canHide && (
        <Tip content={hidden ? "แสดงปุ่มลอย" : "ซ่อนปุ่มลอย"}>
            <button
                type="button"
                onClick={() => setHidden(!hidden)}
                aria-label={hidden ? "แสดงปุ่มลอย" : "ซ่อนปุ่มลอย"}
                aria-pressed={hidden}
                className={cn(
                    toggleSide === "right" ? "mr-2 lg:mr-3" : "ml-2 lg:ml-3",
                    "grid size-8 place-items-center rounded-full border border-border bg-card/90 text-muted-foreground shadow-md backdrop-blur transition hover:text-foreground",
                    hidden && "opacity-80",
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
            {leftItems.length > 0 && (!hidden || toggleSide === "left") && (
                <div
                    role="group"
                    aria-label="ปุ่มลอยซ้าย"
                    className={cn(column, "left-[max(1rem,env(safe-area-inset-left))] items-start")}
                >
                    {!hidden && leftItems}
                    {toggleSide === "left" && toggle}
                </div>
            )}
            {rightItems.length > 0 && (
                <div
                    role="group"
                    aria-label="ปุ่มลอยขวา"
                    className={cn(column, "right-[max(1rem,env(safe-area-inset-right))] items-end")}
                >
                    {!hidden && rightItems}
                    {toggle}
                </div>
            )}
        </>
    );
}
