"use client";

import { usePathname, useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { confirm, toast } from "@/components/ui/overlay";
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
    const target = actionDestination(usePathname(), !optimistic ? onLabel : offLabel);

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
            // แบบกะทัดรัด: สวิตช์เล็ก + คำสั้นๆ ไม่มีกรอบ/ไอคอน · สี success ของธีม (เปลี่ยนตามธีมที่แอดมินตั้ง)
            className={cn(
                "inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-colors disabled:opacity-70",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                size === "sm" ? "text-[11px]" : "text-xs",
                optimistic ? "text-success" : "text-muted-foreground",
            )}
        >
            {/* ราง + ปุ่มกลม (sm เล็กกว่า md) */}
            <span
                className={cn(
                    "relative inline-flex shrink-0 items-center rounded-full transition-colors",
                    size === "sm" ? "h-4 w-7" : "h-5 w-9",
                    optimistic ? "bg-success" : "bg-muted-foreground/35",
                )}
            >
                <span
                    className={cn(
                        "absolute grid place-items-center rounded-full bg-white shadow-sm transition-transform",
                        size === "sm" ? "size-3" : "size-4",
                        optimistic ? (size === "sm" ? "translate-x-3.5" : "translate-x-4.5") : "translate-x-0.5",
                    )}
                >
                    {pending && (
                        <span className="size-1.5 animate-ping rounded-full bg-muted-foreground/60" aria-hidden="true" />
                    )}
                </span>
            </span>
            {optimistic ? onLabel : offLabel}
        </button>
    );
}
