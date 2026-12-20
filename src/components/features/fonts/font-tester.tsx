"use client";

import { Sparkles } from "lucide-react";
import { type CSSProperties, useId, useState } from "react";

import { COMBINING, DEFAULT_SAMPLE, GLYPH_SETS } from "@/lib/fonts";
import { cn } from "@/lib/utils";

import { useFontFace } from "./use-font-face";

/**
 * กล่อง "ทดลองพิมพ์ฟรี!" บนหน้าฟอนต์ /fonts/[slug]: พิมพ์ข้อความ · ปรับขนาด · บาง/ปกติ/หนา
 * ใช้ไฟล์ตัวอย่างสาธารณะ (font-previews) เท่านั้น ← use-font-face.ts
 * น้ำหนัก: ร้านมีไฟล์ตัวอย่างไฟล์เดียว → จำลองด้วยเส้นขอบตัวอักษร (บาง = ขอบสีพื้น กินเนื้อตัวอักษร, หนา = ขอบสีตัวอักษร)
 */
const WEIGHTS = [
    { key: "thin", label: "บาง" },
    { key: "normal", label: "ปกติ" },
    { key: "bold", label: "หนา" },
] as const;
type Weight = (typeof WEIGHTS)[number]["key"];

export function weightStyle(weight: Weight): CSSProperties {
    if (weight === "thin") return { WebkitTextStroke: "0.025em var(--card)", paintOrder: "stroke fill" };
    if (weight === "bold") return { WebkitTextStroke: "0.035em currentColor" };
    return {};
}

export function FontTester({ previewPath, sample }: { previewPath: string | null; sample: string | null }) {
    const family = useFontFace(previewPath);
    const [text, setText] = useState(sample || DEFAULT_SAMPLE);
    const [size, setSize] = useState(60);
    const [weight, setWeight] = useState<Weight>("normal");
    const id = useId();

    return (
        <section className="relative rounded-[2rem] border-[3px] border-foreground bg-pastel-mint p-4 pt-8 sm:p-8">
            <span className="absolute -top-4 left-6 inline-flex -rotate-3 items-center gap-1 rounded-xl border-2 border-foreground bg-pastel-peach px-3 py-1 text-sm font-bold">
                <Sparkles className="size-4" aria-hidden="true" />
                ทดลองพิมพ์ฟรี!
            </span>
            <div className="flex flex-col gap-4">
                <label htmlFor={`${id}-text`} className="sr-only">
                    ข้อความทดลอง
                </label>
                <input
                    id={`${id}-text`}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={80}
                    className="w-full rounded-2xl border-[3px] border-foreground bg-card px-5 py-4 text-lg outline-none focus:ring-2 focus:ring-primary"
                />
                <div className="flex items-center gap-4">
                    <label htmlFor={`${id}-size`} className="shrink-0 text-sm text-muted-foreground">
                        ขนาดตัวอักษร
                    </label>
                    <input
                        id={`${id}-size`}
                        type="range"
                        min={20}
                        max={140}
                        value={size}
                        onChange={(e) => setSize(Number(e.target.value))}
                        className="w-full accent-foreground"
                    />
                    <span className="w-14 shrink-0 text-right font-bold tabular-nums">{size}px</span>
                </div>
                <div
                    className="grid grid-cols-3 gap-1 rounded-2xl border-[3px] border-foreground bg-card p-1.5"
                    role="group"
                    aria-label="ความหนา"
                >
                    {WEIGHTS.map((w) => (
                        <button
                            key={w.key}
                            type="button"
                            onClick={() => setWeight(w.key)}
                            aria-pressed={weight === w.key}
                            className={cn(
                                "rounded-xl py-2.5 font-semibold transition-colors",
                                weight === w.key ? "bg-foreground text-background" : "hover:bg-muted",
                            )}
                        >
                            {w.label}
                        </button>
                    ))}
                </div>
                <div className="min-h-40 overflow-hidden rounded-2xl border-[3px] border-foreground bg-card px-6 py-6">
                    <p
                        className={cn(
                            "break-words leading-snug transition-opacity",
                            !family && previewPath && "opacity-40",
                        )}
                        style={{
                            fontSize: size,
                            fontFamily: family ? `"${family}"` : undefined,
                            ...weightStyle(weight),
                        }}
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
