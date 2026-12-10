"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import { useEffect } from "react";

import { musicColors } from "@/lib/music-look";
import { parseAudioLink } from "@/lib/validators/music";

import { InstrumentWidget } from "./instrument-widget";
import { setMusicHidden, useMusicHidden } from "./music-prefs";
import { useAudio } from "./use-audio";

/**
 * กล่องเพลงแบบเครื่องดนตรี (แหล่ง "file") บนหน้าร้าน ← music-dock.tsx เลือกให้เมื่อ config.source === "file"
 * - ลูกค้ากดเล่นเอง (ไม่เล่นอัตโนมัติ) · เล่นเฉพาะไฟล์เสียงจากลิงก์ ไม่มีวิดีโอ
 * - ตัวเล่นตัวเดียว (use-audio.ts) อยู่ใน (main)/layout.tsx → เปลี่ยนหน้าแล้วเพลงเล่นต่อ
 * - onPage = false (หน้าที่แอดมินไม่ได้เลือก) → ซ่อนปุ่มและพักเพลง
 * - ลูกค้า "ซ่อนปุ่มเพลง" → หยุดเพลง จำไว้ในเครื่อง เปิดกลับได้จากปุ่มในเมนูหน้าร้าน (music-restore.tsx)
 */
export default function InstrumentDock({
    config,
    onPage,
    still,
    className,
}: {
    config: MusicSettings;
    onPage: boolean;
    /** หยุดแอนิเมชัน (แท็บถูกซ่อน / แอดมินปิดการเคลื่อนไหว) */
    still: boolean;
    /** ตำแหน่งมุมจอ (คิดใน music-dock.tsx ให้หลบปุ่มอื่น) */
    className: string;
}) {
    const hidden = useMusicHidden();
    const src = config.audio_url ? parseAudioLink(config.audio_url) : null;
    const audio = useAudio({ src, loop: config.loop, defaultVolume: config.default_volume });
    const visible = onPage && !hidden;

    // ออกไปหน้าที่ไม่เปิดเพลง / ลูกค้าซ่อนปุ่ม → พักเพลง
    useEffect(() => {
        if (!visible) audio.pause();
        // pause() ไม่เปลี่ยนตัวตนที่มีผล ผูกกับ visible อย่างเดียว
    }, [visible]);

    if (!src || !visible) return null;

    return (
        <div
            role="region"
            aria-label="กล่องเพลงประจำร้าน"
            data-playing={audio.status === "playing"}
            data-still={still}
            style={musicColors(config)}
            className={className}
        >
            <InstrumentWidget
                instrument={config.instrument}
                title={config.audio_title || "เพลงประจำร้าน"}
                status={audio.status}
                volume={audio.volume}
                notes={config.floating_notes !== false}
                side={config.position === "bottom-right" ? "right" : "left"}
                onToggle={audio.toggle}
                onVolume={audio.changeVolume}
                onHide={() => {
                    audio.pause();
                    setMusicHidden(true);
                }}
            />
        </div>
    );
}
