import type { ChannelKey } from "@/lib/channels";
import type { Permission } from "@/lib/validators/access";
import type { WorkCounts } from "@api/modules/admin/worklist.service";

/** ป้ายตัวเลขงานค้างของเมนู (รวมหลายคิวได้) ← worklist.service.ts counts */
type CountKey = keyof WorkCounts;

/** แท็บในรายการเมนู = หน้าที่ทำงานเดียวกัน (แสดงเป็นแถบแท็บบนหน้า ← section-tabs.tsx) */
export type MenuTab = {
    href: string;
    label: string;
    permission: Permission | readonly Permission[];
    count?: CountKey[];
};
export type MenuItem = {
    icon: string;
    label: string;
    /** รายการแบบหน้าเดียว (ไม่มีแท็บ) · ไม่ใส่ permission = พนักงานทุกคนเห็น */
    href?: string;
    permission?: Permission;
    count?: CountKey[];
    /** รายการแบบหลายหน้า: ลิงก์ของรายการ = แท็บแรกที่มีสิทธิ์ · ตัวเลข = ผลรวมของแท็บ */
    tabs?: MenuTab[];
    /** ซ่อนเมื่อช่องทางขายเหล่านี้ปิดหมด (lib/channels.ts) */
    channels?: ChannelKey[];
    /** topup = ซ่อนในร้านที่ไม่มีระบบเติมเกม/wePAY · main = เฉพาะร้านหลัก (เว็บเช่าไม่เห็น) */
    only?: "topup" | "main";
    /** ระบบที่วางแผนไว้ (varinzxify-api/docs/ROADMAP.md) แสดงจาง ๆ ป้าย "เร็ว ๆ นี้" กดไม่ได้ */
    soon?: true;
};
export type MenuGroup = { group: string; icon: string; items: MenuItem[] };

/**
 * เมนูหลังบ้าน จัดตามงาน 7 กลุ่ม — แสดงตามสิทธิ์ และ backend ตรวจสิทธิ์ซ้ำทุกครั้ง
 * ใช้ที่: app/admin/layout.tsx (แถบข้าง + มือถือ + แท็บ) · app/admin/secretary/page.tsx (ลิงก์ให้เลขา)
 * เพิ่มหน้าใหม่: ใส่เป็นแท็บของรายการที่ทำงานเดียวกันก่อน ถ้าไม่เข้ากลุ่มไหนค่อยเพิ่มรายการใหม่
 */
export const ADMIN_MENU: MenuGroup[] = [
    {
        group: "ภาพรวม",
        icon: "layout-dashboard",
        items: [
            // ป้ายตัวเลข = คำขอใบกำกับภาษีรอตรวจ (ตรวจได้ใน Dashboard · ทุกสถานะที่ งานขาย → ภาษี)
            {
                href: "/admin",
                icon: "layout-dashboard",
                label: "Dashboard",
                permission: "reports.read",
                count: ["tax_requests"],
            },
            { href: "/admin/reports", icon: "chart-bar", label: "รายงานยอดขาย", permission: "reports.read" },
            // ไม่ใส่ permission = พนักงานหลังบ้านทุกคนเห็น (หน้าเลขากรองข้อมูลตามสิทธิ์เอง)
            { href: "/admin/secretary", icon: "message-circle", label: "เลขาส่วนตัว" },
            // ศูนย์คู่มือ (app/admin/help ← src/content/guides + บทความของร้าน) · พนักงานทุกคนเห็น
            { href: "/admin/help", icon: "book-open", label: "คู่มือการใช้งาน" },
        ],
    },
    {
        group: "งานขาย",
        icon: "receipt",
        items: [
            {
                href: "/admin/orders",
                icon: "receipt",
                label: "คำสั่งซื้อและการส่งมอบ",
                permission: "orders.manage",
                count: ["to_deliver"],
            },
            {
                icon: "credit-card",
                label: "การเงิน",
                tabs: [
                    // รวมการตั้งค่าเรื่องเงินทั้งหมด: QR · บัญชีรับโอน · คีย์ FluxGate/FeelFreePay · wePAY (app/admin/money)
                    {
                        href: "/admin/money",
                        label: "ศูนย์การเงิน",
                        permission: ["settings.manage", "payments.manage", "orders.manage"],
                    },
                    { href: "/admin/payments", label: "ตรวจสลิป", permission: "payments.manage", count: ["slips"] },
                    {
                        href: "/admin/wallet",
                        label: "เติมเงินกระเป๋า",
                        permission: ["payments.manage", "wallet.manage"],
                        count: ["topups"],
                    },
                ],
            },
            // ภาษีหน้าเดียว: ยอดสรุป · คำขอ · ใบที่ออก · ตั้งค่า (app/admin/tax) · คำขอรอตรวจกดตรวจได้ที่ Dashboard ด้วย
            {
                href: "/admin/tax",
                icon: "file-text",
                label: "ภาษี",
                permission: "payments.manage",
                count: ["tax_requests"],
            },
            {
                icon: "shield-check",
                label: "หลังการขาย",
                tabs: [
                    { href: "/admin/support", label: "แจ้งปัญหา", permission: "support.manage", count: ["tickets"] },
                    {
                        href: "/admin/support?type=warranty",
                        label: "เคลม / รับประกัน",
                        permission: "support.manage",
                        count: ["claims"],
                    },
                ],
            },
        ],
    },
    {
        group: "สินค้า",
        icon: "package",
        items: [
            // หน้าแยกตามกลุ่ม กดเข้าได้จากเมนูตรง ๆ (components/features/admin/product-list.tsx)
            { href: "/admin/products/apps", icon: "tv", label: "สินค้าแอปพรีเมียม", permission: "products.manage" },
            { href: "/admin/products/wepay", icon: "smartphone", label: "สินค้า wePAY", permission: "products.manage", only: "topup" },
            {
                icon: "package",
                label: "สินค้าทั้งหมด · หมวดหมู่",
                tabs: [
                    { href: "/admin/products", label: "สินค้าทั้งหมด", permission: "products.manage" },
                    { href: "/admin/categories", label: "หมวดหมู่", permission: "products.manage" },
                    { href: "/admin/media", label: "คลังรูปภาพ", permission: "products.manage" },
                    { href: "/admin/r/rule_sets", label: "คลังกฎและวิธีใช้งาน", permission: "products.manage" },
                ],
            },
            {
                icon: "boxes",
                label: "สต๊อก",
                tabs: [
                    {
                        href: "/admin/inventory",
                        label: "สต๊อกและนำเข้า",
                        permission: "inventory.manage",
                        count: ["low_stock"],
                    },
                    // ของค้างสต๊อก (เติมแล้วขายไม่หมดภายในเที่ยงคืน) → ดันขาย/ลดราคาอัตโนมัติ
                    {
                        href: "/admin/settings/stock_push",
                        label: "ดันขายของค้าง",
                        permission: "settings.manage",
                        count: ["stuck_stock"],
                    },
                ],
            },
            // แอปพรีเมียม: มีแท็บของตัวเองในหน้า (app/admin/premium) · ตัวเลข = เคลม + งานล้มเหลว + จ่ายแล้วรอส่ง
            {
                href: "/admin/premium",
                icon: "boxes",
                label: "สต๊อกแอปพรีเมียม (รายจอ)",
                permission: "inventory.manage",
                count: ["premium"],
            },
        ],
    },
    {
        group: "ช่องทางพิเศษ",
        icon: "gamepad-2",
        items: [
            { href: "/admin/line-stickers", label: "สติกเกอร์ LINE", icon: "gift", permission: "settings.manage" },
            { href: "/admin/discord-gifts", icon: "gift", label: "Discord Gift", permission: "settings.manage" },
            // ส่ง Robux อัตโนมัติผ่าน FluxGate (app/admin/robux)
            { href: "/admin/robux", icon: "gamepad-2", label: "Robux (FluxGate)", permission: "settings.manage", only: "topup" },
            // เติมเกมผ่าน wePAY: คิวงาน (app/admin/game-delivery) + เชื่อมต่อ/ยอดเงิน/นำเข้าเกม (app/admin/game-topup)
            {
                icon: "gamepad-2",
                label: "เติมเกม · มือถือ · บัตร",
                channels: ["games", "mobile", "cards"],
                only: "topup",
                tabs: [
                    {
                        href: "/admin/game-delivery",
                        label: "คิวเติม",
                        permission: "orders.manage",
                        count: ["game_review"],
                    },
                    { href: "/admin/game-topup", label: "เกมและราคา wePAY", permission: "orders.manage" },
                ],
            },
            // ร้านฟอนต์: ทุกอย่างที่เกี่ยวกับฟอนต์ที่เดียว · ฟอนต์ทั้งหมด/เพิ่ม/อัปไฟล์/ราคา (app/admin/fonts) + ใบอนุญาตที่ออก + ประเภทสิทธิ์กลาง
            {
                icon: "key-round",
                label: "ร้านฟอนต์ · ใบอนุญาต",
                channels: ["fonts"],
                tabs: [
                    { href: "/admin/fonts", label: "ฟอนต์ทั้งหมด (สต๊อก)", permission: "products.manage" },
                    // เครือ = หมวดชนิดฟอนต์ (ตาราง categories) ฟอร์มเฉพาะช่องของฟอนต์ ← API admin/resources.ts font_families
                    { href: "/admin/r/font_families", label: "เครือฟอนต์", permission: "products.manage" },
                    { href: "/admin/fonts/licenses", label: "ใบอนุญาตที่ออก", permission: "orders.manage" },
                    // ราคากลางทุกประเภทในหน้าเดียว ← app/admin/fonts/prices
                    { href: "/admin/fonts/prices", label: "ราคากลาง", permission: "products.manage" },
                    { href: "/admin/r/font_license_tiers", label: "ประเภทใบอนุญาต", permission: "products.manage" },
                    { href: "/admin/r/font_deals", label: "โปรร้านฟอนต์", permission: "products.manage" },
                    { href: "/admin/r/font_banners", label: "แบนเนอร์โปรร้านฟอนต์", permission: "content.manage" },
                ],
            },
            // รับรหัสยืนยันจากอีเมล: กล่องอีเมล + ประวัติค้น (app/admin/mail-codes) · หน้าร้าน /code
            { href: "/admin/mail-codes", icon: "mail", label: "รับรหัสยืนยัน (อีเมล)", permission: "orders.manage" },
        ],
    },
    {
        group: "ลูกค้า",
        icon: "users",
        items: [
            {
                icon: "users",
                label: "สมาชิก",
                tabs: [
                    { href: "/admin/customers", label: "รายชื่อสมาชิก", permission: "customers.read" },
                    { href: "/admin/r/membership_plans", label: "สมาชิก VIP", permission: "memberships.manage" },
                    { href: "/admin/subscriptions", label: "แพ็กเกจและวันหมดอายุ", permission: "orders.manage" },
                    // เปิด/ปิดปุ่ม Google · Discord · Facebook (admin/auth-providers-editor.tsx)
                    {
                        href: "/admin/settings/auth_providers",
                        label: "เข้าสู่ระบบด้วยโซเชียล",
                        permission: "settings.manage",
                    },
                ],
            },
            {
                href: "/admin/reviews",
                icon: "message-circle",
                label: "จัดการรีวิว",
                permission: "reviews.moderate",
                count: ["reviews"],
            },
            {
                icon: "star",
                label: "สะสมดาว",
                tabs: [
                    { href: "/admin/settings/star_rules", label: "กติกา", permission: "rewards.manage" },
                    {
                        href: "/admin/redemption",
                        label: "ของรางวัลและการแลก",
                        permission: "rewards.manage",
                        count: ["redemptions"],
                    },
                ],
            },
            {
                icon: "badge-percent",
                label: "ส่งเสริมการขาย",
                tabs: [
                    { href: "/admin/r/coupons", label: "คูปอง", permission: "coupons.manage" },
                    { href: "/admin/r/promotions", label: "โปรโมชั่น", permission: "promotions.manage" },
                    { href: "/admin/referrals", label: "แนะนำเพื่อน", permission: "promotions.manage" },
                ],
            },
        ],
    },
    {
        group: "หน้าเว็บ",
        icon: "globe",
        items: [
            { href: "/admin/settings/store", icon: "store", label: "ข้อมูลร้าน", permission: "settings.manage" },
            {
                icon: "store",
                label: "โหมดหน้าเว็บ",
                tabs: [
                    // ช่องทางขาย: ร้านค้า / เติมเงิน / เติมเกม / ฟอนต์ / มือถือ / บัตร + หน้าแรก (lib/channels.ts)
                    { href: "/admin/settings/channels", label: "ช่องทางขาย", permission: "settings.manage" },
                    { href: "/admin/settings/features", label: "เปิด/ปิดระบบ", permission: "settings.manage" },
                    { href: "/admin/settings/maintenance", label: "ปิดปรับปรุง", permission: "settings.manage" },
                ],
            },
            {
                icon: "house",
                label: "หน้าแรก",
                tabs: [
                    { href: "/admin/sections", label: "ลำดับ Section", permission: "content.manage" },
                    { href: "/admin/r/banners", label: "แบนเนอร์", permission: "content.manage" },
                    { href: "/admin/r/announcements", label: "ประกาศร้าน", permission: "content.manage" },
                    { href: "/admin/r/site_updates", label: "ประกาศและอัปเดตเว็บ", permission: "content.manage" },
                ],
            },
            { href: "/admin/content", icon: "file-text", label: "เนื้อหาเว็บไซต์ / FAQ", permission: "content.manage" },
            { href: "/admin/notifications", icon: "bell", label: "การแจ้งเตือน", permission: "notifications.manage" },
            // ระบบอนาคต (ROADMAP หัวข้อ 3) · เพลงประจำร้าน (ROADMAP หัวข้อ 4) → /admin/settings/music
            { icon: "sparkles", label: "ตกแต่งร้าน (เอฟเฟกต์)", permission: "settings.manage", soon: true },
            { href: "/admin/settings/music", icon: "music", label: "เพลงประกอบหน้าร้าน", permission: "settings.manage" },
        ],
    },
    {
        group: "ระบบ",
        icon: "settings",
        items: [
            {
                icon: "key-round",
                label: "ทีมงานและสิทธิ์",
                tabs: [
                    { href: "/admin/staff", label: "ผู้ดูแลหลังบ้าน", permission: "staff.manage" },
                    { href: "/admin/permissions", label: "กำหนดสิทธิ์", permission: "staff.manage" },
                    { href: "/admin/audit-logs", label: "ประวัติการดำเนินการ", permission: "audit.read" },
                ],
            },
            {
                icon: "settings",
                label: "ตั้งค่า",
                tabs: [
                    { href: "/admin/settings", label: "หน้าร้าน", permission: "settings.manage" },
                    { href: "/admin/settings?group=system", label: "ระบบ", permission: "settings.manage" },
                ],
            },
            // ใช้ไป/เหลือ/เพดานพื้นที่ (app/admin/storage/page.tsx)
            { href: "/admin/storage", icon: "cloud", label: "พื้นที่เก็บข้อมูล", permission: "settings.manage" },
            // สถานะระบบ + ความพร้อมก่อนเปิดขาย (app/admin/system ← API /admin/system/status)
            { href: "/admin/system", icon: "activity", label: "สถานะระบบ", permission: "settings.manage" },
            // ออกคีย์ให้เว็บเช่าสั่งเติมเกมจากร้านนี้ (app/admin/partners ← ROADMAP หัวข้อ 9)
            { href: "/admin/partners", icon: "link", label: "API เว็บเช่า", permission: "settings.manage", only: "main" },
            // ระบบอนาคต (ROADMAP หัวข้อ 8)
            { icon: "shield", label: "สำรองข้อมูล", permission: "settings.manage", soon: true },
        ],
    },
];

/* ---------------------------------------------------------------- แปลงเมนูตามสิทธิ์ของผู้ใช้ */

export type ResolvedTab = { href: string; label: string; badge: number };
export type ResolvedItem = {
    href: string | null;
    icon: string;
    label: string;
    badge: number;
    soon: boolean;
    /** แท็บที่มีสิทธิ์ (ว่าง = หน้าเดียว) */
    tabs: ResolvedTab[];
};
export type ResolvedGroup = { label: string; icon: string; items: ResolvedItem[] };

/**
 * กรองเมนูตามสิทธิ์ + ช่องทางที่เปิด และรวมตัวเลขงานค้าง → ใช้ใน layout (ฝั่งเซิร์ฟเวอร์)
 * can = มีสิทธิ์ไหม · channelOn = ช่องทางเปิดไหม · badge = รวมตัวเลขของคิว · has = ร้านนี้มีระบบนั้นไหม (เว็บเช่าไม่มี wePAY)
 */
export function resolveMenu(
    can: (p: Permission) => boolean,
    channelOn: (k: ChannelKey) => boolean,
    badge: (keys?: CountKey[]) => number,
    has: (only: NonNullable<MenuItem["only"]>) => boolean,
): ResolvedGroup[] {
    return ADMIN_MENU.flatMap(({ group, icon, items }) => {
        const visible = items.flatMap((item): ResolvedItem[] => {
            if (item.only && !has(item.only)) return [];
            if (item.channels && !item.channels.some(channelOn)) return [];
            if (item.soon)
                return item.permission && !can(item.permission)
                    ? []
                    : [{ href: null, icon: item.icon, label: item.label, badge: 0, soon: true, tabs: [] }];
            if (item.tabs) {
                const tabs = item.tabs
                    .filter((t) => (typeof t.permission === "string" ? can(t.permission) : t.permission.some(can)))
                    .map((t) => ({ href: t.href, label: t.label, badge: badge(t.count) }));
                if (!tabs.length) return [];
                return [
                    {
                        href: tabs[0]!.href,
                        icon: item.icon,
                        label: item.label,
                        badge: tabs.reduce((n, t) => n + t.badge, 0),
                        soon: false,
                        // แท็บเดียว = ไม่ต้องแสดงแถบแท็บ
                        tabs: tabs.length > 1 ? tabs : [],
                    },
                ];
            }
            if (!item.href || (item.permission && !can(item.permission))) return [];
            return [
                {
                    href: item.href,
                    icon: item.icon,
                    label: item.label,
                    badge: badge(item.count),
                    soon: false,
                    tabs: [],
                },
            ];
        });
        // กลุ่มที่มีแต่ "เร็ว ๆ นี้" ไม่ต้องแสดง
        return visible.some((i) => !i.soon) ? [{ label: group, icon, items: visible }] : [];
    });
}

/**
 * คะแนนว่า href ตรงกับหน้าที่เปิดอยู่แค่ไหน (0 = ไม่ตรง · ยาวกว่า = ตรงกว่า)
 * exact = ต้องเป็นหน้านั้นพอดี (ไม่นับหน้าย่อย เช่น /admin/products/123)
 */
export function matchHref(href: string, pathname: string, search: URLSearchParams, exact = false) {
    const [path, query] = href.split("?");
    const same = pathname === path;
    if (!same && (exact || path === "/admin" || !pathname.startsWith(`${path}/`))) return 0;
    if (query && !Array.from(new URLSearchParams(query)).every(([k, v]) => search.get(k) === v)) return 0;
    return href.length;
}
