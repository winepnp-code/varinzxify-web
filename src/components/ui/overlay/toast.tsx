"use client";

import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type CSSProperties, type ReactNode, useSyncExternalStore } from "react";

import { Loader } from "@/components/ui/loaders/loader";
import { useUi } from "@/components/ui/ui-provider";
import { cn } from "@/lib/utils";

import { toast, type ToastItem, type ToastKind, toasterPreview, toastStore } from "./toast-store";

export { toast } from "./toast-store";

/** สีและไอคอนแต่ละประเภท: ใช้ token ของธีม (success/warning/destructive/primary) */
const KIND: Record<ToastKind, { icon: ReactNode; tone: string }> = {
    success: { icon: <CircleCheck aria-hidden="true" />, tone: "var(--success)" },
    error: { icon: <CircleAlert aria-hidden="true" />, tone: "var(--destructive)" },
    warning: { icon: <TriangleAlert aria-hidden="true" />, tone: "var(--warning)" },
    info: { icon: <Info aria-hidden="true" />, tone: "var(--primary)" },
    loading: { icon: null, tone: "var(--primary)" },
};

/** ตำแหน่งบนจอ (ค่าจากหลังบ้าน /admin/settings/ui) */
const POSITION = {
    top: "top-3 left-1/2 -translate-x-1/2 items-center",
    bottom: "bottom-20 left-1/2 -translate-x-1/2 items-center sm:bottom-6",
    "top-right":
        "top-3 right-3 items-end max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2 max-sm:items-center",
    "bottom-right":
        "bottom-20 right-3 items-end sm:bottom-6 max-sm:left-1/2 max-sm:right-auto max-sm:-translate-x-1/2 max-sm:items-center",
} as const;

/**
 * ที่แสดง Toast ทั้งเว็บ: ติดตั้งครั้งเดียวใน app/providers.tsx
 * รับรายการจาก toast-store.ts (เรียก toast.success(...) จากที่ไหนก็ได้)
 * - ปัดซ้าย/ขวาเพื่อปิด, ชี้เมาส์ค้าง = หยุดนับเวลา
 */
export function Toaster() {
    // ค่าจริงจากหลังบ้าน หรือค่าทดลองระหว่างแอดมินกำลังปรับในหน้าตั้งค่า
    const saved = useUi();
    const draft = useSyncExternalStore(toasterPreview.subscribe, toasterPreview.get, toasterPreview.getServer);
    const ui = draft ?? saved;
    const items = useSyncExternalStore(toastStore.subscribe, toastStore.getSnapshot, toastStore.getServerSnapshot);
    const fromTop = ui.toast_position.startsWith("top");

    return (
        <section
            aria-label="การแจ้งเตือน"
            className={cn(
                "pointer-events-none fixed z-70 flex w-[min(92vw,380px)] flex-col gap-2",
                POSITION[ui.toast_position],
            )}
        >
            <ol className={cn("flex w-full gap-2", fromTop ? "flex-col" : "flex-col-reverse")}>
                <AnimatePresence initial={false}>
                    {items.map((t) => (
                        <ToastCard key={t.id} item={t} fromTop={fromTop} duration={t.duration ?? ui.toast_duration} />
                    ))}
                </AnimatePresence>
            </ol>
        </section>
    );
}

function ToastCard({ item, fromTop, duration }: { item: ToastItem; fromTop: boolean; duration: number }) {
    const kind = KIND[item.kind];
    const timed = Number.isFinite(duration);

    return (
        <motion.li
            layout
            role={item.kind === "error" ? "alert" : "status"}
            initial={{ opacity: 0, y: fromTop ? -24 : 24, scale: 0.92, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.18 } }}
            // ปัดออกด้านข้างเพื่อปิด
            drag="x"
            dragSnapToOrigin
            dragElastic={0.6}
            onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 600) toast.dismiss(item.id);
            }}
            className="vz-toast vz-glass vz-glow-edge pointer-events-auto relative flex w-full touch-pan-y items-start gap-3 overflow-hidden rounded-xl py-3 pr-2 pl-3"
            style={{ "--vz-tone": kind.tone } as CSSProperties}
        >
            {/* ไอคอนในหยดสีจาง ตามประเภท */}
            <span
                className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full [&_svg]:size-4.5"
                style={{
                    background: "color-mix(in oklab, var(--vz-tone) 15%, transparent)",
                    color: "var(--vz-tone)",
                }}
            >
                {item.kind === "loading" ? <Loader size="sm" inline label={item.title} /> : kind.icon}
            </span>

            <div className="min-w-0 flex-1 pt-1">
                <p className="text-sm leading-snug font-medium">{item.title}</p>
                {item.description ? (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                ) : null}
                {item.action ? (
                    <button
                        type="button"
                        onClick={() => {
                            item.action?.onClick();
                            toast.dismiss(item.id);
                        }}
                        className="mt-2 rounded-full px-3 py-1 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        style={{
                            background: "color-mix(in oklab, var(--vz-tone) 14%, transparent)",
                            color: "var(--vz-tone)",
                        }}
                    >
                        {item.action.label}
                    </button>
                ) : null}
            </div>

            <button
                type="button"
                aria-label="ปิดการแจ้งเตือน"
                onClick={() => toast.dismiss(item.id)}
                className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-4"
            >
                <X aria-hidden="true" />
            </button>

            {/* แถบนับถอยหลัง: แอนิเมชันจบ = ปิด toast (หยุดเมื่อชี้เมาส์ ดู overlay.css) */}
            {timed ? (
                <span
                    key={`${item.kind}-${item.title}`}
                    aria-hidden="true"
                    className="vz-toast-timer absolute inset-x-0 bottom-0 h-0.5"
                    style={{ background: "var(--vz-tone)", "--vz-duration": `${duration}ms` } as CSSProperties}
                    onAnimationEnd={() => toast.dismiss(item.id)}
                />
            ) : null}
        </motion.li>
    );
}
