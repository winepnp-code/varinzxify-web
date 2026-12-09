"use client";

import { Eye, EyeOff } from "lucide-react";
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
            className={cn(
                "group inline-flex items-center gap-2 rounded-full border px-1 py-1 pe-3 text-xs font-medium transition-colors disabled:opacity-70",
                // ใช้สี success ของธีม (เปลี่ยนตามธีมที่แอดมินตั้ง)
                optimistic
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-muted text-muted-foreground",
                size === "sm" && "py-0.5",
            )}
        >
            <span
                className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                    optimistic ? "bg-success" : "bg-muted-foreground/40",
                )}
            >
                <span
                    className={cn(
                        "absolute grid size-4 place-items-center rounded-full bg-white shadow transition-transform",
                        optimistic ? "translate-x-4.5" : "translate-x-0.5",
                    )}
                >
                    {pending && (
                        <span className="size-2 animate-ping rounded-full bg-muted-foreground/60" aria-hidden="true" />
                    )}
                </span>
            </span>
            {optimistic ? (
                <Eye className="size-3.5" aria-hidden="true" />
            ) : (
                <EyeOff className="size-3.5" aria-hidden="true" />
            )}
            {optimistic ? onLabel : offLabel}
        </button>
    );
}
