"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import { ChevronDown, Music2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { musicColors } from "@/lib/music-look";

import { bumpArt } from "./art/instrument-art";
import { InstrumentWidget } from "./instrument-widget";
import { resolveMelody } from "./melodies";
import {
    musicPausedByCustomer,
    setMusicFolded,
    setMusicHidden,
    setMusicPaused,
    useMusicFolded,
    useMusicHidden,
} from "./music-prefs";
import { resolveSongs } from "./songs";
import { useAudio } from "./use-audio";
import { volumeLocked } from "./volume-lock";

// การแตะที่เบราว์เซอร์ยอมให้เปิดเสียง (iPhone นับ touchend/click ไม่นับ pointerdown)
const GESTURES = ["touchend", "click", "keydown"] as const;

/**
 * กล่องเพลงแบบเครื่องดนตรี บนหน้าร้าน ← music-dock.tsx เลือกให้เมื่อ config.source เป็น "file" หรือ "melody"
 * - file = เพลงของร้าน (songs.ts: เพลงในตัว/ไฟล์ที่อัปโหลด/ลิงก์) ไม่มีวิดีโอ · melody = เมโลดี้ในตัว (melodies.ts)
 * - เล่นเองตาม config.autoplay: ลองทันที → เบราว์เซอร์ไม่ยอม = เริ่มตอนแตะหน้าเว็บครั้งแรก (มีป้ายเล็กๆ บอกข้างปุ่ม)
 * - ตัวเล่นตัวเดียว (use-audio.ts) อยู่ใน (main)/layout.tsx → เปลี่ยนหน้าแล้วเพลงเล่นต่อ
 * - สลับแอป/ล็อกจอ → ไฟล์เพลงเล่นต่อ + มีปุ่มควบคุมที่หน้าล็อกจอ (Media Session) · เปิดหลายแท็บ = มีเสียงแท็บเดียว
 * - onPage = false (หน้าที่แอดมินไม่ได้เลือก) → ซ่อนปุ่มและพักเพลง
 * - ลูกค้า "พับเก็บ" (ปุ่ม ˅ มุมกล่อง) → เหลือปุ่มโน้ตเล็กๆ เพลงเล่นต่อจนกว่าจะกดหยุดเอง · กดปุ่มโน้ต = กางกลับ (จำไว้ในเครื่อง)
 * - ลูกค้า "ปิดเพลงและซ่อนปุ่ม" → หยุดเพลง จำไว้ในเครื่อง เปิดกลับได้จากปุ่มในเมนูหน้าร้าน (music-restore.tsx)
 */
export default function InstrumentDock({
    config,
    onPage,
    idle,
    still,
    className,
}: {
    config: MusicSettings;
    onPage: boolean;
    /** หน้าโหลดเสร็จและเครื่องว่างแล้ว → เริ่มโหลดไฟล์เพลงรอไว้ได้ */
    idle: boolean;
    /** หยุดแอนิเมชัน (แท็บถูกซ่อน / แอดมินปิดการเคลื่อนไหว) */
    still: boolean;
    /** ตำแหน่งมุมจอ (คิดใน music-dock.tsx ให้หลบปุ่มอื่น) */
    className: string;
}) {
    const hidden = useMusicHidden();
    const folded = useMusicFolded();
    const rootRef = useRef<HTMLDivElement>(null);
    const melodyMode = config.source === "melody";
    // รายการเพลง · เปิดสุ่ม = สลับลำดับครั้งเดียวตอนเปิดเว็บ
    const songs = useMemo(() => {
        const list = melodyMode ? [] : resolveSongs(config);
        if (config.shuffle)
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j]!, list[i]!];
            }
        return list;
        // ผูกกับค่าในรายการ ไม่ใช่ตัว object (เปลี่ยนหน้าแล้วได้ object ใหม่ จะได้ไม่สุ่มใหม่กลางเพลง)
    }, [melodyMode, config.shuffle, JSON.stringify(config.songs), config.audio_url]);
    const audio = useAudio({
        srcs: useMemo(() => songs.map((s) => s.url), [songs]),
        loop: config.loop,
        defaultVolume: config.default_volume,
        melody: melodyMode ? resolveMelody(config.melody, config.instrument) : null,
        onNote: () => bumpArt(rootRef.current),
    });
    const visible = onPage && !hidden;
    const playing = audio.status === "playing";
    const title = songs[audio.index]?.title ?? (config.audio_title || "เพลงประจำร้าน");
    // คำสั่งล่าสุดของตัวเล่น สำหรับ event ที่ผูกไว้ครั้งเดียว
    const audioRef = useRef(audio);
    audioRef.current = audio;

    // ออกไปหน้าที่ไม่เปิดเพลง / ลูกค้าซ่อนปุ่ม → พักเพลง
    useEffect(() => {
        if (!visible) audioRef.current.pause();
    }, [visible]);

    // เล่นเอง (หลังบ้าน "เล่นเองเมื่อเปิดเว็บ") · ลูกค้ากดหยุดไว้ในรอบนี้ = ไม่เล่นเอง
    const [waiting, setWaiting] = useState(false);
    const autoTried = useRef(false);
    useEffect(() => {
        if (!visible || autoTried.current || config.autoplay === false || musicPausedByCustomer()) return;
        autoTried.current = true;
        let done = false;
        let started = false;
        const stop = () => {
            done = true;
            GESTURES.forEach((name) => document.removeEventListener(name, onGesture, true));
            document.removeEventListener("visibilitychange", begin);
            setWaiting(false);
        };
        const finish = (ok: boolean) => {
            if (!ok) return;
            started = true;
            stop();
        };
        function onGesture(e: Event) {
            if (done) return;
            // แตะในแผงเพลง → ให้ปุ่มเล่น/หยุดในแผงจัดการเอง (กันเริ่มเล่นแล้วถูกปุ่มหยุดทันที)
            if ((e.target as Element | null)?.closest?.(".vz-panel")) return stop();
            // เรียก play ตรงในจังหวะแตะ (กฎ Safari) · ได้เสียงแล้วค่อยเลิกรอ (การเลื่อนจอไม่นับเป็นการแตะ)
            void audioRef.current.play().then(finish);
        }
        function begin() {
            // เปิดเป็นแท็บเบื้องหลัง → รอจนลูกค้าสลับมาดู
            if (document.hidden || done) return;
            document.removeEventListener("visibilitychange", begin);
            GESTURES.forEach((name) => document.addEventListener(name, onGesture, { capture: true, passive: true }));
            void audioRef.current.play().then((ok) => {
                finish(ok);
                if (!ok && !done) setWaiting(true);
            });
        }
        document.addEventListener("visibilitychange", begin);
        begin();
        return () => {
            stop();
            // ยังไม่ได้เล่น (เช่น React โหมด dev รัน effect ซ้ำ / ซ่อนกล่องก่อน) → ให้ลองใหม่รอบหน้าได้
            if (!started) autoTried.current = false;
        };
        // ทำครั้งเดียวต่อการเปิดเว็บ (autoTried) เมื่อกล่องขึ้นบนหน้าที่เปิดเพลง
    }, [visible]);

    // รอลูกค้าแตะจออยู่ + หน้าโหลดเสร็จแล้ว → โหลดเพลงรอไว้ แตะปุ๊บเสียงมาเลย
    useEffect(() => {
        if (idle && waiting) audioRef.current.prime();
    }, [idle, waiting]);

    /** ปุ่มเล่น/หยุด: จำว่าลูกค้าหยุดเอง → เปลี่ยนหน้า/รีโหลดไม่เล่นเอง (เปิดเว็บใหม่ค่อยเล่นอีก) */
    const toggle = () => {
        setMusicPaused(audio.status === "playing" || audio.status === "loading");
        audio.toggle();
    };
    const many = songs.length > 1;

    // ปุ่มควบคุมที่หน้าล็อกจอ/แถบแจ้งเตือน/หูฟัง + บอกเครื่องว่าเป็นเพลง
    useEffect(() => {
        if (!("mediaSession" in navigator) || melodyMode || audio.status === "idle") return;
        const ms = navigator.mediaSession;
        ms.metadata = new MediaMetadata({ title, artist: "เพลงประจำร้าน" });
        ms.playbackState = playing ? "playing" : "paused";
        const set = (name: MediaSessionAction, fn: (() => void) | null) => {
            try {
                ms.setActionHandler(name, fn);
            } catch {
                /* เบราว์เซอร์เก่าไม่รู้จักปุ่มนี้ */
            }
        };
        set("play", () => {
            setMusicPaused(false);
            void audioRef.current.play();
        });
        set("pause", () => {
            setMusicPaused(true);
            audioRef.current.pause();
        });
        set("previoustrack", many ? () => audioRef.current.skip(-1) : null);
        set("nexttrack", many ? () => audioRef.current.skip(1) : null);
    }, [title, playing, audio.status, many, melodyMode]);

    // เปิดร้านหลายแท็บ → แท็บที่เพิ่งเริ่มเล่นมีเสียง แท็บอื่นพัก (กันเพลงซ้อนกัน)
    useEffect(() => {
        if (!playing || !("BroadcastChannel" in window)) return;
        const tabs = new BroadcastChannel("vzx-music");
        tabs.onmessage = () => audioRef.current.pause();
        tabs.postMessage("playing");
        return () => tabs.close();
    }, [playing]);

    if ((songs.length === 0 && !melodyMode) || !visible) return null;
    const side = config.position === "bottom-right" ? "right" : "left";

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
            {/* เบราว์เซอร์รอให้แตะจอก่อน → ป้ายเล็กข้างปุ่ม (ไม่บังหน้าเว็บ แตะตรงไหนก็หายและเพลงเริ่ม) */}
            {waiting && !playing && (
                <span
                    role="status"
                    className={
                        "vz-music-ask pointer-events-none absolute bottom-3 whitespace-nowrap rounded-full border border-border bg-card/95 px-3 py-1.5 text-xs font-medium text-foreground shadow-md backdrop-blur " +
                        (side === "right" ? "right-full mr-3" : "left-full ml-3")
                    }
                >
                    แตะจอ เปิดเพลง ♪
                </span>
            )}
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
                        title={title}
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
                        onSkip={
                            many
                                ? (step) => {
                                      setMusicPaused(false);
                                      audio.skip(step);
                                  }
                                : undefined
                        }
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
