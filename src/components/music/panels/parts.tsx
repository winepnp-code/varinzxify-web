"use client";

import { EyeOff, Pause, Play, SkipBack, SkipForward, Volume1, Volume2, VolumeX, X } from "lucide-react";
import { useEffect, useState } from "react";

import { PopoverClose } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import type { AudioStatus } from "../use-audio";
import { VOLUME_LOCKED_TEXT } from "../volume-lock";

/**
 * ชิ้นส่วนที่แผงเพลงทุกแบบใช้ร่วมกัน (panels/*.tsx) ← เลือกแบบใน panels/registry.ts
 * แผงอยู่ใน Popover ของชุด UI (instrument-widget.tsx) → เปิดเมื่อไหร่ค่อย mount (ฟังเวลาเพลงเฉพาะตอนเปิด)
 */
export interface PanelProps {
    instrument: string;
    title: string;
    status: AudioStatus;
    volume: number;
    /** ตัว <audio> สำหรับแถบเวลา · null = เมโลดี้ในตัว (ไม่มีเวลา) */
    media: (() => HTMLAudioElement | null) | null;
    onToggle: () => void;
    onVolume: (v: number) => void;
    onSeek: (sec: number) => void;
    /** เปลี่ยนเพลง -1/+1 · ไม่ส่ง = มีเพลงเดียว */
    onSkip?: (step: number) => void;
    /** true = เครื่องล็อกเสียงไว้ที่ปุ่มข้างเครื่อง (iPhone + ไฟล์เสียง) → แสดงคำแนะนำแทนแถบเสียง ← volume-lock.ts */
    volumeLocked?: boolean;
    /** ไม่ส่ง = ไม่มีปุ่มซ่อน (พรีวิวหลังบ้าน) */
    onHide?: () => void;
}

export const STATUS_TEXT: Record<AudioStatus, string> = {
    idle: "พร้อมเล่น",
    paused: "พักเพลงอยู่",
    loading: "กำลังโหลดเพลง…",
    playing: "กำลังเล่น",
    error: "เล่นไฟล์เสียงไม่ได้",
};

export const isActive = (s: AudioStatus) => s === "playing" || s === "loading";

/** ข้อความสถานะ (โปรแกรมอ่านหน้าจอได้ยินเมื่อเปลี่ยน) */
export function StatusText({ status, className }: { status: AudioStatus; className?: string }) {
    return (
        <span
            role="status"
            className={cn(
                "block text-xs",
                status === "error" ? "text-destructive" : "text-muted-foreground",
                className,
            )}
        >
            {STATUS_TEXT[status]}
        </span>
    );
}

/** ปุ่ม × ย่อแผง (เพลงเล่นต่อ) */
export function CloseButton({ className }: { className?: string }) {
    return (
        <PopoverClose asChild>
            <button
                type="button"
                aria-label="ย่อแผงเพลง (เพลงเล่นต่อ)"
                className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground",
                    className,
                )}
            >
                <X className="size-4" aria-hidden="true" />
            </button>
        </PopoverClose>
    );
}

/** ปุ่มเล่น/พักแบบวงกลม (แผงแบบเครื่องเล่น) */
export function RoundPlay({
    status,
    onToggle,
    size = "md",
    className,
}: {
    status: AudioStatus;
    onToggle: () => void;
    size?: "md" | "lg";
    className?: string;
}) {
    const on = isActive(status);
    const Icon = on ? Pause : Play;
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-pressed={on}
            aria-label={on ? "พักเพลง" : status === "error" ? "ลองเล่นอีกครั้ง" : "เล่นเพลง"}
            className={cn(
                "grid shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-md transition hover:brightness-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                size === "lg" ? "size-14" : "size-11",
                className,
            )}
        >
            <Icon className={cn(size === "lg" ? "size-6" : "size-5", !on && "translate-x-px")} aria-hidden="true" />
        </button>
    );
}

/** ปุ่มเพลงก่อนหน้า/ถัดไป (มีหลายเพลงเท่านั้น) */
export function TrackButton({ step, onSkip }: { step: -1 | 1; onSkip?: (step: number) => void }) {
    if (!onSkip) return null;
    const Icon = step < 0 ? SkipBack : SkipForward;
    return (
        <button
            type="button"
            onClick={() => onSkip(step)}
            aria-label={step < 0 ? "เพลงก่อนหน้า" : "เพลงถัดไป"}
            className="grid size-11 shrink-0 place-items-center rounded-full text-foreground/75 transition hover:bg-foreground/10 hover:text-foreground active:scale-95"
        >
            <Icon className="size-5" aria-hidden="true" />
        </button>
    );
}

/** แถบระดับเสียง */
export function VolumeRow({
    volume,
    onVolume,
    locked,
    className,
}: {
    volume: number;
    onVolume: (v: number) => void;
    locked?: boolean;
    className?: string;
}) {
    if (locked)
        return (
            <p className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
                <Volume2 className="size-4 shrink-0" aria-hidden="true" />
                {VOLUME_LOCKED_TEXT}
            </p>
        );
    const Icon = volume === 0 ? VolumeX : volume < 50 ? Volume1 : Volume2;
    return (
        <label className={cn("flex items-center gap-2 text-xs text-muted-foreground", className)}>
            <Icon className="size-4 shrink-0" aria-hidden="true" />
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
    );
}

/** ปุ่ม "ซ่อนปุ่มเพลง" (หยุดเพลง + เอาปุ่มออก เปิดกลับได้จากเมนูหน้าร้าน) */
export function HideButton({ onHide }: { onHide?: () => void }) {
    if (!onHide) return null;
    return (
        <button
            type="button"
            onClick={onHide}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-xs text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
            <EyeOff className="size-3.5" aria-hidden="true" /> ปิดเพลงและซ่อนปุ่ม
        </button>
    );
}

/** 83 → "1:23" */
export const clock = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

/** เวลาเพลงปัจจุบัน/ความยาว (ฟัง timeupdate เฉพาะตอนแผงเปิด) */
export function useProgress(media: PanelProps["media"], status: AudioStatus) {
    const [t, setT] = useState({ current: 0, duration: 0 });
    useEffect(() => {
        const a = media?.();
        if (!a) return;
        const read = () => setT({ current: a.currentTime, duration: Number.isFinite(a.duration) ? a.duration : 0 });
        read();
        a.addEventListener("timeupdate", read);
        a.addEventListener("durationchange", read);
        a.addEventListener("loadedmetadata", read);
        return () => {
            a.removeEventListener("timeupdate", read);
            a.removeEventListener("durationchange", read);
            a.removeEventListener("loadedmetadata", read);
        };
        // <audio> ถูกสร้างตอนกดเล่นครั้งแรก → ผูกใหม่เมื่อสถานะเปลี่ยน
    }, [media, status]);
    return t;
}

/**
 * แถบเวลาเพลง + เวลา (ลากเพื่อเลื่อนได้) · เมโลดี้ในตัว = ข้อความแทน
 * remain = แสดงเวลาที่เหลือ (−1:20) แบบเครื่องเล่นในมือถือ
 */
export function ProgressRow({
    media,
    status,
    onSeek,
    remain = false,
    className,
}: Pick<PanelProps, "media" | "status" | "onSeek"> & { remain?: boolean; className?: string }) {
    const { current, duration } = useProgress(media, status);
    if (!media)
        return (
            <p className={cn("flex items-center gap-1.5 text-[11px] text-muted-foreground", className)}>
                <span className="vz-melody-dot size-1.5 rounded-full bg-primary" aria-hidden="true" />
                เมโลดี้ในตัว · เล่นวนต่อเนื่อง
            </p>
        );
    return (
        <div className={cn("space-y-0.5", className)}>
            <input
                type="range"
                min={0}
                max={duration || 1}
                step={0.1}
                value={Math.min(current, duration || 1)}
                disabled={!duration}
                aria-label="ตำแหน่งเพลง"
                aria-valuetext={`${clock(current)} จาก ${clock(duration)}`}
                onChange={(e) => onSeek(Number(e.target.value))}
                className="vz-seek h-1 w-full accent-primary disabled:opacity-50"
            />
            <div className="flex justify-between text-[10px] tabular-nums text-muted-foreground">
                <span>{clock(current)}</span>
                <span>{duration ? (remain ? `−${clock(duration - current)}` : clock(duration)) : "--:--"}</span>
            </div>
        </div>
    );
}
