import { publicImageUrl } from "@/lib/storage-url";
import type { ThemeValue } from "@/lib/theme";
import {
    type HomeArt,
    type HomeDesign,
    type HomeDesignBlock,
    homeDesignSchema,
    type HomeTemplate,
} from "@/lib/validators/home-design";

type CustomDesign = Exclude<HomeDesign, { template: "original" }>;
/** hero_art / tiles ว่าง = ยังไม่ตั้ง (ใช้ของเทมเพลต ← lib/home-blocks.ts, home/template-hero.tsx) */
export type ResolvedHomeDesign = Required<Omit<CustomDesign, "tiles" | "hero_art">> & Pick<CustomDesign, "tiles" | "hero_art">;

/**
 * โครงของเทมเพลต (ใช้ใน components/features/home/template-*.tsx + designed-home.module.css)
 *   hero  = ทรงแบนเนอร์ · tiles = ทรงปุ่มหมวด · quick = ปุ่มลัด 6 ปุ่มไอคอนเส้น หรือ 4 ปุ่มใหญ่
 *   shelf = จำนวนคอลัมน์ของชั้นสินค้าที่วางติดกัน · per = สินค้าต่อชั้น
 */
export type HomeLook = {
    hero: "split" | "reverse" | "full" | "stage" | "bento" | "picks";
    art: HomeArt;
    facts?: "check" | "chips" | "pill";
    tiles: "row" | "pills" | "circles" | "cards" | "covers" | "tabs" | "strip" | "side";
    quick: 4 | 6;
    shelf: 1 | 2 | 3 | 4;
    per: number;
};
const collections: HomeDesignBlock[] = ["ready", "popular", "newest", "deals"];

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
        look: { hero: "full", art: "store", tiles: "row", quick: 4, shelf: 1, per: 6 },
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
        look: { hero: "full", art: "store", tiles: "row", quick: 4, shelf: 1, per: 6 },
    },
    giftbox: {
        name: "กล่องของขวัญชมพู",
        layout: "แบนเนอร์เต็มจอ · สินค้า 4 คอลัมน์",
        description: "แบนเนอร์เต็มความกว้าง แถวหมวดหลายสี ปุ่มลัด และพร้อมส่ง ขายดี มาใหม่ ลดราคา เรียงเคียงกัน",
        primary: "#b83264",
        accent: "#8f6ad6",
        background: "#fff7fa",
        card: "standard",
        blocks: ["categories", "quick_actions", ...collections],
        look: { hero: "full", art: "giftbox", tiles: "row", quick: 6, shelf: 4, per: 2 },
    },
    bento: {
        name: "เบนโตะพาสเทล",
        layout: "แบนเนอร์คู่การ์ดข้าง",
        description: "แบนเนอร์ใหญ่ซ้าย การ์ดสมาชิก VIP กับสะสมดาวขวา ปุ่มหมวดทรงแคปซูล และชั้นสินค้าเป็นกล่องคู่",
        primary: "#b83264",
        accent: "#8f6ad6",
        background: "#fcf7ff",
        card: "compact",
        blocks: ["quick_actions", "categories", ...collections],
        look: { hero: "bento", art: "foxphone", tiles: "pills", quick: 6, shelf: 2, per: 2 },
    },
    picks: {
        name: "มินต์มิลค์",
        layout: "สินค้ายอดนิยมในแบนเนอร์",
        description: "แบนเนอร์มีแผงสินค้ายอดนิยมให้กดซื้อได้เลย หมวดสลับสีชมพู มินต์ ม่วง และชั้นสินค้าเรียงคู่",
        primary: "#c02f6b",
        accent: "#4fae93",
        background: "#fff8fb",
        card: "standard",
        blocks: ["quick_actions", "categories", ...collections],
        look: { hero: "picks", art: "cakestand", tiles: "pills", quick: 6, shelf: 2, per: 3 },
    },
    stage: {
        name: "ม่วงเวทีสามภาพ",
        layout: "แบนเนอร์สามจอ",
        description: "หัวข้ออยู่กลาง ภาพสามจอเรียงโค้ง หมวดเป็นวงกลม และชั้นสินค้ามีการ์ดปกนำหน้า",
        primary: "#b03a78",
        accent: "#8a6be0",
        background: "#faf6ff",
        card: "standard",
        blocks: ["quick_actions", "categories", ...collections],
        look: { hero: "stage", art: "cinema", tiles: "circles", quick: 6, shelf: 1, per: 4 },
    },
    digital: {
        name: "ดิจิทัลสโตร์",
        layout: "แบนเนอร์เต็มจอ · การ์ดโปรคู่",
        description: "แบนเนอร์ฟ้าม่วงเต็มจอ แถบหมวดสีขาว การ์ดโปรโมตสองหมวด สินค้ายอดนิยมหกใบ และแถบสมัครสมาชิก",
        primary: "#6b45dd",
        accent: "#f0468a",
        background: "#f8f9ff",
        card: "standard",
        blocks: ["categories", "promos", "popular", "quick_actions"],
        look: { hero: "full", art: "party", facts: "chips", tiles: "strip", quick: 4, shelf: 1, per: 6 },
    },
    lavender: {
        name: "ม่วงละมุน",
        layout: "แบนเนอร์ฟอนต์นำ",
        description: "แบนเนอร์โชว์ตัวอย่างฟอนต์ ปุ่มหมวดหลักใหญ่ และแอป เกม ฟอนต์ แถวละ 3 ใบ",
        primary: "#6941ae",
        accent: "#9062cb",
        background: "#faf7fd",
        card: "compact",
        blocks: retailBlocks,
        look: { hero: "split", art: "fonts", tiles: "cards", quick: 4, shelf: 1, per: 3 },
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
        look: { hero: "split", art: "foxtablet", facts: "chips", tiles: "covers", quick: 4, shelf: 1, per: 4 },
    },
    berry: {
        name: "ชมพูเข้ม",
        layout: "แถบสลับหมวด",
        description: "เข้าถึงแอป เกม และฟอนต์จากแถบเมนู แล้วเลื่อนดูทีละหมวด",
        primary: "#a62556",
        accent: "#cc5277",
        background: "#fff6f7",
        card: "compact",
        blocks: retailBlocks,
        look: { hero: "split", art: "foxbox", facts: "check", tiles: "tabs", quick: 4, shelf: 1, per: 3 },
    },
    rose: {
        name: "ชมพูโรส",
        layout: "สามหมวดเคียงกัน",
        description: "แสดงแอป เกม และฟอนต์พร้อมกันในสามคอลัมน์บนเดสก์ท็อป",
        primary: "#8a315d",
        accent: "#bd605d",
        background: "#fff7f5",
        card: "compact",
        blocks: ["quick_actions", "apps", "games", "fonts"],
        look: { hero: "reverse", art: "foxlaptop", facts: "pill", tiles: "cards", quick: 4, shelf: 3, per: 3 },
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
        look: { hero: "split", art: "foxwave", facts: "pill", tiles: "side", quick: 4, shelf: 1, per: 3 },
    },
} satisfies Record<
    HomeTemplate,
    Pick<ResolvedHomeDesign, "primary" | "accent" | "background" | "card" | "blocks"> & {
        name: string;
        layout: string;
        description: string;
        look: HomeLook;
    }
>;

export const homeLook = (template: HomeTemplate): HomeLook => HOME_PRESETS[template].look;
/** showcase และ market ใช้ตัวเรนเดอร์ของตัวเอง (store-showcase.tsx) บล็อกที่วางได้จึงต่างจากแบบอื่น */
export const isShowcase = (template: HomeTemplate) => template === "showcase" || template === "market";

export const HOME_BLOCK_LABELS: Record<HomeDesignBlock, string> = {
    quick_actions: "เมนูลัด",
    categories: "เมนูหมวด",
    promos: "การ์ดโปรโมตคู่",
    apps: "แอปพรีเมียม",
    games: "เติมเกม",
    fonts: "ฟอนต์",
    mobile: "เติมเงินมือถือ",
    cards: "บัตรเงินสด/บัตรเกม",
    bills: "จ่ายบิล",
    "line-stickers": "สติกเกอร์ & ธีม LINE",
    "discord-gifts": "ของตกแต่ง Discord",
    topup: "เติมเงิน",
    ready: "ของพร้อมส่ง",
    popular: "สินค้าขายดี",
    newest: "สินค้ามาใหม่",
    deals: "สินค้าลดราคา",
    featured: "สินค้าแนะนำ",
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
        background: design.background ?? storeTheme.background,
        font: design.font ?? "store",
        card: design.card ?? preset.card,
        blocks: design.blocks ?? preset.blocks,
        tiles: design.tiles,
        hero: design.hero ?? "banners",
        hero_art: design.hero_art,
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
