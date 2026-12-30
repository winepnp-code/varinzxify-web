"use client";

import dynamic from "next/dynamic";
import { useState, type Dispatch, type SetStateAction } from "react";

import {
    type BackgroundPattern,
    type CelebrateConfig,
    type CelebrateEvent,
    DEFAULT_BACKGROUND,
    DEFAULT_CELEBRATE,
    EFFECT_LIST,
    type EffectKey,
    type EffectsConfig,
    PATTERN_LIST,
} from "@/components/effects/effects-data";
import { Button } from "@/components/ui/button";

const CelebrationCanvas = dynamic(() => import("@/components/effects/celebration-canvas"), { ssr: false });

const EVENTS: { key: CelebrateEvent; label: string }[] = [
    { key: "purchase", label: "ซื้อสำเร็จ" },
    { key: "topup", label: "เติมเงินเข้าแล้ว" },
    { key: "reward", label: "แลกดาวสำเร็จ" },
];
const selectStyle = "h-10 w-full rounded-md border border-input bg-card px-2 text-sm";
const checkStyle = "size-4 accent-[var(--primary)]";

/** ลายพื้นหลัง + ฉลองตอนทำรายการสำเร็จ ← effects-editor.tsx (ค่าอยู่ใน effects.background / effects.celebrate) */
export default function EffectsExtras({
    config,
    onChange,
}: {
    config: EffectsConfig;
    onChange: Dispatch<SetStateAction<EffectsConfig>>;
}) {
    const [playing, setPlaying] = useState<{ effect: EffectKey; n: number } | null>(null);
    const background = config.background ?? DEFAULT_BACKGROUND;
    const celebrate = config.celebrate ?? DEFAULT_CELEBRATE;
    const setBackground = (patch: Partial<BackgroundPattern>) =>
        onChange((c) => ({ ...c, background: { ...DEFAULT_BACKGROUND, ...c.background, ...patch } }));
    const setCelebrate = (key: CelebrateEvent, patch: Partial<CelebrateConfig[CelebrateEvent]>) =>
        onChange((c) => {
            const now = c.celebrate ?? DEFAULT_CELEBRATE;
            return { ...c, celebrate: { ...now, [key]: { ...now[key], ...patch } } };
        });

    return (
        <>
            <section className="grid gap-3 rounded-xl border border-border p-4" aria-label="ลายพื้นหลัง">
                <label className="flex items-center gap-2 font-medium">
                    <input
                        type="checkbox"
                        checked={background.enabled}
                        onChange={(e) => setBackground({ enabled: e.target.checked })}
                        className={checkStyle}
                    />
                    ลายพื้นหลังหน้าร้าน
                </label>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm">
                        ลาย
                        <select
                            className={selectStyle}
                            value={background.pattern}
                            onChange={(e) =>
                                setBackground({ enabled: true, pattern: e.target.value as BackgroundPattern["pattern"] })
                            }
                        >
                            {PATTERN_LIST.map(({ key, label }) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="grid content-start gap-1 text-sm">
                        <span className="flex justify-between gap-2">
                            ความเข้ม <output>{background.opacity}%</output>
                        </span>
                        <input
                            type="range"
                            min={3}
                            max={20}
                            value={background.opacity}
                            onChange={(e) => setBackground({ opacity: e.target.valueAsNumber })}
                            className="mt-2 w-full accent-[var(--primary)]"
                        />
                    </label>
                </div>
            </section>

            <section className="grid gap-3 rounded-xl border border-border p-4" aria-label="ฉลองเมื่อทำรายการสำเร็จ">
                <div>
                    <h2 className="font-medium">ฉลองเมื่อลูกค้าทำรายการสำเร็จ</h2>
                    <p className="text-xs text-muted-foreground">
                        ลายพุ่งขึ้นสองข้างจอประมาณ 3 วินาที แล้วหายเอง ลูกค้ากดปุ่มอื่นได้ตามปกติ
                    </p>
                </div>
                {EVENTS.map(({ key, label }) => (
                    <div key={key} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[1fr_1fr_auto]">
                        <label className="flex items-center gap-2 text-sm max-sm:col-span-2">
                            <input
                                type="checkbox"
                                checked={celebrate[key].enabled}
                                onChange={(e) => setCelebrate(key, { enabled: e.target.checked })}
                                className={checkStyle}
                            />
                            {label}
                        </label>
                        <select
                            aria-label={`เลือกลายฉลอง ${label}`}
                            className={selectStyle}
                            value={celebrate[key].effect}
                            onChange={(e) => setCelebrate(key, { effect: e.target.value as EffectKey })}
                        >
                            {EFFECT_LIST.map((effect) => (
                                <option key={effect.key} value={effect.key}>
                                    {effect.label}
                                </option>
                            ))}
                        </select>
                        <Button
                            type="button"
                            size="sm"
                            variant="soft"
                            aria-label={`ลองดูการฉลอง ${label}`}
                            onClick={() => setPlaying((p) => ({ effect: celebrate[key].effect, n: (p?.n ?? 0) + 1 }))}
                        >
                            ลองดู
                        </Button>
                    </div>
                ))}
            </section>
            {playing && (
                <CelebrationCanvas
                    key={playing.n}
                    effect={playing.effect}
                    style={config.style}
                    onDone={() => setPlaying(null)}
                />
            )}
        </>
    );
}
