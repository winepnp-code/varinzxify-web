"use client";

import { Check, Moon, Play, RotateCcw, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { type CSSProperties, useMemo, useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { LogoAnimFields } from "@/components/features/admin/logo-anim-fields";
import { AnimatedLogo } from "@/components/ui/animated-logo";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { DEFAULT_THEME, GLASS_CUSTOM, isGlassTheme, type LogoAnimSettings, normalizeTheme, surfaceTheme, THEME_FONT_OPTIONS, THEME_PRESETS, type ThemeValue, themeVars } from "@/lib/theme";
import { cn } from "@/lib/utils";
import { DEFAULT_BODY_FONT, DEFAULT_HEADING_FONT, THEME_FONTS, type ThemeFont } from "@/lib/validators/theme-fonts";

const THEME_FILTERS = [
    ["all", "ทั้งหมด"],
    ["pastel", "พาสเทล"],
    ["trend-2027", "เทรนด์ 2027"],
    ["light", "สว่าง"],
    ["dark", "มืด"],
] as const;

/** เลือกชุดสีสำเร็จรูป หรือปรับสีเอง + แอนิเมชันโลโก้ — เห็นตัวอย่างทันทีก่อนบันทึก
 * store: ชื่อร้าน + รูปโลโก้จริง (app/admin/settings/[key]/page.tsx) ใช้ในตัวอย่างหัวเว็บ */
export default function ThemeEditor({
    value,
    store,
}: {
    value: Partial<ThemeValue>;
    store?: { name: string; logo: string | null };
}) {
    const router = useRouter();
    const [filter, setFilter] = useState<(typeof THEME_FILTERS)[number][0]>("all");
    const [theme, setTheme] = useState(() => normalizeTheme(value));
    const [pending, start] = useTransition();
    // กด "เล่นอีกครั้ง" ในตัวอย่าง → เพิ่มเลขนี้ → AnimatedLogo เล่นใหม่
    const [replay, setReplay] = useState(0);
    // ตัวอย่างหน้าร้าน: รวมค่าพื้นหลังขาวของหน้าร้านแล้ว
    const storeLook = useMemo(() => surfaceTheme(theme, "store"), [theme]);
    const preview = useMemo(() => themeVars(storeLook) as CSSProperties, [storeLook]);
    // ปรับสีจากธีมกลาส → ยังเป็นกระจกใสอยู่ (GLASS_CUSTOM)
    const set = (patch: Partial<ThemeValue>) =>
        setTheme((t) => ({ ...t, ...patch, preset: patch.preset ?? (isGlassTheme(t) ? GLASS_CUSTOM : "custom") }));
    // ค่าแอนิเมชันโลโก้ไม่เกี่ยวกับชุดสี → ไม่เปลี่ยน preset เป็น custom
    const setAnim = (patch: Partial<LogoAnimSettings>) =>
        setTheme((t) => ({ ...t, logo_anim: { ...t.logo_anim, ...patch } }));
    const presets = THEME_PRESETS.filter(
        (preset) => filter === "all" || preset.value.mode === filter || preset.collection === filter,
    );

    return (
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
            <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card shadow-sm p-6">
                <section className="space-y-3">
                    <h2 className="text-lg">ฟอนต์หน้าร้าน</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <FontField
                            label="ฟอนต์หัวข้อ"
                            value={theme.heading_font ?? DEFAULT_HEADING_FONT}
                            onChange={(heading_font) => setTheme((current) => ({ ...current, heading_font }))}
                        />
                        <FontField
                            label="ฟอนต์ข้อความ"
                            value={theme.body_font ?? DEFAULT_BODY_FONT}
                            onChange={(body_font) => setTheme((current) => ({ ...current, body_font }))}
                        />
                    </div>
                    <div style={preview} className="space-y-1 rounded-xl border border-border bg-background p-3 font-sans text-foreground lg:hidden">
                        <p className="font-display text-xl font-medium">ร้านของคุณ</p>
                        <p className="text-sm">ค้นหาสินค้าและโปรโมชันที่คุณชอบ</p>
                    </div>
                </section>
                {/* พื้นหลังขาวล้วน แยกหน้าร้าน/หลังบ้าน (theme.white_store / white_admin → lib/theme.ts surfaceTheme) · ไม่เปลี่ยนชุดสี */}
                <section className="flex flex-col gap-3">
                    <h2 className="text-lg">พื้นหลังเว็บ</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <BackgroundField
                            label="หน้าร้าน"
                            white={theme.white_store}
                            themeColor={theme.background}
                            onChange={(white_store) => setTheme((t) => ({ ...t, white_store }))}
                        />
                        <BackgroundField
                            label="หลังบ้าน"
                            white={theme.white_admin}
                            themeColor={theme.background}
                            onChange={(white_admin) => setTheme((t) => ({ ...t, white_admin }))}
                        />
                    </div>
                    {theme.mode === "dark" && (theme.white_store || theme.white_admin) && (
                        <p className="text-sm text-muted-foreground">
                            ชุดสีนี้เป็นโหมดมืด ฝั่งที่เลือกพื้นขาวจะเปลี่ยนเป็นตัวอักษรเข้มให้อ่านออก
                        </p>
                    )}
                </section>
                <section>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg">ชุดสีสำเร็จรูป</h2>
                        <a
                            href="#theme-preview"
                            className="text-sm text-primary underline-offset-4 hover:underline lg:hidden"
                        >
                            ดูตัวอย่าง
                        </a>
                    </div>
                    <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="กรองชุดสี">
                        {THEME_FILTERS.map(([key, label]) => (
                            <Button
                                key={key}
                                type="button"
                                size="sm"
                                variant={filter === key ? "soft" : "ghost"}
                                aria-pressed={filter === key}
                                onClick={() => setFilter(key)}
                            >
                                {label}
                            </Button>
                        ))}
                    </div>
                    <div
                        className="grid max-h-[26rem] grid-cols-2 gap-3 overflow-y-auto p-0.5 sm:grid-cols-4 lg:max-h-none"
                        role="group"
                        aria-label="ชุดสีให้เลือก"
                    >
                        {presets.map((p) => {
                            const active = theme.preset === p.key;
                            return (
                                <button
                                    key={p.key}
                                    type="button"
                                    onClick={() => setTheme((current) => ({ ...current, preset: p.key, ...p.value }))}
                                    aria-label={p.name}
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
                                    {p.collection === "trend-2027" && (
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium text-primary">
                                            เทรนด์ 2027
                                        </span>
                                    )}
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
                        ปรับสีเอง {(theme.preset === "custom" || theme.preset === GLASS_CUSTOM) && <span className="text-xs text-primary">(คัสตอม)</span>}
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

                {/* แอนิเมชันโลโก้หัวเว็บ (theme.logo_anim) → logo-anim-fields.tsx */}
                <LogoAnimFields value={theme.logo_anim} onChange={setAnim} />

                <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
                    <Button
                        type="button"
                        loading={pending}
                        onClick={() =>
                            start(async () => {
                                const r = await saveSetting("theme", theme);
                                toast.result(r, "บันทึกธีมแล้ว");
                                if (r.ok) router.refresh();
                            })
                        }
                    >
                        บันทึกธีม
                    </Button>
                    {/* คืนค่าเริ่มต้นเฉพาะสี/ฟอนต์ · คงค่าแอนิเมชันโลโก้ที่ตั้งไว้ */}
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setTheme((t) => ({ ...normalizeTheme(DEFAULT_THEME), logo_anim: t.logo_anim }))}
                    >
                        <RotateCcw aria-hidden="true" />
                        ค่าเริ่มต้น
                    </Button>
                </div>
            </div>

            {/* ตัวอย่างสด: ใช้ตัวแปร CSS ชุดใหม่เฉพาะกล่องนี้ */}
            <div
                id="theme-preview"
                role="region"
                aria-label="ตัวอย่างหน้าร้าน"
                style={preview}
                data-glass-preview={isGlassTheme(theme) || undefined}
                data-white={theme.white_store || undefined}
                className={cn(
                    "flex h-fit scroll-mt-16 flex-col gap-4 overflow-hidden rounded-[var(--radius)] border border-border bg-background p-5 font-sans text-foreground shadow-sm lg:sticky lg:top-6",
                    storeLook.mode === "dark" && "dark",
                )}
            >
                <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted-foreground">ตัวอย่างหน้าร้าน</p>
                    <Button type="button" size="sm" variant="ghost" onClick={() => setReplay((n) => n + 1)}>
                        <Play aria-hidden="true" />
                        เล่นโลโก้อีกครั้ง
                    </Button>
                </div>
                {/* หัวเว็บจำลอง: โลโก้ + ชื่อร้านจริง เล่นตามค่าที่กำลังปรับ (AnimatedLogo ตัวเดียวกับหัวเว็บจริง) */}
                <div className="flex min-w-0 items-center justify-between gap-2 rounded-[calc(var(--radius)-4px)] border border-border bg-card px-4 py-3">
                    <span className="flex min-w-0 font-display text-lg font-semibold tracking-tight">
                        <AnimatedLogo
                            name={store?.name || "ร้านของคุณ"}
                            logo={store?.logo ?? null}
                            settings={theme.logo_anim}
                            replay={replay}
                        />
                    </span>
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

/** เลือกพื้นหลังของฝั่งเดียว: ตามชุดสี หรือ ขาวล้วน */
function BackgroundField({
    label,
    white,
    themeColor,
    onChange,
}: {
    label: string;
    white: boolean;
    themeColor: string;
    onChange: (white: boolean) => void;
}) {
    return (
        <div role="group" aria-label={`พื้นหลัง${label}`} className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">{label}</span>
            <div className="grid grid-cols-2 gap-2">
                {[false, true].map((value) => (
                    <button
                        key={String(value)}
                        type="button"
                        aria-pressed={white === value}
                        onClick={() => onChange(value)}
                        className="flex min-h-11 items-center gap-2 rounded-xl border border-input bg-card px-3 text-left aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:font-medium aria-pressed:text-primary aria-pressed:ring-1 aria-pressed:ring-primary"
                    >
                        <span
                            aria-hidden="true"
                            className="size-5 shrink-0 rounded-full border border-input"
                            style={{ background: value ? "#ffffff" : themeColor }}
                        />
                        {value ? "ขาวล้วน" : "ตามชุดสี"}
                    </button>
                ))}
            </div>
        </div>
    );
}

function FontField({ label, value, onChange }: { label: string; value: ThemeFont; onChange: (font: ThemeFont) => void }) {
    return (
        <label className="flex flex-col gap-1.5 text-sm">
            {label}
            <select
                value={value}
                onChange={(event) => onChange(event.target.value as ThemeFont)}
                className="min-h-11 rounded-lg border border-input bg-card px-3 text-card-foreground"
            >
                {THEME_FONTS.map((font) => (
                    <option key={font} value={font}>{THEME_FONT_OPTIONS[font].label}</option>
                ))}
            </select>
        </label>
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
