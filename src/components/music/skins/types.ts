/**
 * props ที่กล่องเพลงทุกแบบได้รับ (ส่งมาจาก components/music/music-dock.tsx)
 * แบบกล่องเป็นแค่ "หน้าตา" ล้วนๆ ไม่รู้จัก YouTube → หลังบ้านเอาไปทำตัวอย่างได้ (music-editor.tsx)
 * สีใช้ CSS variable บนกล่องแม่: --vz-note (ตัวโน้ต/equalizer), --vz-disc (แผ่นเสียง)
 * สถานะเล่น/หยุดอ่านจาก data-playing บนกล่องแม่ (.vz-music) → แอนิเมชันใน music.css
 */
export interface MusicSkinProps {
    /** กำลังเล่น (รวมเล่นแบบปิดเสียงรอแตะ) */
    playing: boolean;
    /** เล่นแบบปิดเสียงอยู่ รอลูกค้าแตะหน้าเว็บ */
    waiting: boolean;
    /** กำลังโหลด YouTube (1–2 วิ) */
    loading: boolean;
    /** เล่นไม่ได้ (โหลดไม่ขึ้น/วิดีโอเสียหมด) */
    failed: boolean;
    title: string;
    /** รูปปก (ไม่มี = ใช้ไอคอน) */
    cover: string | null;
    /** ปุ่มหลัก: เล่น / หยุด / เปิดเสียง */
    onToggle: () => void;
}

/** ข้อความปุ่มหลักตามสถานะ (ใช้เป็น aria-label และ tooltip ทุกแบบ) */
export function toggleLabel({ playing, waiting, failed }: Pick<MusicSkinProps, "playing" | "waiting" | "failed">) {
    if (failed) return "เล่นเพลงไม่ได้ กดเพื่อลองใหม่";
    if (waiting) return "เปิดเสียงเพลง";
    return playing ? "หยุดเพลง" : "เล่นเพลง";
}
