"use client";

import { useEffect, useState } from "react";

/** วินาทีที่เหลือ → "6 วัน 09:15:49" (ไม่ถึงวัน = "09:15:49") */
export function countdownText(left: number) {
    const days = Math.floor(left / 86_400);
    const clock = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60]
        .map((v) => String(v).padStart(2, "0")).join(":");
    return days ? `${days} วัน ${clock}` : clock;
}

/**
 * นับถอยหลังถึงเวลาจบ Flash Sale (วินาทีที่เหลือ) · หมดเวลา = 0
 * ใช้ที่ตัวเลขนับถอยหลังบนหัวข้อดีล (home/shelf-tabs.tsx DealClock) และบนการ์ด Flash Sale (home/deal-rail.tsx CardClock)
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
    const parts = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map((v) => String(v).padStart(2, "0"));
    return { left, days: Math.floor(left / 86_400), parts };
}

