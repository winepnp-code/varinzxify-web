"use client";

import { Disc3, Pause, Play, VolumeX } from "lucide-react";

import { Loader } from "@/components/ui/loaders/loader";

import { type MusicSkinProps, toggleLabel } from "./types";

/**
 * แบบ "การ์ดวิดีโอ" (หน้าตาเดิมของ v1): แถบชื่อเพลง + ปุ่มเล่น ใต้วิดีโอที่เปิดค้างตลอด
 * (registry ตั้ง alwaysVideo: true → video-popup แสดงตลอดแม้หยุดเพลง)
 */
export default function CardSkin(props: MusicSkinProps) {
    const { playing, waiting, loading, title, onToggle } = props;
    const label = toggleLabel(props);
    return (
        <div className="flex w-[13.5rem] items-center gap-2 rounded-2xl bg-card/95 p-1.5 pl-3 shadow-xl ring-1 ring-border backdrop-blur">
            <Disc3 className="vz-music-spin size-4 shrink-0" style={{ color: "var(--vz-note)" }} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{title}</span>
            <button
                type="button"
                onClick={onToggle}
                aria-label={label}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition hover:bg-primary/90 active:scale-95"
            >
                {loading ? (
                    <Loader size="sm" inline tone="current" label="กำลังโหลดเพลง" />
                ) : waiting ? (
                    <VolumeX className="size-4" aria-hidden="true" />
                ) : playing ? (
                    <Pause className="size-4" aria-hidden="true" />
                ) : (
                    <Play className="size-4" aria-hidden="true" />
                )}
            </button>
        </div>
    );
}
