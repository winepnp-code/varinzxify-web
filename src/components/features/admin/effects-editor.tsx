"use client";

import { Plus, RotateCcw, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveSetting } from "@/app/actions/admin";
import { DEFAULT_EFFECTS, EFFECT_LIST, type EffectsConfig, scheduledEffect } from "@/components/effects/effects-data";
import FestiveCanvas from "@/components/effects/festive-canvas";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/overlay";
import { Input } from "@/components/ui/input";

type Row = EffectsConfig["schedule"][number];

/** แปลง MM-DD ↔ ค่า <input type="date"> (ใช้ปี 2000 เป็นตัวยึด ปีไม่มีผล) */
const toDate = (md: string) => `2000-${md}`;
const toMd = (d: string) => d.slice(5, 10);

/** ปฏิทินเอฟเฟคเทศกาล: เปิดเองตามช่วงวันที่ทุกปี ลูกค้าเปลี่ยนหรือปิดเองได้ถ้าอนุญาต */
export default function EffectsEditor({ value }: { value: Partial<EffectsConfig> }) {
    const router = useRouter();
    const [cfg, setCfg] = useState<EffectsConfig>({ ...DEFAULT_EFFECTS, ...value });
    const [pending, start] = useTransition();
    const today = scheduledEffect(cfg);
    const active = cfg.enabled ? (cfg.manual_effect ?? today?.effect) : null;
    const setRow = (i: number, patch: Partial<Row>) =>
        setCfg((c) => ({ ...c, schedule: c.schedule.map((r, j) => (j === i ? { ...r, ...patch } : r)) }));

    return (
        <div className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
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
                        onClick={() => setCfg((c) => ({ ...c, manual_effect: null }))}
                    >
                        <RotateCcw aria-hidden="true" /> คืนค่าตามปฏิทิน
                    </Button>
                    <p className="text-sm text-muted-foreground">ปฏิทินวันนี้ {today?.label ?? "ไม่มีเทศกาล"}</p>
                </div>
                <div className="relative grid min-h-40 place-items-center overflow-hidden rounded-xl border border-border bg-pastel-pink text-sm text-muted-foreground">
                    {active ? (
                        <>
                            <FestiveCanvas key={active} effect={active} preview />
                            <span className="relative rounded-full bg-card/90 px-3 py-1">
                                ตัวอย่าง {EFFECT_LIST.find(({ key }) => key === active)?.label}
                            </span>
                        </>
                    ) : (
                        "ตัวอย่างหน้าร้านปกติ"
                    )}
                </div>
            </div>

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
            </div>
        </div>
    );
}
