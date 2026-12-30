import { channelDef, channelOn, type ChannelKey } from "@/lib/channels";
import type { getCategories, getSettings } from "@/lib/data";
import { HOME_BLOCK_LABELS, homeLook } from "@/lib/home-design";
import { HOME_CHANNEL_TILES, type HomeTemplate } from "@/lib/validators/home-design";

/**
 * รายการ "หมวด" ที่วางบนหน้าแรกได้ พร้อมลิงก์จริงของแต่ละหมวด
 *   ช่องทางขาย (แอป เกม ฟอนต์ มือถือ บัตร บิล LINE Discord เติมเงิน) + หมวดสินค้าทุกหมวดที่ร้านสร้าง (cat:<slug>)
 *   ใช้ที่หน้าร้าน (home/template-blocks.tsx) และตัวเลือกในหลังบ้าน (admin/home-blocks-fields.tsx) จากรายการเดียวกัน
 *   ช่องทางที่ร้านปิด / หมวดที่ซ่อนหรือลบไปแล้ว = ไม่อยู่ในรายการ หน้าแรกจึงไม่มีลิงก์เสีย
 */
export type HomeLink = {
    id: string;
    label: string;
    hint: string;
    href: string;
    /** ชื่อไอคอนใน ui/app-icon.tsx (ใช้เมื่อไม่มีไอคอน 3 มิติ) */
    icon: string;
    /** ไอคอน 3 มิติ public/home-art/icons */
    art: string | null;
    /** รูปหมวดที่ร้านอัปโหลด (path ใน storage) */
    image: string | null;
};

type Settings = Awaited<ReturnType<typeof getSettings>>;
export type HomeCategories = Pick<Awaited<ReturnType<typeof getCategories>>[number], "slug" | "name" | "icon" | "product_count">[];

const CHANNEL_OF: Record<Exclude<(typeof HOME_CHANNEL_TILES)[number], "discord-gifts">, ChannelKey> = {
    apps: "shop", games: "games", fonts: "fonts", mobile: "mobile", cards: "cards", bills: "bills",
    "line-stickers": "line-stickers", topup: "topup",
};
const HINTS: Record<(typeof HOME_CHANNEL_TILES)[number], string> = {
    apps: "แอปยอดนิยม เลือกแพ็กเกจได้เลย",
    games: "เลือกเกมและแพ็กที่ต้องการ",
    fonts: "ฟอนต์ไทยหลากสไตล์",
    mobile: "เติมเงินและแพ็กเสริมทุกค่าย",
    cards: "บัตรเงินสดและบัตรเกม",
    bills: "จ่ายบิลด้วยยอดเงินในกระเป๋า",
    "line-stickers": "สติกเกอร์ ธีม และอิโมจิ",
    "discord-gifts": "ของตกแต่งโปรไฟล์ Discord",
    topup: "เติมยอดเงินเข้ากระเป๋า",
};

// ไอคอนที่แอดมินเลือกให้หมวด → ไอคอน 3 มิติที่ใกล้เคียง (ไม่มีในนี้ = ใช้ไอคอนเส้นตามที่เลือก)
const ART: Record<string, string> = {
    clapperboard: "video", film: "video", tv: "apps", music: "music", headphones: "music", "gamepad-2": "games",
    sparkles: "ai", palette: "design", briefcase: "work", boxes: "work", "graduation-cap": "edu", "book-open": "edu",
    smartphone: "mobile", "layout-grid": "all", store: "bag", "shopping-bag": "bag", gift: "gift", crown: "crown", star: "star",
    wallet: "topup", "credit-card": "cards", receipt: "bills", "message-circle": "chat", type: "fonts",
};
const iconArt = (name: string | undefined) => (name ? `/home-art/icons/${name}.webp` : null);

/** ทุกหมวดที่วางได้ตอนนี้ (เฉพาะที่ร้านเปิดอยู่) */
export function homeLinks(settings: Settings, categories: HomeCategories): HomeLink[] {
    const channels = HOME_CHANNEL_TILES.flatMap((id): HomeLink[] => {
        const base = { id, label: HOME_BLOCK_LABELS[id], hint: HINTS[id], art: iconArt(id), image: null };
        if (id === "discord-gifts") {
            const on = "discord_gift_available" in settings && settings.discord_gift_available;
            return on ? [{ ...base, href: "/discord-gifts", icon: "gift" }] : [];
        }
        const key = CHANNEL_OF[id];
        if (!channelOn(settings, key)) return [];
        const { href, icon } = channelDef(key);
        return [{ ...base, href: id === "apps" ? "/products?kind=app" : href, icon }];
    });
    if (!channelOn(settings, "shop")) return channels;
    return [
        ...channels,
        ...categories.map((c) => ({
            id: `cat:${c.slug}`,
            label: c.name,
            hint: `${c.product_count.toLocaleString("th-TH")} สินค้า`,
            href: `/products?category=${c.slug}`,
            icon: c.icon || "tag",
            art: iconArt(ART[c.icon ?? ""]),
            image: ("image_path" in c ? (c.image_path as string | null) : null) ?? null,
        })),
    ];
}

/** ปุ่มหมวดเริ่มต้นเมื่อแอดมินยังไม่เลือกเอง: แบบ 6 ปุ่มลัด = หมวดหลักของร้าน + ช่องทางอื่น · แบบอื่น = ช่องทางขาย */
export function defaultTiles(template: HomeTemplate, links: HomeLink[], categories: HomeCategories): string[] {
    const channels = links.filter((l) => !l.id.startsWith("cat:"));
    if (homeLook(template).quick !== 6) return channels.filter((l) => l.id !== "topup").map((l) => l.id);
    const top = categories
        .filter((c) => c.product_count > 0 && !("parent_id" in c && c.parent_id))
        // หมวดเกม/ฟอนต์มีปุ่มช่องทางของตัวเองอยู่แล้ว ไม่ใส่ซ้ำ
        .filter((c) => !("kind" in c) || c.kind === "app")
        .map((c) => `cat:${c.slug}`)
        .filter((id) => links.some((l) => l.id === id));
    if (!top.length) return channels.map((l) => l.id);
    return [...top.slice(0, 9), ...channels.filter((l) => l.id !== "apps" && l.id !== "topup").map((l) => l.id)].slice(0, 12);
}

/** id ที่เลือกไว้ → ลิงก์จริงตามลำดับ (ข้ามอันที่ปิด/ลบไปแล้ว) */
export const pickLinks = (ids: string[], links: HomeLink[]) =>
    ids.flatMap((id) => links.find((l) => l.id === id) ?? []);
