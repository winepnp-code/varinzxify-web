"use client";

import { useEffect, useRef, useState } from "react";

import { storedVolume, writePref, VOLUME_KEY } from "./music-prefs";

/**
 * ตัวเล่นไฟล์เสียงตัวเดียวของกล่องเพลงแบบเครื่องดนตรี (<audio> ไม่มีวิดีโอ)
 * ใช้ที่: components/music/instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (ทดลองเล่นในพรีวิว)
 * - ไม่โหลดไฟล์จนกว่าลูกค้ากดเล่น (preload="none") → หน้าเว็บไม่ช้า
 * - dock อยู่ใน app/(main)/layout.tsx → เปลี่ยนหน้าแล้วตัวเล่นเดิมยังอยู่ เพลงเล่นต่อไม่เริ่มใหม่
 * - status "playing" เฉพาะตอนมีเสียงจริง (event playing) → ใช้คุมแอนิเมชันเครื่องดนตรี/โน้ตลอย
 * - demo: ไม่มีลิงก์ → เล่นทำนองกล่องดนตรีตัวอย่าง (demo-melody.ts) ใช้เฉพาะพรีวิวหลังบ้าน
 */
export type AudioStatus = "idle" | "loading" | "playing" | "paused" | "error";

export function useAudio({
    src,
    loop,
    defaultVolume,
    remember = true,
    demo = false,
}: {
    /** ลิงก์ที่แปลงแล้ว (parseAudioLink) · null = ไม่มีไฟล์ */
    src: string | null;
    loop: boolean;
    defaultVolume: number;
    /** จำระดับเสียงในเครื่องลูกค้า (หลังบ้านไม่จำ) */
    remember?: boolean;
    demo?: boolean;
}) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const stopDemoRef = useRef<(() => void) | null>(null);
    const [status, setStatus] = useState<AudioStatus>("idle");
    const [volume, setVolume] = useState(defaultVolume);
    const volumeRef = useRef(volume);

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

    // ลิงก์เปลี่ยน (แอดมินแก้ในพรีวิว) → หยุดของเดิม
    useEffect(() => {
        const a = audioRef.current;
        if (a && a.src && a.src !== src) {
            a.pause();
            a.removeAttribute("src");
            a.load();
        }
        stopDemo();
        setStatus("idle");
    }, [src]);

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

    const play = async () => {
        if (!src) {
            if (!demo) return;
            const { startMelody } = await import("./demo-melody");
            stopDemo();
            stopDemoRef.current = startMelody(() => volumeRef.current);
            setStatus("playing");
            return;
        }
        const a = element();
        if (a.src !== src) a.src = src;
        a.loop = loop;
        a.volume = volumeRef.current / 100;
        setStatus("loading");
        try {
            await a.play();
        } catch (e) {
            // AbortError = ถูกสั่งพักระหว่างโหลด ไม่ใช่ลิงก์เสีย
            if ((e as Error).name !== "AbortError") setStatus("error");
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

    return { status, volume, play, pause, toggle, changeVolume };
}
