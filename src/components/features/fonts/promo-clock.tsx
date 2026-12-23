"use client";

import { useEffect, useState } from "react";

/**
 * เวลาโปรร้านฟอนต์แบบ Flash Sale ← font-banner.tsx (แบนเนอร์) + font-deals.tsx (หัวข้อ HOT "ดีลพิเศษ")
 *   ตัวเลขนับถอยหลังใช้ DealClock ตัวเดียวกับหน้าแรก (home/shelf-tabs.tsx) วางต่อท้ายหัวข้อ
 */

/** เวลาจบที่เร็วที่สุดของรายการ (ไม่มีวันจบเลย = null) → ส่งให้ DealClock นับถอยหลัง */
export function soonestEnd(items: { ends_at: string | null }[]): string | null {
    return (
        items
            .map((it) => it.ends_at)
            .filter((t): t is string => !!t)
            .sort((a, b) => Date.parse(a) - Date.parse(b))[0] ?? null
    );
}

/**
 * คืนเฉพาะรายการที่ยังไม่หมดเวลา (ends_at ยังไม่ถึง) · ถึงเวลาแล้วรายการหายจากหน้าทันทีโดยไม่ต้องรีเฟรช
 *   API กรองของหมดเวลาให้แล้วตอนโหลดหน้า (font.service.ts) อันนี้กันกรณีเปิดหน้าค้างไว้จนเลยเวลา
 */
export function useStillRunning<T extends { ends_at: string | null }>(items: T[]): T[] {
    // เริ่มที่ null = แสดงตามที่เซิร์ฟเวอร์ส่งมา (กัน hydration ไม่ตรง) แล้วค่อยอ่านเวลาเครื่องหลังโหลด
    const [now, setNow] = useState<number | null>(null);
    // อ่านเวลาเครื่องครั้งแรกหลังโหลดหน้า
    useEffect(() => setNow(Date.now()), []);
    useEffect(() => {
        if (now === null) return;
        const current = Date.now();
        // ตั้งปลุกตอนโปรที่จะจบเร็วที่สุด → อัปเดตเวลา → รายการนั้นหลุดออก แล้วตั้งปลุกอันถัดไป
        const next = items
            .map((it) => (it.ends_at ? Date.parse(it.ends_at) : NaN))
            .filter((t) => t > current)
            .sort((a, b) => a - b)[0];
        if (next === undefined) return;
        // setTimeout รับได้ไม่เกิน ~24.8 วัน · ไกลกว่านั้นปลุกเช็กใหม่ทุกวัน
        const timer = window.setTimeout(() => setNow(Date.now()), Math.min(next - current + 50, 86_400_000));
        return () => window.clearTimeout(timer);
    }, [items, now]);
    if (now === null) return items;
    return items.filter((it) => !it.ends_at || Date.parse(it.ends_at) > now);
}
