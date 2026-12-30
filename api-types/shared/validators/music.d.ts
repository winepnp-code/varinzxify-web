/**
 * กล่องเพลงประจำร้าน: แปลงลิงก์ YouTube → รหัสวิดีโอ และเลือกเพลงตามเทศกาล
 * ใช้ที่: หลังบ้าน music-editor.tsx (วางลิงก์) · หน้าเว็บ components/music/ (เลือกเพลงวันนี้ + รูปปก)
 * API ตรวจรหัสซ้ำอีกชั้นใน settingSchemas.music (modules/settings/dtos/settings.dto.ts)
 */
/** รหัสวิดีโอ YouTube 11 ตัว */
export declare const YOUTUBE_ID: RegExp;
/**
 * แปลงลิงก์ YouTube ทุกแบบ (youtu.be, watch?v=, shorts, embed, live, music.youtube.com) หรือรหัสเปล่า → รหัส 11 ตัว
 * ไม่ใช่ลิงก์วิดีโอ YouTube → null
 */
export declare function parseYoutubeId(input: string): string | null;
/**
 * ลิงก์รูปปกแผ่นเสียง → URL รูปที่แสดงได้
 * ลิงก์แชร์ Google Drive (/file/d/ID/…, open?id=ID, uc?id=ID) → ภาพย่อของ Drive · ลิงก์ https อื่นคืนค่าเดิม · ผิดรูป → null
 */
export declare function parseImageLink(input: string): string | null;
/**
 * ลิงก์ไฟล์เสียงของร้าน (แหล่ง file) → URL ที่ <audio> เล่นได้
 * ลิงก์แชร์ Google Drive → ลิงก์ดาวน์โหลดตรง · Dropbox (dl=0) → raw=1 · ลิงก์ https อื่นคืนค่าเดิม · ผิดรูป/ไม่ใช่ https → null
 * ใช้ที่: หลังบ้าน music-editor.tsx (ตรวจตอนวางลิงก์) · หน้าร้าน components/music/instrument-dock.tsx (ก่อนเล่น)
 */
export declare function parseAudioLink(input: string): string | null;
/** ไฟล์เพลงที่แอดมินอัปโหลด (bucket store-music) ← ค่าตั้ง music.songs[].src */
export declare const SONG_PATH: RegExp;
/** เพลงหนึ่งเพลง (ตรงกับ MusicTrack ใน settings.type.ts) */
export interface MusicTrackLike {
    video_id: string;
    title: string;
}
/** วันนี้ (MM-DD) อยู่ในช่วง from–to ไหม · ช่วงข้ามปี เช่น 12-28 → 01-03 ก็ได้ */
export declare function inMonthDayRange(today: string, from: string, to: string): boolean;
/** เพลงที่ควรเล่นวันนี้: ช่วงเทศกาลแรกที่ตรงวันและมีเพลง → ใช้ชุดนั้น ไม่งั้นใช้ playlist ปกติ */
export declare function activePlaylist<T extends MusicTrackLike>(music: {
    playlist: T[];
    festive?: {
        from: string;
        to: string;
        playlist: T[];
    }[];
}, date: Date): T[];
