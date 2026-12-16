import type { HelpBlock } from "@/content/guides/types";

/**
 * สถานะ "พาไปดู" (เก็บใน sessionStorage ให้ข้ามหน้าได้ ปิดแท็บแล้วหาย)
 * ไฟล์ธรรมดา (ไม่ใส่ "use client"): tourSteps() ถูกเรียกจาก guide-blocks.tsx ที่เรนเดอร์ฝั่งเซิร์ฟเวอร์
 * ฟังก์ชันที่แตะ sessionStorage/window เรียกได้เฉพาะในเบราว์เซอร์เท่านั้น
 * เริ่ม: TourButton (tour-button.tsx) → แสดงผล: GuideTour (guide-tour.tsx ที่ app/providers.tsx)
 */
export type TourStep = { text: string; href?: string; target?: string };
export type Tour = { title: string; steps: TourStep[]; index: number };

const KEY = "vz-guide-tour";
const EVENT = "vz-guide-tour";

export function readTour(): Tour | null {
    try {
        const raw = sessionStorage.getItem(KEY);
        const tour = raw ? (JSON.parse(raw) as Tour) : null;
        return tour && Array.isArray(tour.steps) && tour.steps[tour.index] ? tour : null;
    } catch {
        return null;
    }
}

export function writeTour(tour: Tour | null) {
    if (tour) sessionStorage.setItem(KEY, JSON.stringify(tour));
    else sessionStorage.removeItem(KEY);
    window.dispatchEvent(new Event(EVENT));
}

export function onTourChange(fn: () => void) {
    window.addEventListener(EVENT, fn);
    return () => window.removeEventListener(EVENT, fn);
}

/** ขั้นตอนทั้งหมดของบทความที่ใช้พาไปดูได้ (block ชนิด step) */
export function tourSteps(blocks: HelpBlock[]): TourStep[] {
    return blocks.flatMap((b) => (b.type === "step" ? [{ text: b.text, href: b.href, target: b.target }] : []));
}

/** path ไม่มี ?query สำหรับเทียบหน้าปัจจุบัน */
export const pathOf = (href: string) => href.split(/[?#]/)[0]!.replace(/\/$/, "") || "/";
