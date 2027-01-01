"use client";

import { type ReactNode, useEffect, useRef } from "react";

/**
 * แถบแท็บ: มือถือ = แถวเดียวเลื่อนซ้ายขวา (ไม่ดันเนื้อหาลงไปหลายแถว) · จอกว้าง = ขึ้นบรรทัดใหม่ตามปกติ
 * เปิดหน้ามาเลื่อนให้แท็บที่เลือกอยู่ตรงกลางเอง · ใช้ใน premium-tabs.tsx
 */
export default function ScrollTabs({ label, active, children }: { label: string; active: string; children: ReactNode }) {
    const nav = useRef<HTMLElement>(null);
    useEffect(() => {
        const box = nav.current;
        const tab = box?.querySelector<HTMLElement>("[aria-current=page]");
        if (!box || !tab) return;
        const a = box.getBoundingClientRect();
        const b = tab.getBoundingClientRect();
        box.scrollLeft += b.left + b.width / 2 - (a.left + a.width / 2);
    }, [active]);
    return (
        <nav
            ref={nav}
            aria-label={label}
            className="mb-4 flex gap-2 max-md:-mx-4 max-md:overflow-x-auto max-md:px-4 max-md:py-1 max-md:[scrollbar-width:none] md:flex-wrap"
        >
            {children}
        </nav>
    );
}
