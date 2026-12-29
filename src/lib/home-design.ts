import { publicImageUrl } from "@/lib/storage-url";
import type { ThemeValue } from "@/lib/theme";
import {
    type HomeDesign,
    type HomeDesignBlock,
    homeDesignSchema,
    type HomeTemplate,
} from "@/lib/validators/home-design";

type CustomDesign = Exclude<HomeDesign, { template: "original" }>;
export type ResolvedHomeDesign = Required<CustomDesign>;

const retailBlocks: HomeDesignBlock[] = ["quick_actions", "categories", "apps", "games", "fonts"];

export const HOME_PRESETS = {
    market: {
        name: "ร้านแน่น · โชว์สินค้าเยอะ",
        layout: "ตารางสินค้าชิดกัน",
        description: "แบนเนอร์เตี้ย ปุ่มหมวดแบบไอคอน ดีล 1 แถว และตารางสินค้าแต่ละหมวด เห็นสินค้ามากที่สุดในหน้าเดียว",
        primary: "#6838d3",
        accent: "#ff5178",
        background: "#ffffff",
        card: "purchase",
        blocks: ["categories", "apps", "games", "fonts", "quick_actions"],
    },
    showcase: {
        name: "พาสเทลแบนเนอร์ใหญ่",
        layout: "เมนูซ้ายและดีลพิเศษ",
        description: "แบนเนอร์ใหญ่ เมนูด้านซ้าย ดีล 5 ใบ สินค้าแนะนำ 6 ใบพร้อมตัวกรอง และแถบสมัครสมาชิก",
        primary: "#6838d3",
        accent: "#ff5178",
        background: "#fcf9fd",
        card: "purchase",
        blocks: ["categories", "apps", "games", "fonts", "quick_actions"],
    },
    lavender: {
        name: "ม่วงละมุน",
        layout: "ฟอนต์ขึ้นก่อน",
        description: "แบนเนอร์เน้นฟอนต์ มีปุ่มดูฟอนต์ และแสดงตัวอย่างงานก่อนหมวดอื่น",
        primary: "#6941ae",
        accent: "#9062cb",
        background: "#faf7fd",
        card: "standard",
        blocks: ["quick_actions", "categories", "fonts", "apps", "games"],
    },
    mint: {
        name: "มิ้นต์–ลาเวนเดอร์",
        layout: "เกมขึ้นก่อน",
        description: "แบนเนอร์เต็มแนวพร้อมภาพขนาดใหญ่ และการ์ดเกมแบบภาพปกกว้าง",
        primary: "#6847ad",
        accent: "#138475",
        background: "#f4fcfa",
        card: "cover",
        blocks: ["quick_actions", "categories", "games", "apps", "fonts"],
    },
    berry: {
        name: "ชมพูเข้ม",
        layout: "แถบสลับหมวด",
        description: "เข้าถึงแอป เกม และฟอนต์จากแถบเมนู แล้วเลื่อนดูทีละหมวด",
        primary: "#a62556",
        accent: "#cc5277",
        background: "#fff6f7",
        card: "standard",
        blocks: retailBlocks,
    },
    rose: {
        name: "ชมพูโรส",
        layout: "สามหมวดเคียงกัน",
        description: "แสดงแอป เกม และฟอนต์พร้อมกันในสามคอลัมน์บนเดสก์ท็อป",
        primary: "#8a315d",
        accent: "#bd605d",
        background: "#fff7f5",
        card: "compact",
        blocks: retailBlocks,
    },
    "pastel-sidebar": {
        name: "พาสเทลเมนูข้าง",
        layout: "เมนูหมวดด้านข้าง",
        description: "เปิดหมวดจากเมนูซ้ายบนเดสก์ท็อป หรือพับเมนูบนมือถือ",
        primary: "#4d50a8",
        accent: "#a04983",
        background: "#faf8ff",
        card: "compact",
        blocks: ["categories", "quick_actions", "apps", "games", "fonts"],
    },
} satisfies Record<
    HomeTemplate,
    Pick<ResolvedHomeDesign, "primary" | "accent" | "background" | "card" | "blocks"> & {
        name: string;
        layout: string;
        description: string;
    }
>;

export const HOME_BLOCK_LABELS: Record<HomeDesignBlock, string> = {
    quick_actions: "เมนูลัด",
    categories: "เมนูหมวด",
    apps: "แอปพรีเมียม",
    games: "เติมเกม",
    fonts: "ฟอนต์",
};

export function parseHomeDesign(value: unknown): HomeDesign {
    const result = homeDesignSchema.safeParse(value);
    return result.success ? result.data : { template: "original" };
}

export function resolveHomeDesign(design: CustomDesign, storeTheme: ThemeValue): ResolvedHomeDesign {
    const preset = HOME_PRESETS[design.template];
    return {
        template: design.template,
        // สี: ไม่ได้ตั้งเฉพาะหน้าแรก → ใช้สีธีมเว็บ (setting theme ← lib/theme.ts) ให้หน้าบ้าน/หลังบ้านสีเดียวกัน
        primary: design.primary ?? storeTheme.primary,
        accent: design.accent ?? storeTheme.accent ?? preset.accent,
        // เลือกพื้นหน้าร้านขาวล้วนไว้ → ชนะสีพื้นเฉพาะหน้าแรก (storeTheme มาจาก surfaceTheme จึงเป็นขาวแล้ว)
        background: storeTheme.white_store ? storeTheme.background : (design.background ?? storeTheme.background),
        font: design.font ?? "store",
        card: design.card ?? preset.card,
        blocks: design.blocks ?? preset.blocks,
        // ค่าของแถบสมัครสมาชิกและจำนวนสินค้า (ใช้ใน store-market.tsx) · ไม่ตั้ง = ค่าเริ่มต้นด้านล่าง
        items: design.items ?? 12,
        // จำนวนการ์ดดีลพิเศษวันนี้ (ตั้งที่ home-design-editor.tsx) · ไม่ตั้ง = 5 ใบทุกเทมเพลต (เจ้าของสั่ง)
        deals: design.deals ?? 5,
        signup_image_path: design.signup_image_path === undefined ? DEFAULT_SIGNUP_IMAGE : design.signup_image_path,
        signup_title: design.signup_title || "สมัครสมาชิก",
        signup_text: design.signup_text || "รับสิทธิพิเศษ โค้ดส่วนลด และโปรโมชันก่อนใคร",
        topbar: design.topbar ?? MARKET_TOPBAR,
        topbar_right: design.topbar_right ?? MARKET_TOPBAR_RIGHT,
        // หัวเว็บร้านแน่น: ค่าเริ่มต้นแถวเดียว (bar) · stack = 3 ชั้นแบบเดิม
        header: design.header ?? "bar",
    };
}

/**
 * ข้อความแถบบนสุดของหัวเว็บร้านแน่น (จอคอม) เมื่อแอดมินยังไม่ตั้ง
 * แก้ได้ที่ /admin/settings/home_design (home-market-fields.tsx) → แสดงที่ components/layout/site-header.tsx
 */
export const MARKET_TOPBAR: ResolvedHomeDesign["topbar"] = [
    { label: "สมัครสมาชิกฟรี", href: "/register" },
    { label: "โค้ดส่วนลดพิเศษ", href: "/account/coupons" },
    { label: "สินค้าอัปเดตทุกวัน", href: "/products?sort=newest" },
    { label: "ส่งอัตโนมัติ 24 ชม.", href: "" },
];

/** ลิงก์ด้านขวาของแถบบนสุดเมื่อแอดมินยังไม่ตั้ง */
export const MARKET_TOPBAR_RIGHT: ResolvedHomeDesign["topbar_right"] = [
    { label: "ช่วยเหลือ", href: "/faq" },
    { label: "ติดต่อเรา", href: "/contact" },
];

/** มาสคอตเริ่มต้นของแถบสมัครสมาชิก (กระต่ายสตรอว์เบอร์รี) → public/secretary-avatars */
export const DEFAULT_SIGNUP_IMAGE = "/secretary-avatars/01.webp";
export const SIGNUP_MASCOTS = ["01", "02", "03", "04", "05"].map((n) => `/secretary-avatars/${n}.webp`);

/** path รูปแถบสมัครสมาชิก → URL ที่ใช้ใน <img> (มาสคอตในเว็บใช้ตรงๆ · รูปอัปโหลดผ่าน storage) */
export function signupImageUrl(path: string | null): string | null {
    if (!path) return null;
    return path.startsWith("/") ? path : publicImageUrl(path);
}
