"use client";

import type { MusicSettings } from "@api/modules/settings/types/settings.type";
import { ChevronDown, ChevronUp, Disc3, Pause, Play, SkipBack, SkipForward, Volume2, VolumeX } from "lucide-react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

import { Popover, Tip } from "@/components/ui/overlay";
import { cn } from "@/lib/utils";
import { activePlaylist } from "@/lib/validators/music";

/**
 * กล่องเพลงประจำร้าน (ลอยมุมล่าง) แสดงเฉพาะหน้าร้าน ← mount ใน app/(main)/layout.tsx
 * ค่าตั้งมาจาก setting key "music" (หลังบ้าน /admin/settings/music → components/features/admin/music-editor.tsx)
 *
 * การเริ่มเล่น (เจ้าของสั่ง: เปิดเว็บแล้วมีเพลงทันที):
 *   1. ลองเล่นมีเสียงทันที (เบราว์เซอร์บางตัวยอม)
 *   2. ถ้าเบราว์เซอร์บล็อก → เล่นแบบปิดเสียงไปก่อน แล้วเปิดเสียงเมื่อลูกค้าแตะ/คลิก/กดปุ่มครั้งแรกที่ใดก็ได้
 *   3. ลูกค้ากดหยุดเอง → จำไว้ในเครื่อง (localStorage) รอบหน้าไม่เล่นเองจนกว่าจะกดเล่น
 * ใช้ YouTube IFrame Player API ตามข้อกำหนด YouTube: ต้องเห็นวิดีโอ (ห้ามซ่อน player)
 * ต้องเปิด CSP ให้ youtube ใน next.config.ts (frame-src / script-src)
 */

// ---------- YouTube IFrame API (ชนิดข้อมูลเท่าที่ใช้) ----------
interface YTPlayer {
    playVideo(): void;
    pauseVideo(): void;
    loadVideoById(id: string): void;
    cueVideoById(id: string): void;
    seekTo(seconds: number, allowSeekAhead: boolean): void;
    setVolume(volume: number): void;
    mute(): void;
    unMute(): void;
    isMuted(): boolean;
    getPlayerState(): number;
    destroy(): void;
}
interface YTApi {
    loaded?: number;
    Player: new (el: HTMLElement, options: Record<string, unknown>) => YTPlayer;
}
declare global {
    interface Window {
        YT?: YTApi;
        onYouTubeIframeAPIReady?: () => void;
    }
}

const ENDED = 0;
const PLAYING = 1;
const VOLUME_KEY = "vzx-music-volume"; // ระดับเสียงที่ลูกค้าปรับ
const PAUSED_KEY = "vzx-music-paused"; // "1" = ลูกค้ากดหยุดเอง
const MINI_KEY = "vzx-music-mini"; // "1" = ลูกค้าย่อกล่อง
// เหตุการณ์ที่นับเป็น "ลูกค้าแตะหน้าเว็บ" (click/keydown = เบราว์เซอร์อนุญาตให้มีเสียงแน่นอน)
const GESTURES = ["pointerdown", "touchend", "click", "keydown"] as const;

// โหลดสคริปต์ iframe_api ครั้งเดียวทั้งเว็บ
let apiPromise: Promise<YTApi> | null = null;
function loadYouTubeApi(): Promise<YTApi> {
    if (window.YT?.loaded) return Promise.resolve(window.YT);
    apiPromise ??= new Promise((resolve) => {
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            previous?.();
            resolve(window.YT!);
        };
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
    });
    return apiPromise;
}

// true เมื่อรันในเบราว์เซอร์ (เลือกเพลงตามวันที่ของเครื่องลูกค้า ไม่ใช่เวลาเซิร์ฟเวอร์)
const noop = () => () => {};
const useIsClient = () =>
    useSyncExternalStore(
        noop,
        () => true,
        () => false,
    );

export default function MusicBox({ config }: { config: MusicSettings }) {
    const client = useIsClient();
    // คิวเพลงวันนี้: ช่วงเทศกาลใช้ชุดเทศกาล (lib/validators/music.ts) · เปิดสุ่ม = สลับลำดับครั้งเดียวตอนเปิดเว็บ
    const queue = useMemo(() => {
        if (!client) return [];
        // แถวเก่า/ข้อมูลไม่ครบ → ถือว่าไม่มีเพลง (กันหน้าเว็บพัง)
        const list = [...activePlaylist({ playlist: config.playlist ?? [], festive: config.festive ?? [] }, new Date())];
        if (config.shuffle) {
            for (let i = list.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [list[i], list[j]] = [list[j]!, list[i]!];
            }
        }
        return list;
    }, [client, config]);

    const [pos, setPos] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [waiting, setWaiting] = useState(false); // เล่นแบบปิดเสียงอยู่ รอลูกค้าแตะหน้าเว็บ
    const [mini, setMini] = useState(false);
    const [volume, setVolumeState] = useState(config.default_volume);

    const boxRef = useRef<HTMLDivElement>(null);
    const hostRef = useRef<HTMLDivElement>(null);
    const playerRef = useRef<YTPlayer | null>(null);
    const queueRef = useRef(queue);
    const posRef = useRef(0);
    const volumeRef = useRef(config.default_volume);
    const errorsRef = useRef(0);
    // ควรเล่นอยู่ไหม (false = ลูกค้ากดหยุด/ยังไม่เริ่ม) → ข้ามเพลงเสียตอนหยุดอยู่ จะแค่เตรียมเพลงถัดไป ไม่เล่นเอง
    const wantRef = useRef(false);
    const unlockRef = useRef<((e: Event) => void) | null>(null);
    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    /** เปิดเสียง + เล่น (เรียกตอนลูกค้ากดหรือแตะหน้าเว็บ) */
    const startSound = () => {
        const p = playerRef.current;
        if (!p) return;
        wantRef.current = true;
        p.unMute();
        p.setVolume(volumeRef.current);
        p.playVideo();
    };

    /** เลิกรอการแตะหน้าเว็บ */
    const stopWaiting = () => {
        const fn = unlockRef.current;
        if (fn) GESTURES.forEach((name) => document.removeEventListener(name, fn, true));
        unlockRef.current = null;
        setWaiting(false);
    };

    /** เริ่มรอการแตะหน้าเว็บครั้งแรก → เปิดเสียง */
    const startWaiting = () => {
        if (unlockRef.current) return;
        const fn = (e: Event) => {
            // แตะที่กล่องเพลงเอง → ให้ปุ่มในกล่องจัดการ (กันเปิดเสียงแล้วถูกปุ่มหยุดทันที)
            if (boxRef.current?.contains(e.target as Node)) return;
            startSound();
            // pointerdown/touchend (เช่นตอนเลื่อนจอ) อาจยังไม่นับเป็นการแตะ → รอจนได้ click หรือ keydown
            if (e.type === "click" || e.type === "keydown") stopWaiting();
        };
        unlockRef.current = fn;
        GESTURES.forEach((name) => document.addEventListener(name, fn, { capture: true, passive: true }));
        setWaiting(true);
    };

    /** เปลี่ยนเพลง: step = +1 ถัดไป / -1 ก่อนหน้า · auto = เพลงจบเอง/เล่นไม่ได้ */
    const go = (step: number, auto = false) => {
        const p = playerRef.current;
        const q = queueRef.current;
        if (!p || q.length === 0) return;
        let i = posRef.current + step;
        if (i >= q.length) {
            // จบรายการ + ไม่วนซ้ำ → หยุด
            if (auto && !config.loop) return setPlaying(false);
            i = 0;
        }
        if (i < 0) i = q.length - 1;
        posRef.current = i;
        setPos(i);
        if (q.length === 1) {
            p.seekTo(0, true);
            if (wantRef.current) p.playVideo();
        } else if (wantRef.current) p.loadVideoById(q[i]!.video_id);
        else p.cueVideoById(q[i]!.video_id);
    };

    // สร้าง player ครั้งเดียวต่อคิวเพลง (อยู่ใน layout หน้าร้าน → เปลี่ยนหน้าแล้วเพลงไม่เริ่มใหม่)
    useEffect(() => {
        const host = hostRef.current;
        if (!host || queue.length === 0) return;
        let cancelled = false;
        let timer = 0;
        let player: YTPlayer | null = null;
        // YouTube แทนที่ div นี้ด้วย iframe → สร้าง div เองเพื่อไม่ให้ชน DOM ที่ React ดูแล
        const target = document.createElement("div");
        host.appendChild(target);

        loadYouTubeApi().then((YT) => {
            if (cancelled) return;
            player = new YT.Player(target, {
                host: "https://www.youtube-nocookie.com",
                width: "100%",
                height: "100%",
                videoId: queue[0]!.video_id,
                playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, iv_load_policy: 3, origin: window.location.origin },
                events: {
                    onReady: () => {
                        if (cancelled || !player) return;
                        const p = player;
                        playerRef.current = p;
                        // ระดับเสียง: ค่าที่ลูกค้าเคยปรับ → ไม่มีใช้ค่าที่แอดมินตั้ง
                        const saved = localStorage.getItem(VOLUME_KEY);
                        const vol = saved !== null && Number(saved) >= 0 && Number(saved) <= 100 ? Number(saved) : config.default_volume;
                        volumeRef.current = vol;
                        setVolumeState(vol);
                        setMini(localStorage.getItem(MINI_KEY) === "1");
                        p.setVolume(vol);
                        if (localStorage.getItem(PAUSED_KEY) === "1") return; // ลูกค้าเคยกดหยุดเอง
                        wantRef.current = true;
                        p.playVideo();
                        // รอดูว่าเบราว์เซอร์ยอมเล่นมีเสียงไหม → ไม่ยอม: เล่นปิดเสียงไปก่อน แล้วรอลูกค้าแตะหน้าเว็บ
                        timer = window.setTimeout(() => {
                            if (cancelled || (p.getPlayerState() === PLAYING && !p.isMuted())) return;
                            p.mute();
                            p.playVideo();
                            startWaiting();
                        }, 1500);
                    },
                    onStateChange: (e: { data: number }) => {
                        setPlaying(e.data === PLAYING);
                        if (e.data === PLAYING) errorsRef.current = 0;
                        if (e.data === ENDED) go(1, true);
                    },
                    // วิดีโอถูกลบ/ห้ามฝัง → ข้ามไปเพลงถัดไป (ทุกเพลงเสียหมด = หยุด)
                    onError: () => {
                        errorsRef.current += 1;
                        if (errorsRef.current < queueRef.current.length) go(1, true);
                        else stopWaiting(); // ไม่มีเพลงที่เล่นได้ → เลิกชวนแตะเปิดเสียง
                    },
                },
            });
        });

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            stopWaiting();
            player?.destroy();
            playerRef.current = null;
            target.remove();
        };
        // ฟังก์ชันในนี้อ่านค่าผ่าน ref → สร้าง player ใหม่เฉพาะเมื่อคิวเพลงเปลี่ยน
    }, [queue]);

    if (!client || queue.length === 0) return null;
    const track = queue[pos] ?? queue[0]!;
    const title = track.title || "เพลงประจำร้าน";
    const right = config.position === "bottom-right";

    /** ปุ่มเล่น/หยุด (ระหว่างรอแตะ = ปุ่มเปิดเสียง) */
    const toggle = () => {
        const p = playerRef.current;
        if (!p) return;
        if (waiting) {
            stopWaiting();
            startSound();
        } else if (playing) {
            wantRef.current = false;
            p.pauseVideo();
            localStorage.setItem(PAUSED_KEY, "1");
        } else {
            localStorage.removeItem(PAUSED_KEY);
            startSound();
        }
    };

    /** ปุ่มก่อนหน้า/ถัดไป: ลูกค้ากดเอง = อยากฟัง → เปิดเสียงด้วย */
    const skip = (step: number) => {
        if (waiting) stopWaiting();
        localStorage.removeItem(PAUSED_KEY);
        wantRef.current = true;
        playerRef.current?.unMute();
        go(step);
    };

    const changeVolume = (v: number) => {
        volumeRef.current = v;
        setVolumeState(v);
        localStorage.setItem(VOLUME_KEY, String(v));
        const p = playerRef.current;
        if (!p) return;
        p.setVolume(v);
        if (v > 0 && !waiting) p.unMute();
    };

    const toggleMini = () => {
        localStorage.setItem(MINI_KEY, mini ? "0" : "1");
        setMini(!mini);
    };

    const iconButton = "grid size-9 shrink-0 place-items-center rounded-full transition hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

    return (
        <div
            ref={boxRef}
            role="region"
            aria-label="กล่องเพลงประจำร้าน"
            className={cn(
                "fixed z-40 flex flex-col gap-2",
                right ? "bottom-44 right-4 items-end lg:bottom-24" : "bottom-24 left-4 items-start lg:bottom-6",
            )}
        >
            {waiting && (
                <button
                    type="button"
                    onClick={toggle}
                    className="animate-in fade-in slide-in-from-bottom-2 flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground shadow-lg"
                >
                    <Volume2 className="size-3.5" aria-hidden="true" />
                    แตะที่ใดก็ได้เพื่อเปิดเสียงเพลง
                </button>
            )}
            <div
                className={cn(
                    "flex gap-2 rounded-2xl bg-card/95 p-2 shadow-xl ring-1 ring-border backdrop-blur",
                    mini ? "items-center" : "w-64 flex-col",
                )}
            >
                {/* ตัวเล่น YouTube (ต้องมองเห็นตามข้อกำหนด YouTube) · ปิดการแตะบนวิดีโอ ให้ใช้ปุ่มของกล่องแทน */}
                <div
                    ref={hostRef}
                    className={cn(
                        "pointer-events-none shrink-0 overflow-hidden rounded-xl bg-muted [&_iframe]:block [&_iframe]:size-full",
                        mini ? "h-10 w-[4.5rem]" : "aspect-video w-full",
                    )}
                />
                {!mini && (
                    <p className="flex items-center gap-1.5 px-1 text-sm font-medium">
                        <Disc3
                            className={cn(
                                "size-4 shrink-0 text-primary",
                                playing && !waiting && "motion-safe:animate-[spin_3s_linear_infinite]",
                            )}
                            aria-hidden="true"
                        />
                        <span className="truncate">{title}</span>
                    </p>
                )}
                <div className={cn("flex items-center", !mini && "justify-between")}>
                    {!mini && queue.length > 1 && (
                        <Tip content="เพลงก่อนหน้า">
                            <button type="button" className={iconButton} onClick={() => skip(-1)} aria-label="เพลงก่อนหน้า">
                                <SkipBack className="size-4" aria-hidden="true" />
                            </button>
                        </Tip>
                    )}
                    <Tip content={waiting ? "เปิดเสียง" : playing ? "หยุดเพลง" : "เล่นเพลง"}>
                        <button
                            type="button"
                            onClick={toggle}
                            aria-label={waiting ? "เปิดเสียงเพลง" : playing ? "หยุดเพลง" : "เล่นเพลง"}
                            className={cn(iconButton, "size-10 bg-primary text-primary-foreground hover:bg-primary/90")}
                        >
                            {waiting ? (
                                <VolumeX className="size-5" aria-hidden="true" />
                            ) : playing ? (
                                <Pause className="size-5" aria-hidden="true" />
                            ) : (
                                <Play className="size-5" aria-hidden="true" />
                            )}
                        </button>
                    </Tip>
                    {!mini && queue.length > 1 && (
                        <Tip content="เพลงถัดไป">
                            <button type="button" className={iconButton} onClick={() => skip(1)} aria-label="เพลงถัดไป">
                                <SkipForward className="size-4" aria-hidden="true" />
                            </button>
                        </Tip>
                    )}
                    {!mini && (
                        <Popover
                            side="top"
                            label="ปรับระดับเสียง"
                            className="w-56"
                            trigger={
                                <button type="button" className={iconButton} aria-label="ปรับระดับเสียง">
                                    {volume === 0 ? (
                                        <VolumeX className="size-4" aria-hidden="true" />
                                    ) : (
                                        <Volume2 className="size-4" aria-hidden="true" />
                                    )}
                                </button>
                            }
                        >
                            <label className="flex items-center gap-3 text-sm">
                                <span className="shrink-0">เสียง</span>
                                <input
                                    type="range"
                                    min={0}
                                    max={100}
                                    value={volume}
                                    onChange={(e) => changeVolume(Number(e.target.value))}
                                    className="w-full accent-primary"
                                />
                                <span className="w-8 text-right tabular-nums text-muted-foreground">{volume}</span>
                            </label>
                        </Popover>
                    )}
                    <Tip content={mini ? "ขยายกล่องเพลง" : "ย่อกล่องเพลง"}>
                        <button
                            type="button"
                            className={iconButton}
                            onClick={toggleMini}
                            aria-label={mini ? "ขยายกล่องเพลง" : "ย่อกล่องเพลง"}
                            aria-expanded={!mini}
                        >
                            {mini ? (
                                <ChevronUp className="size-4" aria-hidden="true" />
                            ) : (
                                <ChevronDown className="size-4" aria-hidden="true" />
                            )}
                        </button>
                    </Tip>
                </div>
            </div>
        </div>
    );
}
