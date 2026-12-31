"use client";

import { TriangleAlert, X } from "lucide-react";
import { Dialog } from "radix-ui";
import { type ReactNode, useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Modal: กล่องกลางจอ (ใช้ Radix Dialog → ล็อกโฟกัส, กด Esc ปิด, คลิกฉากหลังปิด ครบ)
 * หน้าตาอยู่ใน overlay.css (.vz-glass .vz-modal .vz-backdrop)
 *
 * ใช้แบบควบคุมเอง:
 *   <Modal open={open} onOpenChange={setOpen} title="หัวข้อ" footer={<Button>ตกลง</Button>}>เนื้อหา</Modal>
 * หรือมีปุ่มเปิดในตัว:
 *   <Modal trigger={<Button>เปิด</Button>} title="...">...</Modal>
 */
export interface ModalProps {
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    /** ปุ่ม/องค์ประกอบที่กดแล้วเปิด Modal */
    trigger?: ReactNode;
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** ส่วนปุ่มด้านล่าง */
    footer?: ReactNode;
    size?: "sm" | "md" | "lg";
    /** รูปเต็มขอบด้านบนแทนแถบหัวข้อ (หัวข้อยังอ่านได้ด้วยโปรแกรมอ่านหน้าจอ) เช่น ป๊อปอัปประกาศแบบรูป */
    media?: ReactNode;
    /** ความกว้างสูงสุดเอง (ค่า CSS) แทน size */
    width?: string;
    /** ซ่อนปุ่มกากบาทมุมขวา */
    hideClose?: boolean;
    className?: string;
}

const WIDTH = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl" } as const;

export function Modal({
    open,
    onOpenChange,
    trigger,
    title,
    description,
    children,
    footer,
    size = "md",
    media,
    width,
    hideClose,
    className,
}: ModalProps) {
    return (
        <Dialog.Root open={open} onOpenChange={onOpenChange}>
            {trigger ? <Dialog.Trigger asChild>{trigger}</Dialog.Trigger> : null}
            <Dialog.Portal>
                <Dialog.Overlay className="vz-backdrop" />
                <div className="pointer-events-none fixed inset-0 z-50 grid place-items-center p-4">
                    <Dialog.Content
                        className={cn(
                            "vz-glass vz-glow-edge vz-modal pointer-events-auto flex max-h-[85dvh] w-full flex-col overflow-hidden rounded-xl outline-none",
                            WIDTH[size],
                            className,
                        )}
                        style={width ? { maxWidth: width } : undefined}
                        // ไม่มีคำอธิบาย = บอก Radix ว่าตั้งใจไม่ใส่ (กันคำเตือน)
                        {...(description ? {} : { "aria-describedby": undefined })}
                    >
                        {media ? (
                            <div className="shrink-0">
                                <Dialog.Title className="sr-only">{title}</Dialog.Title>
                                {media}
                                {hideClose ? null : (
                                    <CloseButton className="absolute top-2 right-2 bg-card/85 text-foreground shadow-sm" />
                                )}
                            </div>
                        ) : (
                            <header className="flex items-start gap-3 px-5 pt-5 pb-2">
                                <div className="min-w-0 flex-1">
                                    <Dialog.Title className="font-display text-lg font-medium">{title}</Dialog.Title>
                                    {description ? (
                                        <Dialog.Description className="mt-1 text-sm text-muted-foreground">
                                            {description}
                                        </Dialog.Description>
                                    ) : null}
                                </div>
                                {hideClose ? null : <CloseButton />}
                            </header>
                        )}
                        {children ? <div className="min-h-0 flex-1 overflow-y-auto px-5 py-2">{children}</div> : null}
                        {footer ? (
                            <footer className="flex flex-wrap justify-end gap-2 px-5 pt-3 pb-5">{footer}</footer>
                        ) : (
                            <div className="h-3" />
                        )}
                    </Dialog.Content>
                </div>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

/** ปุ่มกากบาทปิด (ใช้ร่วมกับ Sheet ด้วย) */
export function CloseButton({ className }: { className?: string }) {
    return (
        <Dialog.Close
            aria-label="ปิด"
            className={cn(
                "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4.5",
                className,
            )}
        >
            <X aria-hidden="true" />
        </Dialog.Close>
    );
}

/* ---------------- confirm(): ถามยืนยันแบบรอคำตอบ ---------------- */

export interface ConfirmOptions {
    title: string;
    description?: string;
    body?: ReactNode;
    confirmText?: string;
    cancelText?: string;
    /** การกระทำอันตราย (ลบ/ยกเลิก) → ปุ่มสีแดง + ไอคอนเตือน */
    danger?: boolean;
}

interface Pending extends ConfirmOptions {
    resolve: (ok: boolean) => void;
}

let pending: Pending | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/**
 * ถามยืนยันก่อนทำงาน: คืน true เมื่อกดยืนยัน, false เมื่อยกเลิก/ปิด
 * ตัวอย่าง: if (await confirm({ title: "ลบสินค้านี้?", danger: true })) { ...ลบ... }
 * ต้องมี <ConfirmHost /> ติดตั้งอยู่ (อยู่ใน app/providers.tsx แล้ว)
 */
export function confirm(opts: ConfirmOptions): Promise<boolean> {
    // มีคำถามค้างอยู่ = ถือว่าคำถามเก่าถูกยกเลิก
    pending?.resolve(false);
    return new Promise((resolve) => {
        pending = { ...opts, resolve };
        emit();
    });
}

function answer(ok: boolean) {
    pending?.resolve(ok);
    pending = null;
    emit();
}

/** ตัวแสดงกล่องยืนยัน: ติดตั้งครั้งเดียวใน app/providers.tsx */
export function ConfirmHost() {
    const current = useSyncExternalStore(
        (fn) => {
            listeners.add(fn);
            return () => {
                listeners.delete(fn);
            };
        },
        () => pending,
        () => null,
    );
    // จำข้อความล่าสุดไว้ระหว่างแอนิเมชันปิด (ไม่ให้กล่องว่างตอนกำลังหายไป)
    const [last, setLast] = useState<ConfirmOptions | null>(null);
    if (current && current !== last) setLast(current);
    const shown = current ?? last;

    return (
        <Modal
            open={!!current}
            onOpenChange={(o) => {
                if (!o) answer(false);
            }}
            size="sm"
            hideClose
            title={
                <span className="flex items-center gap-2">
                    {shown?.danger ? (
                        <span className="grid size-8 place-items-center rounded-full bg-destructive/12 text-destructive [&_svg]:size-4.5">
                            <TriangleAlert aria-hidden="true" />
                        </span>
                    ) : null}
                    {shown?.title}
                </span>
            }
            description={shown?.description}
            footer={
                <>
                    <Button variant="ghost" autoFocus={!!shown?.body} onClick={() => answer(false)}>
                        {shown?.cancelText ?? "ยกเลิก"}
                    </Button>
                    <Button
                        autoFocus={!shown?.body}
                        onClick={() => answer(true)}
                        className={shown?.danger ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : undefined}
                    >
                        {shown?.confirmText ?? "ยืนยัน"}
                    </Button>
                </>
            }
        >
            {shown?.body}
        </Modal>
    );
}
