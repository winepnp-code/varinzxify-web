"use client";

import { type ComponentType, useEffect, useState, useSyncExternalStore } from "react";

import { useUi } from "@/components/ui/ui-provider";
import { cn } from "@/lib/utils";

import type ToastCards from "./toast-cards";
import { toast, toasterPreview, toastStore } from "./toast-store";

export { toast } from "./toast-store";

/** ตำแหน่งบนจอ (ค่าจากหลังบ้าน /admin/settings/ui) */
const POSITION = {
    top: "top-3 left-1/2 -translate-x-1/2 items-center",
    bottom: "bottom-20 left-1/2 -translate-x-1/2 items-center sm:bottom-6",
    "top-right":
        "top-3 right-3 items-end max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2 max-sm:items-center",
    "bottom-right":
        "bottom-20 right-3 items-end sm:bottom-6 max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2 max-sm:items-center",
} as const;

/**
 * ที่แสดง Toast ทั้งเว็บ: ติดตั้งครั้งเดียวใน app/providers.tsx
 * รับรายการจาก toast-store.ts (เรียก toast.success(...) จากที่ไหนก็ได้)
 * - ปัดซ้าย/ขวาเพื่อปิด, ชี้เมาส์ค้าง = หยุดนับเวลา
 */
export function Toaster() {
    // ค่าจริงจากหลังบ้าน หรือค่าทดลองระหว่างแอดมินกำลังปรับในหน้าตั้งค่า
    const saved = useUi();
    const draft = useSyncExternalStore(toasterPreview.subscribe, toasterPreview.get, toasterPreview.getServer);
    const ui = draft ?? saved;
    const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getServerSnapshot);
    // การ์ดแบบมีแอนิเมชัน (toast-cards.tsx) โหลดทีหลัง: หลังเปิดหน้า 4 วินาที หรือทันทีที่มี toast แรก
    // ระหว่างรอ/โหลดไม่ได้ (เน็ตหลุด) แสดงกล่องข้อความธรรมดา ไม่ให้ข้อความหาย
    const [Cards, setCards] = useState<ComponentType<Parameters<typeof ToastCards>[0]> | null>(null);
    const waiting = items.length;
    useEffect(() => {
        if (Cards) return;
        const load = () => import("./toast-cards").then((m) => setCards(() => m.default), () => undefined);
        const timer = window.setTimeout(load, waiting ? 0 : 4000);
        return () => window.clearTimeout(timer);
    }, [Cards, waiting]);
    const fromTop = ui.toast_position.startsWith("top");

    return (
        <section
            aria-label="การแจ้งเตือน"
            className={cn(
                "pointer-events-none fixed z-70 flex w-[min(92vw,380px)] flex-col gap-2",
                POSITION[ui.toast_position],
            )}
        >
            <ol className={cn("flex w-full gap-2", fromTop ? "flex-col" : "flex-col-reverse")}>
                {Cards ? (
                    <Cards items={items} fromTop={fromTop} duration={ui.toast_duration} motion={saved.motion} />
                ) : (
                    items.map((t) => (
                        <li
                            key={t.id}
                            role={t.kind === "error" ? "alert" : "status"}
                            onClick={() => toast.dismiss(t.id)}
                            className="vz-toast vz-glass pointer-events-auto w-full rounded-xl px-4 py-3 text-sm font-medium"
                        >
                            {t.title}
                            {t.description ? <p className="mt-0.5 text-xs font-normal text-muted-foreground">{t.description}</p> : null}
                        </li>
                    ))
                )}
            </ol>
        </section>
    );
}
