"use client";

import { Music2, VolumeX } from "lucide-react";

import type { CSSProperties } from "react";

import { Loader } from "@/components/ui/loaders/loader";
import { Tip } from "@/components/ui/overlay";

import { type MusicSkinProps, toggleLabel } from "./types";

/** แบบ "แผ่นเสียงหมุน" 56px: รูปปกตรงกลาง หมุนตอนเล่น + ตัวโน้ตลอยขึ้น (สีจาก --vz-note / --vz-disc) */
export default function VinylSkin(props: MusicSkinProps) {
    const { waiting, loading, cover, onToggle } = props;
    const label = toggleLabel(props);
    return (
        <Tip content={label} side="top">
            <button
                type="button"
                onClick={onToggle}
                aria-label={label}
                className="relative grid size-14 place-items-center rounded-full shadow-xl ring-1 ring-black/10 transition active:scale-95"
            >
                <span className="vz-music-disc vz-music-spin absolute inset-0 rounded-full" aria-hidden="true">
                    <span className="absolute inset-[30%] overflow-hidden rounded-full bg-card ring-2 ring-black/20">
                        {cover ? (
                            <img src={cover} alt="" className="size-full object-cover" loading="lazy" />
                        ) : (
                            <Music2 className="m-auto mt-[20%] size-3/5" style={{ color: "var(--vz-note)" }} />
                        )}
                    </span>
                </span>
                {/* ตัวโน้ตลอยขึ้นตอนเล่น */}
                {["♪", "♫"].map((n, i) => (
                    <span
                        key={n}
                        aria-hidden="true"
                        className="vz-music-float absolute -top-1 text-base font-bold"
                        style={{ "--i": i, left: i ? "62%" : "18%" } as CSSProperties}
                    >
                        {n}
                    </span>
                ))}
                {loading && (
                    <span className="absolute inset-0 grid place-items-center rounded-full bg-card/70">
                        <Loader size="sm" inline label="กำลังโหลดเพลง" />
                    </span>
                )}
                {waiting && (
                    <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                        <VolumeX className="size-3" aria-hidden="true" />
                    </span>
                )}
            </button>
        </Tip>
    );
}
