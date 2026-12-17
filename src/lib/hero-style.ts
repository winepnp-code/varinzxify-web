import type { HeroStyle, StoreSettings } from "@api/modules/settings/types/settings.type";

/**
 * แบบแบนเนอร์หลักหน้าแรก (setting "home_text" ช่อง hero_*)
 * ที่มา: API settings.dto.ts (HERO_STYLES) → ใช้ที่ components/features/home/sections.tsx (HeroSection)
 * แก้ได้ที่หลังบ้าน /admin/settings/home_text (components/features/admin/hero-banner-editor.tsx)
 */
export type { HeroStyle };

export type HeroLook = {
    style: HeroStyle;
    autoplay: boolean;
    /** วินาทีต่อสไลด์ (3–15) */
    interval: number;
    /** แสดงหัวข้อ/ปุ่มทับบนรูป */
    caption: boolean;
};

/** รายการแบบให้แอดมินเลือก (ลำดับ = ลำดับการ์ดในหน้าเลือก) */
export const HERO_STYLE_LIST: { key: HeroStyle; label: string; hint: string }[] = [
    { key: "classic", label: "คลาสสิก", hint: "ข้อความ + ปุ่มซื้อ คู่กับรูปแบนเนอร์ 1 รูป (แบบเดิม)" },
    { key: "carousel", label: "สไลด์โชว์ เห็นภาพข้างๆ", hint: "รูปกลางใหญ่ เห็นรูปก่อน/ถัดไปจางๆ สองข้าง มีลูกศรและจุด" },
    { key: "fullwidth", label: "สไลด์เต็มกว้าง", hint: "รูปเต็มความกว้าง ทีละรูป มีจุดบอกลำดับ" },
];

/** อ่านค่าแบบแบนเนอร์ (แถวเก่าไม่มีช่อง → ใช้ค่าเริ่มต้นเดียวกับ API) */
export function heroLook(text: Partial<StoreSettings["home_text"]> | null | undefined): HeroLook {
    const interval = Number(text?.hero_interval ?? 5);
    return {
        style: HERO_STYLE_LIST.some((s) => s.key === text?.hero_style) ? text!.hero_style! : "fullwidth",
        autoplay: text?.hero_autoplay !== false,
        interval: Number.isFinite(interval) ? Math.min(15, Math.max(3, Math.round(interval))) : 5,
        caption: text?.hero_caption !== false,
    };
}
