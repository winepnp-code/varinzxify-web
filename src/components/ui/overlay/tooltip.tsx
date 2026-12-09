"use client";

import { Tooltip as T } from "radix-ui";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Tooltip: ป้ายคำอธิบายสั้นๆ ติดปุ่ม (ขึ้นเมื่อชี้เมาส์/โฟกัสคีย์บอร์ด) ใช้แทน title=""
 * ต้องมี <TooltipProvider> ครอบ (อยู่ใน app/providers.tsx แล้ว)
 * ตัวอย่าง: <Tip content="แชร์ลิงก์"><Button size="icon">...</Button></Tip>
 * หมายเหตุ: บนจอสัมผัสจะไม่ขึ้น → ข้อมูลสำคัญให้ใช้ Popover แทน
 */
export function Tip({
    content,
    children,
    side = "top",
    className,
}: {
    content: ReactNode;
    children: ReactNode;
    side?: "top" | "bottom" | "left" | "right";
    className?: string;
}) {
    return (
        <T.Root>
            <T.Trigger asChild>{children}</T.Trigger>
            <T.Portal>
                <T.Content
                    side={side}
                    sideOffset={7}
                    className={cn(
                        "vz-float z-80 max-w-64 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background shadow-lg",
                        className,
                    )}
                >
                    {content}
                    <T.Arrow className="fill-foreground" width={10} height={5} />
                </T.Content>
            </T.Portal>
        </T.Root>
    );
}

/** ครอบทั้งแอปครั้งเดียว: ให้ tooltip ที่อยู่ติดกันขึ้นต่อกันได้ทันทีโดยไม่ต้องรอ */
export function TooltipProvider({ children }: { children: ReactNode }) {
    return (
        <T.Provider delayDuration={350} skipDelayDuration={250}>
            {children}
        </T.Provider>
    );
}
