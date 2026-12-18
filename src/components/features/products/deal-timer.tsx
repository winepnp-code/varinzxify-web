"use client";

import { useEffect, useState } from "react";

/**
 * นับถอยหลังถึงเวลาจบ Flash Sale (วินาทีที่เหลือ) · หมดเวลา = 0
 * ใช้ที่ตัวเลขนับถอยหลังบนหัวข้อดีล (home/shelf-tabs.tsx DealClock) · การ์ดไม่แสดงนับถอยหลัง (เจ้าของสั่งเอาออก)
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

