"use client";

import { Ban, RotateCcw, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";

import { Popover, PopoverClose } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { DEFAULT_EFFECTS, EFFECT_LIST, type EffectKey, type EffectsConfig, scheduledEffect } from "./effects-data";

// โหลดตัววาดเฉพาะเมื่อมีเอฟเฟคที่ต้องแสดง (หน้าเว็บปกติไม่ต้องโหลดโค้ดนี้)
const FestiveCanvas = dynamic(() => import("./festive-canvas"), { ssr: false });

const KEY = "vzx-effect";
type Choice = "auto" | "off" | EffectKey;

const listeners = new Set<() => void>();
const readChoice = (): Choice => {
    const stored = window.localStorage.getItem(KEY);
    if (stored === "off") return stored;
    return EFFECT_LIST.find(({ key }) => key === stored)?.key ?? "auto";
};
function writeChoice(c: Choice) {
    if (c === "auto") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, c);
    listeners.forEach((l) => l());
}
const subscribeClock = (onChange: () => void) => {
    const timer = window.setInterval(onChange, 30_000);
    return () => window.clearInterval(timer);
};
const readMinute = () => Math.floor(Date.now() / 60_000);
const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
};

/**
 * เอฟเฟคเทศกาล: เปิดเองตามปฏิทินที่แอดมินตั้ง (หลังบ้าน → ตั้งค่า → เอฟเฟคเทศกาล)
 * ลูกค้าเลือกเอฟเฟคอื่นหรือปิดได้จากเมนู (จำไว้ในเบราว์เซอร์)
 */
export default function FestiveEffects({ config, homePath }: { config?: EffectsConfig | null; homePath: string }) {
    const cfg = config ?? DEFAULT_EFFECTS;
    const path = usePathname();
    const choice = useSyncExternalStore(subscribe, readChoice, () => "auto" as Choice);
    const [open, setOpen] = useState(false);
    const minute = useSyncExternalStore(subscribeClock, readMinute, () => null);
    const today = minute === null ? null : scheduledEffect(cfg, new Date(minute * 60_000));

    if (cfg.scope === "home" && path !== homePath) return null;
    const hasEffects = cfg.enabled || cfg.floating?.enabled || cfg.click?.enabled || cfg.trail?.enabled;
    if (!hasEffects) return null;
    const fallback = cfg.floating?.enabled ? cfg.floating.effect : null;
    const storeEffect = (cfg.enabled ? (cfg.manual_effect ?? today?.effect) : null) ?? fallback;
    const off = cfg.allow_customer && choice === "off";
    const active = !cfg.allow_customer || choice === "auto" ? storeEffect : choice === "off" ? null : choice;

    return (
        <>
            {!off && (active || cfg.click?.enabled || cfg.trail?.enabled) && (
                <FestiveCanvas effect={active} style={cfg.style} click={cfg.click} trail={cfg.trail} />
            )}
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
                        <div className="grid max-h-[50dvh] grid-cols-2 gap-1.5 overflow-y-auto text-xs">
                            <Opt current={choice} value="auto" onPick={writeChoice}>
                                <RotateCcw className="mr-1 inline size-3" aria-hidden="true" />
                                คืนค่าตามร้าน
                            </Opt>
                            <Opt current={choice} value="off" onPick={writeChoice}>
                                <Ban className="mr-1 inline size-3" aria-hidden="true" />
                                ปิดเอฟเฟค
                            </Opt>
                            {EFFECT_LIST.map((e) => (
                                <Opt key={e.key} current={choice} value={e.key} onPick={writeChoice}>
                                    {e.label}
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
