"use client";

import { Music } from "lucide-react";

import { Tip } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";

import { setMusicHidden, useMusicHidden } from "./music-prefs";

/**
 * ปุ่ม "แสดงปุ่มเพลง" ในเมนูหน้าร้าน ← components/layout/site-header.tsx (แถบบน + เมนูมือถือ)
 * ขึ้นเฉพาะเมื่อลูกค้าเคยกด "ซ่อนปุ่มเพลง" (instrument-widget.tsx) · กดแล้วปุ่มเครื่องดนตรีกลับมาทันที
 * variant: icon = ปุ่มกลมในแถบบน · row = แถวในเมนูมือถือ
 */
export function MusicRestore({ variant }: { variant: "icon" | "row" }) {
    const hidden = useMusicHidden();
    if (!hidden) return null;
    const show = () => setMusicHidden(false);

    if (variant === "row")
        return (
            <button
                type="button"
                onClick={show}
                className="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-base hover:bg-muted"
            >
                <Music className="size-4 text-primary" aria-hidden="true" /> แสดงปุ่มเพลง
            </button>
        );

    return (
        <Tip content="แสดงปุ่มเพลง">
            <button
                type="button"
                onClick={show}
                aria-label="แสดงปุ่มเพลง"
                className={cn("hidden size-11 place-items-center rounded-full text-primary hover:bg-muted lg:grid")}
            >
                <Music className="size-5" aria-hidden="true" />
            </button>
        </Tip>
    );
}
