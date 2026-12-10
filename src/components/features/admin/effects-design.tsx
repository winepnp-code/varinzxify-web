"use client";

import { SparkleIcon } from "@phosphor-icons/react";
import { IconPointer } from "@tabler/icons-react";
import { useState, type Dispatch, type SetStateAction } from "react";

import {
    DEFAULT_STYLE,
    EFFECT_LIST,
    type EffectKey,
    type EffectStyle,
    type EffectsConfig,
} from "@/components/effects/effects-data";
import { effectOutlines } from "@/components/effects/line-art";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const presets = ["christmas_tree", "flowers", "pets", "moon", "bows", "clouds", "snow", "royal", "mix"] as const;
const layers = [
    { key: "floating", label: "ลายเส้นลอยประจำร้าน", effect: "flowers" },
    { key: "click", label: "เอฟเฟกต์เมื่อคลิกหรือแตะ", effect: "heart_pulse" },
    { key: "trail", label: "ลายเส้นตามเมาส์", effect: "stars" },
] as const;
const ranges = [
    { key: "size", label: "ขนาด", min: 8, max: 48, unit: " px" },
    { key: "speed", label: "ความเร็ว", min: 25, max: 200, unit: "%" },
    { key: "count", label: "จำนวน", min: 1, max: 48, unit: "" },
    { key: "opacity", label: "ความโปร่งแสง (ระดับการมองเห็น)", min: 10, max: 75, unit: "%" },
] as const;
const selectStyle = "h-10 w-full rounded-md border border-input bg-card px-2 text-sm";

export default function EffectsDesign({
    config,
    sample,
    onChange,
    onSample,
}: {
    config: EffectsConfig;
    sample?: EffectKey | null;
    onChange: Dispatch<SetStateAction<EffectsConfig>>;
    onSample: (effect: EffectKey) => void;
}) {
    const [expanded, setExpanded] = useState(false);
    const style = config.style ?? DEFAULT_STYLE;
    const setStyle = (patch: Partial<EffectStyle>) =>
        onChange((c) => ({ ...c, style: { ...DEFAULT_STYLE, ...c.style, ...patch } }));
    const listed = expanded ? EFFECT_LIST : presets.map((key) => EFFECT_LIST.find((effect) => effect.key === key)!);

    return (
        <div className="grid gap-5 border-y border-border py-5">
            <section className="space-y-3">
                <h2 className="flex items-center gap-2 font-medium">
                    <SparkleIcon aria-hidden size={18} /> ลายเส้นลอยและเอฟเฟกต์โต้ตอบ
                </h2>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {listed.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={sample === key}
                            onClick={() => onSample(key)}
                            className={cn(
                                "grid min-h-20 place-items-center content-center gap-2 rounded-2xl border border-border bg-card shadow-sm p-2 text-center text-xs hover:bg-muted",
                                sample === key && "border-primary bg-primary/10",
                            )}
                        >
                            <span
                                className="flex gap-1 text-primary"
                                style={style.palette === "custom" ? { color: style.color } : undefined}
                            >
                                {effectOutlines(key).map((path) => (
                                    <svg
                                        key={path}
                                        aria-hidden="true"
                                        width="20"
                                        height="20"
                                        viewBox="0 0 24 24"
                                        fill="none"
                                        stroke="currentColor"
                                        strokeWidth="1.6"
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                    >
                                        <path d={path} />
                                    </svg>
                                ))}
                            </span>
                            {label}
                        </button>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={() => setExpanded(!expanded)}
                    aria-expanded={expanded}
                    className="text-sm text-primary underline underline-offset-4"
                >
                    {expanded ? "แสดงเฉพาะชุดลายแนะนำ" : "ดูและลองลายทั้งหมด"}
                </button>
            </section>

            <section className="grid gap-2" aria-label="เปิดใช้และเลือกเอฟเฟกต์">
                {layers.map(({ key, label, effect }) => {
                    const current = config[key] ?? { enabled: false, effect };
                    return (
                        <div
                            key={key}
                            className="grid items-center gap-2 rounded-xl border border-border p-3 sm:grid-cols-2"
                        >
                            <label className="flex items-center gap-2 text-sm">
                                <input
                                    type="checkbox"
                                    checked={current.enabled}
                                    onChange={(event) =>
                                        onChange((c) => ({
                                            ...c,
                                            [key]: { ...current, enabled: event.target.checked },
                                        }))
                                    }
                                    className="size-4 accent-[var(--primary)]"
                                />
                                {key === "click" && <IconPointer aria-hidden size={16} />}
                                {label}
                            </label>
                            <select
                                aria-label={`เลือกลาย ${label}`}
                                className={selectStyle}
                                value={current.effect}
                                onChange={(event) => {
                                    const next = EFFECT_LIST.find(({ key: id }) => id === event.target.value)?.key;
                                    if (next) {
                                        onChange((c) => ({ ...c, [key]: { ...current, effect: next } }));
                                        if (key === "floating" || !current.enabled) onSample(next);
                                    }
                                }}
                            >
                                {EFFECT_LIST.map(({ key: id, label: name }) => (
                                    <option key={id} value={id}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    );
                })}
                <p className="text-xs text-muted-foreground">
                    เมื่อถึงเทศกาล ลายตามปฏิทินจะขึ้นแทนลายลอยประจำร้าน ส่วนคลิกและเมาส์ตั้งแยกกันได้
                </p>
            </section>

            <section className="grid gap-4 rounded-xl border border-border p-4">
                <h2 className="font-medium">สีและการเคลื่อนไหว</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm">
                        โทนสี
                        <select
                            className={selectStyle}
                            value={style.palette}
                            aria-label="โทนสี"
                            onChange={(e) => setStyle({ palette: e.target.value as EffectStyle["palette"] })}
                        >
                            <option value="theme">ตามสีหลักของเว็บ</option>
                            <option value="pastel">พาสเทลหลายสี</option>
                            <option value="custom">เลือกสีเอง</option>
                        </select>
                    </label>
                    {style.palette === "custom" && (
                        <label className="grid gap-1 text-sm">
                            สีลายเส้น
                            <Input
                                type="color"
                                value={style.color}
                                onChange={(e) => setStyle({ color: e.target.value })}
                            />
                        </label>
                    )}
                    <label className="grid gap-1 text-sm">
                        ทิศทางลอย
                        <select
                            className={selectStyle}
                            value={style.direction}
                            onChange={(e) => setStyle({ direction: e.target.value as EffectStyle["direction"] })}
                        >
                            <option value="natural">ตามลาย</option>
                            <option value="up">ล่างขึ้นบน</option>
                            <option value="down">บนลงล่าง</option>
                            <option value="right">ซ้ายไปขวา</option>
                            <option value="left">ขวาไปซ้าย</option>
                            <option value="diagonal">เฉียงขึ้น</option>
                            <option value="random">สุ่ม</option>
                        </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                        บริเวณลายลอย
                        <select
                            className={selectStyle}
                            value={style.area}
                            onChange={(e) => setStyle({ area: e.target.value as EffectStyle["area"] })}
                        >
                            <option value="edges">ขอบซ้ายและขวา</option>
                            <option value="top">แถบด้านบน</option>
                            <option value="everywhere">ทั่วหน้าจอ</option>
                        </select>
                    </label>
                    <label className="grid gap-1 text-sm">
                        หน้าที่แสดง
                        <select
                            className={selectStyle}
                            value={config.scope ?? "store"}
                            onChange={(e) =>
                                onChange((c) => ({ ...c, scope: e.target.value === "home" ? "home" : "store" }))
                            }
                        >
                            <option value="store">ทุกหน้าร้าน</option>
                            <option value="home">เฉพาะหน้าแรก</option>
                        </select>
                    </label>
                    {ranges.map(({ key, label, min, max, unit }) => (
                        <label key={key} className="grid gap-1 text-sm">
                            <span className="flex justify-between gap-2">
                                {label}
                                <output>
                                    {style[key]}
                                    {unit}
                                </output>
                            </span>
                            <input
                                type="range"
                                min={min}
                                max={max}
                                value={style[key]}
                                onChange={(e) => setStyle({ [key]: e.target.valueAsNumber })}
                                className="w-full accent-[var(--primary)]"
                            />
                        </label>
                    ))}
                </div>
            </section>
        </div>
    );
}
