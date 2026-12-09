"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * โหลดข้อมูลหน้านี้ใหม่ทุก n วินาที (ไม่โหลดทั้งเว็บ) — ใช้หน้าสถานะเติมเกม /games/orders/[id]
 * หยุดเองเมื่อหน้าไม่ render ตัวนี้แล้ว (สถานะจบ) และหยุดตอนแท็บถูกซ่อน
 */
export function AutoRefresh({ seconds }: { seconds: number }) {
    const router = useRouter();
    useEffect(() => {
        const t = setInterval(() => {
            if (document.visibilityState === "visible") router.refresh();
        }, seconds * 1000);
        return () => clearInterval(t);
    }, [router, seconds]);
    return null;
}
