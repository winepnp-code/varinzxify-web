"use client";

import { SkipBack, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import type { RefObject } from "react";

import { Popover, Tip } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { VOLUME_LOCKED_TEXT, volumeLocked } from "./volume-lock";

/**
 * กล่องวิดีโอ YouTube เล็ก (~200px) เด้งขึ้นเหนือปุ่มเพลงตอนเล่น (ข้อกำหนด YouTube: ห้ามซ่อน player ตอนเล่น)
 * ใช้โดย music-dock.tsx · iframe ถูกสร้างใน hostRef ครั้งเดียว (use-youtube.ts) แล้วอยู่ตลอด
 * ปิดกล่อง = หยุดเพลง (ไม่มีการเล่นแบบซ่อนวิดีโอ)
 */
export function VideoPopup({
    open,
    hostRef,
    title,
    waiting,
    hasMany,
    volume,
    closable,
    onSkip,
    onVolume,
    onClose,
}: {
    open: boolean;
    hostRef: RefObject<HTMLDivElement | null>;
    title: string;
    waiting: boolean;
    hasMany: boolean;
    volume: number;
    /** แบบการ์ดเปิดค้างตลอด → ไม่มีปุ่มปิด */
    closable: boolean;
    onSkip: (step: number) => void;
    onVolume: (v: number) => void;
    onClose: () => void;
}) {
    const btn =
        "grid size-8 shrink-0 place-items-center rounded-full transition hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";
    return (
        <div
            className={cn(
                "w-[13.5rem] origin-bottom rounded-2xl bg-card/95 p-1.5 shadow-xl ring-1 ring-border backdrop-blur transition duration-200",
                open ? "scale-100 opacity-100" : "pointer-events-none invisible absolute bottom-0 scale-90 opacity-0",
            )}
            aria-hidden={!open}
        >
            {/* ตัวเล่น YouTube · ปิดการแตะบนวิดีโอ ให้ใช้ปุ่มของกล่องแทน */}
            <div
                ref={hostRef}
                className="pointer-events-none aspect-video w-full overflow-hidden rounded-xl bg-muted [&_iframe]:block [&_iframe]:size-full"
            />
            <div className="mt-1 flex items-center gap-0.5">
                <p className={cn("min-w-0 flex-1 truncate px-1.5 text-xs font-medium", waiting && "text-primary")}>
                    {waiting ? "แตะที่ใดก็ได้เพื่อเปิดเสียงเพลง" : title}
                </p>
                {hasMany && (
                    <>
                        <Tip content="เพลงก่อนหน้า">
                            <button type="button" className={btn} onClick={() => onSkip(-1)} aria-label="เพลงก่อนหน้า">
                                <SkipBack className="size-3.5" aria-hidden="true" />
                            </button>
                        </Tip>
                        <Tip content="เพลงถัดไป">
                            <button type="button" className={btn} onClick={() => onSkip(1)} aria-label="เพลงถัดไป">
                                <SkipForward className="size-3.5" aria-hidden="true" />
                            </button>
                        </Tip>
                    </>
                )}
                <Popover
                    side="top"
                    label="ปรับระดับเสียง"
                    className="w-56"
                    trigger={
                        <button type="button" className={btn} aria-label="ปรับระดับเสียง">
                            {volume === 0 ? (
                                <VolumeX className="size-3.5" aria-hidden="true" />
                            ) : (
                                <Volume2 className="size-3.5" aria-hidden="true" />
                            )}
                        </button>
                    }
                >
                    {/* iPhone ล็อกเสียง YouTube ไว้ที่ปุ่มข้างเครื่อง (volume-lock.ts) → บอกวิธีแทนแถบที่กดแล้วไม่มีผล */}
                    {volumeLocked() ? (
                        <p className="text-sm text-muted-foreground">{VOLUME_LOCKED_TEXT}</p>
                    ) : (
                        <label className="flex items-center gap-3 text-sm">
                            <span className="shrink-0">เสียง</span>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                value={volume}
                                onChange={(e) => onVolume(Number(e.target.value))}
                                className="w-full accent-primary"
                            />
                            <span className="w-8 text-right tabular-nums text-muted-foreground">{volume}</span>
                        </label>
                    )}
                </Popover>
                {closable && (
                    <Tip content="ปิดและหยุดเพลง">
                        <button type="button" className={btn} onClick={onClose} aria-label="ปิดวิดีโอและหยุดเพลง">
                            <X className="size-3.5" aria-hidden="true" />
                        </button>
                    </Tip>
                )}
            </div>
        </div>
    );
}
