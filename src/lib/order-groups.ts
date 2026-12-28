import type { OrderGroup } from "@api/modules/orders/order-groups";
import type { StoreSettings } from "@api/modules/settings/types/settings.type";

import { channelDef, channelOn, robuxOn, topupClosed } from "@/lib/channels";

export type { OrderGroup };

/**
 * หมวดของคำสั่งซื้อ: แท็บในประวัติสั่งซื้อ (/account, /account/orders) และหลังบ้าน /admin/orders
 *   กติกาว่าสินค้าไหนอยู่หมวดไหน อยู่ที่ varinzxify-api/src/modules/orders/order-groups.ts (API ส่ง items[].group มาให้แล้ว)
 *   ชื่อผู้ให้บริการ (admin) ห้ามแสดงให้ลูกค้าเห็น → หน้าลูกค้าใช้ label เท่านั้น
 */
export const ORDER_GROUPS: Record<
    OrderGroup,
    { label: string; admin?: string; tone: "pink" | "lavender" | "mint" | "peach" | "neutral" }
> = {
    app: { label: "แอปพรีเมียม", tone: "pink" },
    line: { label: "สติกเกอร์ LINE", tone: "mint" },
    robux: { label: "Robux", tone: "peach" },
    topup: { label: "เติมเกม · มือถือ · บัตร", admin: "สินค้า wePAY", tone: "lavender" },
    font: { label: "ฟอนต์", tone: "neutral" },
    discord: { label: "Discord", tone: "lavender" },
};
const KEYS = Object.keys(ORDER_GROUPS) as OrderGroup[];

export type OrderTab = "" | OrderGroup;
export type OrderTabItem = { key: OrderTab; label: string; /** หน้าเลือกซื้อของหมวดนี้ (ปุ่มตอนยังไม่มีรายการ) */ shop: string };

/** แท็บหลังบ้าน: ครบทุกหมวดเสมอ (ช่องทางที่ปิดแล้วยังมีคำสั่งซื้อเก่า) */
const ADMIN_ORDER_TABS: { key: OrderTab; label: string }[] = [
    { key: "", label: "ทั้งหมด" },
    ...KEYS.map((key) => ({ key, label: ORDER_GROUPS[key].admin ?? ORDER_GROUPS[key].label })),
];

type Settings = Pick<StoreSettings, "channels" | "features"> & {
    robux_available?: boolean;
    discord_gift_available?: boolean;
};

/** แท็บของลูกค้า: เฉพาะหมวดที่ร้านเปิดขาย (คำสั่งซื้อเก่าของหมวดที่ปิดแล้วยังอยู่ในแท็บ "ทั้งหมด") */
export function customerOrderTabs(settings: Settings): OrderTabItem[] {
    const topup = (["games", "mobile", "cards", "bills"] as const).find((key) => channelOn(settings, key));
    const shop: Record<OrderGroup, string | null | undefined | false> = {
        app: "/products?kind=app",
        line: channelOn(settings, "line-stickers") && "/line-stickers",
        robux: robuxOn(settings) && "/games/robux",
        topup: topup && channelDef(topup).href,
        font: channelOn(settings, "fonts") && "/fonts",
        discord: settings.discord_gift_available && "/discord-gifts",
    };
    return [
        { key: "", label: "ทั้งหมด", shop: "/products" },
        ...KEYS.flatMap((key) => (shop[key] ? [{ key, label: ORDER_GROUPS[key].label, shop: shop[key] }] : [])),
    ];
}

/** แท็บหลังบ้านของร้านนี้: เว็บเช่าไม่เคยขายเติมเกม/Robux จึงไม่มีแท็บ */
export const adminOrderTabs = (settings: Parameters<typeof topupClosed>[0]) =>
    ADMIN_ORDER_TABS.filter((t) => !(topupClosed(settings) && (t.key === "topup" || t.key === "robux")));

/** ?tab= จาก URL → แท็บที่มีจริง (ไม่รู้จัก = ทั้งหมด · game = ชื่อเดิมของ topup เผื่อลิงก์เก่า) */
export const pickOrderTab = (tabs: OrderTabItem[], tab?: string) =>
    tabs.find((t) => t.key === (tab === "game" ? "topup" : tab)) ?? tabs[0]!;

/** หมวดที่มีในคำสั่งซื้อนี้ (ซื้อผ่านตะกร้าอาจมีหลายหมวด) */
export const groupsIn = (items: { group: OrderGroup }[]) => [...new Set(items.map((i) => i.group))];
