"use client";

import { type RefObject, useEffect, useState } from "react";

import { fontFamilyName, fontPreviewUrl } from "@/lib/fonts";

/**
 * โหลดไฟล์ตัวอย่างฟอนต์ (bucket font-previews) เป็น FontFace ของเบราว์เซอร์
 *   - โหลดเมื่อกล่องเลื่อนเข้ามาใกล้จอเท่านั้น (หน้า /fonts มีหลายสิบฟอนต์ ไม่โหลดทีเดียวทั้งหมด)
 *   - ไฟล์เดียวกันโหลดครั้งเดียวทั้งหน้า (เก็บ promise ไว้ใน loading)
 * คืนชื่อ font-family ที่ใช้ได้แล้ว หรือ null ระหว่างโหลด/ไม่มีไฟล์ → ใช้ใน font-card.tsx, font-tester.tsx, glyph-grid.tsx
 */
const loading = new Map<string, Promise<string | null>>();

function load(path: string): Promise<string | null> {
    let p = loading.get(path);
    if (!p) {
        const family = fontFamilyName(path);
        const face = new FontFace(family, `url(${fontPreviewUrl(path)})`, { display: "swap" });
        p = face
            .load()
            .then((f) => {
                document.fonts.add(f);
                return family;
            })
            .catch(() => null);
        loading.set(path, p);
    }
    return p;
}

export function useFontFace(path: string | null, ref?: RefObject<Element | null>) {
    const [family, setFamily] = useState<string | null>(null);
    useEffect(() => {
        if (!path) return;
        let alive = true;
        const start = () => void load(path).then((f) => alive && setFamily(f));
        const el = ref?.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            start();
            return () => void (alive = false);
        }
        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((e) => e.isIntersecting)) {
                    io.disconnect();
                    start();
                }
            },
            { rootMargin: "300px" },
        );
        io.observe(el);
        return () => {
            alive = false;
            io.disconnect();
        };
    }, [path, ref]);
    return family;
}
