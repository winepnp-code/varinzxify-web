"use client";

import { useOptimistic, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";
import { confirm, toast } from "@/components/ui/overlay";

export default function PermissionToggle({
    label,
    checked,
    grant,
    revoke,
}: {
    label: string;
    checked: boolean;
    grant: () => Promise<ActionResult<unknown>>;
    revoke: () => Promise<ActionResult<unknown>>;
}) {
    const [value, setValue] = useOptimistic(checked);
    const [pending, start] = useTransition();
    return (
        <input
            type="checkbox"
            aria-label={label}
            checked={value}
            disabled={pending}
            className="size-5 accent-[var(--primary)]"
            onChange={async (e) => {
                const next = e.target.checked;
                if (
                    !(await confirm({
                        title: next ? "พรีวิวการให้สิทธิ์" : "พรีวิวการถอนสิทธิ์",
                        description: `${label} · มีผลกับบัญชีที่อยู่ในบทบาทนี้เมื่อระบบตรวจสิทธิ์ครั้งถัดไป`,
                        confirmText: next ? "ให้สิทธิ์" : "ถอนสิทธิ์",
                    }))
                )
                    return;
                start(async () => {
                    setValue(next);
                    const r = await (next ? grant() : revoke());
                    // ไม่สำเร็จ → ช่องติ๊กเด้งกลับเอง (optimistic) + แจ้งเหตุผล
                    toast.result(r, next ? `ให้สิทธิ์ "${label}" แล้ว` : `ถอนสิทธิ์ "${label}" แล้ว`);
                });
            }}
        />
    );
}
