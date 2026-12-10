"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * ชิ้นส่วนหน้าตาของหน้าตั้งค่าเพลง (/admin/settings/music) ใช้ร่วมกันระหว่าง
 * music-editor.tsx (ตัวหลัก) และ music-youtube-fields.tsx (ส่วนของแหล่ง YouTube)
 * สีใช้ token ธีมเท่านั้น
 */

/** กล่องหัวข้อแบบมินิมอล: หัวข้อ + คำอธิบายสั้น + เนื้อหา */
export function Section({
    title,
    hint,
    action,
    children,
    className,
}: {
    title: string;
    hint?: ReactNode;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={cn("space-y-4 rounded-2xl border border-border bg-card p-5", className)}>
            <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
                    {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
                </div>
                {action}
            </header>
            {children}
        </section>
    );
}

/** สวิตช์เปิด/ปิด (แบบเดียวกับ channels-editor.tsx) */
export function Switch({
    label,
    hint,
    checked,
    onChange,
    className,
}: {
    label: string;
    hint?: string;
    checked: boolean;
    onChange: (v: boolean) => void;
    className?: string;
}) {
    return (
        <label className={cn("flex cursor-pointer items-start gap-3", className)}>
            <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{label}</span>
                {hint && <span className="block text-xs text-muted-foreground">{hint}</span>}
            </span>
            <input
                type="checkbox"
                role="switch"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="peer sr-only"
            />
            <span
                aria-hidden="true"
                className={cn(
                    "relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition peer-focus-visible:ring-[3px] peer-focus-visible:ring-ring/50",
                    checked ? "bg-primary" : "bg-muted-foreground/30",
                )}
            >
                <span
                    className={cn(
                        "absolute top-0.5 size-5 rounded-full bg-white shadow transition-all",
                        checked ? "left-[1.375rem]" : "left-0.5",
                    )}
                />
            </span>
        </label>
    );
}

/** ปุ่มเลือก 1 ค่าแบบแถบ (segmented control) · role=radiogroup ให้โปรแกรมอ่านหน้าจอ */
export function Segmented<T extends string>({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: T;
    options: readonly { value: T; label: string; hint?: string }[];
    onChange: (v: T) => void;
}) {
    return (
        <div className="space-y-2">
            <p className="text-sm font-medium">{label}</p>
            <div
                role="radiogroup"
                aria-label={label}
                className="grid gap-1 rounded-xl bg-muted p-1"
                style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
            >
                {options.map((o) => {
                    const on = o.value === value;
                    return (
                        <button
                            key={o.value}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            onClick={() => onChange(o.value)}
                            className={cn(
                                "rounded-lg px-3 py-2 text-center text-sm transition",
                                on
                                    ? "bg-card font-medium text-foreground shadow-sm"
                                    : "text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {o.label}
                            {o.hint && (
                                <span className="block text-[11px] font-normal text-muted-foreground">{o.hint}</span>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

/** เลือกสี: ตัวเลือกสำเร็จรูป (ตามธีม/ดำ) หรือเลือกสีเอง (#RRGGBB) */
export function ColorChoice({
    label,
    value,
    options,
    onChange,
}: {
    label: string;
    value: string;
    options: [string, string][];
    onChange: (v: string) => void;
}) {
    const custom = value.startsWith("#");
    const chip = (on: boolean) =>
        cn(
            "h-9 rounded-full border px-4 text-sm transition",
            on ? "border-primary bg-primary/10 font-medium text-primary" : "border-border hover:border-primary/40",
        );
    return (
        <fieldset className="space-y-2">
            <legend className="mb-2 text-sm font-medium">{label}</legend>
            <div className="flex flex-wrap items-center gap-2">
                {options.map(([key, text]) => (
                    <button key={key} type="button" className={chip(value === key)} onClick={() => onChange(key)}>
                        {text}
                    </button>
                ))}
                <label className={cn(chip(custom), "flex cursor-pointer items-center gap-2 pl-1.5")}>
                    <input
                        type="color"
                        value={custom ? value : "#e0679a"}
                        onChange={(e) => onChange(e.target.value)}
                        className="size-6 cursor-pointer rounded-full border-0 bg-transparent p-0"
                        aria-label={`${label} เลือกเอง`}
                    />
                    เลือกเอง
                </label>
            </div>
        </fieldset>
    );
}
