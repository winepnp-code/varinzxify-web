import type { MusicSettings } from "@api/modules/settings/types/settings.type";

import { publicEnv } from "@/lib/env";
import { parseAudioLink, SONG_PATH } from "@/lib/validators/music";

/**
 * เพลงของร้าน (แหล่ง file) — แปลงค่าตั้ง music.songs → ลิงก์ที่ <audio> เล่นได้
 *   builtin:<key>    เพลงในตัว ไฟล์อยู่ public/music/<key>.mp3 (แต่งเองด้วย scripts/make-songs.py ไม่ติดลิขสิทธิ์)
 *   songs/<uuid>.mp3 ไฟล์ที่แอดมินอัปโหลด (bucket store-music)
 *   https://…        ลิงก์ไฟล์เสียงภายนอก
 * ใช้ที่: instrument-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx + music-songs.tsx (หลังบ้าน)
 */
export type Song = { url: string; title: string };
export type SongSetting = NonNullable<MusicSettings["songs"]>[number];

/** ต้องตรงกับ SONG_BUCKET ฝั่ง API (shared/storage/files.ts) */
export const SONG_BUCKET = "store-music";

/** เพิ่มเพลงในตัว: ใส่ไฟล์ใน public/music/ + เพิ่ม 1 รายการที่นี่ (ไม่ต้องแก้ API) */
export const BUILTIN_SONGS = [
    { key: "fox-walk", label: "จิ้งจอกน้อยเดินเล่น", hint: "อูคูเลเล่กับกล่องดนตรี สดใส" },
    { key: "cozy-cafe", label: "คาเฟ่ยามบ่าย", hint: "โลไฟนุ่มๆ ฟังสบาย" },
    { key: "star-dream", label: "ฝันใต้แสงดาว", hint: "กล่องดนตรีช้าๆ หวานๆ" },
];
const BUILTIN = "builtin:";
export const builtinSrc = (key: string) => BUILTIN + key;
export const builtinSong = (src: string) =>
    src.startsWith(BUILTIN) ? BUILTIN_SONGS.find((s) => s.key === src.slice(BUILTIN.length)) : undefined;

/** ลิงก์เล่นของเพลง 1 เพลง · เพลงที่ไม่รู้จัก/ลิงก์ผิดรูป → null */
export function songUrl(src: string): string | null {
    const builtin = builtinSong(src);
    if (builtin) return `/music/${builtin.key}.mp3`;
    if (SONG_PATH.test(src))
        return `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${SONG_BUCKET}/${src}`;
    return parseAudioLink(src);
}

/** รายการเพลงจากค่าตั้ง · ร้านที่ตั้งไว้ก่อนมี songs → ใช้ audio_url เดิมเป็นเพลงเดียว */
export function songSettings(config: Pick<MusicSettings, "songs" | "audio_url" | "audio_title">): SongSetting[] {
    if (config.songs?.length) return config.songs;
    return config.audio_url ? [{ src: config.audio_url, title: config.audio_title }] : [];
}

/** รายการเพลงที่เล่นได้จริง (ข้ามเพลงที่ลิงก์เสีย) */
export function resolveSongs(config: Pick<MusicSettings, "songs" | "audio_url" | "audio_title">): Song[] {
    return songSettings(config).flatMap(({ src, title }) => {
        const url = songUrl(src);
        return url ? [{ url, title: title || builtinSong(src)?.label || "เพลงประจำร้าน" }] : [];
    });
}
