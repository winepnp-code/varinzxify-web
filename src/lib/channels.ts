import type { ChannelKey } from "@api/modules/channels/channel.registry";
import type { StoreSettings } from "@api/modules/settings/types/settings.type";

import { isOn } from "@/lib/features";

export type { ChannelKey };

/**
 * ช่องทางขาย / โหมดหน้าเว็บ (ฝั่งหน้าเว็บ) — คู่กับทะเบียนฝั่ง API
 *   varinzxify-api/src/modules/channels/channel.registry.ts  (อ่าน README.md ในโฟลเดอร์นั้นก่อนแก้)
 *
 * ใช้โดย:
 *   - site-header.tsx            เมนูบนสุด (แสดงเฉพาะช่องทางที่เปิด)
 *   - app/(main)/page.tsx        หน้าแรก: ถ้าแอดมินเลือกโหมดอื่นเป็นหน้าแรก → พาไปหน้านั้น
 *   - requireChannel()           หน้าของช่องทางที่ปิด → 404 (lib/feature-guard.ts)
 *   - channels-editor.tsx        หน้าตั้งค่าหลังบ้าน /admin/settings/channels
 *
 * เพิ่มช่องทางใหม่: เพิ่ม 1 รายการด้านล่าง (key ต้องมีในทะเบียน API ก่อน) แล้วสร้างหน้า app/(main)/<href>
 */
export const CHANNELS: {
    key: ChannelKey;
    label: string;
    /** คำอธิบายในหน้าตั้งค่าหลังบ้าน */
    hint: string;
    href: string;
    /** ไอคอน (ชื่อ lucide ใช้ในหลังบ้าน) */
    icon: string;
    /** ช่องทางแบบแคตตาล็อก: กรองสินค้าตามชนิดนี้ */
    kind?: "app" | "game" | "font" | "mobile" | "card" | "bill";
    /** ร้านที่ยังไม่เคยตั้งค่า ถือว่าเปิดไหม (ต้องตรงกับ defaultOn ฝั่ง API) */
    defaultOn: boolean;
    /** หัวข้อ/คำโปรยบนหน้าแคตตาล็อก */
    title?: string;
    subtitle?: string;
}[] = [
    {
        key: "shop",
        label: "ร้านค้า",
        hint: "สินค้าทั้งหมด หมวดหมู่ และหน้าแรกแบบเดิม (ปิดแล้วหน้ารายการสินค้าจะซ่อน แต่หน้าสินค้าของช่องทางอื่นยังเปิดได้)",
        href: "/products",
        icon: "store",
        defaultOn: true,
    },
    {
        key: "topup",
        label: "เติมเงิน",
        hint: "หน้าเติมเงินเข้ากระเป๋าแยก /topup (โอนแนบสลิป / PromptPay / TrueMoney) · ต้องเปิดระบบกระเป๋าเงินด้วย",
        href: "/topup",
        icon: "wallet",
        defaultOn: true,
    },
    {
        key: "games",
        label: "เติมเกม",
        hint: 'แสดงเฉพาะสินค้าประเภท "เกม" (กรอก UID ผู้เล่น) ที่หน้า /games',
        href: "/games",
        icon: "gamepad-2",
        kind: "game",
        defaultOn: true,
        title: "เติมเกม",
        subtitle: "เลือกเกม ใส่ UID แล้วรับของได้ทันที",
    },
    {
        key: "fonts",
        label: "ขายฟอนต์",
        hint: 'แสดงเฉพาะสินค้าประเภท "ฟอนต์" ที่หน้า /fonts (ส่งลิงก์ดาวน์โหลด/ไลเซนส์ผ่านระบบส่งของเดิม)',
        href: "/fonts",
        icon: "type",
        kind: "font",
        defaultOn: false,
        title: "ฟอนต์",
        subtitle: "ฟอนต์ไทยและอังกฤษ พร้อมไลเซนส์ ดาวน์โหลดได้ทันทีหลังชำระเงิน",
    },
    {
        key: "mobile",
        label: "เติมเงินมือถือ",
        hint: "เติมเงิน/แพ็กเสริมมือถือทุกค่ายที่หน้า /mobile (นำเข้าค่ายที่ หลังบ้าน → เติมเกม · มือถือ · บัตร)",
        href: "/mobile",
        icon: "smartphone",
        kind: "mobile",
        defaultOn: false,
        title: "เติมเงินมือถือ",
        subtitle: "เลือกค่าย เลือกยอด ใส่เบอร์ จ่ายจากกระเป๋า เข้าทันที",
    },
    {
        key: "cards",
        label: "บัตรเงินสด/บัตรเกม",
        hint: "ขายบัตรเงินสด/บัตรเกมที่หน้า /cards · รหัสบัตรเก็บแบบเข้ารหัส ลูกค้าดูได้ที่ประวัติคำสั่งซื้อ",
        href: "/cards",
        icon: "credit-card",
        kind: "card",
        defaultOn: false,
        title: "บัตรเงินสด/บัตรเกม",
        subtitle: "ซื้อบัตรแล้วรับรหัสทันที ดูรหัสได้ที่ประวัติคำสั่งซื้อ",
    },
    {
        key: "bills",
        label: "จ่ายบิล",
        hint: "จ่ายค่าไฟ เน็ตบ้าน มือถือรายเดือน ทีวี บัตรทางด่วน ที่หน้า /bills · ไม่รับบัตรเครดิต/สินเชื่อ · ลองจ่ายจริง 1 รายการก่อนเปิด",
        href: "/bills",
        icon: "receipt",
        kind: "bill",
        defaultOn: false,
        title: "จ่ายบิล",
        subtitle: "จ่ายค่าไฟ เน็ต มือถือรายเดือน ด้วยยอดเงินในกระเป๋า ไม่สำเร็จคืนเงินอัตโนมัติ",
    },
    {
        key: "line-stickers",
        label: "สติกเกอร์ & ธีม LINE",
        hint: "เลือกสติกเกอร์และส่งเป็นของขวัญใน LINE",
        href: "/line-stickers",
        icon: "gift",
        defaultOn: true,
    },
];

type Settings = Pick<StoreSettings, "channels" | "features">;

/** ช่องทางนี้เปิดอยู่ไหม (ไม่เคยตั้ง = defaultOn · เติมเงินต้องเปิดระบบกระเป๋าเงินด้วย) — ตรรกะเดียวกับ channel.service.ts */
export function channelOn(settings: Settings, key: ChannelKey) {
    const def = CHANNELS.find((c) => c.key === key)!;
    if ((key === "topup" || key === "line-stickers") && !isOn(settings.features, "wallet")) return false;
    const v = settings.channels?.[key];
    return typeof v === "boolean" ? v : def.defaultOn;
}

/**
 * Robux เปิดขายอยู่ไหม (/admin/robux) → แท็บ Robux ในคำสั่งซื้อของลูกค้า (order-groups.ts)
 *   แบนเนอร์หน้าแรกและหน้าเติมเกมโชว์ก่อนเปิดขายได้ (lib/robux-shop.ts) · เจ้าของร้านไม่ให้ขึ้นบนสุดของหน้าแรก หัวเว็บ หรือเมนู · robux_available มาจาก API (varinzxify-api/src/modules/robux/robux.open.ts)
 */
export const robuxOn = (settings: Settings & { robux_available?: boolean }) =>
    Boolean(settings.robux_available) && channelOn(settings, "games");

/** ช่องทางที่ร้านนี้เปิดเองไม่ได้ (เว็บเช่าไม่มี wePAY) ← API settings closed_channels (varinzxify-api/src/modules/rental/shop-scope.ts) */
type Scope = { closed_channels?: ChannelKey[] };
export const availableChannels = (settings: Scope) => CHANNELS.filter((c) => !settings.closed_channels?.includes(c.key));

/** ร้านนี้ไม่มีระบบเติมเกมเลย → ซ่อนเมนู การ์ด คู่มือ และหน้าหลังบ้านที่เกี่ยวกับ wePAY/Robux */
export const topupClosed = (settings: Scope) => Boolean(settings.closed_channels?.includes("games"));

/** ช่องทางที่เปิดอยู่ (ตามลำดับในทะเบียน) → ใช้ทำเมนู */
export const openChannels = (settings: Settings) => CHANNELS.filter((c) => channelOn(settings, c.key));

/**
 * โหมดหน้าแรก: คืนช่องทางที่ต้องพาไป หรือ null = ใช้หน้าแรกแบบเดิม (Section ต่างๆ)
 *   - เลือกช่องทางที่เปิดอยู่ → ไปหน้านั้น
 *   - เลือกไว้แต่ถูกปิด → กลับหน้าร้านปกติ
 *   - ร้านค้า (shop) ถูกปิดด้วย → ไปช่องทางแรกที่ยังเปิด
 */
export function homeChannel(settings: Settings) {
    const home = settings.channels?.home;
    if (home && home !== "shop" && channelOn(settings, home)) return channelDef(home);
    if (channelOn(settings, "shop")) return null;
    return openChannels(settings)[0] ?? null;
}

export const channelDef = (key: ChannelKey) => CHANNELS.find((c) => c.key === key)!;

/** จุดหมายสำหรับค้นหาและเปิดแคตตาล็อกของช่องทางที่เปิดอยู่ */
export function storeShortcuts(settings: Settings) {
    const channels = openChannels(settings);
    return {
        services: [
            ...channels.map(({ href, icon, label, key }) => ({ href, icon, label: key === "shop" ? "สินค้าทั้งหมด" : label })),
            ...(channels.some(c => c.key === "shop") ? [{ href: "/categories", label: "หมวดหมู่", icon: "tag" }] : []),
            ...("discord_gift_available" in settings && settings.discord_gift_available ?
                [{href:"/discord-gifts",label:"Discord",icon:"gift"}]:[]),
        ],
        catalogs: channels.filter(({ key, kind }) => key === "shop" || kind).map(({ key, href, label }) => ({
            href,
            label: key === "shop" ? "สินค้า" : label,
            search: `${href}?focus=search`,
        })),
        topup: channels.some(({ key }) => key === "topup"),
    };
}

export type StoreShortcuts = ReturnType<typeof storeShortcuts>;

export function currentCatalog(path: string, { catalogs }: StoreShortcuts) {
    return catalogs.find(({ href }) => path === href || path.startsWith(`${href}/`)) ?? catalogs[0];
}
