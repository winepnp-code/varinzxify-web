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

/**
 * แอปที่ใช้ฟอนต์ได้ → ช่องติ๊ก "ใช้งานได้กับ" ในหลังบ้าน (admin/font-setup.tsx) และชิปบนหน้าฟอนต์ /fonts/[slug]
 * เก็บใน API เป็นข้อความคั่นด้วย , (font_details.compatible_apps) · เพิ่มแอปใหม่ในรายการนี้ได้เลย ไม่ต้องแก้ API
 */
export const FONT_APP_GROUPS: { label: string; apps: string[] }[] = [
    { label: "ออกแบบกราฟิก", apps: ["Photoshop", "Illustrator", "InDesign", "Figma", "Canva", "Affinity", "CorelDRAW", "Lightroom"] },
    { label: "วาดภาพ / มือถือ-แท็บเล็ต", apps: ["Procreate", "ibis Paint", "Clip Studio Paint", "GoodNotes", "Notability", "PicsArt"] },
    { label: "เอกสาร / นำเสนอ", apps: ["Word", "PowerPoint", "Excel", "Google Docs", "Google Slides", "Keynote", "Pages"] },
    { label: "ตัดต่อวิดีโอ", apps: ["CapCut", "Premiere Pro", "After Effects", "Final Cut Pro", "DaVinci Resolve"] },
    { label: "งานพิมพ์ / ตัด / 3D", apps: ["Cricut Design Space", "Silhouette Studio", "Blender"] },
];
export const FONT_APPS = FONT_APP_GROUPS.flatMap((g) => g.apps);
/** คำปิดท้ายรายการ ("และแอปอื่นที่รองรับฟอนต์") */
export const APPS_ETC = "ฯลฯ";

/** แยกข้อความเก่า "Photoshop, Word, ฯลฯ" → แอปที่ติ๊ก + แอปอื่นที่พิมพ์เอง + มี ฯลฯ ไหม (ชื่อไม่สนตัวพิมพ์เล็ก/ใหญ่) */
export function splitApps(text: string) {
    const known = new Map(FONT_APPS.map((a) => [a.toLowerCase(), a]));
    const picked: string[] = [];
    const others: string[] = [];
    let etc = false;
    for (const raw of text.split(",")) {
        const name = raw.trim();
        if (!name) continue;
        if (name === APPS_ETC) etc = true;
        else if (known.has(name.toLowerCase())) picked.push(known.get(name.toLowerCase())!);
        else others.push(name);
    }
    return { picked, others, etc };
}

/** รวมกลับเป็นข้อความเก็บใน API (เรียงตามรายการ → แอปอื่น → ฯลฯ) */
export function joinApps(picked: string[], others: string, etc: boolean) {
    const extra = others.split(",").map((s) => s.trim()).filter((s) => s && s !== APPS_ETC);
    const list = [...FONT_APPS.filter((a) => picked.includes(a)), ...new Set(extra)];
    return [...list, ...(etc ? [APPS_ETC] : [])].join(", ");
}

/** ชื่อเครือสำหรับแสดง: ถ้าแอดมินตั้งชื่อหมวดขึ้นต้นด้วย "เครือ" อยู่แล้ว ไม่เติมซ้ำ ("เครือ เครือ Mintai" → "เครือ Mintai") */
export const familyLabel = (name: string) => (name.trim().startsWith("เครือ") ? name.trim() : `เครือ ${name.trim()}`);
/** ตัวย่อในวงกลมเครือ (ตัดคำว่า "เครือ" ออกก่อน) */
export const familyInitials = (name: string) => [...name.replace(/^เครือ\s*/, "")].slice(0, 2).join("");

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
