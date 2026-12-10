import dynamic from "next/dynamic";
import type { ComponentType } from "react";

import type { MusicSkinProps } from "./types";

/**
 * ทะเบียนแบบกล่องเพลง (setting music.style เก็บ key ของที่นี่)
 * - แต่ละแบบแยกไฟล์ + แยก chunk (next/dynamic) → หน้าร้านโหลดเฉพาะแบบที่เลือก
 * - เพิ่มแบบใหม่: เขียนไฟล์ใน skins/ ที่รับ MusicSkinProps (types.ts) + เพิ่ม 1 รายการที่นี่ (ไม่ต้องแก้ API)
 * - ใช้ที่: components/music/music-dock.tsx (หน้าร้าน) · features/admin/music-editor.tsx (เลือกแบบ + ตัวอย่าง)
 */
export interface MusicSkinDef {
    key: string;
    /** ชื่อไทยในหลังบ้าน */
    label: string;
    hint: string;
    /** ขนาดบนจอ (แสดงในหลังบ้าน) */
    size: string;
    /** วิดีโอเปิดค้างตลอด (การ์ด) · false = วิดีโอเด้งขึ้นเฉพาะตอนเล่น */
    alwaysVideo: boolean;
    /** ใช้รูปปก/สีแผ่นเสียง (หลังบ้านซ่อนช่องตั้งค่าที่ไม่เกี่ยว) */
    usesCover: boolean;
    Component: ComponentType<MusicSkinProps>;
}

export const MUSIC_SKINS: MusicSkinDef[] = [
    {
        key: "vinyl",
        label: "แผ่นเสียงหมุน",
        hint: "แผ่นเสียงพร้อมรูปปก หมุนตอนเล่น มีตัวโน้ตลอย",
        size: "56px",
        alwaysVideo: false,
        usesCover: true,
        Component: dynamic(() => import("./vinyl")),
    },
    {
        key: "pill",
        label: "แถบเล็ก",
        hint: "แถบชื่อเพลง + equalizer เต้นตามจังหวะ",
        size: "สูง 40px",
        alwaysVideo: false,
        usesCover: false,
        Component: dynamic(() => import("./pill")),
    },
    {
        key: "note",
        label: "ตัวโน้ตเด้ง",
        hint: "ปุ่มกลมเล็กสุด ตัวโน้ตเด้งตอนเล่น",
        size: "48px",
        alwaysVideo: false,
        usesCover: false,
        Component: dynamic(() => import("./note")),
    },
    {
        key: "card",
        label: "การ์ดวิดีโอ",
        hint: "วิดีโอเปิดค้างพร้อมแถบควบคุม (ใหญ่สุด)",
        size: "216px",
        alwaysVideo: true,
        usesCover: false,
        Component: dynamic(() => import("./card")),
    },
];

/** หาแบบจาก key · ไม่รู้จัก (เช่นแบบที่ถูกลบ) → แผ่นเสียง */
export const findSkin = (key: string | undefined) => MUSIC_SKINS.find((s) => s.key === key) ?? MUSIC_SKINS[0]!;
