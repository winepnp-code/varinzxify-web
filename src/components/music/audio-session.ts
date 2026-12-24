/**
 * ให้เสียงเมโลดี้ (Web Audio) ดังบน iPhone แม้เปิดสวิตช์ปิดเสียงข้างเครื่อง ← use-audio.ts เรียกตอนเริ่มเล่นเมโลดี้
 *
 * ปัญหา: iPhone นับ Web Audio เป็น "เสียงแจ้งเตือน" → เปิดโหมดเงียบ (สวิตช์ข้างเครื่อง) = ไม่มีเสียงเลย
 *        ส่วนไฟล์เสียง <audio>/YouTube นับเป็น "เพลง" จึงดังปกติ
 * วิธีแก้:
 *   1. iOS 17+ / Safari 16.4+: navigator.audioSession.type = "playback" (บอกเครื่องว่านี่คือเพลง)
 *   2. iOS เก่า: เล่นไฟล์เสียงเงียบ (<audio> วนซ้ำ) คู่ไปด้วย → เครื่องสลับเป็นโหมดเพลง Web Audio จึงดังตาม
 * ต้องเรียกในจังหวะที่ลูกค้าแตะจอ (ก่อนสร้าง AudioContext) · คืนฟังก์ชันหยุด (ปิดไฟล์เงียบ)
 */

type AudioSessionNav = Navigator & { audioSession?: { type: string } };

let silent: HTMLAudioElement | null = null;

/** ไฟล์ WAV เงียบ 0.25 วิ (8kHz 8-bit mono ค่า 128 = เงียบ) สร้างในเครื่อง ไม่ต้องโหลดจากเน็ต */
function silentWavUrl() {
    const samples = 2000;
    const buf = new ArrayBuffer(44 + samples);
    const v = new DataView(buf);
    const text = (at: number, s: string) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF");
    v.setUint32(4, 36 + samples, true);
    text(8, "WAVEfmt ");
    v.setUint32(16, 16, true);
    v.setUint16(20, 1, true); // PCM
    v.setUint16(22, 1, true); // mono
    v.setUint32(24, 8000, true);
    v.setUint32(28, 8000, true);
    v.setUint16(32, 1, true);
    v.setUint16(34, 8, true);
    text(36, "data");
    v.setUint32(40, samples, true);
    for (let i = 0; i < samples; i++) v.setUint8(44 + i, 128);
    return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

export function startPlaybackSession(): () => void {
    const nav = navigator as AudioSessionNav;
    if (nav.audioSession) {
        try {
            nav.audioSession.type = "playback";
            return () => {};
        } catch {
            /* ตั้งไม่ได้ → ใช้วิธีไฟล์เงียบแทน */
        }
    }
    if (!silent) {
        silent = new Audio(silentWavUrl());
        silent.loop = true;
        silent.setAttribute("playsinline", "");
    }
    const el = silent;
    void el.play().catch(() => {});
    return () => el.pause();
}
