"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { AppIcon } from "@/components/ui/app-icon";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { FEATURES, type FeatureKey, isOn } from "@/lib/features";
import { cn } from "@/lib/utils";
import { AdminPreview } from "./admin-preview";

/** ศูนย์รวมสวิตช์ เปิด/ปิด ทุกระบบหน้าเว็บ — ปิดแล้วเมนู หน้า Section และ API ของระบบนั้นถูกปิดทั้งหมด */
export default function FeaturesEditor({ value }: { value: Partial<Record<FeatureKey, boolean>> }) {
    const router = useRouter();
    const [state, setState] = useState(
        () => Object.fromEntries(FEATURES.map((f) => [f.key, isOn(value, f.key)])) as Record<FeatureKey, boolean>,
    );
    const [pending, start] = useTransition();
    const dirty = FEATURES.some((f) => state[f.key] !== isOn(value, f.key));

    return (
        <div className="flex flex-col gap-5">
            <ul className="grid gap-3 sm:grid-cols-2">
                {FEATURES.map((f) => {
                    const on = state[f.key];
                    return (
                        <li key={f.key}>
                            <label
                                className={cn(
                                    "flex h-full cursor-pointer items-start gap-3 rounded-xl border bg-card p-4 transition",
                                    on ? "border-primary/40" : "border-border opacity-75",
                                )}
                            >
                                <span
                                    className={cn(
                                        "grid size-10 shrink-0 place-items-center rounded-full",
                                        on ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground",
                                    )}
                                >
                                    <AppIcon name={f.icon} className="size-5" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block font-medium">{f.label}</span>
                                    <span className="block text-xs text-muted-foreground">{f.hint}</span>
                                    <span
                                        className={cn(
                                            "mt-1 block text-xs font-medium",
                                            on ? "text-success" : "text-muted-foreground",
                                        )}
                                    >
                                        {on ? "แสดงหน้าเว็บ" : "ซ่อนอยู่"}
                                    </span>
                                </span>
                                <input
                                    type="checkbox"
                                    role="switch"
                                    checked={on}
                                    onChange={(e) => setState((s) => ({ ...s, [f.key]: e.target.checked }))}
                                    className="peer sr-only"
                                />
                                <span
                                    aria-hidden="true"
                                    className={cn(
                                        "relative mt-1 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                                        on ? "bg-primary" : "bg-muted-foreground/30",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                                            on ? "left-[1.375rem]" : "left-0.5",
                                        )}
                                    />
                                </span>
                            </label>
                        </li>
                    );
                })}
            </ul>
            <AdminPreview title="พรีวิวเมนูและฟีเจอร์ของลูกค้า" caption="ป้ายด้านล่างแสดงระบบที่จะเปิดใช้งานหลังกดบันทึก">
                <ul className="flex flex-wrap gap-2">
                    {FEATURES.filter((feature) => state[feature.key]).map((feature) => (
                        <li
                            key={feature.key}
                            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs"
                        >
                            <AppIcon name={feature.icon} className="size-3.5 text-primary" />
                            {feature.label}
                        </li>
                    ))}
                </ul>
                {!FEATURES.some((feature) => state[feature.key]) && (
                    <p className="text-sm text-muted-foreground">ฟีเจอร์ในรายการนี้จะถูกปิดทั้งหมด</p>
                )}
            </AdminPreview>

            <div className="sticky bottom-4 flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card/95 p-4 shadow-md backdrop-blur">
                <Button
                    type="button"
                    loading={pending}
                    disabled={!dirty}
                    onClick={() =>
                        start(async () => {
                            const r = await saveSetting("features", { ...value, ...state });
                            toast.result(r, "บันทึกแล้ว — หน้าเว็บเปลี่ยนทันที");
                            if (r.ok) router.refresh();
                        })
                    }
                >
                    บันทึก
                </Button>
                <span className="ms-auto flex flex-wrap gap-3 text-sm">
                    <Link href="/admin/sections" className="text-primary hover:underline">
                        เปิด/ปิด Section หน้าแรก →
                    </Link>
                    <Link href="/admin/settings/maintenance" className="text-primary hover:underline">
                        ปิดปรับปรุงร้าน →
                    </Link>
                </span>
            </div>
        </div>
    );
}
