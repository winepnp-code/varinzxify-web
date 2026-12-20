"use client";

import { Minus, Plus, Sparkles } from "lucide-react";
import { useId, useState } from "react";

import { COMBINING, DEFAULT_SAMPLE, GLYPH_SETS } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import { useFontFace } from "./use-font-face";

/**
 * กล่อง "ทดลองพิมพ์ฟรี!" บนหน้าฟอนต์ /fonts/[slug] ← app/(main)/fonts/[slug]/page.tsx
 *   - ลูกค้าพิมพ์ด้วยแป้นพิมพ์ของมือถือ/คอมตัวเอง → เห็นข้อความเป็นฟอนต์นี้ทันที
 *   - ปรับขนาดได้อิสระ (แถบเลื่อน + ปุ่ม −/+)
 *   - บาง/ปกติ/หนา = ไฟล์ตัวอย่างจริงของแต่ละน้ำหนักที่แอดมินอัปไว้ (admin/font-setup.tsx) · ไม่มีไฟล์ = ไม่แสดงปุ่มนั้น
 * ใช้ไฟล์ตัวอย่างสาธารณะ (font-previews, ย่อเป็น .woff2 แล้ว) เท่านั้น ← use-font-face.ts
 */
type Weight = "thin" | "normal" | "bold";
const WEIGHT_LABEL: Record<Weight, string> = { thin: "บาง", normal: "ปกติ", bold: "หนา" };
const SIZE = { min: 12, max: 200, step: 4 } as const;

export function FontTester({
    previewPath,
    weights,
    sample,
}: {
    previewPath: string | null;
    weights: { thin: string | null; bold: string | null };
    sample: string | null;
}) {
    // ไฟล์แต่ละน้ำหนักเล็กมาก (.woff2 ~15 KB) → โหลดไว้เลย สลับปุ่มแล้วเปลี่ยนทันที
    const families: Record<Weight, string | null> = {
        thin: useFontFace(weights.thin),
        normal: useFontFace(previewPath),
        bold: useFontFace(weights.bold),
    };
    const paths: Record<Weight, string | null> = { thin: weights.thin, normal: previewPath, bold: weights.bold };
    const available = (Object.keys(paths) as Weight[]).filter((w) => paths[w]);
    const [text, setText] = useState(sample || DEFAULT_SAMPLE);
    const [size, setSize] = useState(60);
    const [weight, setWeight] = useState<Weight>("normal");
    const id = useId();
    const current = paths[weight] ? weight : (available[0] ?? "normal");
    const family = families[current];
    const clamp = (n: number) => Math.min(SIZE.max, Math.max(SIZE.min, n));

    return (
        <section className="relative rounded-[2rem] border-[3px] border-foreground bg-pastel-mint p-4 pt-8 sm:p-8">
            <span className="absolute -top-4 left-6 inline-flex -rotate-3 items-center gap-1 rounded-xl border-2 border-foreground bg-pastel-peach px-3 py-1 text-sm font-bold">
                <Sparkles className="size-4" aria-hidden="true" />
                ทดลองพิมพ์ฟรี!
            </span>
            <div className="flex flex-col gap-4">
                <label htmlFor={`${id}-text`} className="text-sm font-semibold">
                    พิมพ์ข้อความที่อยากเห็น
                </label>
                {/* text-lg (≥16px) กันมือถือ iPhone ซูมจอเองตอนแตะช่อง · ปิดแก้คำอัตโนมัติ ให้เห็นตามที่พิมพ์จริง */}
                <textarea
                    id={`${id}-text`}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={200}
                    rows={2}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    placeholder="พิมพ์ชื่อร้าน ชื่อเพจ หรือข้อความอะไรก็ได้"
                    className="w-full resize-none rounded-2xl border-[3px] border-foreground bg-card px-5 py-4 text-lg outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="flex items-center gap-2 sm:gap-3">
                    <label htmlFor={`${id}-size`} className="shrink-0 text-sm text-muted-foreground">
                        ขนาด
                    </label>
                    <button
                        type="button"
                        onClick={() => setSize((n) => clamp(n - SIZE.step))}
                        disabled={size <= SIZE.min}
                        aria-label="ลดขนาดตัวอักษร"
                        className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-foreground bg-card disabled:opacity-40"
                    >
                        <Minus className="size-4" aria-hidden="true" />
                    </button>
                    <input
                        id={`${id}-size`}
                        type="range"
                        min={SIZE.min}
                        max={SIZE.max}
                        value={size}
                        onChange={(e) => setSize(Number(e.target.value))}
                        className="w-full accent-foreground"
                    />
                    <button
                        type="button"
                        onClick={() => setSize((n) => clamp(n + SIZE.step))}
                        disabled={size >= SIZE.max}
                        aria-label="เพิ่มขนาดตัวอักษร"
                        className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-foreground bg-card disabled:opacity-40"
                    >
                        <Plus className="size-4" aria-hidden="true" />
                    </button>
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">{size}px</span>
                </div>
                {/* ปุ่มน้ำหนัก: แสดงเฉพาะเมื่อฟอนต์มีมากกว่า 1 น้ำหนัก */}
                {available.length > 1 && (
                    <div
                        className="grid gap-1 rounded-2xl border-[3px] border-foreground bg-card p-1.5"
                        style={{ gridTemplateColumns: `repeat(${available.length}, minmax(0, 1fr))` }}
                        role="group"
                        aria-label="ความหนา"
                    >
                        {available.map((w) => (
                            <button
                                key={w}
                                type="button"
                                onClick={() => setWeight(w)}
                                aria-pressed={current === w}
                                className={cn(
                                    "rounded-xl py-2.5 font-semibold transition-colors",
                                    current === w ? "bg-foreground text-background" : "hover:bg-muted",
                                )}
                            >
                                {WEIGHT_LABEL[w]}
                            </button>
                        ))}
                    </div>
                )}
                <div className="min-h-40 overflow-hidden rounded-2xl border-[3px] border-foreground bg-card px-6 py-6">
                    <p
                        className={cn(
                            "whitespace-pre-wrap break-words leading-snug transition-opacity",
                            !family && paths[current] && "opacity-40",
                        )}
                        style={{ fontSize: size, fontFamily: family ? `"${family}"` : undefined }}
                    >
                        {text || " "}
                    </p>
                </div>
                {!previewPath && (
                    <p className="text-sm text-muted-foreground">ฟอนต์นี้ยังไม่มีไฟล์ตัวอย่าง ดูตัวอย่างจากรูปภาพด้านบนได้</p>
                )}
            </div>
        </section>
    );
}

/** ตารางตัวอย่างตัวอักษร ก–ฮ สระ a–z ตัวเลข (หน้าฟอนต์) */
export function GlyphGrid({ previewPath }: { previewPath: string }) {
    const family = useFontFace(previewPath);
    return (
        <section aria-labelledby="glyphs" className="space-y-3">
            <h2 id="glyphs" className="text-2xl">
                ตัวอย่างตัวอักษร
            </h2>
            <div
                className={cn(
                    "space-y-5 rounded-[2rem] border-[3px] border-foreground bg-card p-5 transition-opacity sm:p-8",
                    !family && "opacity-40",
                )}
            >
                {GLYPH_SETS.map((set) => (
                    <div key={set.label} className="space-y-2">
                        <h3 className="text-sm font-semibold text-muted-foreground">{set.label}</h3>
                        <div
                            className="flex flex-wrap gap-2"
                            style={family ? { fontFamily: `"${family}"` } : undefined}
                        >
                            {set.chars.map((ch) => (
                                <span
                                    key={ch}
                                    className="grid size-12 place-items-center rounded-xl border-2 border-foreground/80 text-2xl"
                                >
                                    {COMBINING.has(ch) ? `อ${ch}` : ch}
                                </span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </section>
    );
}
