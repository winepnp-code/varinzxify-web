"use client";

import { Moon, Plus, RotateCcw, Sun, Trash2 } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type CSSProperties } from "react";

import { saveSetting } from "@/app/actions/admin";
import {
    DEFAULT_EFFECTS,
    DEFAULT_STYLE,
    EFFECT_LIST,
    type EffectsConfig,
    scheduledEffect,
} from "@/components/effects/effects-data";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { Input } from "@/components/ui/input";
import EffectsDesign from "./effects-design";
import { surfaceTheme, themeVars, type ThemeValue } from "@/lib/theme";

const FestiveCanvas = dynamic(() => import("@/components/effects/festive-canvas"), { ssr: false });
const SYNTHWAVE_PREVIEW = {
    mode: "dark",
    primary: "#e779c1",
    accent: "#58c7f3",
    background: "#1a103d",
} satisfies Partial<ThemeValue>;

type Row = EffectsConfig["schedule"][number];

/** แปลง MM-DD ↔ ค่า <input type="date"> (ใช้ปี 2000 เป็นตัวยึด ปีไม่มีผล) */
const toDate = (md: string) => `2000-${md}`;
const toMd = (d: string) => d.slice(5, 10);

/** ปฏิทินเอฟเฟคเทศกาล: เปิดเองตามช่วงวันที่ทุกปี ลูกค้าเปลี่ยนหรือปิดเองได้ถ้าอนุญาต */
export default function EffectsEditor({
    value,
    theme,
}: {
    value: Partial<EffectsConfig>;
    theme?: Partial<ThemeValue>;
}) {
    const router = useRouter();
    const [cfg, setCfg] = useState<EffectsConfig>({ ...DEFAULT_EFFECTS, ...value });
    const [pending, start] = useTransition();
    const today = scheduledEffect(cfg);
    const active =
        (cfg.enabled ? (cfg.manual_effect ?? today?.effect) : null) ??
        (cfg.floating?.enabled ? cfg.floating.effect : null);
    const [sample, setSample] = useState<EffectsConfig["manual_effect"]>(null);
    const previewRef = useRef<HTMLElement>(null);
    const storeTheme = surfaceTheme(theme, "store");
    const [synthwave, setSynthwave] = useState(false);
    const previewTheme = themeVars(synthwave ? { ...storeTheme, ...SYNTHWAVE_PREVIEW } : storeTheme);
    const previewEffect = sample ?? active;
    const tryEffect = (effect: NonNullable<EffectsConfig["manual_effect"]>) => {
        setSample(effect);
        previewRef.current?.scrollIntoView({ block: "nearest" });
    };
    const setRow = (i: number, patch: Partial<Row>) =>
        setCfg((c) => ({ ...c, schedule: c.schedule.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

    return (
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card shadow-sm p-6">
            <label className="flex items-center gap-3 text-sm font-medium">
                <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
                    className="size-4 accent-[var(--primary)]"
                />
                เปิดใช้เอฟเฟคเทศกาลบนหน้าร้าน
            </label>
            <label className="flex items-center gap-3 text-sm font-medium">
                <input
                    type="checkbox"
                    checked={cfg.allow_customer}
                    onChange={(e) => setCfg({ ...cfg, allow_customer: e.target.checked })}
                    className="size-4 accent-[var(--primary)]"
                />
                ให้ลูกค้าเลือกเอฟเฟคอื่น คืนค่าตามร้าน หรือปิดเองได้
            </label>
            <div className="grid gap-3 md:grid-cols-2">
                <div className="flex flex-col items-start gap-3">
                    <label className="flex w-full flex-col gap-1 text-sm font-medium">
                        เอฟเฟคเริ่มต้นของร้าน
                        <select
                            value={cfg.manual_effect ?? ""}
                            onChange={(e) => {
                                const manual_effect =
                                    EFFECT_LIST.find(({ key }) => key === e.target.value)?.key ?? null;
                                setCfg((c) => ({ ...c, manual_effect }));
                                setSample(null);
                            }}
                            className="h-12 rounded-md border border-input bg-card px-3 text-sm"
                        >
                            <option value="">ตามปฏิทินเทศกาล</option>
                            {EFFECT_LIST.map(({ key, label }) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <Button
                        type="button"
                        variant="soft"
                        size="sm"
                        disabled={!cfg.manual_effect}
                        onClick={() => {
                            setCfg((c) => ({ ...c, manual_effect: null }));
                            setSample(null);
                        }}
                    >
                        <RotateCcw aria-hidden="true" /> คืนค่าตามปฏิทิน
                    </Button>
                    <p className="text-sm text-muted-foreground">ปฏิทินวันนี้ {today?.label ?? "ไม่มีเทศกาล"}</p>
                </div>
                <section
                    ref={previewRef}
                    aria-label="พรีวิวเอฟเฟกต์ก่อนบันทึก"
                    style={previewTheme as CSSProperties}
                    className="relative grid min-h-44 content-center justify-items-center gap-2 overflow-hidden rounded-xl border border-border bg-background p-4 text-center text-sm text-muted-foreground"
                >
                    {(previewEffect || cfg.click?.enabled || cfg.trail?.enabled) && (
                        <FestiveCanvas
                            key={synthwave ? "synthwave" : "store"}
                            effect={previewEffect}
                            style={cfg.style}
                            click={cfg.click}
                            trail={cfg.trail}
                            preview
                        />
                    )}
                    <span className="relative rounded-full bg-card/90 px-3 py-1 text-foreground">
                        {previewEffect
                            ? `ตัวอย่าง ${EFFECT_LIST.find(({ key }) => key === previewEffect)?.label}`
                            : "ตัวอย่างหน้าร้าน"}
                    </span>
                    <span className="relative text-xs">
                        {cfg.scope === "home" ? "แสดงเฉพาะหน้าแรก" : "แสดงทุกหน้าร้าน"}
                    </span>
                    {(cfg.click?.enabled || cfg.trail?.enabled) && (
                        <span className="relative rounded-full border border-input bg-card px-3 py-1">
                            ลองคลิกหรือเลื่อนเมาส์ในกรอบ
                        </span>
                    )}
                    {sample && (
                        <div className="relative flex flex-wrap justify-center gap-2">
                            <Button
                                type="button"
                                size="sm"
                                variant="soft"
                                onClick={() => {
                                    setCfg((c) => ({ ...c, enabled: true, manual_effect: sample }));
                                    setSample(null);
                                }}
                            >
                                ใช้ลายนี้เป็นเอฟเฟกต์หลัก
                            </Button>
                            <Button type="button" size="sm" variant="ghost" onClick={() => setSample(null)}>
                                กลับไปดูค่าที่จะบันทึก
                            </Button>
                        </div>
                    )}
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="group/swap relative"
                        aria-pressed={synthwave}
                        onClick={() => setSynthwave((active) => !active)}
                    >
                        <span aria-hidden="true" className="relative grid size-4 place-items-center">
                            <Sun
                                className="absolute transition-[rotate,opacity] duration-200 ease-out group-aria-pressed/swap:-rotate-90 group-aria-pressed/swap:opacity-0 motion-reduce:transition-none"
                            />
                            <Moon
                                className="absolute rotate-90 opacity-0 transition-[rotate,opacity] duration-200 ease-out group-aria-pressed/swap:rotate-0 group-aria-pressed/swap:opacity-100 motion-reduce:transition-none"
                            />
                        </span>
                        พรีวิว Synthwave
                    </Button>
                </section>
            </div>

            <EffectsDesign config={cfg} sample={sample} onChange={setCfg} onSample={tryEffect} />

            <div className="flex flex-col gap-2">
                <p className="text-sm font-medium">ปฏิทินเทศกาล (ซ้ำทุกปี · ปีที่เลือกไม่มีผล)</p>
                {cfg.schedule.map((row, i) => (
                    <div
                        key={i}
                        className="grid grid-cols-2 items-end gap-2 rounded-lg border border-border p-3 sm:grid-cols-[1.2fr_1.2fr_1fr_1fr_auto]"
                    >
                        <label className="flex flex-col gap-1 text-xs">
                            ชื่อเทศกาล
                            <Input value={row.label} onChange={(e) => setRow(i, { label: e.target.value })} />
                        </label>
                        <label className="flex flex-col gap-1 text-xs">
                            เอฟเฟค
                            <select
                                value={row.effect}
                                onChange={(e) => setRow(i, { effect: e.target.value as Row["effect"] })}
                                className="h-12 rounded-md border border-input bg-card px-3 text-sm"
                            >
                                {EFFECT_LIST.map((e) => (
                                    <option key={e.key} value={e.key}>
                                        {e.label}
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col gap-1 text-xs">
                            เริ่ม
                            <Input
                                type="date"
                                value={toDate(row.from)}
                                onChange={(e) => e.target.value && setRow(i, { from: toMd(e.target.value) })}
                            />
                        </label>
                        <label className="flex flex-col gap-1 text-xs">
                            ถึง
                            <Input
                                type="date"
                                value={toDate(row.to)}
                                onChange={(e) => e.target.value && setRow(i, { to: toMd(e.target.value) })}
                            />
                        </label>
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            aria-label={`ลบ ${row.label}`}
                            onClick={() => setCfg((c) => ({ ...c, schedule: c.schedule.filter((_, j) => j !== i) }))}
                        >
                            <Trash2 aria-hidden="true" />
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="soft"
                            className="justify-self-start sm:col-span-full"
                            onClick={() => tryEffect(row.effect)}
                        >
                            ลองลายเทศกาลนี้
                        </Button>
                    </div>
                ))}
                <Button
                    type="button"
                    variant="soft"
                    size="sm"
                    className="w-fit"
                    disabled={cfg.schedule.length >= 30}
                    onClick={() =>
                        setCfg((c) => ({
                            ...c,
                            schedule: [
                                ...c.schedule,
                                { effect: "confetti", from: "01-01", to: "01-01", label: "เทศกาลใหม่" },
                            ],
                        }))
                    }
                >
                    <Plus aria-hidden="true" /> เพิ่มเทศกาล
                </Button>
            </div>

            <div className="flex items-center gap-3 border-t border-border pt-4">
                <Button
                    type="button"
                    loading={pending}
                    onClick={() =>
                        start(async () => {
                            const r = await saveSetting("effects", cfg);
                            toast.result(r, "บันทึกแล้ว");
                            if (r.ok) router.refresh();
                        })
                    }
                >
                    บันทึก
                </Button>
                <Button
                    type="button"
                    variant="soft"
                    onClick={() => {
                        setCfg((c) => ({
                            ...c,
                            enabled: true,
                            manual_effect: null,
                            style: DEFAULT_STYLE,
                            scope: "store",
                            floating: undefined,
                            click: undefined,
                            trail: undefined,
                        }));
                        setSample(null);
                    }}
                >
                    คืนค่าการตกแต่งและใช้ปฏิทินเดิม
                </Button>
            </div>
        </div>
    );
}
