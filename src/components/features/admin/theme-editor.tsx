"use client";

import { Check, Loader2, Moon, RotateCcw, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useMemo, useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { DEFAULT_THEME, normalizeTheme, THEME_PRESETS, type ThemeValue, themeVars } from "@/lib/theme";
import { cn } from "@/lib/utils";

/** เลือกชุดสีสำเร็จรูป หรือปรับสีเอง — เห็นตัวอย่างทันทีก่อนบันทึก */
export default function ThemeEditor({ value }: { value: Partial<ThemeValue> }) {
    const router = useRouter();
    const [theme, setTheme] = useState<ThemeValue>(() => normalizeTheme(value));
    const [pending, start] = useTransition();
    const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
    const preview = useMemo(() => themeVars(theme) as CSSProperties, [theme]);
    const set = (patch: Partial<ThemeValue>) => setTheme((t) => ({ ...t, ...patch, preset: patch.preset ?? "custom" }));

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div className="flex flex-col gap-6 rounded-xl border border-border bg-card p-6">
                <section>
                    <h2 className="mb-3 text-lg">ชุดสีสำเร็จรูป</h2>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {THEME_PRESETS.map((p) => {
                            const active = theme.preset === p.key;
                            return (
                                <button
                                    key={p.key}
                                    type="button"
                                    onClick={() => setTheme({ preset: p.key, ...p.value })}
                                    aria-pressed={active}
                                    className={cn(
                                        "relative flex flex-col items-start gap-2 rounded-xl border-2 p-2 text-left text-xs transition",
                                        active ? "border-primary shadow-md" : "border-border hover:border-primary/50",
                                    )}
                                >
                                    <span
                                        className="flex h-12 w-full overflow-hidden rounded-lg border border-black/5"
                                        style={{ background: p.value.background }}
                                    >
                                        <span className="w-1/2" style={{ background: p.value.primary }} />
                                        <span className="w-1/4" style={{ background: p.value.accent }} />
                                    </span>
                                    <span className="flex items-center gap-1 font-medium">
                                        {p.value.mode === "dark" ? (
                                            <Moon className="size-3" aria-hidden="true" />
                                        ) : (
                                            <Sun className="size-3" aria-hidden="true" />
                                        )}
                                        {p.name}
                                    </span>
                                    {active && (
                                        <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground">
                                            <Check className="size-3" aria-hidden="true" />
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </section>

                <section className="flex flex-col gap-4">
                    <h2 className="text-lg">
                        ปรับสีเอง {theme.preset === "custom" && <span className="text-xs text-primary">(คัสตอม)</span>}
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-3">
                        <ColorField label="สีหลัก" value={theme.primary} onChange={(primary) => set({ primary })} />
                        <ColorField label="สีรอง" value={theme.accent!} onChange={(accent) => set({ accent })} />
                        <ColorField
                            label="สีพื้นหลัง"
                            value={theme.background}
                            onChange={(background) => set({ background })}
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm">โหมด</span>
                        {(["light", "dark"] as const).map((m) => (
                            <button
                                key={m}
                                type="button"
                                aria-pressed={theme.mode === m}
                                onClick={() =>
                                    set({
                                        mode: m,
                                        background:
                                            m === "dark"
                                                ? theme.mode === "dark"
                                                    ? theme.background
                                                    : "#0f0d17"
                                                : theme.mode === "light"
                                                  ? theme.background
                                                  : "#fffbfc",
                                    })
                                }
                                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-sm aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
                            >
                                {m === "dark" ? (
                                    <Moon className="size-4" aria-hidden="true" />
                                ) : (
                                    <Sun className="size-4" aria-hidden="true" />
                                )}
                                {m === "dark" ? "มืด" : "สว่าง"}
                            </button>
                        ))}
                    </div>
                    <label className="flex flex-col gap-1 text-sm">
                        ความโค้งมุม: {theme.radius?.toFixed(2)}rem
                        <input
                            type="range"
                            min={0}
                            max={2}
                            step={0.25}
                            value={theme.radius}
                            onChange={(e) => set({ radius: Number(e.target.value) })}
                            className="accent-[var(--primary)]"
                        />
                    </label>
                </section>

                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                    <Button
                        type="button"
                        disabled={pending}
                        onClick={() =>
                            start(async () => {
                                const r = await saveSetting("theme", theme);
                                setMsg(
                                    r.ok
                                        ? { ok: true, text: "บันทึกแล้ว — ทั้งเว็บเปลี่ยนสีทันที" }
                                        : { ok: false, text: r.message },
                                );
                                if (r.ok) router.refresh();
                            })
                        }
                    >
                        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}บันทึกธีม
                    </Button>
                    <Button type="button" variant="ghost" onClick={() => setTheme(DEFAULT_THEME)}>
                        <RotateCcw aria-hidden="true" />
                        ค่าเริ่มต้น
                    </Button>
                    {msg && (
                        <span role="status" className={msg.ok ? "text-sm text-success" : "text-sm text-destructive"}>
                            {msg.text}
                        </span>
                    )}
                </div>
            </div>

            {/* ตัวอย่างสด: ใช้ตัวแปร CSS ชุดใหม่เฉพาะกล่องนี้ */}
            <div
                style={preview}
                className={cn(
                    "sticky top-6 flex h-fit flex-col gap-4 overflow-hidden rounded-[var(--radius)] border border-border bg-background p-5 text-foreground shadow-sm",
                    theme.mode === "dark" && "dark",
                )}
            >
                <p className="text-xs text-muted-foreground">ตัวอย่างหน้าร้าน</p>
                <div className="flex items-center justify-between rounded-[calc(var(--radius)-4px)] border border-border bg-card px-4 py-3">
                    <span className="font-display text-lg font-semibold text-primary">✦ ร้านของคุณ</span>
                    <span className="rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
                        ฿1,250.00
                    </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    {["Netflix", "YouTube"].map((n) => (
                        <div
                            key={n}
                            className="flex flex-col gap-2 rounded-[var(--radius)] border border-border bg-card p-3"
                        >
                            <span className="aspect-video rounded-[calc(var(--radius)-6px)] bg-pastel-lavender" />
                            <span className="font-medium">{n} Premium</span>
                            <span className="text-sm text-muted-foreground">1 เดือน</span>
                            <span className="font-semibold text-primary">฿99</span>
                        </div>
                    ))}
                </div>
                <div className="flex flex-wrap gap-2">
                    <span className="rounded-full bg-primary px-4 py-2 text-sm text-primary-foreground">สั่งซื้อเลย</span>
                    <span className="rounded-full bg-accent px-4 py-2 text-sm text-accent-foreground">ดูโปรโมชั่น</span>
                    <span className="rounded-full border border-input px-4 py-2 text-sm">ย้อนกลับ</span>
                </div>
            </div>
        </div>
    );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
    // ข้อความที่กำลังพิมพ์ (ยังไม่ครบ #RRGGBB) — ครบแล้วส่งค่าออกไปและกลับไปแสดงค่าจริง
    const [draft, setDraft] = useState<string | null>(null);
    return (
        <label className="flex flex-col gap-1.5 text-sm">
            {label}
            <span className="flex items-center gap-2 rounded-md border border-input bg-card p-1.5">
                <input
                    type="color"
                    value={value}
                    onChange={(e) => {
                        setDraft(null);
                        onChange(e.target.value);
                    }}
                    className="size-8 cursor-pointer rounded border-0 bg-transparent p-0"
                    aria-label={`${label} (ตัวเลือกสี)`}
                />
                <input
                    value={draft ?? value}
                    onChange={(e) => {
                        const v = e.target.value;
                        if (/^#[0-9a-f]{6}$/i.test(v)) {
                            setDraft(null);
                            onChange(v.toLowerCase());
                        } else setDraft(v);
                    }}
                    onBlur={() => setDraft(null)}
                    className="w-full bg-transparent font-mono text-xs uppercase outline-none"
                    maxLength={7}
                    aria-label={`${label} (รหัสสี)`}
                />
            </span>
        </label>
    );
}
