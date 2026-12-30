import { z } from "zod";

export const HOME_TEMPLATES = [
    "market",
    "showcase",
    "giftbox",
    "bento",
    "picks",
    "stage",
    "digital",
    "lavender",
    "mint",
    "berry",
    "rose",
    "pastel-sidebar",
] as const;
// บล็อกที่วางในหน้าแรกได้ (นอกจากนี้ยังวางหมวดสินค้าของร้านได้ทุกหมวดด้วย "cat:<slug>")
//   ช่องทาง: apps…topup · ชั้นรวม: ready (พร้อมส่ง) popular newest deals featured · promos = การ์ดโปรโมตคู่
export const HOME_DESIGN_BLOCKS = [
    "quick_actions",
    "categories",
    "promos",
    "apps",
    "games",
    "fonts",
    "mobile",
    "cards",
    "bills",
    "line-stickers",
    "discord-gifts",
    "topup",
    "ready",
    "popular",
    "newest",
    "deals",
    "featured",
] as const;
// ช่องทางที่ใช้เป็นปุ่มหมวดในบล็อก "categories" ได้
export const HOME_CHANNEL_TILES = [
    "apps",
    "games",
    "fonts",
    "mobile",
    "cards",
    "bills",
    "line-stickers",
    "discord-gifts",
    "topup",
] as const;
// ภาพตัวอย่างแบนเนอร์ที่มากับเว็บ (varinzxify-client/public/home-art/<ชื่อ>.webp)
export const HOME_ARTS = [
    "giftbox",
    "foxphone",
    "cakestand",
    "cinema",
    "music",
    "work",
    "fonts",
    "foxtablet",
    "foxbox",
    "foxlaptop",
    "foxwave",
    "store",
    "party",
    "games",
    "foxcrown",
    "vip",
    "rewards",
] as const;

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/);
// รูปแถบสมัครสมาชิก: รูปที่หลังบ้านอัปโหลด (branding/...) หรือมาสคอตในเว็บ (public/secretary-avatars)
const signupImage = z
    .string()
    .regex(/^(branding\/[0-9a-f-]{36}\.(webp|avif|png|jpg)|\/secretary-avatars\/[\w-]{1,40}\.(webp|png))$/);

// แถบบนสุดหัวเว็บร้านแน่น (จอคอม): ลิงก์ภายในเว็บเท่านั้น (กัน javascript: และลิงก์ออกนอกเว็บ) · "" = ข้อความไม่มีลิงก์
const topbarItem = z.strictObject({
    label: z.string().trim().min(1).max(40),
    href: z.union([z.literal(""), z.string().regex(/^\/(?!\/)[\w\-./?=&%#]{0,200}$/)]),
});

// หมวดสินค้าของร้าน เช่น cat:movies-series (slug กติกาเดียวกับ products/dtos/product.dto.ts)
const categoryId = z.string().regex(/^cat:[a-z0-9-]{2,80}$/);
const unique = (ids: string[]) => new Set(ids).size === ids.length;

export const homeDesignSchema = z.discriminatedUnion("template", [
    z.strictObject({ template: z.literal("original") }),
    z.strictObject({
        template: z.enum(HOME_TEMPLATES),
        primary: color.optional(),
        accent: color.optional(),
        background: color.optional(),
        font: z.enum(["store", "prompt", "kanit"]).optional(),
        card: z.enum(["standard", "compact", "cover", "purchase"]).optional(),
        // จำนวนสินค้าต่อหมวด และแถบสมัครสมาชิก (ใช้กับเทมเพลต market)
        items: z.number().int().min(6).max(24).optional(),
        // จำนวนการ์ดแถว "ดีลพิเศษวันนี้" หน้าแรก (ทุกเทมเพลต) · ไม่ตั้ง = 5 ← home/store-showcase.tsx
        deals: z.number().int().min(1).max(20).optional(),
        signup_image_path: signupImage.nullable().optional(),
        signup_title: z.string().trim().max(60).optional(),
        signup_text: z.string().trim().max(120).optional(),
        // ไม่ตั้ง = ข้อความเริ่มต้น (MARKET_TOPBAR ใน lib/home-design.ts ฝั่งหน้าเว็บ) · [] = ซ่อนแถบบนสุด
        topbar: z.array(topbarItem).max(6).optional(),
        // ลิงก์ด้านขวาของแถบบนสุด (ไม่ตั้ง = ช่วยเหลือ / ติดต่อเรา · [] = ไม่แสดง)
        topbar_right: z.array(topbarItem).max(4).optional(),
        // รูปแบบหัวเว็บร้านแน่น: bar = แถวเดียว (โลโก้ซ้าย เมนู ไอคอนขวา) · stack = 3 ชั้น (แถบบนสุด + ช่องค้นหา + แถวเมนูหมวด)
        // ไม่ตั้ง = bar · แสดงที่ varinzxify-client/src/components/layout/site-header.tsx
        header: z.enum(["bar", "stack"]).optional(),
        // An omitted list uses the template defaults. Items absent from a saved list are hidden.
        blocks: z
            .array(z.union([z.enum(HOME_DESIGN_BLOCKS), categoryId]))
            .max(30)
            .refine(unique, "ส่วนหน้าแรกซ้ำกัน")
            .optional(),
        // ปุ่มในบล็อก "เมนูหมวด" ตามลำดับที่เลือก · ไม่ตั้ง = ตามเทมเพลต (lib/home-blocks.ts ฝั่งหน้าเว็บ)
        tiles: z
            .array(z.union([z.enum(HOME_CHANNEL_TILES), categoryId]))
            .max(24)
            .refine(unique, "หมวดซ้ำกัน")
            .optional(),
        // แบนเนอร์: banners = แบนเนอร์ของร้าน (ไม่มีรูป = ใช้ภาพตัวอย่าง) · starter = แบนเนอร์ตัวอย่างเสมอ · ไม่ตั้ง = banners
        hero: z.enum(["banners", "starter"]).optional(),
        // ภาพตัวอย่างหลักบนแบนเนอร์ · ไม่ตั้ง = ภาพประจำเทมเพลต
        hero_art: z.enum(HOME_ARTS).optional(),
    }),
]);

export type HomeDesign = z.infer<typeof homeDesignSchema>;
export type HomeTemplate = (typeof HOME_TEMPLATES)[number];
export type HomeDesignBlock = (typeof HOME_DESIGN_BLOCKS)[number];
export type HomeArt = (typeof HOME_ARTS)[number];
