"use client";

import { Timer } from "lucide-react";
import { useEffect, useState } from "react";

import { useCountdown } from "@/components/features/products/deal-timer";
import { cn } from "@/lib/utils";

/**
 * นับถอยหลังโปรร้านฟอนต์แบบ Flash Sale ← font-banner.tsx (แบนเนอร์) + font-deals.tsx (การ์ดโปร)
 *   ตัวนับใช้ร่วมกับดีลหน้าแรก ← products/deal-timer.tsx useCountdown
 *   เกิน 1 วัน แสดง "2 วัน 04:10:05" · หมดเวลา = ไม่แสดง (ตัวโปรหายไปเองด้วย useStillRunning)
 */
export function PromoClock({ endsAt, className }: { endsAt: string; className?: string }) {
    const { left, parts: [hours, minutes, seconds] } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    const days = Math.floor(left / 86400);
    const h = String(Number(hours) % 24).padStart(2, "0");
    return (
        <span
            role="timer"
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full bg-card/80 px-3 py-1 text-sm font-medium tabular-nums shadow-sm",
                className,
            )}
        >
            <Timer className="size-4 text-primary" aria-hidden="true" />
            <span>หมดเขตใน</span>
            {days > 0 && <b className="text-primary">{days} วัน</b>}
            <b className="text-primary">
                {h}:{minutes}:{seconds}
            </b>
        </span>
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
