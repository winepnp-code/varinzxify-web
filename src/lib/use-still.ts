"use client";

import { useSyncExternalStore } from "react";

import { useUi } from "@/components/ui/ui-provider";

/**
 * ตัวช่วยของแถวเลื่อนอัตโนมัติ ← home/hero-carousel.tsx (แบนเนอร์) + home/deal-rail.tsx (Flash Sale)
 */
const REDUCE = "(prefers-reduced-motion: reduce)";
const subscribeReduce = (cb: () => void) => {
    const mq = window.matchMedia(REDUCE);
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
};
const subscribeVisibility = (cb: () => void) => {
    document.addEventListener("visibilitychange", cb);
    return () => document.removeEventListener("visibilitychange", cb);
};

/** ต้องหยุดการเคลื่อนไหวไหม: ลูกค้าตั้ง "ลดการเคลื่อนไหว" ในเครื่อง หรือแอดมินปิดที่ setting ui.motion */
export function useStill() {
    const ui = useUi();
    const reduce = useSyncExternalStore(
        subscribeReduce,
        () => window.matchMedia(REDUCE).matches,
        () => false,
    );
    return reduce || ui.motion === "off";
}

/** แท็บถูกซ่อนอยู่ไหม (ไม่ต้องเลื่อนให้เปลืองแบต) */
export function useTabHidden() {
    return useSyncExternalStore(
        subscribeVisibility,
        () => document.hidden,
        () => false,
    );
}
