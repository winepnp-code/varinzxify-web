import { channelOn, openChannels, robuxLink } from "@/lib/channels";
import type { getSettings } from "@/lib/data";
import { routeOff } from "@/lib/features";
import type { NavLink } from "@/lib/nav-links";

/**
 * เมนูหน้าร้านชุดเดียว ใช้ทั้ง Drawer มือถือและแถบบนคอม ← components/layout/site-header.tsx
 *   icon = ชื่อไอคอนใน components/ui/app-icon.tsx
 *   ซ่อนหน้าที่แอดมินปิด: ช่องทางขาย (/admin/settings/channels → lib/channels.ts) และระบบอื่น (lib/features.ts)
 */
export type NavItem = { href: string; label: string; icon: string; highlight?: boolean };
export type NavSection = { key: "main" | "services" | "mine" | "help"; title: string | null; items: NavItem[] };

type Settings = Awaited<ReturnType<typeof getSettings>>;

export function storeNav(settings: Settings, account: { hidden: string[] } | null): NavSection[] {
    const shop = channelOn(settings, "shop");
    const robux = robuxLink(settings);
    const open = (items: (NavItem | false)[]) =>
        items.filter((i): i is NavItem => Boolean(i) && !routeOff(settings.features, (i as NavItem).href));

    const sections: NavSection[] = [
        {
            key: "main",
            title: null,
            items: open([
                { href: "/", label: "หน้าแรก", icon: "house" },
                robux !== null && { href: robux.href, label: robux.label, icon: robux.icon, highlight: true },
                shop && { href: "/products", label: "สินค้าทั้งหมด", icon: "shopping-bag" },
                // หมวดหมู่ใช้ไอคอนป้าย (tag) ไม่ให้ซ้ำกับไอคอนหลังบ้าน (LayoutDashboard ใน site-header.tsx)
                shop && { href: "/categories", label: "หมวดหมู่", icon: "tag" },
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

// แถบคอม (แสดงที่ components/layout/desktop-nav.tsx) จัดเป็น 3 ส่วน:
//   1) แท็บที่แอดมินเลือก + เรียงเอง (lib/nav-links.ts navLinks "header" ← หลังบ้าน /admin/settings/channels)
//      แท็บใช้ชื่อสั้น (short) ถ้ามี เช่น "สติกเกอร์ LINE"
//   2) ปุ่ม "ช่วยเหลือ" = หมวดช่วยเหลือ (ตรวจสอบคำสั่งซื้อ · FAQ · แจ้งปัญหา · ติดต่อเรา) ที่ยังไม่ได้เป็นแท็บ
//   3) ปุ่ม "เพิ่มเติม" = ที่เหลือ (หมวดหมู่ · บริการอื่น ฯลฯ)
export function desktopNav(sections: NavSection[], tabs: NavLink[]) {
    const main: NavItem[] = tabs.map((t) => ({ href: t.href, label: t.short ?? t.label, icon: t.icon, highlight: t.highlight }));
    const onBar = new Set(main.map((i) => i.href));
    const help = (sections.find((s) => s.key === "help")?.items ?? []).filter((i) => !onBar.has(i.href));
    const more = sections
        // บัญชีอยู่ในปุ่มบัญชีด้านขวา · ช่วยเหลือมีปุ่มของตัวเอง
        .filter((s) => s.key !== "mine" && s.key !== "help")
        .map((s) => ({ ...s, items: s.items.filter((i) => !onBar.has(i.href)) }))
        .filter((s) => s.items.length > 0);
    return { main, help, more };
}
