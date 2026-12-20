import { publicEnv } from "@/lib/env";

/**
 * ตัวช่วยหน้าร้านฟอนต์ (/fonts, /fonts/[slug], /account/fonts) ใช้ได้ทั้งฝั่งเซิร์ฟเวอร์และเบราว์เซอร์
 * ข้อมูลมาจาก API modules/fonts (varinzxify-api/src/modules/fonts/README.md)
 */

/** URL ไฟล์ตัวอย่างใน bucket สาธารณะ font-previews (ไฟล์ขายจริงอยู่ bucket ส่วนตัว โหลดผ่านคลังฟอนต์เท่านั้น) */
export const fontPreviewUrl = (path: string | null | undefined) =>
    path ? `${publicEnv.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/font-previews/${path}` : null;

/** ชื่อ font-family ที่ลงทะเบียนให้ไฟล์ตัวอย่าง (ไม่ซ้ำต่อไฟล์) */
export const fontFamilyName = (path: string) => `vzf-${path.replace(/[^a-z0-9]/gi, "").slice(-24)}`;

export const DEFAULT_SAMPLE = "สวัสดี Hello!";

/** สีวงกลมเครือ → คลาสสีจาก token ธีม (ไม่ใส่สีตายตัว) · ไม่ตั้งสี = วนตามลำดับ */
const FAMILY_BG = {
    pink: "bg-pastel-pink",
    mint: "bg-pastel-mint",
    peach: "bg-pastel-peach",
    lavender: "bg-pastel-lavender",
    sky: "bg-pastel-sky",
} as const;
export type FamilyColor = keyof typeof FAMILY_BG;
const ORDER = Object.keys(FAMILY_BG) as FamilyColor[];
export const familyBg = (color: string | null | undefined, index = 0) =>
    FAMILY_BG[(color && color in FAMILY_BG ? color : ORDER[index % ORDER.length]) as FamilyColor];

/** ตารางตัวอย่างตัวอักษร (หน้าฟอนต์) */
export const GLYPH_SETS: { label: string; chars: string[] }[] = [
    { label: "พยัญชนะไทย (ก–ฮ)", chars: [..."กขฃคฅฆงจฉชซฌญฎฏฐฑฒณดตถทธนบปผฝพฟภมยรฤลฦวศษสหฬอฮ"] },
    {
        label: "สระ / วรรณยุกต์",
        chars: [
            "ะ",
            "ั",
            "า",
            "ำ",
            "ิ",
            "ี",
            "ึ",
            "ื",
            "ุ",
            "ู",
            "ฺ",
            "เ",
            "แ",
            "โ",
            "ใ",
            "ไ",
            "ๅ",
            "็",
            "่",
            "้",
            "๊",
            "๋",
            "์",
            "ํ",
            "ๆ",
            "ฯ",
        ],
    },
    { label: "a–z / A–Z", chars: [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"] },
    { label: "0–9", chars: [..."0123456789"] },
    { label: "เลขไทย ๐–๙", chars: [..."๐๑๒๓๔๕๖๗๘๙"] },
    { label: "เครื่องหมาย", chars: [..."!?.,:;'\"()[]{}@#$%&*+-=/_~฿"] },
];

/** สระ/วรรณยุกต์ที่ต้องมีตัวพาก่อนแสดง (ใช้ "อ" เป็นตัวพาให้เห็นตำแหน่งจริง) */
export const COMBINING = new Set(["ั", "ำ", "ิ", "ี", "ึ", "ื", "ุ", "ู", "ฺ", "็", "่", "้", "๊", "๋", "์", "ํ"]);
