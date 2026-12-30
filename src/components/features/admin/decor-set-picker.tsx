"use client";

import { Check } from "lucide-react";

import { DECOR_SETS, type DecorSet } from "@/components/effects/decor-sets";
import { effectOutlines } from "@/components/effects/line-art";
import { cn } from "@/lib/utils";

/** การ์ดชุดตกแต่งสำเร็จรูป 8 ชุด ← effects-editor.tsx · กดแล้วยังไม่บันทึก ดูตัวอย่างก่อนได้ */
export default function DecorSetPicker({
    current,
    onPick,
}: {
    current: string | null;
    onPick: (set: DecorSet) => void;
}) {
    return (
        <section className="grid gap-3" aria-labelledby="decor-sets-title">
            <div>
                <h2 id="decor-sets-title" className="text-lg font-semibold">
                    ชุดตกแต่งสำเร็จรูป
                </h2>
                <p className="text-sm text-muted-foreground">
                    กดครั้งเดียวได้ทั้งลายลอย พื้นหลัง คลิก และการฉลอง ดูตัวอย่างก่อน แล้วค่อยกดบันทึก
                </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {DECOR_SETS.map((set) => {
                    const active = set.key === current;
                    const { palette, color } = set.look.style;
                    return (
                        <button
                            key={set.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onPick(set)}
                            className={cn(
                                "relative grid content-start justify-items-center gap-1 rounded-2xl border border-border bg-card p-3 text-center transition hover:border-primary/50 hover:bg-muted/50",
                                active && "border-primary bg-primary/10 ring-1 ring-primary",
                            )}
                        >
                            {active && (
                                <Check aria-hidden="true" className="absolute right-2 top-2 size-4 text-primary" />
                            )}
                            <span
                                aria-hidden="true"
                                className="flex h-10 items-center gap-2 text-primary"
                                style={palette === "custom" ? { color } : undefined}
                            >
                                {set.icons.map((icon) => (
                                    <svg
                                        key={icon}
                                        viewBox="0 0 24 24"
                                        className="size-7"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.5"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d={effectOutlines(icon)[0]} />
                                    </svg>
                                ))}
                            </span>
                            <span className="text-sm font-medium">{set.name}</span>
                            <span className="text-xs text-muted-foreground">{set.hint}</span>
                        </button>
                    );
                })}
            </div>
        </section>
    );
}
