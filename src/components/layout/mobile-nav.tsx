"use client";

import { Menu } from "lucide-react";
import { type ReactNode, useState } from "react";

import { Sheet } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

/**
 * เมนูมือถือ (Drawer เลื่อนจากซ้าย) ใช้ทั้งหน้าร้านและหลังบ้าน
 *   ← site-header.tsx (เมนูหน้าร้าน) / app/admin/layout.tsx (เมนูหลังบ้าน)
 * เนื้อหาเมนู (ลิงก์) ส่งมาเป็น children จาก server component
 * กดลิงก์ในเมนู → ปิดเมนูเอง
 */
export function MobileNav({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
    const [open, setOpen] = useState(false);

    return (
        <Sheet
            side="left"
            open={open}
            onOpenChange={setOpen}
            title={title}
            trigger={
                <button
                    type="button"
                    aria-label={`เปิด${title}`}
                    className={cn("grid size-11 place-items-center rounded-full hover:bg-muted", className)}
                >
                    <Menu className="size-5" aria-hidden="true" />
                </button>
            }
        >
            {/* กดลิงก์ใดๆ ในเมนู → ปิด Drawer (หน้าใหม่จะโหลดตามปกติ) */}
            <div
                onClick={(e) => {
                    if ((e.target as HTMLElement).closest("a")) setOpen(false);
                }}
            >
                {children}
            </div>
        </Sheet>
    );
}
