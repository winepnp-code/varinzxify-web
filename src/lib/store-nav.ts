import { channelOn, openChannels } from "@/lib/channels";
import type { getSettings } from "@/lib/data";
import { routeOff } from "@/lib/features";

/**
 * เมนูหน้าร้านชุดเดียว ใช้ทั้ง Drawer มือถือและแถบบนคอม ← components/layout/site-header.tsx
 *   icon = ชื่อไอคอนใน components/ui/app-icon.tsx
 *   ซ่อนหน้าที่แอดมินปิด: ช่องทางขาย (/admin/settings/channels → lib/channels.ts) และระบบอื่น (lib/features.ts)
 */
export type NavItem = { href: string; label: string; icon: string };
export type NavSection = { key: "main" | "services" | "mine" | "help"; title: string | null; items: NavItem[] };

type Settings = Awaited<ReturnType<typeof getSettings>>;

export function storeNav(settings: Settings, account: { hidden: string[] } | null): NavSection[] {
    const shop = channelOn(settings, "shop");
    const open = (items: (NavItem | false)[]) =>
        items.filter((i): i is NavItem => Boolean(i) && !routeOff(settings.features, (i as NavItem).href));

    const sections: NavSection[] = [
        {
            key: "main",
            title: null,
            items: open([
                { href: "/", label: "หน้าแรก", icon: "house" },
                shop && { href: "/products", label: "สินค้าทั้งหมด", icon: "shopping-bag" },
                shop && { href: "/categories", label: "หมวดหมู่", icon: "layout-grid" },
                { href: "/promotions", label: "โปรโมชั่น", icon: "badge-percent" },
            ]),
        },
        {
            key: "services",
            title: "บริการ",
            // ช่องทางขายที่เปิดอยู่ (ร้านค้าอยู่ในหมวดหลักแล้ว)
            items: open([
                ...openChannels(settings)
                    .filter((c) => c.key !== "shop")
                    .map((c) => ({ href: c.href, label: c.label, icon: c.icon })),
                "discord_gift_available" in settings &&
                    Boolean(settings.discord_gift_available) && {
                        href: "/discord-gifts",
                        label: "ของตกแต่ง Discord",
                        icon: "gift",
                    },
            ]),
        },
        {
            key: "mine",
            title: "ของฉัน",
            // เฉพาะคนที่ล็อกอิน · ส่วนบัญชีที่แอดมินซ่อน (account.hidden) ไม่แสดง
            // กระเป๋าเงินใช้ไอคอนเหรียญ (coins) ไม่ให้ซ้ำกับ "เติมเงิน" ที่ใช้ wallet (lib/channels.ts)
            items: account
                ? open([
                      !account.hidden.includes("wallet") && { href: "/account/wallet", label: "กระเป๋าเงิน", icon: "coins" },
                      !account.hidden.includes("orders") && { href: "/account/orders", label: "คำสั่งซื้อของฉัน", icon: "receipt" },
                      { href: "/membership", label: "สมาชิก VIP", icon: "crown" },
                      { href: "/rewards", label: "สะสมดาว", icon: "star" },
                  ])
                : [],
        },
        {
            key: "help",
            title: "ช่วยเหลือ",
            items: open([
                { href: "/orders", label: "ตรวจสอบคำสั่งซื้อ", icon: "package" },
                { href: "/faq", label: "คำถามที่พบบ่อย", icon: "message-circle" },
                { href: "/support", label: "แจ้งปัญหา / เคลม", icon: "shield-check" },
                { href: "/contact", label: "ติดต่อเรา", icon: "headphones" },
            ]),
        },
    ];
    return sections.filter((s) => s.items.length > 0);
}

// หน้าสำคัญบนแถบคอม เรียงตามนี้ (ที่ปิดอยู่ข้ามไป) · ที่เหลือ (โปรโมชั่น ฟอนต์ ฯลฯ) อยู่ในปุ่ม "เพิ่มเติม"
//   5 แท็บตามรูปอ้างอิงของเจ้าของร้าน: หน้าแรก · สินค้าทั้งหมด · เติมเงิน · เติมเกม · ติดต่อเรา
//   แท็บน้อยลง → ชื่อแท็บโชว์คู่ไอคอนได้ตั้งแต่จอโน้ตบุ๊ก → แสดงที่ components/layout/desktop-nav.tsx
const DESKTOP = ["/", "/products", "/topup", "/games", "/contact"];

export function desktopNav(sections: NavSection[]) {
    const all = sections.flatMap((s) => s.items);
    const main = DESKTOP.map((href) => all.find((i) => i.href === href)).filter((i): i is NavItem => Boolean(i));
    const more = sections
        .filter((s) => s.key !== "mine") // เมนูบัญชีอยู่ในปุ่มบัญชีด้านขวาแล้ว
        .map((s) => ({ ...s, items: s.items.filter((i) => !DESKTOP.includes(i.href)) }))
        .filter((s) => s.items.length > 0);
    return { main, more };
}
