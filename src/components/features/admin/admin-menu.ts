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
    permission?: Permission | readonly Permission[];
    count?: CountKey[];
    /** รายการแบบหลายหน้า: ลิงก์ของรายการ = แท็บแรกที่มีสิทธิ์ · ตัวเลข = ผลรวมของแท็บ */
    tabs?: MenuTab[];
    /** หน้าวาดแถบแท็บเองแล้ว → section-tabs.tsx ไม่ต้องวาดซ้ำ */
    ownTabs?: true;
    /** ซ่อนเมื่อช่องทางขายเหล่านี้ปิดหมด (lib/channels.ts) */
    channels?: ChannelKey[];
    /** ระบบที่วางแผนไว้ (varinzxify-api/docs/ROADMAP.md) แสดงจาง ๆ ป้าย "เร็ว ๆ นี้" กดไม่ได้ */
    soon?: true;
};
export type MenuGroup = { group: string; icon: string; items: MenuItem[] };

/**
 * เมนูหลังบ้าน 9 หมวด จัดตามคำถามของเจ้าของร้าน "วันนี้จะทำอะไร" — แสดงตามสิทธิ์ และ backend ตรวจสิทธิ์ซ้ำทุกครั้ง
 *   ภาพรวม = ดูร้านเป็นยังไง · ออเดอร์ = งานที่ลูกค้ารอ · การเงิน = เงินเข้าและภาษี · สินค้า = ของที่ขายและสต๊อก
 *   บริการเฉพาะ = ของที่มีระบบขายของตัวเอง · ลูกค้า = คน · ส่งเสริมการขาย = ส่วนลดและแต้ม
 *   หน้าร้าน = สิ่งที่ลูกค้าเห็นบนเว็บ (ตกแต่งทั้งหมดอยู่ที่ ตกแต่งร้าน) · ตั้งค่าระบบ = ทีมงานและหลังเครื่อง ไม่มีเรื่องหน้าตา
 * ใช้ที่: app/admin/layout.tsx (แถบข้าง + มือถือ + แท็บ) · app/admin/secretary/page.tsx (ลิงก์ให้เลขา)
 * เพิ่มหน้าใหม่: ใส่เป็นแท็บของรายการที่ทำงานเดียวกันก่อน ถ้าไม่เข้ากลุ่มไหนค่อยเพิ่มรายการใหม่ (ไอคอนไม่ซ้ำกันในหมวด)
 */
export const ADMIN_MENU: MenuGroup[] = [
    {
        group: "ภาพรวม",
        icon: "layout-dashboard",
        items: [
            // ป้ายตัวเลข = คำขอใบกำกับภาษีรอตรวจ (ตรวจได้ใน Dashboard · ทุกสถานะที่ การเงิน → ภาษี)
            {
                href: "/admin",
                icon: "layout-dashboard",
                label: "หน้าหลัก (Dashboard)",
                permission: "reports.read",
                count: ["tax_requests"],
            },
            { href: "/admin/reports", icon: "chart-bar", label: "รายงานยอดขาย", permission: "reports.read" },
            // ไม่ใส่ permission = พนักงานหลังบ้านทุกคนเห็น (หน้าเลขากรองข้อมูลตามสิทธิ์เอง)
            { href: "/admin/secretary", icon: "message-circle", label: "เลขาส่วนตัว" },
            // ทุนต่อจอ ราคาเท่าทุน และสต๊อกแอปพรีเมียม + ให้ OpenAI แนะนำ (app/admin/advisor)
            { href: "/admin/advisor", icon: "sparkles", label: "AI แนะนำราคาและสต๊อก", permission: "reports.financial" },
            // ศูนย์คู่มือ (app/admin/help ← src/content/guides + บทความของร้าน) · พนักงานทุกคนเห็น
            { href: "/admin/help", icon: "book-open", label: "คู่มือการใช้งาน" },
        ],
    },
    {
        group: "ออเดอร์",
        icon: "shopping-bag",
        items: [
            {
                href: "/admin/orders",
                icon: "receipt",
                label: "คำสั่งซื้อและการส่งมอบ",
                permission: "orders.manage",
                count: ["to_deliver"],
            },
            // คิวเติมผ่าน wePAY (app/admin/game-delivery) · ตั้งเกมและราคาอยู่ที่ บริการเฉพาะ
            {
                href: "/admin/game-delivery",
                icon: "zap",
                label: "คิวเติมเกม · มือถือ · บัตร",
                permission: "orders.manage",
                count: ["game_review"],
                channels: ["games", "mobile", "cards"],
            },
            {
                icon: "shield-check",
                label: "แจ้งปัญหาและเคลม",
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
            // รับรหัสยืนยันจากอีเมล: กล่องอีเมล + ประวัติค้น (app/admin/mail-codes) · หน้าร้าน /code
            {
                icon: "mail",
                label: "รับรหัสยืนยัน (อีเมล)",
                tabs: [
                    { href: "/admin/mail-codes", label: "กล่องอีเมลและประวัติ", permission: "orders.manage" },
                    { href: "/admin/settings/mail_codes", label: "เปิด/ปิด · บริการ · สิทธิ์", permission: "settings.manage" },
                ],
            },
        ],
    },
    {
        group: "การเงิน",
        icon: "wallet",
        items: [
            {
                icon: "receipt",
                label: "ตรวจสลิป",
                tabs: [
                    { href: "/admin/payments", label: "สลิปรอตรวจ", permission: "payments.manage", count: ["slips"] },
                    { href: "/admin/settings/slip_verify", label: "ตั้งค่าตรวจอัตโนมัติ", permission: "settings.manage" },
                ],
            },
            {
                href: "/admin/wallet",
                icon: "wallet",
                label: "เติมเงินกระเป๋า",
                permission: ["payments.manage", "wallet.manage"],
                count: ["topups"],
            },
            // รวมการตั้งค่าเรื่องเงินทั้งหมด: QR · บัญชีรับโอน · คีย์ FluxGate/FeelFreePay · wePAY (app/admin/money)
            {
                href: "/admin/money",
                icon: "credit-card",
                label: "ศูนย์การเงิน (QR · บัญชี)",
                permission: ["settings.manage", "payments.manage", "orders.manage"],
            },
            // ภาษีหน้าเดียว: ยอดสรุป · คำขอ · ใบที่ออก · ตั้งค่า (app/admin/tax) · คำขอรอตรวจกดตรวจได้ที่ Dashboard ด้วย
            {
                href: "/admin/tax",
                icon: "file-text",
                label: "ภาษี",
                permission: "payments.manage",
                count: ["tax_requests"],
            },
        ],
    },
    {
        group: "สินค้า",
        icon: "package",
        items: [
            // เรียงจากกว้างไปเฉพาะ: ทั้งหมด → สต๊อก → หน้าแยกตามกลุ่ม (components/features/admin/product-list.tsx)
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
                label: "สต๊อกทั่วไป",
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
            // แอปพรีเมียมเมนูเดียว: สินค้า + สต๊อกรายจอ + งานค้าง · แถบแท็บอยู่ในหน้าเอง (admin/premium/premium-tabs.tsx)
            // ตัวเลข = เคลม + งานล้มเหลว + จ่ายแล้วรอส่ง
            {
                icon: "tv",
                label: "แอปพรีเมียม (สินค้า + สต๊อก)",
                ownTabs: true,
                tabs: [
                    { href: "/admin/products/apps", label: "สินค้าและราคา", permission: "products.manage" },
                    {
                        href: "/admin/premium",
                        label: "สต๊อกรายจอและงานค้าง",
                        permission: "inventory.manage",
                        count: ["premium"],
                    },
                    { href: "/admin/settings/premium", label: "จ่ายตรง QR/บัตร", permission: "settings.manage" },
                    { href: "/admin/settings/premium_ops", label: "แจ้งหมดอายุและรายงาน", permission: "settings.manage" },
                ],
            },
            { href: "/admin/products/wepay", icon: "smartphone", label: "สินค้า wePAY", permission: "products.manage" },
        ],
    },
    {
        group: "บริการเฉพาะ",
        icon: "gamepad-2",
        items: [
            // เชื่อมต่อ/ยอดเงิน/นำเข้าเกม wePAY (app/admin/game-topup) · คิวงานอยู่ที่ ออเดอร์
            {
                icon: "gamepad-2",
                label: "เกมและราคา wePAY",
                channels: ["games", "mobile", "cards"],
                tabs: [
                    { href: "/admin/game-topup", label: "เกมและราคา", permission: "orders.manage" },
                    { href: "/admin/settings/game_topup", label: "เปิดขาย · กำไร · แจ้งเตือน", permission: "settings.manage" },
                ],
            },
            // ส่ง Robux อัตโนมัติผ่าน FluxGate (app/admin/robux)
            { href: "/admin/robux", icon: "coins", label: "Robux (FluxGate)", permission: "settings.manage" },
            { href: "/admin/line-stickers", label: "สติกเกอร์ LINE", icon: "heart", permission: "settings.manage" },
            { href: "/admin/discord-gifts", icon: "gift", label: "Discord Gift", permission: "settings.manage" },
            // ร้านฟอนต์: ทุกอย่างที่เกี่ยวกับฟอนต์ที่เดียว · ฟอนต์ทั้งหมด/เพิ่ม/อัปไฟล์/ราคา (app/admin/fonts) + ใบอนุญาตที่ออก + ประเภทสิทธิ์กลาง
            {
                icon: "type",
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
        ],
    },
    {
        group: "ส่งเสริมการขาย",
        icon: "badge-percent",
        items: [
            { href: "/admin/r/coupons", icon: "ticket-percent", label: "คูปองส่วนลด", permission: "coupons.manage" },
            // จับคู่แอปพรีเมียม 2 แพ็กเกจ ซื้อพร้อมกันถูกกว่า (app/admin/pair-deals)
            { href: "/admin/pair-deals", icon: "package-plus", label: "ซื้อคู่ถูกกว่า", permission: "promotions.manage" },
            { href: "/admin/r/promotions", icon: "tag", label: "โปรโมชั่น", permission: "promotions.manage" },
            { href: "/admin/referrals", icon: "megaphone", label: "แนะนำเพื่อน", permission: "promotions.manage" },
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
        ],
    },
    {
        group: "หน้าร้าน",
        icon: "store",
        items: [
            {
                icon: "store",
                label: "ข้อมูลร้านและช่องทางติดต่อ",
                tabs: [
                    { href: "/admin/settings/store", label: "ข้อมูลร้าน", permission: "settings.manage" },
                    { href: "/admin/settings/contact", label: "ช่องทางติดต่อ", permission: "settings.manage" },
                ],
            },
            // ทุกอย่างบนหน้าแรก: แบบหน้า → รูปแบนเนอร์ → ข้อความ → ลำดับ → ชั้นสินค้า
            {
                icon: "house",
                label: "หน้าแรกและแบนเนอร์",
                tabs: [
                    { href: "/admin/settings/home_design", label: "รูปแบบหน้าแรก", permission: "content.manage" },
                    { href: "/admin/r/banners", label: "รูปแบนเนอร์และลิงก์", permission: "content.manage" },
                    { href: "/admin/settings/home_text", label: "แบบแบนเนอร์และข้อความ", permission: "content.manage" },
                    { href: "/admin/sections", label: "ลำดับส่วนต่าง ๆ", permission: "content.manage" },
                    { href: "/admin/settings/product_display", label: "การแสดงสินค้า", permission: "settings.manage" },
                ],
            },
            // บอกข่าวลูกค้าได้ 3 ทาง อยู่แถบเดียวกัน · แจ้งเตือนรายคน/กลุ่ม = app/admin/notifications
            {
                icon: "megaphone",
                label: "ประกาศและแจ้งเตือนลูกค้า",
                tabs: [
                    { href: "/admin/r/announcements", label: "ประกาศร้าน", permission: "content.manage" },
                    { href: "/admin/r/site_updates", label: "ประกาศและอัปเดตเว็บ", permission: "content.manage" },
                    { href: "/admin/notifications", label: "ส่งแจ้งเตือนถึงลูกค้า", permission: "notifications.manage" },
                ],
            },
            {
                icon: "file-text",
                label: "คำถามที่พบบ่อยและข้อกำหนด",
                tabs: [
                    { href: "/admin/r/faqs", label: "คำถามที่พบบ่อย (FAQ)", permission: "content.manage" },
                    { href: "/admin/settings/legal", label: "ข้อกำหนดและนโยบาย", permission: "content.manage" },
                ],
            },
            // หน้าตาร้านทั้งหมด: theme-editor.tsx · effects-editor.tsx · music-editor.tsx · ui-editor.tsx (ROADMAP หัวข้อ 3, 4)
            {
                icon: "sparkles",
                label: "ตกแต่งร้าน (สี เอฟเฟกต์ เพลง)",
                tabs: [
                    { href: "/admin/settings/theme", label: "สี ฟอนต์ และธีม", permission: "settings.manage" },
                    { href: "/admin/settings/effects", label: "เอฟเฟกต์", permission: "settings.manage" },
                    { href: "/admin/settings/music", label: "เพลงประกอบหน้าร้าน", permission: "settings.manage" },
                    { href: "/admin/settings/ui", label: "ปุ่มและการเคลื่อนไหว", permission: "settings.manage" },
                ],
            },
            {
                icon: "eye",
                label: "เปิด/ปิดร้านและระบบ",
                tabs: [
                    // ช่องทางขาย: ร้านค้า / เติมเงิน / เติมเกม / ฟอนต์ / มือถือ / บัตร + หน้าแรก (lib/channels.ts)
                    { href: "/admin/settings/channels", label: "ช่องทางขาย", permission: "settings.manage" },
                    { href: "/admin/settings/features", label: "เปิด/ปิดระบบ", permission: "settings.manage" },
                    { href: "/admin/settings/maintenance", label: "ปิดปรับปรุง", permission: "settings.manage" },
                ],
            },
        ],
    },
    {
        group: "ตั้งค่าระบบ",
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
            // ค่าตั้งของแต่ละงานอยู่เป็นแท็บในเมนูของงานนั้น ไม่มีหน้ารวมลิงก์ตั้งค่าแล้ว
            {
                icon: "bell",
                label: "แจ้งเตือนร้านและอีเมล",
                tabs: [
                    { href: "/admin/settings/telegram", label: "Telegram / Discord", permission: "settings.manage" },
                    { href: "/admin/settings", label: "อีเมลและการเชื่อมต่อ", permission: "settings.manage" },
                ],
            },
            // ใช้ไป/เหลือ/เพดานพื้นที่ (app/admin/storage/page.tsx)
            {
                icon: "cloud",
                label: "พื้นที่เก็บข้อมูล",
                tabs: [
                    { href: "/admin/storage", label: "พื้นที่ที่ใช้", permission: "settings.manage" },
                    { href: "/admin/settings/retention", label: "ลบของเก่าอัตโนมัติ", permission: "settings.manage" },
                ],
            },
            // สถานะระบบ + ความพร้อมก่อนเปิดขาย (app/admin/system ← API /admin/system/status)
            { href: "/admin/system", icon: "activity", label: "สถานะระบบ", permission: "settings.manage" },
            // ออกคีย์ให้เว็บเช่าสั่งเติมเกมจากร้านนี้ (app/admin/partners ← ROADMAP หัวข้อ 9)
            { href: "/admin/partners", icon: "link", label: "API เว็บเช่า", permission: "settings.manage" },
            // ระบบอนาคต (ROADMAP หัวข้อ 8)
            { icon: "shield", label: "สำรองข้อมูล", permission: "settings.manage", soon: true },
        ],
    },
];

/** มีสิทธิ์เข้าไหม (ใส่หลายสิทธิ์ = มีอย่างใดอย่างหนึ่งก็พอ · ไม่ใส่ = พนักงานทุกคน) */
export const allows = (p: Permission | readonly Permission[] | undefined, can: (p: Permission) => boolean) =>
    !p || (typeof p === "string" ? can(p) : p.some(can));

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
    /** หน้าวาดแถบแท็บเอง (section-tabs.tsx ข้าม) */
    ownTabs?: boolean;
};
export type ResolvedGroup = { label: string; icon: string; items: ResolvedItem[] };

/**
 * กรองเมนูตามสิทธิ์ + ช่องทางที่เปิด และรวมตัวเลขงานค้าง → ใช้ใน layout (ฝั่งเซิร์ฟเวอร์)
 * can = มีสิทธิ์ไหม · channelOn = ช่องทางเปิดไหม · badge = รวมตัวเลขของคิว
 */
export function resolveMenu(
    can: (p: Permission) => boolean,
    channelOn: (k: ChannelKey) => boolean,
    badge: (keys?: CountKey[]) => number,
): ResolvedGroup[] {
    return ADMIN_MENU.flatMap(({ group, icon, items }) => {
        const visible = items.flatMap((item): ResolvedItem[] => {
            if (item.channels && !item.channels.some(channelOn)) return [];
            if (item.soon)
                return !allows(item.permission, can)
                    ? []
                    : [{ href: null, icon: item.icon, label: item.label, badge: 0, soon: true, tabs: [] }];
            if (item.tabs) {
                const tabs = item.tabs
                    .filter((t) => allows(t.permission, can))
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
                        ownTabs: item.ownTabs,
                    },
                ];
            }
            if (!item.href || !allows(item.permission, can)) return [];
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
