"use client";

import { Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

import { Popover, PopoverClose } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { DEFAULT_EFFECTS, EFFECT_LIST, type EffectKey, type EffectsConfig, scheduledEffect } from "./effects-data";

// โหลดตัววาดเฉพาะเมื่อมีเอฟเฟคที่ต้องแสดง (หน้าเว็บปกติไม่ต้องโหลดโค้ดนี้)
const FestiveCanvas = dynamic(() => import("./festive-canvas"), { ssr: false });

const KEY = "vzx-effect";
type Choice = "auto" | "off" | EffectKey;

const listeners = new Set<() => void>();
const readChoice = (): Choice =>
    typeof window === "undefined" ? "auto" : ((localStorage.getItem(KEY) as Choice) ?? "auto");
function writeChoice(c: Choice) {
    localStorage.setItem(KEY, c);
    listeners.forEach((l) => l());
}
const noop = () => () => {};
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

/**
 * เอฟเฟคเทศกาล: เปิดเองตามปฏิทินที่แอดมินตั้ง (หลังบ้าน → ตั้งค่า → เอฟเฟคเทศกาล)
 * ลูกค้าเลือกเอฟเฟคอื่นหรือปิดได้จากปุ่ม ✨ (จำไว้ในเบราว์เซอร์)
 */
export default function FestiveEffects({ config }: { config?: EffectsConfig | null }) {
    const cfg = config ?? DEFAULT_EFFECTS;
    const choice = useSyncExternalStore(subscribe, readChoice, () => "auto" as Choice);
    const [open, setOpen] = useState(false);
    // วันที่ของเครื่องลูกค้า (ฝั่งเซิร์ฟเวอร์ไม่แสดง เพื่อไม่ให้ HTML ไม่ตรงกัน)
    const today = useSyncExternalStore(
        noop,
        () => scheduledEffect(cfg),
        () => null,
    );

    if (!cfg.enabled) return null;
    const active: EffectKey | null =
        choice === "off" ? null : choice === "auto" || !cfg.allow_customer ? (today?.effect ?? null) : choice;

    return (
        <>
            {active && <FestiveCanvas key={active} effect={active} />}
            {cfg.allow_customer && (
                <div className="fixed bottom-24 left-4 z-50 lg:bottom-6">
                    {/* Popover กลาง (components/ui/overlay/popover.tsx): Esc/คลิกข้างนอกปิดได้ */}
                    <Popover
                        open={open}
                        onOpenChange={setOpen}
                        side="top"
                        align="start"
                        label="เลือกเอฟเฟค"
                        className="w-64 p-3"
                        trigger={
                            <button
                                type="button"
                                aria-label="เลือกเอฟเฟคหน้าเว็บ"
                                className="grid size-11 place-items-center rounded-full border border-border bg-card/90 text-primary shadow-lg backdrop-blur transition hover:scale-105"
                            >
                                <Sparkles className="size-5" aria-hidden="true" />
                            </button>
                        }
                    >
                        <div className="mb-2 flex items-center justify-between">
                            <p className="text-sm font-medium">เอฟเฟคหน้าเว็บ</p>
                            <PopoverClose
                                className="grid size-7 place-items-center rounded-full hover:bg-muted"
                                aria-label="ปิด"
                            >
                                <X className="size-4" aria-hidden="true" />
                            </PopoverClose>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5 text-xs">
                            <Opt current={choice} value="auto" onPick={writeChoice}>
                                🗓️ ตามเทศกาล{today ? ` (${today.label})` : ""}
                            </Opt>
                            <Opt current={choice} value="off" onPick={writeChoice}>
                                🚫 ปิดเอฟเฟค
                            </Opt>
                            {EFFECT_LIST.map((e) => (
                                <Opt key={e.key} current={choice} value={e.key} onPick={writeChoice}>
                                    {e.emoji} {e.label}
                                </Opt>
                            ))}
                        </div>
                    </Popover>
                </div>
            )}
        </>
    );
}

function Opt({
    current,
    value,
    onPick,
    children,
}: {
    current: Choice;
    value: Choice;
    onPick: (c: Choice) => void;
    children: React.ReactNode;
}) {
    return (
        <button
            type="button"
            aria-pressed={current === value}
            onClick={() => onPick(value)}
            className={cn(
                "rounded-lg border px-2 py-1.5 text-left transition",
                current === value ? "border-primary bg-primary/10 text-primary" : "border-border hover:bg-muted",
            )}
        >
            {children}
        </button>
    );
}
