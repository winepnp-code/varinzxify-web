"use client";

import { AlarmClock } from "lucide-react";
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

/** แถบนับถอยหลังเล็กใต้ราคาบนการ์ดสินค้า (components/features/products/product-card.tsx) · หมดเวลาแล้วซ่อนเอง */
export function DealTimer({ endsAt }: { endsAt: string }) {
    const { left, parts } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    return (
        <p role="timer" className="mt-1 inline-flex items-center gap-1 rounded-md bg-destructive/10 px-1.5 py-0.5 text-xs font-semibold tabular-nums text-destructive">
            <AlarmClock className="size-3.5" aria-hidden="true" />
            <span className="sr-only">ดีลจบใน</span>
            {parts.join(":")}
        </p>
    );
}
