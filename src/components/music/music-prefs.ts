"use client";

import { useSyncExternalStore } from "react";

/**
 * ค่าที่ลูกค้าตั้งเองในเครื่อง (localStorage) — กล่องเพลงแบบเครื่องดนตรี
 *   HIDDEN_KEY: ลูกค้ากด "ซ่อนปุ่มเพลง" ← instrument-dock.tsx · เปิดกลับจากปุ่มในเมนูหน้าร้าน ← music-restore.tsx
 * แจ้งทุกจุดในหน้าเดียวกันด้วย event "vzx-music-prefs" (storage event ทำงานเฉพาะข้ามแท็บ)
 */
export const HIDDEN_KEY = "vzx-music-hidden";
/** ระดับเสียงที่ลูกค้าปรับ (ใช้ทั้งแบบเครื่องดนตรีและแบบ YouTube) */
export const VOLUME_KEY = "vzx-music-volume";
/** "1" = ลูกค้ากดหยุดเพลงเอง → รอบหน้าไม่เล่นเอง (ใช้ทั้ง use-youtube.ts และ instrument-dock.tsx) */
export const PAUSED_KEY = "vzx-music-paused";

/** "1" = ลูกค้าพับกล่องเพลงเก็บ (เพลงยังเล่นต่อ เหลือปุ่มโน้ตเล็กๆ) ← instrument-dock.tsx */
export const FOLDED_KEY = "vzx-music-folded";

/** ลูกค้าเคยกดหยุดเพลงไว้ไหม */
export const musicPausedByCustomer = () => read(PAUSED_KEY) === "1";
const EVENT = "vzx-music-prefs";

function read(key: string) {
    try {
        return localStorage.getItem(key);
    } catch {
        return null; // โหมดส่วนตัวบางเบราว์เซอร์ห้ามใช้ localStorage
    }
}

export function writePref(key: string, value: string | null) {
    try {
        if (value === null) localStorage.removeItem(key);
        else localStorage.setItem(key, value);
    } catch {
        /* เก็บไม่ได้ก็ใช้ค่าในหน้านี้ไปก่อน */
    }
    window.dispatchEvent(new Event(EVENT));
}

const subscribe = (cb: () => void) => {
    window.addEventListener(EVENT, cb);
    window.addEventListener("storage", cb);
    return () => {
        window.removeEventListener(EVENT, cb);
        window.removeEventListener("storage", cb);
    };
};

/** ลูกค้าซ่อนปุ่มเพลงไว้ไหม (ฝั่งเซิร์ฟเวอร์ = ไม่ซ่อน) */
export const useMusicHidden = () =>
    useSyncExternalStore(
        subscribe,
        () => read(HIDDEN_KEY) === "1",
        () => false,
    );

/** ลูกค้าพับกล่องเพลงไว้ไหม (ฝั่งเซิร์ฟเวอร์ = ไม่พับ) */
export const useMusicFolded = () =>
    useSyncExternalStore(
        subscribe,
        () => read(FOLDED_KEY) === "1",
        () => false,
    );

export const setMusicFolded = (folded: boolean) => writePref(FOLDED_KEY, folded ? "1" : null);

export const setMusicHidden = (hidden: boolean) => writePref(HIDDEN_KEY, hidden ? "1" : null);

/** ระดับเสียงที่ลูกค้าเคยตั้ง (0–100) · ไม่มี/ผิดรูป → null */
export function storedVolume(): number | null {
    const v = read(VOLUME_KEY);
    if (v === null || !/^\d{1,3}$/.test(v)) return null;
    const n = Number(v);
    return n <= 100 ? n : null;
}
