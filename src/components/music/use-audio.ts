"use client";

import { useEffect, useRef, useState } from "react";

import { startPlaybackSession } from "./audio-session";
import type { MelodyDef } from "./melodies";
import { clearResume, readResume, saveResume, storedVolume, writePref, VOLUME_KEY } from "./music-prefs";

/**
 * ตัวเล่นไฟล์เสียงตัวเดียวของกล่องเพลงแบบเครื่องดนตรี (<audio> ไม่มีวิดีโอ)
 * ใช้ที่: components/music/instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (ทดลองเล่นในพรีวิว)
 * - srcs = รายการเพลง เล่นต่อกันด้วย <audio> ตัวเดิมตัวเดียว
 *   (iPhone ให้ตัวที่ลูกค้าเคยแตะแล้วเล่นเพลงถัดไปได้เองแม้สลับแอป/ล็อกจอ · สร้างตัวใหม่ทุกเพลงจะโดนบล็อก)
 * - ไม่โหลดไฟล์จนกว่าจะเล่น (preload="none") หรือเรียก prime() → หน้าเว็บไม่ช้า
 * - dock อยู่ใน app/(main)/layout.tsx → เปลี่ยนหน้าแล้วตัวเล่นเดิมยังอยู่ เพลงเล่นต่อไม่เริ่มใหม่
 * - remember: จำระดับเสียง + ตำแหน่งเพลง (รีโหลดหน้า = เล่นต่อจากวินาทีเดิม)
 * - status "playing" เฉพาะตอนมีเสียงจริง (event playing) → ใช้คุมแอนิเมชันเครื่องดนตรี/โน้ตลอย
 * - melody: ไม่มีไฟล์ → เล่นเมโลดี้ในตัว (melodies.ts + melody-player.ts) ใช้ทั้งแหล่ง melody และพรีวิวหลังบ้าน
 *   onNote = เรียกทุกโน้ต (ภาพเด้งตามจังหวะ) · เปลี่ยนทำนองระหว่างเล่น → เล่นทำนองใหม่ต่อทันที
 * - media() / seek() → แถบเวลาในแผงเพลง (panels/parts.tsx useProgress)
 */
export type AudioStatus = "idle" | "loading" | "playing" | "paused" | "error";

export function useAudio({
    srcs,
    loop,
    defaultVolume,
    remember = true,
    melody = null,
    onNote,
}: {
    /** ลิงก์เพลงที่เล่นได้ (songs.ts resolveSongs) · ว่าง = ไม่มีไฟล์ */
    srcs: string[];
    /** เล่นวนเมื่อครบทั้งรายการ */
    loop: boolean;
    defaultVolume: number;
    /** จำค่าในเครื่องลูกค้า (หลังบ้านไม่จำ) */
    remember?: boolean;
    /** เมโลดี้ในตัว (ใช้เมื่อไม่มีไฟล์) · null = ไม่มี */
    melody?: MelodyDef | null;
    onNote?: () => void;
}) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const stopDemoRef = useRef<(() => void) | null>(null);
    const [status, setStatus] = useState<AudioStatus>("idle");
    const [index, setIndex] = useState(0);
    const indexRef = useRef(0);
    const failedRef = useRef(0); // เพลงเสียติดกันกี่เพลง → เสียครบทุกเพลง = หยุด ไม่วนไม่รู้จบ
    const resumedRef = useRef(false);
    const [volume, setVolume] = useState(defaultVolume);
    const volumeRef = useRef(volume);
    // ค่าล่าสุดสำหรับ play()/event ที่ผูกไว้ครั้งเดียว
    const latest = useRef({ srcs, loop, melody, onNote });
    latest.current = { srcs, loop, melody, onNote };

    const moveTo = (i: number) => {
        indexRef.current = i;
        setIndex(i);
    };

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

    // รายการ/ทำนองเปลี่ยน (แอดมินแก้ในพรีวิว) → เพลงที่เล่นอยู่ยังอยู่ในรายการ = เล่นต่อ · ไม่อยู่แล้ว = หยุด
    // เมโลดี้ที่กำลังเล่น → เล่นทำนองใหม่ต่อเลย
    const melodyKey = melody?.key ?? null;
    const listKey = srcs.join("\n");
    useEffect(() => {
        const a = audioRef.current;
        const current = a?.getAttribute("src") ?? null;
        const at = current ? srcs.indexOf(current) : -1;
        if (at >= 0) return moveTo(at);
        if (a && current) {
            a.pause();
            a.removeAttribute("src");
            a.load();
        }
        moveTo(0);
        const wasMelody = stopDemoRef.current !== null;
        stopDemo();
        setStatus("idle");
        if (wasMelody && srcs.length === 0 && melodyKey) void play();
        // play() อ่านค่าล่าสุดจาก ref · ผูกกับรายการ/ทำนองเท่านั้น
    }, [listKey, melodyKey]);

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

    // ปิด/รีโหลดหน้าระหว่างเล่น → จำเพลง + วินาทีไว้ (เฉพาะแท็บนี้) เปิดหน้าใหม่เล่นต่อจากเดิม
    useEffect(() => {
        if (!remember) return;
        const save = () => {
            const a = audioRef.current;
            const src = a?.getAttribute("src");
            if (a && src && a.currentTime > 0) saveResume(src, a.currentTime);
        };
        window.addEventListener("pagehide", save);
        return () => window.removeEventListener("pagehide", save);
    }, [remember]);

    /** สร้าง <audio> ครั้งแรกที่ใช้ แล้วผูก event สถานะ */
    const element = () => {
        if (audioRef.current) return audioRef.current;
        const a = new Audio();
        a.preload = "none";
        a.addEventListener("playing", () => {
            failedRef.current = 0;
            setStatus("playing");
        });
        a.addEventListener("waiting", () => setStatus("loading"));
        // เพลงจบก็ส่ง pause มาก่อน ended → ข้ามไป ให้ ended จัดการ
        a.addEventListener("pause", () => !a.ended && setStatus((s) => (s === "error" ? s : "paused")));
        a.addEventListener("ended", () => {
            const last = indexRef.current >= latest.current.srcs.length - 1;
            if (last && !latest.current.loop) {
                moveTo(0);
                setStatus("paused");
            } else skip(1);
        });
        a.addEventListener("error", () => {
            if (!a.getAttribute("src")) return;
            // เพลงนี้เล่นไม่ได้ → ข้ามไปเพลงถัดไป
            failedRef.current += 1;
            if (failedRef.current < latest.current.srcs.length) skip(1);
            else setStatus("error");
        });
        audioRef.current = a;
        return a;
    };

    /** ใส่เพลงปัจจุบันลงตัวเล่น (ครั้งแรก = ต่อจากที่ค้างไว้ก่อนรีโหลด) */
    const load = () => {
        const a = element();
        const list = latest.current.srcs;
        if (remember && !resumedRef.current) {
            resumedRef.current = true;
            const saved = readResume();
            const at = saved ? list.indexOf(saved.src) : -1;
            if (saved && at >= 0) {
                moveTo(at);
                a.addEventListener("loadedmetadata", () => (a.currentTime = saved.time), { once: true });
            }
            clearResume();
        }
        const src = list[indexRef.current] ?? list[0]!;
        if (a.getAttribute("src") !== src) a.src = src;
        a.volume = volumeRef.current / 100;
        return a;
    };

    /** โหลดเพลงรอไว้ (ยังไม่เล่น) → ลูกค้าแตะจอแล้วเสียงมาทันที */
    const prime = () => {
        if (latest.current.srcs.length === 0) return;
        const a = load();
        if (a.preload === "auto" || !a.paused) return;
        a.preload = "auto";
        a.load();
    };

    /** เล่นเพลง · คืน true = มีเสียงจริง / false = เบราว์เซอร์ยังไม่ยอม (เช่น iPhone ก่อนลูกค้าแตะจอ) ← instrument-dock.tsx ใช้ตอนเล่นเอง */
    const play = async (): Promise<boolean> => {
        if (latest.current.srcs.length === 0) {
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
        const a = load();
        // โชว์ "กำลังโหลด" เมื่อรอนานจริง · เบราว์เซอร์ที่ห้ามเล่นตอบกลับทันที จะได้ไม่กระพริบ
        const slow = window.setTimeout(() => a.readyState < 3 && setStatus("loading"), 200);
        try {
            await a.play();
            return true;
        } catch (e) {
            const name = (e as Error).name;
            // NotAllowedError = เบราว์เซอร์ห้ามเล่นเพราะลูกค้ายังไม่แตะจอ → กลับไปรอ ไม่ใช่ลิงก์เสีย
            // AbortError = ถูกสั่งพัก/เปลี่ยนเพลงระหว่างโหลด · ไฟล์เสียจริง = event error จัดการ
            if (name === "NotAllowedError") setStatus("idle");
            return false;
        } finally {
            window.clearTimeout(slow);
        }
    };

    /** เปลี่ยนเพลง +1 ถัดไป / -1 ก่อนหน้า แล้วเล่นเลย (วนหัวท้าย) */
    const skip = (step: number) => {
        const n = latest.current.srcs.length;
        const a = audioRef.current;
        if (n === 0) return;
        const next = (indexRef.current + step + n) % n;
        if (next === indexRef.current && a) a.currentTime = 0;
        moveTo(next);
        void play();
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

    return {
        status,
        index,
        volume,
        play,
        prime,
        pause,
        skip,
        toggle,
        changeVolume,
        seek,
        media,
        isMelody: srcs.length === 0 && Boolean(melody),
    };
}
