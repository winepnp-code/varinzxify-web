"use client";

import { useEffect, useState } from "react";

/**
 * นับถอยหลังถึงเวลาจบ Flash Sale (วินาทีที่เหลือ) · หมดเวลา = 0
 * ใช้ร่วมกัน: นาฬิกาหัวข้อดีล (home/shelf-tabs.tsx DealClock) และแถบบนการ์ด (DealTimer ด้านล่าง)
 */
export function useCountdown(endsAt: string) {
    const [left, setLeft] = useState(0);
    useEffect(() => {
        const end = Date.parse(endsAt);
        const tick = () => {
            const seconds = Math.ceil((end - Date.now()) / 1000);
            setLeft(seconds);
            if (!(seconds > 0)) clearInterval(timer);
        };
        const timer = setInterval(tick, 1000);
        tick();
        return () => clearInterval(timer);
    }, [endsAt]);
    const parts = [Math.floor(left / 3600), Math.floor(left / 60) % 60, left % 60].map((v) => String(v).padStart(2, "0"));
    return { left, parts };
}

/**
 * ตัวเลขนับถอยหลังใต้ราคาบนการ์ดแถว "ดีลพิเศษวันนี้" (product-card.tsx, home/store-showcase.tsx Tile)
 * กล่องตัวเลข ชม. : นาที : วินาที แบบเดียวกับหัวข้อ (shelf-tabs.tsx DealClock)
 * ไม่มีวันจบ หรือหมดเวลาแล้ว → ไม่แสดง (ไม่ทำเวลาปลอม)
 */
export function DealTimer({ endsAt }: { endsAt: string | null }) {
    const { left, parts } = useCountdown(endsAt ?? "");
    if (!(left > 0)) return null;
    return (
        <p role="timer" className="mt-1 flex items-center gap-0.5 text-xs font-bold tabular-nums text-primary">
            <span className="sr-only">ดีลจบใน</span>
            {parts.map((part, i) => (
                <span key={i} className="contents">
                    {i > 0 && <span aria-hidden="true">:</span>}
                    <b className="min-w-[1.9em] rounded-md bg-linear-to-b from-primary/75 to-primary px-1 py-0.5 text-center text-primary-foreground shadow-sm">{part}</b>
                </span>
            ))}
        </p>
    );
}
