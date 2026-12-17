"use client";

import { useEffect, useState } from "react";

import { DealIcon } from "@/components/ui/deal-icon";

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

/** แถบนับถอยหลังเล็กใต้ราคาบนการ์ดสินค้า (ไอคอนเดียวกับหัวข้อดีล) (components/features/products/product-card.tsx) · หมดเวลาแล้วซ่อนเอง */
export function DealTimer({ endsAt }: { endsAt: string }) {
    const { left, parts } = useCountdown(endsAt);
    if (!(left > 0)) return null;
    return (
        <p role="timer" className="mt-1 inline-flex items-center gap-1 rounded-full bg-primary/10 py-0.5 pl-0.5 pr-2 text-xs font-bold tabular-nums text-primary">
            {/* ไอคอนนาฬิกาจับเวลา+สายฟ้า ชุดเดียวกับหัวข้อดีล (ui/deal-icon.tsx) */}
            <DealIcon className="size-[1.35rem]" />
            <span className="sr-only">ดีลจบใน</span>
            {parts.join(":")}
        </p>
    );
}
