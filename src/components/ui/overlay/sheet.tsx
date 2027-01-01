"use client";

import { Dialog } from "radix-ui";
import { type PointerEvent, type ReactNode, useRef, useState } from "react";

import { cn } from "@/lib/utils";

import { CloseButton } from "./modal";

/**
 * Sheet: แผงเลื่อนเข้าจากขอบจอ (ใช้ Radix Dialog → ล็อกโฟกัส, Esc ปิด, คลิกฉากหลังปิด)
 *   side="left" / "right" = Drawer (ขอบข้าง เช่น เมนูมือถือ)
 *   side="bottom"         = Bottom Sheet (ขอบล่าง มีขีดจับ ลากลงเพื่อปิดได้)
 * หน้าตา/แอนิเมชันอยู่ใน overlay.css (.vz-sheet)
 *
 * ตัวอย่าง:
 *   <Sheet side="left" trigger={<Button>เมนู</Button>} title="เมนู">...</Sheet>
 */
export interface SheetProps {
    side?: "left" | "right" | "bottom";
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    trigger?: ReactNode;
    title: ReactNode;
    /** ซ่อนหัวข้อจากสายตา (ยังมีให้โปรแกรมอ่านหน้าจอ) */
    hideTitle?: boolean;
    description?: ReactNode;
    children?: ReactNode;
    footer?: ReactNode;
    className?: string;
}

const SIDE = {
    left: "inset-y-0 left-0 h-dvh w-[min(88vw,360px)] rounded-r-xl",
    right: "inset-y-0 right-0 h-dvh w-[min(88vw,380px)] rounded-l-xl",
    bottom: "inset-x-0 bottom-0 max-h-[88dvh] w-full rounded-t-xl pb-[env(safe-area-inset-bottom)] sm:mx-auto sm:max-w-xl",
} as const;

/** ลากแผงลงเพื่อปิด: เลื่อนตามนิ้ว ปล่อยเกิน 110px หรือปัดเร็ว = ปิด ไม่ถึง = เด้งกลับ */
function useDragDown(onClose: () => void) {
    const panel = useRef<HTMLDivElement>(null);
    const start = useRef<{ y: number; at: number } | null>(null);
    const end = (e: PointerEvent, cancelled: boolean) => {
        const from = start.current;
        const el = panel.current;
        start.current = null;
        if (!from || !el) return;
        const moved = e.clientY - from.y;
        const speed = (moved / Math.max(1, e.timeStamp - from.at)) * 1000;
        // ใช้ translate (ไม่ใช่ transform) จึงไม่ชนแอนิเมชันเปิด/ปิดใน overlay.css · ตอนปิดเลื่อนต่อจากตำแหน่งที่ค้าง
        if (!cancelled && (moved > 110 || (moved > 20 && speed > 600))) return onClose();
        el.style.transition = "translate 0.25s ease-out";
        el.style.translate = "";
    };
    return {
        panel,
        handle: {
            onPointerDown: (e: PointerEvent<HTMLElement>) => {
                // ปุ่มกากบาทในหัวแผงยังกดได้ตามปกติ
                if ((e.target as Element).closest("button, a")) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                start.current = { y: e.clientY, at: e.timeStamp };
                if (panel.current) panel.current.style.transition = "none";
            },
            onPointerMove: (e: PointerEvent) => {
                if (start.current && panel.current)
                    panel.current.style.translate = `0 ${Math.max(0, e.clientY - start.current.y)}px`;
            },
            onPointerUp: (e: PointerEvent) => end(e, false),
            onPointerCancel: (e: PointerEvent) => end(e, true),
        },
    };
}

export function Sheet({
    side = "right",
    open,
    onOpenChange,
    trigger,
    title,
    hideTitle,
    description,
    children,
    footer,
    className,
}: SheetProps) {
    const bottom = side === "bottom";
    // เปิด/ปิดเองได้ถ้าคนใช้ไม่ได้ควบคุม open (เช่น ใช้แค่ trigger) → ลากปิดก็ยังทำงาน
    const [innerOpen, setInnerOpen] = useState(false);
    const isOpen = open ?? innerOpen;
    const setOpen = (o: boolean) => {
        setInnerOpen(o);
        onOpenChange?.(o);
    };
    const { panel, handle } = useDragDown(() => setOpen(false));

    return (
        <Dialog.Root open={isOpen} onOpenChange={setOpen}>
            {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
            <Dialog.Portal>
                <Dialog.Overlay className="vz-backdrop" />
                <Dialog.Content asChild data-side={side} {...(description ? {} : { "aria-describedby": undefined })}>
                    {/* Bottom Sheet ลากลงได้เฉพาะที่ขีดจับ/หัวแผง (useDragDown) ไม่ชนกับการเลื่อนเนื้อหา */}
                    <div
                        ref={panel}
                        className={cn(
                            "vz-glass vz-sheet fixed z-50 flex flex-col overflow-hidden outline-none",
                            bottom && "vz-glow-edge",
                            SIDE[side],
                            className,
                        )}
                    >
                        {bottom ? (
                            <div
                                aria-hidden="true"
                                {...handle}
                                className="flex cursor-grab touch-none justify-center pt-2.5 pb-1 active:cursor-grabbing"
                            >
                                <span className="h-1.5 w-11 rounded-full bg-muted-foreground/30" />
                            </div>
                        ) : null}

                        <header
                            className={cn(
                                "flex items-start gap-3 px-5 pt-4 pb-2",
                                bottom && "touch-none",
                                hideTitle && "justify-end pt-3 pb-0",
                            )}
                            // ลากจากหัวของ Bottom Sheet ได้ด้วย
                            {...(bottom ? handle : {})}
                        >
                            <div className={cn("min-w-0 flex-1", hideTitle && "sr-only")}>
                                <Dialog.Title className="font-display text-lg font-medium">{title}</Dialog.Title>
                                {description ? (
                                    <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                                        {description}
                                    </Dialog.Description>
                                ) : null}
                            </div>
                            <CloseButton className="-mt-1 -mr-2" />
                        </header>

                        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-2">{children}</div>
                        {footer ? <footer className={cn("border-t px-5 pt-4", bottom ? "pb-4" : "pb-[max(1rem,env(safe-area-inset-bottom))]")}>{footer}</footer> : null}
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

/** ปุ่ม/ลิงก์ที่กดแล้วปิด Sheet/Modal ด้วย (เช่น ลิงก์ในเมนูมือถือ) */
export const SheetClose = Dialog.Close;
