"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { cn } from "@/lib/utils";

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
    const [error, setError] = useState<string | null>(null);

    return (
        <span className="inline-flex flex-col gap-1">
            <button
                type="button"
                role="switch"
                aria-checked={optimistic}
                disabled={pending}
                onClick={() =>
                    start(async () => {
                        setError(null);
                        setOptimistic(!optimistic);
                        const r = await onToggle(!optimistic);
                        if (!r.ok) setError(r.message);
                        router.refresh();
                    })
                }
                className={cn(
                    "group inline-flex items-center gap-2 rounded-full border px-1 py-1 pe-3 text-xs font-medium transition-colors disabled:opacity-70",
                    optimistic
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700"
                        : "border-border bg-muted text-muted-foreground",
                    size === "sm" && "py-0.5",
                )}
            >
                <span
                    className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors",
                        optimistic ? "bg-emerald-500" : "bg-muted-foreground/40",
                    )}
                >
                    <span
                        className={cn(
                            "absolute grid size-4 place-items-center rounded-full bg-white shadow transition-transform",
                            optimistic ? "translate-x-[18px]" : "translate-x-0.5",
                        )}
                    >
                        {pending && (
                            <Loader2 className="size-3 animate-spin text-muted-foreground" aria-hidden="true" />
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
            {error && (
                <span role="alert" className="text-xs text-destructive">
                    {error}
                </span>
            )}
        </span>
    );
}
