import type { StoreSettings } from "@api/modules/settings/types/settings.type";

import { channelOn, CHANNELS, type ChannelKey, robuxLink } from "@/lib/channels";
import { isOn, routeOff } from "@/lib/features";

/**
 * ลิงก์ที่แอดมินเลือก + เรียงเองได้ ใน 2 จุด (ตั้งที่หลังบ้าน /admin/settings/channels → channels-editor.tsx)
 *   header = แท็บบนหัวเว็บจอคอม (components/layout/desktop-nav.tsx ผ่าน lib/store-nav.ts desktopNav)
 *   chips  = ปุ่มไอคอนกลมใต้แบนเนอร์หน้าแรกร้านแน่น (CategoryChips ใน components/features/home/store-showcase.tsx)
 * เก็บเป็นรายการ id ใน setting "channels" (header_tabs / home_chips ← varinzxify-api settings.dto.ts)
 *   ไม่เคยตั้ง = ใช้ DEFAULT_* ด้านล่าง · id ที่ไม่รู้จัก/ช่องทางหรือฟังก์ชันที่ปิดอยู่ = ข้ามไปเอง
 * เพิ่มลิงก์ใหม่: เพิ่ม 1 รายการใน NAV_LINKS (หลังบ้านแสดงให้เลือกเอง)
 */
export type NavLink = {
    id: string;
    href: string;
    label: string;
    /** ชื่อสั้นสำหรับแท็บหัวเว็บ (แถบแคบ) · ไม่ใส่ = ใช้ label */
    short?: string;
    icon: string; // ชื่อไอคอนใน components/ui/app-icon.tsx
    /** แท็บเด่น (พื้นสี) */
    highlight?: boolean;
};

type Settings = Pick<StoreSettings, "channels" | "features"> & { discord_gift_available?: boolean; robux_available?: boolean };

// แต่ละลิงก์: ข้อมูล + เงื่อนไขว่าตอนนี้ร้านเปิดหน้านั้นอยู่ไหม
const channel = (key: ChannelKey, extra?: Partial<NavLink>) => {
    const c = CHANNELS.find((x) => x.key === key)!;
    return {
        link: { id: key, href: c.href, label: c.label, icon: c.icon, ...extra },
        on: (s: Settings) => channelOn(s, key),
    };
};

const NAV_LINKS: { link: NavLink; on: (s: Settings) => boolean }[] = [
    { link: { id: "home", href: "/", label: "หน้าแรก", icon: "house" }, on: () => true },
    { link: { id: "products", href: "/products", label: "สินค้าทั้งหมด", icon: "shopping-bag" }, on: (s) => channelOn(s, "shop") },
    { link: { id: "apps", href: "/products?kind=app", label: "แอปพรีเมียม", icon: "crown" }, on: (s) => channelOn(s, "shop") },
    channel("topup"),
    channel("games"),
    channel("fonts", { label: "ฟอนต์" }),
    channel("mobile"),
    channel("cards"),
    channel("line-stickers", { short: "สติกเกอร์ LINE" }),
    {
        link: { id: "discord-gifts", href: "/discord-gifts", label: "ของตกแต่ง Discord", icon: "gift" },
        on: (s) => Boolean(s.discord_gift_available),
    },
    { link: { id: "popular", href: "/products?sort=popular", label: "ขายดี", icon: "flame" }, on: (s) => channelOn(s, "shop") },
    { link: { id: "newest", href: "/products?sort=newest", label: "มาใหม่", icon: "package-plus" }, on: (s) => channelOn(s, "shop") },
    { link: { id: "promotions", href: "/promotions", label: "โปรโมชั่น", icon: "badge-percent" }, on: (s) => isOn(s.features, "promotions") },
    { link: { id: "coupons", href: "/account/coupons", label: "แจกโค้ด", icon: "ticket-percent" }, on: (s) => isOn(s.features, "coupons") },
    { link: { id: "categories", href: "/categories", label: "หมวดหมู่", icon: "tag" }, on: (s) => channelOn(s, "shop") },
    { link: { id: "orders", href: "/orders", label: "ตรวจสอบคำสั่งซื้อ", icon: "package" }, on: () => true },
    { link: { id: "contact", href: "/contact", label: "ติดต่อเรา", icon: "headphones" }, on: () => true },
];

/** ทุกลิงก์ที่เลือกได้ (ใช้ในหน้าตั้งค่าหลังบ้าน) */
export const NAV_LINK_OPTIONS: NavLink[] = NAV_LINKS.map((l) => l.link);

// ค่าเริ่มต้นเมื่อแอดมินยังไม่เคยตั้ง
export const DEFAULT_HEADER = ["home", "products", "topup", "games", "fonts", "line-stickers", "promotions"];
export const DEFAULT_CHIPS = [
    "apps", "topup", "games", "fonts", "mobile", "cards", "line-stickers", "discord-gifts",
    "popular", "newest", "promotions", "coupons", "categories",
];

// ชุดเริ่มต้นเดิมก่อนมีร้าน Discord: หลังบ้านเคยบันทึกชุดนี้ทั้งที่แอดมินไม่ได้แก้ → ใช้ชุดเริ่มต้นปัจจุบันแทน
const isOldChips = (ids: string[]) => ids.join() === DEFAULT_CHIPS.filter((id) => id !== "discord-gifts").join();

/** ปุ่มลัดหน้าแรกจากค่าที่บันทึกไว้ (ไม่เคยตั้ง/ยังเป็นชุดเริ่มต้นเดิม = DEFAULT_CHIPS) */
export const homeChips = (saved?: string[]) => (!saved || isOldChips(saved) ? DEFAULT_CHIPS : saved);

/** ก่อนบันทึก (channels-editor.tsx): แอดมินเอา Discord ออกเองจนเหมือนชุดเดิม → เติม id "custom" (ไม่แสดง) ให้รู้ว่าตั้งใจเอาออก */
export const chipsToSave = (chips: string[]) => (isOldChips(chips) ? [...chips, "custom"] : chips);

/** ลิงก์ที่ใช้จริงตามลำดับที่เลือก (ข้ามที่ร้านปิดอยู่ / แอดมินปิดหน้า ← lib/features.ts routeOff) */
export function navLinks(settings: Settings, where: "header" | "chips"): NavLink[] {
    const ids = where === "header" ? (settings.channels?.header_tabs ?? DEFAULT_HEADER) : homeChips(settings.channels?.home_chips);
    const links = ids
        .map((id) => NAV_LINKS.find((l) => l.link.id === id))
        .filter((l): l is (typeof NAV_LINKS)[number] => Boolean(l) && l!.on(settings))
        .map((l) => l.link)
        .filter((l) => !routeOff(settings.features, l.href));
    // แท็บพิเศษ Robux อยู่หน้าสุดเสมอ (ต่อจาก "หน้าแรก" ถ้าอยู่อันแรก) ไม่ขึ้นกับรายการที่แอดมินบันทึกไว้
    const robux = robuxLink(settings);
    if (robux) links.splice(links[0]?.id === "home" ? 1 : 0, 0, robux);
    return links;
}
