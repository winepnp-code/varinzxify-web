"use client";

import { Popover as P } from "radix-ui";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Popover: กล่องเล็กลอยติดปุ่ม กดเปิด/ปิด (ต่างจาก Tooltip ตรงที่ใส่ปุ่ม/ฟอร์มข้างในได้ และใช้บนมือถือได้)
 * ใช้ Radix Popover → กด Esc หรือคลิกข้างนอกเพื่อปิด, โฟกัสกลับปุ่มเดิม
 * ตัวอย่าง: <Popover trigger={<Button>ตัวกรอง</Button>}>...</Popover>
 */
export function Popover({
    trigger,
    children,
    open,
    onOpenChange,
    side = "bottom",
    align = "center",
    className,
    label,
}: {
    trigger: ReactNode;
    children: ReactNode;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    side?: "top" | "bottom" | "left" | "right";
    align?: "start" | "center" | "end";
    className?: string;
    /** ชื่อกล่องสำหรับโปรแกรมอ่านหน้าจอ */
    label?: string;
}) {
    return (
        <P.Root open={open} onOpenChange={onOpenChange}>
            <P.Trigger asChild>{trigger}</P.Trigger>
            <P.Portal>
                <P.Content
                    side={side}
                    align={align}
                    sideOffset={8}
                    collisionPadding={12}
                    aria-label={label}
                    className={cn(
                        "vz-glass vz-float z-60 w-72 max-w-[calc(100vw-24px)] rounded-xl p-4 outline-none",
                        className,
                    )}
                >
                    {children}
                    <P.Arrow className="fill-card" width={14} height={7} />
                </P.Content>
            </P.Portal>
        </P.Root>
    );
}

/** ปุ่มที่กดแล้วปิด Popover */
export const PopoverClose = P.Close;
