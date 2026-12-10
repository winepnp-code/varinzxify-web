"use client";

import { type RefObject, useEffect, useRef, useState } from "react";

import type { MusicTrackLike } from "@/lib/validators/music";

/**
 * ตัวเล่นเพลง YouTube ของกล่องเพลง (ใช้โดย components/music/music-dock.tsx)
 * - ไม่โหลดอะไรจนกว่าจะเรียก start() → หน้าเว็บเปิดเร็ว (สคริปต์ YouTube ~0.5–1 MB โหลดทีหลัง)
 * - start("auto"): ลองเล่นมีเสียง → เบราว์เซอร์บล็อก = เล่นปิดเสียง แล้วเปิดเสียงเมื่อลูกค้าแตะหน้าเว็บครั้งแรก
 * - start("user"): ลูกค้ากดปุ่มเอง → เล่นมีเสียงทันที
 * - ลูกค้ากดหยุด → จำใน localStorage รอบหน้าไม่เล่นเอง
 * ใช้ YouTube IFrame Player API ตามข้อกำหนด YouTube: วิดีโอต้องมองเห็นตอนเล่น (video-popup.tsx)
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
export const VOLUME_KEY = "vzx-music-volume"; // ระดับเสียงที่ลูกค้าปรับ
export const PAUSED_KEY = "vzx-music-paused"; // "1" = ลูกค้ากดหยุดเอง
// เหตุการณ์ที่นับเป็น "ลูกค้าแตะหน้าเว็บ" (click/keydown = เบราว์เซอร์อนุญาตให้มีเสียงแน่นอน)
const GESTURES = ["pointerdown", "touchend", "click", "keydown"] as const;

// โหลดสคริปต์ iframe_api ครั้งเดียวทั้งเว็บ
let apiPromise: Promise<YTApi> | null = null;
function loadYouTubeApi(): Promise<YTApi> {
    if (window.YT?.loaded) return Promise.resolve(window.YT);
    apiPromise ??= new Promise((resolve, reject) => {
        const previous = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            previous?.();
            resolve(window.YT!);
        };
        const script = document.createElement("script");
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        script.onerror = () => {
            apiPromise = null; // เน็ตหลุด → กดใหม่ได้
            reject(new Error("youtube"));
        };
        document.head.appendChild(script);
    });
    return apiPromise;
}

export type PlayerStatus = "idle" | "loading" | "ready" | "error";

export function useYoutubeMusic({
    queue,
    loop,
    defaultVolume,
    hostRef,
    boxRef,
}: {
    queue: MusicTrackLike[];
    loop: boolean;
    defaultVolume: number;
    /** กล่องที่จะใส่ iframe ของ YouTube (ต้องมองเห็นตอนเล่น) */
    hostRef: RefObject<HTMLDivElement | null>;
    /** กล่องเพลงทั้งก้อน: แตะในนี้ไม่นับเป็น "แตะหน้าเว็บ" */
    boxRef: RefObject<HTMLDivElement | null>;
}) {
    const [status, setStatus] = useState<PlayerStatus>("idle");
    const [pos, setPos] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [waiting, setWaiting] = useState(false); // เล่นแบบปิดเสียงอยู่ รอลูกค้าแตะหน้าเว็บ
    const [volume, setVolumeState] = useState(defaultVolume);

    const playerRef = useRef<YTPlayer | null>(null);
    const queueRef = useRef(queue);
    const posRef = useRef(0);
    const volumeRef = useRef(defaultVolume);
    const errorsRef = useRef(0);
    // ควรเล่นอยู่ไหม (false = ลูกค้ากดหยุด/ยังไม่เริ่ม) → ข้ามเพลงเสียตอนหยุดอยู่ จะแค่เตรียมเพลงถัดไป ไม่เล่นเอง
    const wantRef = useRef(false);
    const unlockRef = useRef<((e: Event) => void) | null>(null);
    const startedRef = useRef(false);
    const cleanupRef = useRef<() => void>(() => {});
    useEffect(() => {
        queueRef.current = queue;
    }, [queue]);

    /** เปิดเสียง + เล่น */
    const startSound = () => {
        const p = playerRef.current;
        if (!p) return;
        wantRef.current = true;
        localStorage.removeItem(PAUSED_KEY);
        p.unMute();
        p.setVolume(volumeRef.current);
        p.playVideo();
    };

    const stopWaiting = () => {
        const fn = unlockRef.current;
        if (fn) GESTURES.forEach((name) => document.removeEventListener(name, fn, true));
        unlockRef.current = null;
        setWaiting(false);
    };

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
            if (auto && !loop) {
                wantRef.current = false;
                return setPlaying(false);
            }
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

    /** โหลด YouTube + สร้าง player (ครั้งแรกเท่านั้น) · mode บอกว่าใครสั่งเริ่ม */
    const start = (mode: "auto" | "user") => {
        const host = hostRef.current;
        if (startedRef.current || !host || queueRef.current.length === 0) return;
        startedRef.current = true;
        setStatus("loading");
        let cancelled = false;
        let timer = 0;
        let player: YTPlayer | null = null;
        // YouTube แทนที่ div นี้ด้วย iframe → สร้าง div เองเพื่อไม่ให้ชน DOM ที่ React ดูแล
        const target = document.createElement("div");
        host.appendChild(target);
        cleanupRef.current = () => {
            cancelled = true;
            window.clearTimeout(timer);
            stopWaiting();
            player?.destroy();
            playerRef.current = null;
            target.remove();
        };

        loadYouTubeApi().then(
            (YT) => {
                if (cancelled) return;
                player = new YT.Player(target, {
                    host: "https://www.youtube-nocookie.com",
                    width: "100%",
                    height: "100%",
                    videoId: queueRef.current[0]!.video_id,
                    playerVars: {
                        playsinline: 1,
                        controls: 0,
                        disablekb: 1,
                        rel: 0,
                        iv_load_policy: 3,
                        origin: window.location.origin,
                    },
                    events: {
                        onReady: () => {
                            if (cancelled || !player) return;
                            const p = player;
                            playerRef.current = p;
                            setStatus("ready");
                            // ระดับเสียง: ค่าที่ลูกค้าเคยปรับ → ไม่มีใช้ค่าที่แอดมินตั้ง
                            const saved = localStorage.getItem(VOLUME_KEY);
                            const vol =
                                saved !== null && Number(saved) >= 0 && Number(saved) <= 100
                                    ? Number(saved)
                                    : defaultVolume;
                            volumeRef.current = vol;
                            setVolumeState(vol);
                            p.setVolume(vol);
                            if (mode === "user") return startSound();
                            wantRef.current = true;
                            p.playVideo();
                            // รอดูว่าเบราว์เซอร์ยอมเล่นมีเสียงไหม → ไม่ยอม: เล่นปิดเสียงไปก่อน แล้วรอลูกค้าแตะหน้าเว็บ
                            timer = window.setTimeout(() => {
                                if (cancelled || !wantRef.current) return;
                                if (p.getPlayerState() === PLAYING && !p.isMuted()) return;
                                p.mute();
                                p.playVideo();
                                startWaiting();
                            }, 1500);
                        },
                        onStateChange: (e: { data: number }) => {
                            // นับ "กำลังโหลดเพลงถัดไป" (-1/3) เป็นเล่นอยู่ด้วย ถ้าตั้งใจเล่น → วิดีโอไม่กระพริบหุบระหว่างเปลี่ยนเพลง
                            setPlaying(e.data === PLAYING || ((e.data === -1 || e.data === 3) && wantRef.current));
                            if (e.data === PLAYING) errorsRef.current = 0;
                            if (e.data === ENDED) go(1, true);
                        },
                        // วิดีโอถูกลบ/ห้ามฝัง → ข้ามไปเพลงถัดไป (ทุกเพลงเสียหมด = หยุด)
                        onError: () => {
                            errorsRef.current += 1;
                            if (errorsRef.current < queueRef.current.length) go(1, true);
                            else {
                                wantRef.current = false;
                                stopWaiting();
                                setStatus("error");
                            }
                        },
                    },
                });
            },
            () => {
                // โหลดสคริปต์ไม่ได้ (เน็ต/ตัวบล็อกโฆษณา) → ให้กดปุ่มลองใหม่ได้
                if (cancelled) return;
                startedRef.current = false;
                target.remove();
                setStatus("error");
            },
        );
    };

    // ออกจากหน้าร้าน (layout ถูกถอด) → ทำลาย player
    useEffect(() => () => cleanupRef.current(), []);

    /** ปุ่มหลัก: ยังไม่โหลด = โหลดแล้วเล่น · รอแตะ = เปิดเสียง · เล่นอยู่ = หยุด · หยุดอยู่ = เล่น */
    const toggle = () => {
        const p = playerRef.current;
        if (!p) return start("user");
        if (waiting) {
            stopWaiting();
            startSound();
        } else if (playing) {
            pause();
        } else startSound();
    };

    /** หยุดเพลง (ลูกค้าสั่ง) → จำไว้ รอบหน้าไม่เล่นเอง */
    const pause = () => {
        wantRef.current = false;
        if (waiting) stopWaiting();
        playerRef.current?.pauseVideo();
        localStorage.setItem(PAUSED_KEY, "1");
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

    return {
        status,
        playing,
        waiting,
        volume,
        track: queue[pos] ?? queue[0],
        hasMany: queue.length > 1,
        start,
        toggle,
        pause,
        skip,
        changeVolume,
    };
}
