/**
 * เครื่องนี้ให้เว็บปรับระดับเสียงเพลงได้ไหม
 * iPhone/iPad: Apple ล็อกเสียงของ <audio>/วิดีโอ (รวม YouTube) ไว้ที่ปุ่มข้างเครื่องเท่านั้น → ตั้ง volume แล้วไม่มีผล
 * (เมโลดี้ในตัวใช้ Web Audio ปรับได้ปกติ ไม่ต้องเช็ก)
 * ใช้ที่: panels/parts.tsx (VolumeRow) · video-popup.tsx (YouTube)
 */
let locked: boolean | null = null;

export function volumeLocked(): boolean {
    if (locked !== null) return locked;
    if (typeof window === "undefined") return false;
    try {
        // ลองตั้งเสียงครึ่งหนึ่ง → อ่านกลับไม่ได้ค่าเดิม = เครื่องล็อกเสียงไว้
        const a = new Audio();
        a.volume = 0.5;
        locked = a.volume !== 0.5;
    } catch {
        locked = false;
    }
    return locked;
}

export const VOLUME_LOCKED_TEXT = "เครื่องนี้ปรับเสียงเพลงจากเว็บไม่ได้ ใช้ปุ่มเพิ่ม/ลดเสียงข้างเครื่องแทน";
