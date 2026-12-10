"use client";

import { Music, VolumeX } from "lucide-react";

import { Loader } from "@/components/ui/loaders/loader";
import { Tip } from "@/components/ui/overlay";

import { type MusicSkinProps, toggleLabel } from "./types";

/** แบบ "ตัวโน้ตเด้ง" 48px: วงกลมเล็กสุด ตัวโน้ตเด้งตอนเล่น (สีจาก --vz-note) */
export default function NoteSkin(props: MusicSkinProps) {
    const { waiting, loading, onToggle } = props;
    const label = toggleLabel(props);
    return (
        <Tip content={label} side="top">
            <button
                type="button"
                onClick={onToggle}
                aria-label={label}
                className="relative grid size-12 place-items-center rounded-full bg-card/95 shadow-lg ring-1 ring-border backdrop-blur transition active:scale-95"
            >
                {loading ? (
                    <Loader size="sm" inline label="กำลังโหลดเพลง" />
                ) : (
                    <Music className="vz-music-bounce size-6" style={{ color: "var(--vz-note)" }} aria-hidden="true" />
                )}
                {/* วงคลื่นเสียงรอบปุ่มตอนเล่น */}
                <span className="vz-music-ring absolute inset-0 rounded-full" aria-hidden="true" />
                {waiting && (
                    <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                        <VolumeX className="size-3" aria-hidden="true" />
                    </span>
                )}
            </button>
        </Tip>
    );
}
