"use client";

import { Ban, RotateCcw, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useState, useSyncExternalStore } from "react";

import { Popover, PopoverClose } from "@/components/ui/overlay";
import { useSitePath } from "@/lib/use-site-path";
import { cn } from "@/lib/utils";

import CelebrateLayer from "./celebrate-layer";
import {
    DEFAULT_EFFECTS,
    EFFECT_LIST,
    type EffectKey,
    type EffectsConfig,
    hasAnyEffect,
    scheduledEffect,
} from "./effects-data";
import StorePattern from "./store-pattern";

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
// ผู้ช่วยหน้าเว็บ (public/assistant/widget.js) เปลี่ยนค่าแล้วส่ง event "vzx-effect-change" มา → วาดใหม่ทันที
const subscribe = (l: () => void) => {
    listeners.add(l);
    window.addEventListener("vzx-effect-change", l);
    window.addEventListener("storage", l);
    return () => {
        listeners.delete(l);
        window.removeEventListener("vzx-effect-change", l);
        window.removeEventListener("storage", l);
    };
};

/** สถานะเอฟเฟคที่ใช้ร่วมกันระหว่างตัววาด (FestiveEffects) กับปุ่มเลือก (EffectsButton) */
function useEffectsView(config: EffectsConfig | null | undefined, homePath: string) {
    const cfg = config ?? DEFAULT_EFFECTS;
    const path = useSitePath();
    const choice = useSyncExternalStore(subscribe, readChoice, () => "auto" as Choice);
    const minute = useSyncExternalStore(subscribeClock, readMinute, () => null);
    const today = minute === null ? null : scheduledEffect(cfg, new Date(minute * 60_000));

    const visible = hasAnyEffect(cfg) && !(cfg.scope === "home" && path !== homePath);
    const fallback = cfg.floating?.enabled ? cfg.floating.effect : null;
    const storeEffect = (cfg.enabled ? (cfg.manual_effect ?? today?.effect) : null) ?? fallback;
    const off = cfg.allow_customer && choice === "off";
    const active = !cfg.allow_customer || choice === "auto" ? storeEffect : choice === "off" ? null : choice;
    return { cfg, choice, visible, off, active };
}

/**
 * ของตกแต่งหน้าร้านทั้งหมด (หลังบ้าน → หน้าร้าน → ตกแต่งร้าน)
 *   ลายพื้นหลัง (store-pattern.tsx) + ลายลอย/เทศกาล/คลิก/ตามเมาส์ (festive-canvas.tsx) + ฉลองตอนซื้อสำเร็จ (celebrate-layer.tsx)
 * ลูกค้าเลือกเอฟเฟคอื่นหรือปิดได้จาก EffectsButton (จำไว้ในเบราว์เซอร์)
 */
export default function FestiveEffects({ config, homePath }: { config?: EffectsConfig | null; homePath: string }) {
    const { cfg, visible, off, active } = useEffectsView(config, homePath);
    if (off) return null;
    return (
        <>
            {visible && cfg.background?.enabled && <StorePattern background={cfg.background} style={cfg.style} />}
            {visible && (active || cfg.click?.enabled || cfg.trail?.enabled) && (
                <FestiveCanvas effect={active} style={cfg.style} click={cfg.click} trail={cfg.trail} />
            )}
            {/* ฉลองได้ทุกหน้า แม้ตั้งให้ลายลอยแสดงเฉพาะหน้าแรก (หน้าชำระเงิน/กระเป๋าเงินไม่ใช่หน้าแรก) */}
            {cfg.celebrate && <CelebrateLayer config={cfg.celebrate} style={cfg.style} />}
        </>
    );
}

/**
 * ปุ่มลอย "เลือกเอฟเฟคหน้าเว็บ" (แสดงเมื่อแอดมินเปิด allow_customer)
 * ตำแหน่งจอ/ซ่อน-แสดง จัดโดย components/layout/floating-dock.tsx ← app/(main)/layout.tsx
 */
export function EffectsButton({ config, homePath }: { config?: EffectsConfig | null; homePath: string }) {
    const { cfg, choice, visible } = useEffectsView(config, homePath);
    const [open, setOpen] = useState(false);
    if (!visible || !cfg.allow_customer) return null;
    return (
        // Popover กลาง (components/ui/overlay/popover.tsx): Esc/คลิกข้างนอกปิดได้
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
                <PopoverClose className="grid size-7 place-items-center rounded-full hover:bg-muted" aria-label="ปิด">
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
