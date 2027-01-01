"use client";

import { Menu } from "lucide-react";
import { type MouseEvent, type ReactNode, useState } from "react";

import { Sheet } from "@/components/ui/overlay";
import { useUi } from "@/components/ui/ui-provider";
import type { UiSettings } from "@/lib/ui-settings";
import { cn } from "@/lib/utils";

/**
 * เมนูมือถือ (Drawer เลื่อนจากซ้าย) ใช้ทั้งหน้าร้านและหลังบ้าน
 *   ← site-header.tsx (เมนูหน้าร้าน) / app/admin/layout.tsx (เมนูหลังบ้าน)
 * เนื้อหาเมนู (ลิงก์) ส่งมาเป็น children จาก server component
 * กดลิงก์ในเมนู → ปิดเมนูเอง
 */
export function MobileNav({
    title,
    children,
    footer,
    className,
}: {
    title: string;
    children: ReactNode;
    /** ส่วนที่ติดอยู่ล่างสุด ไม่เลื่อนตามเมนู (เช่น ปุ่มกลับหน้าบ้านของหลังบ้าน) */
    footer?: ReactNode;
    className?: string;
}) {
    const [open, setOpen] = useState(false);
    const { menu_icon, menu_motion } = useUi();
    // กดลิงก์ใดๆ ในเมนู → ปิด Drawer (หน้าใหม่จะโหลดตามปกติ)
    const closeOnLink = (e: MouseEvent) => {
        if ((e.target as HTMLElement).closest("a")) setOpen(false);
    };

    return (
        <Sheet
            side="left"
            open={open}
            onOpenChange={setOpen}
            title={title}
            className={`vz-nav-sheet vz-nav-${menu_motion}`}
            footer={footer && <div onClick={closeOnLink}>{footer}</div>}
            trigger={
                <button
                    type="button"
                    aria-label={`เปิด${title}`}
                    className={cn("grid size-11 place-items-center rounded-full hover:bg-muted", className)}
                >
                    <MenuGlyph style={menu_icon} open={open} />
                </button>
            }
        >
            <div className="vz-nav-items" onClick={closeOnLink}>
                {children}
            </div>
        </Sheet>
    );
}

export function MenuGlyph({ style, open }: { style: UiSettings["menu_icon"]; open: boolean }) {
    if (style === "classic") return <Menu className="size-5" aria-hidden="true" />;
    return (
        <span className="vz-menu-icon" data-menu-icon={style} data-open={open} aria-hidden="true">
            <i />
            <i />
            <i />
        </span>
    );
}
