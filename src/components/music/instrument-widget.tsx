"use client";

import { EyeOff, Pause, Play, Volume1, Volume2, VolumeX, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Loader } from "@/components/ui/loaders/loader";
import { Popover, PopoverClose } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { findInstrument, instrumentSrc } from "./instruments";
import type { AudioStatus } from "./use-audio";

/**
 * ปุ่มเครื่องดนตรี 58px + แผงเล็ก (หน้าตาล้วน ไม่รู้จักตัวเล่น)
 * ใช้ที่: instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (พรีวิวกดเล่นได้)
 * - ย่อ: เห็นเฉพาะรูปเครื่องดนตรี · กด → แผง (ชื่อเพลง ปุ่มเล่น/พัก แถบเสียง ปุ่มซ่อน) ใช้ Popover ของชุด UI
 * - ปุ่ม × = ย่อแผง เพลงเล่นต่อ · "ซ่อนปุ่มเพลง" = หยุดเพลงและเอาปุ่มออก (onHide)
 * - แอนิเมชัน (โยก + โน้ตลอย) อ่าน data-playing บนกล่องแม่ .vz-music → music.css
 *   กล่องแม่ต้องตั้ง data-playing="true" เฉพาะตอนมีเสียงจริง
 */
export function InstrumentWidget({
    instrument,
    title,
    status,
    volume,
    notes,
    side,
    onToggle,
    onVolume,
    onHide,
}: {
    instrument: string;
    title: string;
    status: AudioStatus;
    volume: number;
    /** แสดงโน้ต ♪ ♫ ลอยตอนเล่น */
    notes: boolean;
    /** ปุ่มอยู่มุมไหน → แผงชิดด้านเดียวกัน */
    side: "left" | "right";
    onToggle: () => void;
    onVolume: (v: number) => void;
    /** ไม่ส่ง = ไม่มีปุ่มซ่อน (เช่นพรีวิวหลังบ้าน) */
    onHide?: () => void;
}) {
    const [open, setOpen] = useState(false);
    const info = findInstrument(instrument);
    const playing = status === "playing";
    const busy = status === "loading";
    const VolumeIcon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
    const statusText = {
        idle: "พร้อมเล่น",
        paused: "พักเพลงอยู่",
        loading: "กำลังโหลดเพลง…",
        playing: "กำลังเล่น",
        error: "เล่นไฟล์เสียงไม่ได้",
    }[status];

    return (
        <Popover
            open={open}
            onOpenChange={setOpen}
            side="top"
            align={side === "right" ? "end" : "start"}
            label="กล่องเพลงประจำร้าน"
            className="w-64 p-3"
            trigger={
                <button
                    type="button"
                    aria-label={open ? "ย่อกล่องเพลง" : `เปิดกล่องเพลง: ${title}`}
                    className="vz-instr-btn group relative grid size-[58px] place-items-center rounded-[1.35rem] transition active:scale-95"
                >
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปเล็ก 15 KB ใน public/ ไม่ต้องย่อซ้ำ */}
                    <img
                        src={instrumentSrc(info.key)}
                        alt=""
                        width={48}
                        height={48}
                        draggable={false}
                        className="vz-instr-art size-12 object-contain"
                    />
                    {notes && (
                        <span className="pointer-events-none absolute inset-0" aria-hidden="true">
                            <span className="vz-instr-note">♪</span>
                            <span className="vz-instr-note">♫</span>
                        </span>
                    )}
                    {busy && (
                        <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-card shadow ring-1 ring-border">
                            <Loader size="sm" inline label="กำลังโหลดเพลง" />
                        </span>
                    )}
                    {status === "error" && (
                        <span
                            className="absolute -right-0.5 -top-0.5 size-3 rounded-full bg-destructive ring-2 ring-card"
                            aria-hidden="true"
                        />
                    )}
                </button>
            }
        >
            <div className="flex items-center gap-3">
                <span className="vz-instr-tile grid size-11 shrink-0 place-items-center rounded-xl" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element -- รูปเดียวกับปุ่ม (แคชแล้ว) */}
                    <img src={instrumentSrc(info.key)} alt="" className="size-9 object-contain" />
                </span>
                <span className="min-w-0 flex-1">
                    <strong className="block truncate text-sm font-semibold" title={title}>
                        {title}
                    </strong>
                    <span
                        role="status"
                        className={cn(
                            "block text-xs",
                            status === "error" ? "text-destructive" : "text-muted-foreground",
                        )}
                    >
                        {statusText}
                    </span>
                </span>
                <PopoverClose asChild>
                    <button
                        type="button"
                        aria-label="ย่อแผงเพลง (เพลงเล่นต่อ)"
                        className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
                    >
                        <X className="size-4" aria-hidden="true" />
                    </button>
                </PopoverClose>
            </div>

            <Button type="button" className="mt-3 w-full rounded-xl" onClick={onToggle} aria-pressed={playing}>
                {playing || busy ? (
                    <Pause className="size-4" aria-hidden="true" />
                ) : (
                    <Play className="size-4" aria-hidden="true" />
                )}
                {playing || busy ? "พักเพลง" : status === "error" ? "ลองเล่นอีกครั้ง" : "เล่นเพลง"}
            </Button>

            <label className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                <VolumeIcon className="size-4 shrink-0" aria-hidden="true" />
                <span className="sr-only">ระดับเสียง</span>
                <input
                    type="range"
                    min={0}
                    max={100}
                    value={volume}
                    onChange={(e) => onVolume(Number(e.target.value))}
                    className="h-1.5 min-w-0 flex-1 accent-primary"
                />
                <span className="w-9 text-right tabular-nums">{volume}%</span>
            </label>

            {onHide && (
                <button
                    type="button"
                    onClick={() => {
                        setOpen(false);
                        onHide();
                    }}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
                >
                    <EyeOff className="size-3.5" aria-hidden="true" /> ซ่อนปุ่มเพลง
                </button>
            )}
        </Popover>
    );
}
