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
import StorePattern from "@/components/effects/store-pattern";
import { applySet, currentSet } from "@/components/effects/decor-sets";
import DecorSetPicker from "./decor-set-picker";
import EffectsDesign from "./effects-design";
import EffectsExtras from "./effects-extras";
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

/**
 * หน้าตกแต่งร้าน (/admin/settings/effects): ชุดสำเร็จรูป → ตัวอย่าง → ปรับเอง → ปฏิทินเทศกาล
 * ปฏิทินเปิดเองตามช่วงวันที่ทุกปี ลูกค้าเปลี่ยนหรือปิดเองได้ถ้าอนุญาต
 */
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
    // เพิ่งเลือกชุด → โชว์ลายของชุดในตัวอย่าง แม้วันนี้ปฏิทินเทศกาลจะขึ้นแทนอยู่ (มีข้อความบอกใต้ตัวอย่าง)
    const [showSet, setShowSet] = useState(false);
    const previewEffect = sample ?? (showSet ? (cfg.floating?.enabled ? cfg.floating.effect : null) : active);
    const festivalNow = cfg.enabled && !cfg.manual_effect ? today : null;
    const tryEffect = (effect: NonNullable<EffectsConfig["manual_effect"]>) => {
        setSample(effect);
        setShowSet(false);
        previewRef.current?.scrollIntoView({ block: "nearest" });
    };
    const setRow = (i: number, patch: Partial<Row>) =>
        setCfg((c) => ({ ...c, schedule: c.schedule.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

    return (
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-card shadow-sm p-4 sm:p-6">
            <DecorSetPicker
                current={currentSet(cfg)}
                onPick={(set) => {
                    setCfg((c) => applySet(c, set));
                    setSample(null);
                    setShowSet(true);
                    previewRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
            />

            <section ref={previewRef} aria-label="พรีวิวเอฟเฟกต์ก่อนบันทึก" className="grid scroll-mt-24 gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-medium">
                        ตัวอย่างหน้าร้าน
                        {previewEffect && (
                            <span className="ml-2 text-sm font-normal text-muted-foreground">
                                ลาย{EFFECT_LIST.find(({ key }) => key === previewEffect)?.label}
                            </span>
                        )}
                    </h2>
                    <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        aria-pressed={synthwave}
                        onClick={() => setSynthwave((active) => !active)}
                    >
                        {synthwave ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
                        {synthwave ? "กลับธีมร้าน" : "ลองบนธีมมืด"}
                    </Button>
                </div>
                <div
                    style={previewTheme as CSSProperties}
                    className="relative isolate overflow-hidden rounded-xl border border-border bg-background px-[12%] py-6 text-foreground"
                >
                    {cfg.background?.enabled && <StorePattern background={cfg.background} style={cfg.style} preview />}
                    {/* หน้าร้านจำลอง ให้เห็นว่าลายไม่บังสินค้า */}
                    <div aria-hidden="true" className="relative grid gap-3">
                        <div className="flex items-center justify-between rounded-full border border-border bg-card px-4 py-2 text-sm font-medium">
                            ร้านของคุณ <span className="h-2 w-16 rounded-full bg-muted" />
                        </div>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {["bg-pastel-lavender", "bg-pastel-pink", "bg-pastel-mint"].map((tint, i) => (
                                <div
                                    key={tint}
                                    className={`grid gap-2 rounded-xl border border-border bg-card p-3 ${i === 2 ? "max-sm:hidden" : ""}`}
                                >
                                    <span className={`h-16 rounded-lg ${tint}`} />
                                    <span className="h-2 w-3/4 rounded-full bg-muted" />
                                    <span className="rounded-full bg-primary py-1 text-center text-xs text-primary-foreground">
                                        ซื้อเลย
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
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
                </div>
                <p className="text-xs text-muted-foreground">
                    {cfg.click?.enabled || cfg.trail?.enabled ? "ลองคลิกหรือเลื่อนเมาส์ในกรอบ · " : ""}
                    {cfg.scope === "home" ? "แสดงเฉพาะหน้าแรก" : "แสดงทุกหน้าร้าน"}
                </p>
                {showSet && festivalNow && (
                    <p className="rounded-xl bg-pastel-peach px-3 py-2 text-sm text-warning">
                        ตอนนี้อยู่ในช่วง{festivalNow.label} ลูกค้าจะเห็นลาย
                        {EFFECT_LIST.find(({ key }) => key === festivalNow.effect)?.label}แทนลายลอยของชุด
                        พอหมดช่วงแล้วจะกลับมาเอง ส่วนพื้นหลัง คลิก และการฉลองใช้ได้ทันที
                    </p>
                )}
                {sample && (
                    <div className="flex flex-wrap gap-2">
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
            </section>

            <label className="flex items-center gap-3 text-sm font-medium">
                <input
                    type="checkbox"
                    checked={cfg.enabled}
                    onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
                    className="size-4 accent-[var(--primary)]"
                />
                เปิดลายตามปฏิทินเทศกาล (หรือลายหลักที่เลือกเอง)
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
            <div className="flex flex-col items-start gap-3">
                <div className="flex w-full flex-col items-start gap-3 md:max-w-md">
                    <label className="flex w-full flex-col gap-1 text-sm font-medium">
                        เอฟเฟคเริ่มต้นของร้าน
                        <select
                            value={cfg.manual_effect ?? ""}
                            onChange={(e) => {
                                const manual_effect =
                                    EFFECT_LIST.find(({ key }) => key === e.target.value)?.key ?? null;
                                setCfg((c) => ({ ...c, manual_effect }));
                                setSample(null);
                                setShowSet(false);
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
            </div>

            <EffectsDesign config={cfg} sample={sample} onChange={setCfg} onSample={tryEffect} />
            <EffectsExtras config={cfg} onChange={setCfg} />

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

            <Button
                type="button"
                variant="ghost"
                className="w-fit"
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
                        background: undefined,
                        celebrate: undefined,
                    }));
                    setSample(null);
                    setShowSet(false);
                }}
            >
                คืนค่าการตกแต่งและใช้ปฏิทินเดิม
            </Button>

            {/* ปุ่มบันทึกติดขอบล่างไว้: เลือกชุดด้านบนแล้วบันทึกได้เลย ไม่ต้องเลื่อนสุดหน้า */}
            <div className="sticky bottom-0 z-10 -mx-4 -mb-4 flex items-center gap-3 rounded-b-2xl border-t border-border bg-card px-4 py-3 sm:-mx-6 sm:-mb-6 sm:px-6">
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
                <p className="text-xs text-muted-foreground">หน้าร้านจะเปลี่ยนหลังกดบันทึก</p>
            </div>
        </div>
    );
}
