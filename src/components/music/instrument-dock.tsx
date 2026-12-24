"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import { ChevronDown, Music2 } from "lucide-react";
import { useEffect, useRef } from "react";

import { toast } from "@/components/ui/overlay";
import { musicColors } from "@/lib/music-look";
import { parseAudioLink } from "@/lib/validators/music";

import { bumpArt } from "./art/instrument-art";
import { InstrumentWidget } from "./instrument-widget";
import { resolveMelody } from "./melodies";
import {
    musicPausedByCustomer,
    PAUSED_KEY,
    setMusicFolded,
    setMusicHidden,
    useMusicFolded,
    useMusicHidden,
    writePref,
} from "./music-prefs";
import { useAudio } from "./use-audio";
import { volumeLocked } from "./volume-lock";

// การแตะที่เบราว์เซอร์ยอมให้เปิดเสียง (iPhone นับ touchend/click ไม่นับ pointerdown)
const GESTURES = ["touchend", "click", "keydown"] as const;

/**
 * กล่องเพลงแบบเครื่องดนตรี บนหน้าร้าน ← music-dock.tsx เลือกให้เมื่อ config.source เป็น "file" หรือ "melody"
 * - เล่นเองตาม config.autoplay (มือถือ = เริ่มตอนแตะจอครั้งแรก) หรือลูกค้ากดปุ่ม · file = ไฟล์เสียงจากลิงก์ (ไม่มีวิดีโอ) · melody = เมโลดี้ในตัว (melodies.ts)
 * - เมโลดี้ในตัว: ภาพเครื่องดนตรีเด้งตามโน้ต (bumpArt)
 * - ตัวเล่นตัวเดียว (use-audio.ts) อยู่ใน (main)/layout.tsx → เปลี่ยนหน้าแล้วเพลงเล่นต่อ
 * - onPage = false (หน้าที่แอดมินไม่ได้เลือก) → ซ่อนปุ่มและพักเพลง
 * - ลูกค้า "พับเก็บ" (ปุ่ม ˅ มุมกล่อง) → เหลือปุ่มโน้ตเล็กๆ เพลงเล่นต่อจนกว่าจะกดหยุดเอง · กดปุ่มโน้ต = กางกลับ (จำไว้ในเครื่อง)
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
    const folded = useMusicFolded();
    const rootRef = useRef<HTMLDivElement>(null);
    const melodyMode = config.source === "melody";
    const src = !melodyMode && config.audio_url ? parseAudioLink(config.audio_url) : null;
    const audio = useAudio({
        src,
        loop: config.loop,
        defaultVolume: config.default_volume,
        melody: melodyMode ? resolveMelody(config.melody, config.instrument) : null,
        onNote: () => bumpArt(rootRef.current),
    });
    const visible = onPage && !hidden;

    // ออกไปหน้าที่ไม่เปิดเพลง / ลูกค้าซ่อนปุ่ม → พักเพลง
    useEffect(() => {
        if (!visible) audio.pause();
        // pause() ไม่เปลี่ยนตัวตนที่มีผล ผูกกับ visible อย่างเดียว
    }, [visible]);

    // เล่นเอง (หลังบ้าน "เล่นเองเมื่อเปิดเว็บ" = config.autoplay) · ลูกค้าเคยกดหยุด = ไม่เล่นเอง
    // ลองเล่นทันที → เบราว์เซอร์ไม่ยอม (iPhone/มือถือห้ามมีเสียงก่อนแตะจอ) = รอแตะหน้าเว็บครั้งแรกแล้วเล่น
    const autoTried = useRef(false);
    const playRef = useRef(audio.play);
    playRef.current = audio.play;
    useEffect(() => {
        if (!visible || autoTried.current || config.autoplay === false || musicPausedByCustomer()) return;
        autoTried.current = true;
        let done = false;
        let started = false;
        let askId: number | null = null;
        const stop = () => {
            done = true;
            GESTURES.forEach((name) => document.removeEventListener(name, onGesture, true));
            if (askId !== null) toast.dismiss(askId);
            askId = null;
        };
        const finish = (ok: boolean) => {
            if (!ok) return false;
            started = true;
            stop();
            return true;
        };
        function onGesture(e: Event) {
            // แตะที่กล่องเพลงเอง → ให้ปุ่มในกล่องจัดการ (กันเล่นแล้วถูกปุ่มหยุดทันที)
            if (done || rootRef.current?.contains(e.target as Node)) return stop();
            // เรียก play ตรงในจังหวะแตะ (Safari นับเฉพาะ touchend/click/keydown) · ได้เสียงแล้วค่อยเลิกรอ
            void playRef.current().then(finish);
        }
        void playRef.current().then((ok) => {
            if (finish(ok) || done) return;
            GESTURES.forEach((name) => document.addEventListener(name, onGesture, { capture: true, passive: true }));
            // ขออนุญาตเปิดเสียง (iPhone ต้องให้ลูกค้ากดเอง) → ปุ่มใน toast (components/ui/overlay) = การกดจริง เปิดเสียงได้แน่นอน
            askId = toast("เปิดเพลงประจำร้านไหม?", {
                description: "เครื่องของคุณต้องให้กดอนุญาตก่อนถึงจะมีเสียง",
                duration: 20000,
                action: {
                    label: "🎵 เปิดเพลง",
                    onClick: () => {
                        askId = null; // toast ปิดตัวเองหลังกด
                        void playRef.current().then(finish);
                    },
                },
            });
        });
        return () => {
            stop();
            // ยังไม่ได้เล่น (เช่น React โหมด dev รัน effect ซ้ำ / ซ่อนกล่องก่อน) → ให้ลองใหม่รอบหน้าได้
            if (!started) autoTried.current = false;
        };
        // ทำครั้งเดียวต่อการเปิดเว็บ (autoTried) เมื่อกล่องขึ้นบนหน้าที่เปิดเพลง
    }, [visible]);

    /** ปุ่มเล่น/หยุด: จำไว้ว่าลูกค้าหยุดเอง → รอบหน้าไม่เล่นเอง */
    const toggle = () => {
        const stopping = audio.status === "playing" || audio.status === "loading";
        writePref(PAUSED_KEY, stopping ? "1" : null);
        audio.toggle();
    };

    if ((!src && !melodyMode) || !visible) return null;
    const side = config.position === "bottom-right" ? "right" : "left";
    const playing = audio.status === "playing";

    return (
        <div
            ref={rootRef}
            role="region"
            aria-label="กล่องเพลงประจำร้าน"
            data-playing={playing}
            data-still={still}
            style={musicColors(config)}
            className={className}
        >
            {folded ? (
                // พับเก็บ: ปุ่มโน้ตเล็กๆ (เพลงยังเล่นอยู่ = โน้ตเด้งตาม music.css .vz-instr-mini)
                <button
                    type="button"
                    onClick={() => setMusicFolded(false)}
                    aria-label={playing ? "กางกล่องเพลง (กำลังเล่นเพลง)" : "กางกล่องเพลง"}
                    className="vz-instr-btn vz-instr-mini grid size-10 place-items-center text-[var(--vz-tint,var(--primary))] transition active:scale-95"
                >
                    <Music2 className="size-[18px]" aria-hidden="true" />
                </button>
            ) : (
                <>
                    <InstrumentWidget
                        instrument={config.instrument}
                        title={config.audio_title || "เพลงประจำร้าน"}
                        panel={config.panel}
                        status={audio.status}
                        volume={audio.volume}
                        media={audio.isMelody ? null : audio.media}
                        notes={config.floating_notes !== false}
                        side={side}
                        still={still}
                        look={musicColors(config)}
                        onToggle={toggle}
                        onVolume={audio.changeVolume}
                        volumeLocked={!audio.isMelody && volumeLocked()}
                        onSeek={audio.seek}
                        onHide={() => {
                            audio.pause();
                            setMusicHidden(true);
                        }}
                    />
                    {/* พับเก็บ: ป้ายเล็กมุมบนด้านในจอ (อีกมุมเป็นปุ่มรูปตาของ floating-dock.tsx) */}
                    <button
                        type="button"
                        onClick={() => setMusicFolded(true)}
                        aria-label="พับเก็บกล่องเพลง (เพลงเล่นต่อ)"
                        className={
                            "absolute -top-2 z-10 grid size-6 place-items-center rounded-full border border-border bg-card/95 text-muted-foreground shadow-md backdrop-blur transition hover:text-foreground " +
                            (side === "right" ? "-left-1" : "-right-1")
                        }
                    >
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                    </button>
                </>
            )}
        </div>
    );
}
