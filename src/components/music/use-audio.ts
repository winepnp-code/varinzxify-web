"use client";

import { useEffect, useRef, useState } from "react";

import { startPlaybackSession } from "./audio-session";
import type { MelodyDef } from "./melodies";
import { storedVolume, writePref, VOLUME_KEY } from "./music-prefs";

/**
 * ตัวเล่นไฟล์เสียงตัวเดียวของกล่องเพลงแบบเครื่องดนตรี (<audio> ไม่มีวิดีโอ)
 * ใช้ที่: components/music/instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (ทดลองเล่นในพรีวิว)
 * - ไม่โหลดไฟล์จนกว่าลูกค้ากดเล่น (preload="none") → หน้าเว็บไม่ช้า
 * - dock อยู่ใน app/(main)/layout.tsx → เปลี่ยนหน้าแล้วตัวเล่นเดิมยังอยู่ เพลงเล่นต่อไม่เริ่มใหม่
 * - status "playing" เฉพาะตอนมีเสียงจริง (event playing) → ใช้คุมแอนิเมชันเครื่องดนตรี/โน้ตลอย
 * - melody: ไม่มีลิงก์ไฟล์ → เล่นเมโลดี้ในตัว (melodies.ts + melody-player.ts) ใช้ทั้งแหล่ง melody และพรีวิวหลังบ้าน
 *   onNote = เรียกทุกโน้ต (ภาพเด้งตามจังหวะ) · เปลี่ยนทำนองระหว่างเล่น → เล่นทำนองใหม่ต่อทันที
 * - media() / seek() → แถบเวลาในแผงเพลง (panels/parts.tsx useProgress)
 */
export type AudioStatus = "idle" | "loading" | "playing" | "paused" | "error";

export function useAudio({
    src,
    loop,
    defaultVolume,
    remember = true,
    melody = null,
    onNote,
}: {
    /** ลิงก์ที่แปลงแล้ว (parseAudioLink) · null = ไม่มีไฟล์ */
    src: string | null;
    loop: boolean;
    defaultVolume: number;
    /** จำระดับเสียงในเครื่องลูกค้า (หลังบ้านไม่จำ) */
    remember?: boolean;
    /** เมโลดี้ในตัว (ใช้เมื่อไม่มี src) · null = ไม่มี */
    melody?: MelodyDef | null;
    onNote?: () => void;
}) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const stopDemoRef = useRef<(() => void) | null>(null);
    const [status, setStatus] = useState<AudioStatus>("idle");
    const [volume, setVolume] = useState(defaultVolume);
    const volumeRef = useRef(volume);
    // ค่าล่าสุดสำหรับ play() ที่ถูกเรียกจาก effect
    const latest = useRef({ melody, onNote });
    latest.current = { melody, onNote };

    // ระดับเสียงที่ลูกค้าเคยตั้ง (อ่านหลัง mount กัน hydration ไม่ตรง)
    useEffect(() => {
        if (!remember) return;
        const saved = storedVolume();
        if (saved !== null) {
            volumeRef.current = saved;
            setVolume(saved);
        }
    }, [remember]);

    // ค่าเริ่มต้นจากหลังบ้านเปลี่ยน (พรีวิว) → ใช้ค่าใหม่
    useEffect(() => {
        if (remember) return;
        volumeRef.current = defaultVolume;
        setVolume(defaultVolume);
        if (audioRef.current) audioRef.current.volume = defaultVolume / 100;
    }, [defaultVolume, remember]);

    const stopDemo = () => {
        stopDemoRef.current?.();
        stopDemoRef.current = null;
    };

    // ลิงก์/ทำนองเปลี่ยน (แอดมินแก้ในพรีวิว) → หยุดของเดิม · ถ้ากำลังเล่นเมโลดี้อยู่ → เล่นทำนองใหม่ต่อเลย
    const melodyKey = melody?.key ?? null;
    useEffect(() => {
        const a = audioRef.current;
        if (a && a.src && a.src !== src) {
            a.pause();
            a.removeAttribute("src");
            a.load();
        }
        const wasMelody = stopDemoRef.current !== null;
        stopDemo();
        setStatus("idle");
        if (wasMelody && !src && melodyKey) void play();
        // play() อ่านค่าล่าสุดจาก ref · ผูกกับลิงก์/ทำนองเท่านั้น
    }, [src, melodyKey]);

    useEffect(() => {
        if (audioRef.current) audioRef.current.loop = loop;
    }, [loop]);

    // ออกจากหน้า/ปิดกล่อง → หยุดเสียงทั้งหมด
    useEffect(
        () => () => {
            stopDemo();
            const a = audioRef.current;
            if (a) {
                a.pause();
                a.removeAttribute("src");
            }
        },
        [],
    );

    /** สร้าง <audio> ครั้งแรกที่กดเล่น แล้วผูก event สถานะ */
    const element = () => {
        if (audioRef.current) return audioRef.current;
        const a = new Audio();
        a.preload = "none";
        a.addEventListener("playing", () => setStatus("playing"));
        a.addEventListener("waiting", () => setStatus("loading"));
        a.addEventListener("pause", () => setStatus((s) => (s === "error" ? s : "paused")));
        a.addEventListener("ended", () => setStatus("paused"));
        a.addEventListener("error", () => {
            if (a.getAttribute("src")) setStatus("error");
        });
        audioRef.current = a;
        return a;
    };

    /** เล่นเพลง · คืน true = มีเสียงจริง / false = เบราว์เซอร์ยังไม่ยอม (เช่น iPhone ก่อนลูกค้าแตะจอ) ← instrument-dock.tsx ใช้ตอนเล่นเอง */
    const play = async (): Promise<boolean> => {
        if (!src) {
            const tune = latest.current.melody;
            if (!tune) return false;
            // สร้างเสียงทันทีตอนกด (Safari ต้องอยู่ในจังหวะที่ลูกค้าแตะ) แล้วค่อยโหลดตัวเล่น
            const Ctx =
                window.AudioContext ??
                (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
            // iPhone: ให้ดังแม้เปิดสวิตช์ปิดเสียงข้างเครื่อง (audio-session.ts) · ต้องทำก่อนสร้าง AudioContext
            const endSession = startPlaybackSession();
            const ctx = new Ctx();
            const resumed = ctx.resume().catch(() => {});
            // รอเบราว์เซอร์เปิดเสียงสั้นๆ → ยังไม่เปิด (ไม่ได้มาจากการแตะ) = ปิดทิ้ง ไม่ขึ้นสถานะ "กำลังเล่น" หลอกๆ
            await Promise.race([resumed, new Promise((r) => window.setTimeout(r, 400))]);
            if (ctx.state !== "running") {
                void ctx.close();
                endSession();
                return false;
            }
            stopDemo();
            const { startMelody } = await import("./melody-player");
            stopDemo();
            const stopMelody = startMelody({
                ctx,
                melody: tune,
                volume: () => volumeRef.current,
                onNote: () => latest.current.onNote?.(),
            });
            stopDemoRef.current = () => {
                stopMelody();
                endSession();
            };
            setStatus("playing");
            return true;
        }
        const a = element();
        if (a.src !== src) a.src = src;
        a.loop = loop;
        a.volume = volumeRef.current / 100;
        setStatus("loading");
        try {
            await a.play();
            return true;
        } catch (e) {
            const name = (e as Error).name;
            // NotAllowedError = เบราว์เซอร์ห้ามเล่นเพราะลูกค้ายังไม่แตะจอ → กลับไปรอ ไม่ใช่ลิงก์เสีย
            if (name === "NotAllowedError") setStatus("idle");
            // AbortError = ถูกสั่งพักระหว่างโหลด ไม่ใช่ลิงก์เสีย
            else if (name !== "AbortError") setStatus("error");
            return false;
        }
    };

    const pause = () => {
        if (stopDemoRef.current) {
            stopDemo();
            setStatus("paused");
        }
        audioRef.current?.pause();
    };

    const toggle = () => (status === "playing" || status === "loading" ? pause() : void play());

    const changeVolume = (v: number) => {
        volumeRef.current = v;
        setVolume(v);
        if (audioRef.current) audioRef.current.volume = v / 100;
        if (remember) writePref(VOLUME_KEY, String(v));
    };

    /** เลื่อนไปวินาทีที่ sec (ไฟล์เสียงเท่านั้น) */
    const seek = (sec: number) => {
        const a = audioRef.current;
        if (a && Number.isFinite(a.duration)) a.currentTime = Math.min(Math.max(0, sec), a.duration);
    };

    /** ตัว <audio> (null = ยังไม่กดเล่น/เป็นเมโลดี้) */
    const media = () => audioRef.current;

    return { status, volume, play, pause, toggle, changeVolume, seek, media, isMelody: !src && Boolean(melody) };
}
