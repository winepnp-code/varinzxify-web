"use client";

import { Pause, Play, VolumeX } from "lucide-react";

import type { CSSProperties } from "react";

import { Loader } from "@/components/ui/loaders/loader";

import { type MusicSkinProps, toggleLabel } from "./types";

/** แบบ "แถบเล็ก" สูง 40px: ปุ่มเล่น + ชื่อเพลง + equalizer 3 แท่ง (สีจาก --vz-note) */
export default function PillSkin(props: MusicSkinProps) {
    const { playing, waiting, loading, title, onToggle } = props;
    const label = toggleLabel(props);
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-label={label}
            className="flex h-10 max-w-56 items-center gap-2 rounded-full bg-card/95 py-1 pl-1 pr-3 text-xs font-medium shadow-lg ring-1 ring-border backdrop-blur transition active:scale-95"
        >
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                {loading ? (
                    <Loader size="sm" inline tone="current" label="กำลังโหลดเพลง" />
                ) : waiting ? (
                    <VolumeX className="size-4" aria-hidden="true" />
                ) : playing ? (
                    <Pause className="size-4" aria-hidden="true" />
                ) : (
                    <Play className="size-4" aria-hidden="true" />
                )}
            </span>
            <span className="truncate">{waiting ? "แตะเพื่อเปิดเสียง" : title}</span>
            <span className="vz-music-eq flex h-3.5 shrink-0 items-end gap-0.5" aria-hidden="true">
                {[0, 1, 2].map((i) => (
                    <i key={i} style={{ "--i": i } as CSSProperties} />
                ))}
            </span>
        </button>
    );
}
