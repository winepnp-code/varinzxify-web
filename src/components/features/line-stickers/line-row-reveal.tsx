"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * แสดงการ์ดสินค้า LINE ทีละแถว ไม่ใส่ทั้งหน้าในครั้งเดียว (รูปจึงโหลดเฉพาะแถวที่แสดง)
 * เลื่อนใกล้ท้ายรายการ → เพิ่มแถวถัดไปเอง · มีปุ่ม "ดูเพิ่ม" สำรองเผื่อเบราว์เซอร์ไม่รองรับ
 * ใช้ใน: line-sticker-shop.tsx (สติกเกอร์) · line-preview-shop.tsx (ธีม/อิโมจิ) · line-melody-list.tsx (เมโลดี้)
 */
export function LineRowReveal({ items, step = 20, className, as: Tag = "div" }: {
    items: ReactNode[];
    /** จำนวนการ์ดที่เพิ่มต่อรอบ — 20 = 4 แถวของ 5 คอลัมน์ / 5 แถวของ 4 คอลัมน์ / 10 แถวของ 2 คอลัมน์ */
    step?: number;
    className?: string;
    as?: "div" | "ul";
}) {
    const [shown, setShown] = useState(step);
    const sentinel = useRef<HTMLDivElement>(null);
    const more = shown < items.length;

    useEffect(() => {
        const target = sentinel.current;
        if (!more || !target || typeof IntersectionObserver === "undefined") return;
        // เริ่มเติมแถวก่อนถึงท้ายจอเล็กน้อย ให้ลูกค้าไม่เห็นช่องว่าง
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) setShown(count => count + step);
        }, { rootMargin: "400px 0px" });
        observer.observe(target);
        return () => observer.disconnect();
    }, [more, step, shown]);

    return (
        <>
            <Tag className={className}>{items.slice(0, shown)}</Tag>
            {more && (
                <div ref={sentinel} className="flex flex-col items-center gap-1 pt-2">
                    <Button type="button" variant="outline" onClick={() => setShown(count => count + step)}>ดูเพิ่ม</Button>
                    <span className="text-xs text-muted-foreground">แสดง {shown} จาก {items.length} รายการ</span>
                </div>
            )}
        </>
    );
}
