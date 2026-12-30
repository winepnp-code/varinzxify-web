"use client";

import type { CSSProperties } from "react";

import { useUi } from "@/components/ui/ui-provider";
import { cn } from "@/lib/utils";

import { LoaderArt } from "./art";
import { findLoader } from "./registry";

/** ขนาดสำเร็จรูป: sm = ในปุ่ม/บรรทัด, md = ทั่วไป, lg = กลางหน้า, page = หน้ารอโหลดกลางจอ (page-loading.tsx) */
const SIZES = { sm: "1.1rem", md: "2.5rem", lg: "4rem", page: "4rem" } as const;
/** หน้ารอโหลดกลางจอ: แบบภาพหลายชั้น (art) แสดงใหญ่ให้เห็นรายละเอียด */
const ART_PAGE_SIZE = "clamp(8rem, 24vw, 10rem)";

export interface LoaderProps {
    /** ชื่อแบบตัวโหลด (ดู registry.ts) ไม่ใส่ = ใช้แบบที่แอดมินเลือกในหลังบ้าน */
    kind?: string;
    size?: keyof typeof SIZES;
    /** เปอร์เซ็นต์ 0–100 (ใช้ได้กับแบบ percent / liquid / battery) */
    value?: number;
    /** ข้อความสำหรับโปรแกรมอ่านหน้าจอ */
    label?: string;
    /** "current" = ใช้สีตัวอักษรรอบข้าง (เช่น ในปุ่ม) */
    tone?: "theme" | "current";
    /** inline = บังคับใช้แบบที่ใส่ในบรรทัด/ปุ่มได้ (แบบกว้างจะเปลี่ยนเป็น "arc") */
    inline?: boolean;
    className?: string;
}

/**
 * ตัวโหลดสไตล์ Varinz: หน้าตาอยู่ใน loaders.css, รายชื่ออยู่ใน registry.ts
 * ใช้ได้ทั้งใน Server/Client Component เช่น <Loader /> หรือ <Loader kind="liquid" value={60} />
 */
export function Loader({
    kind,
    size = "md",
    value,
    label = "กำลังโหลด",
    tone = "theme",
    inline,
    className,
}: LoaderProps) {
    const ui = useUi();
    let def = findLoader(kind ?? ui.loader);
    if (inline && !def.inline) def = findLoader("arc");

    const hasValue = def.progress && typeof value === "number";
    const pct = hasValue ? Math.max(0, Math.min(100, value)) : 0;
    const style = {
        "--ld-s": def.art && size === "page" ? ART_PAGE_SIZE : SIZES[size],
        ...(hasValue ? { "--ld-value": `${pct}%`, "--ld-value-n": pct / 100 } : {}),
    } as CSSProperties;

    return (
        <span
            role="status"
            aria-live="polite"
            data-slot="loader"
            data-tone={tone === "current" ? "current" : undefined}
            data-value={hasValue ? pct : undefined}
            className={cn("vz-ld", `vz-ld-${def.key}`, className)}
            style={style}
        >
            {/* ชิ้นส่วนของตัวโหลด: แต่ละชิ้นได้ --i = ลำดับ เพื่อให้ CSS หน่วงเวลา/หมุนต่างกัน */}
            {Array.from({ length: def.parts }, (_, i) => (
                <i key={i} aria-hidden="true" style={{ "--i": i } as CSSProperties} />
            ))}
            {def.art ? <LoaderArt kind={def.key} /> : null}
            {def.shape === "text" ? <span aria-hidden="true">{label}…</span> : null}
            <span className="sr-only">
                {label}
                {hasValue ? ` ${Math.round(pct)}%` : ""}
            </span>
        </span>
    );
}
