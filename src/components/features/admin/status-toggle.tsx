"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { confirm, toast } from "@/components/ui/overlay";
import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";
import { actionDestination } from "./preview-destinations";

/**
 * สวิตช์ เปิดขาย / ซ่อน — กดแล้วเปลี่ยนทันที (optimistic) ถ้าบันทึกไม่สำเร็จจะเด้งกลับและแจ้งข้อผิดพลาด
 */
export function StatusToggle({
    checked,
    onToggle,
    onLabel = "เปิดขาย",
    offLabel = "ซ่อนอยู่",
    size = "md",
}: {
    checked: boolean;
    onToggle: (next: boolean) => Promise<ActionResult<unknown>>;
    onLabel?: string;
    offLabel?: string;
    size?: "sm" | "md";
}) {
    const router = useRouter();
    const [pending, start] = useTransition();
    const [optimistic, setOptimistic] = useOptimistic(checked);
    const target = actionDestination(useSitePath(), !optimistic ? onLabel : offLabel);

    return (
        <button
            type="button"
            role="switch"
            aria-checked={optimistic}
            aria-busy={pending || undefined}
            disabled={pending}
            onClick={async () => {
                const next = !optimistic;
                if (
                    !(await confirm({
                        title: `เปลี่ยนเป็น “${next ? onLabel : offLabel}”`,
                        description: `${target.title} · ${target.text}`,
                    }))
                )
                    return;
                start(async () => {
                    setOptimistic(next);
                    const r = await onToggle(next);
                    // สำเร็จ = แจ้งสั้นๆ, ไม่สำเร็จ = สวิตช์เด้งกลับ (refresh) + แจ้งเหตุผล
                    toast.result(r, !optimistic ? `${onLabel}แล้ว` : `เปลี่ยนเป็น "${offLabel}" แล้ว`);
                    router.refresh();
                });
            }}
            className={toggleClass(optimistic, size)}
        >
            <SwitchTrack on={optimistic} size={size} pending={pending} />
            {optimistic ? onLabel : offLabel}
        </button>
    );
}

/**
 * แบบเดียวกันแต่ไม่บันทึกทันที — ใช้กับของที่ยังไม่ได้บันทึก (เช่น ตัวเลือกสินค้าใหม่ใน product-editor.tsx)
 * กดแล้วแค่เปลี่ยนค่าในฟอร์ม ไม่ถามยืนยัน ไม่เรียก API
 */
export function LocalStatusToggle({
    checked,
    onChange,
    onLabel = "เปิดขาย",
    offLabel = "ซ่อนอยู่",
    size = "md",
    disabled,
}: {
    checked: boolean;
    onChange: (next: boolean) => void;
    onLabel?: string;
    offLabel?: string;
    size?: "sm" | "md";
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={toggleClass(checked, size)}
        >
            <SwitchTrack on={checked} size={size} />
            {checked ? onLabel : offLabel}
        </button>
    );
}

// หน้าตาที่ใช้ร่วมกัน: สวิตช์ + คำสั้นๆ ไม่มีกรอบ/ไอคอน · สี success ของธีม (เปลี่ยนตามธีมที่แอดมินตั้ง)
function toggleClass(on: boolean, size: "sm" | "md") {
    return cn(
        "inline-flex items-center rounded-full font-medium whitespace-nowrap transition-colors disabled:opacity-70",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        // before = ขยายพื้นที่กดให้พอดีนิ้ว หน้าตาเท่าเดิม
        "relative before:absolute before:-inset-x-2 before:-inset-y-3",
        size === "sm" ? "gap-2 text-xs" : "gap-2.5 text-sm",
        on ? "text-success" : "text-muted-foreground",
    );
}

// ราง + ปุ่มกลม · md = 44×24px, sm = 36×20px (ปุ่มกลมห่างขอบ 2px ทั้งสองฝั่ง)
function SwitchTrack({ on, size, pending }: { on: boolean; size: "sm" | "md"; pending?: boolean }) {
    return (
        <span
            className={cn(
                "relative inline-flex shrink-0 items-center rounded-full transition-colors",
                size === "sm" ? "h-5 w-9" : "h-6 w-11",
                on ? "bg-success" : "bg-muted-foreground/35",
            )}
        >
            <span
                className={cn(
                    "absolute grid place-items-center rounded-full bg-white shadow-sm transition-transform",
                    size === "sm" ? "size-4" : "size-5",
                    on ? (size === "sm" ? "translate-x-4.5" : "translate-x-5.5") : "translate-x-0.5",
                )}
            >
                {pending && <span className="size-2 animate-ping rounded-full bg-muted-foreground/60" aria-hidden="true" />}
            </span>
        </span>
    );
}
