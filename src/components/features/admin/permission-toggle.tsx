"use client";

import { useOptimistic, useState, useTransition } from "react";

import type { ActionResult } from "@/app/actions/result";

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
    const [error, setError] = useState<string | null>(null);
    return (
        <span className="inline-flex flex-col items-center">
            <input
                type="checkbox"
                aria-label={label}
                checked={value}
                disabled={pending}
                className="size-5 accent-[var(--primary)]"
                onChange={(e) => {
                    const next = e.target.checked;
                    start(async () => {
                        setValue(next);
                        const r = await (next ? grant() : revoke());
                        setError(r.ok ? null : r.message);
                    });
                }}
            />
            {error && (
                <span role="alert" className="text-[10px] text-destructive">
                    {error}
                </span>
            )}
        </span>
    );
}
