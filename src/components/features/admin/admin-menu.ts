import type { Permission } from "@/lib/validators/access";
import type { WorkCounts } from "@api/modules/admin/worklist.service";

/** ป้ายตัวเลขงานค้างของเมนู (รวมหลายคิวได้) */
type CountKey = keyof WorkCounts;

/** เมนูหลังบ้านทั้งหมด (สเปกข้อ 14) — แสดงตามสิทธิ์ และตรวจสิทธิ์ซ้ำที่ backend ทุกครั้ง */
export const ADMIN_MENU: {
    group: string;
    items: { href: string; icon: string; label: string; permission: Permission; count?: CountKey[] }[];
}[] = [
    {
        group: "ภาพรวม",
        items: [
            // ป้ายตัวเลข = คำขอใบกำกับภาษีรอตรวจ (ตรวจได้ในหน้า Dashboard · ทุกสถานะที่ /admin/tax-requests)
            {
                href: "/admin",
                icon: "layout-dashboard",
                label: "Dashboard",
                permission: "reports.read",
                count: ["tax_requests"],
            },
        ],
    },
    {
        group: "ร้านค้า",
        items: [
            { href: "/admin/products", icon: "package", label: "สินค้าและแพ็กเกจ", permission: "products.manage" },
            { href: "/admin/r/categories", icon: "layout-grid", label: "หมวดหมู่", permission: "products.manage" },
            {
                href: "/admin/inventory",
                icon: "boxes",
                label: "สต๊อกและนำเข้าข้อมูล",
                permission: "inventory.manage",
                count: ["low_stock"],
            },
            // แอปพรีเมียม: งานค้าง · เพิ่มสต๊อกหลายฟอร์ม/CSV · รายการจอ · แม่แบบ (app/admin/premium)
            // ป้ายตัวเลข = เคลมรอตรวจ + ส่งแจ้งเตือนล้มเหลว (worklist.service.ts counts.premium)
            {
                href: "/admin/premium",
                icon: "tv",
                label: "แอปพรีเมียม (สต๊อกรายจอ)",
                permission: "inventory.manage",
                count: ["premium"],
            },
            { href: "/admin/r/rule_sets", icon: "book-open", label: "คลังกฎและวิธีใช้งาน", permission: "products.manage" },
            // ของค้างสต๊อก (เติมแล้วขายไม่หมดภายในเที่ยงคืน) → ตั้งค่าดันขาย/ลดราคาอัตโนมัติ
            {
                href: "/admin/settings/stock_push",
                icon: "tag",
                label: "ดันขายของค้างสต๊อก",
                permission: "settings.manage",
                count: ["stuck_stock"],
            },
            {
                href: "/admin/orders",
                icon: "receipt",
                label: "คำสั่งซื้อและการส่งมอบ",
                permission: "orders.manage",
                count: ["to_deliver"],
            },
            // เติมเกมผ่าน wePAY: เชื่อมต่อ/ยอดเงิน/นำเข้าเกม (app/admin/game-topup) + คิวงาน (app/admin/game-delivery)
            {
                href: "/admin/game-topup",
                icon: "gamepad-2",
                label: "เติมเกม · มือถือ · บัตร (wePAY)",
                permission: "orders.manage",
            },
            {
                href: "/admin/game-delivery",
                icon: "gamepad-2",
                label: "คิวเติมเกม",
                permission: "orders.manage",
                count: ["game_review"],
            },
            // รับรหัสยืนยันจากอีเมล: กล่องอีเมล (ล็อก) + ประวัติค้น (app/admin/mail-codes) · หน้าร้าน /code
            { href: "/admin/mail-codes", icon: "mail", label: "รับรหัสยืนยัน (อีเมล)", permission: "orders.manage" },
            {
                href: "/admin/payments",
                icon: "credit-card",
                label: "ชำระเงิน ตรวจสลิป",
                permission: "payments.manage",
                count: ["slips"],
            },
            {
                href: "/admin/wallet",
                icon: "wallet",
                label: "เติมเงินกระเป๋า",
                permission: "payments.manage",
                count: ["topups"],
            },
        ],
    },
    {
        group: "ลูกค้า",
        items: [
            { href: "/admin/customers", icon: "users", label: "รายชื่อสมาชิก", permission: "customers.read" },
            { href: "/admin/r/membership_plans", icon: "crown", label: "สมาชิก VIP", permission: "memberships.manage" },
            { href: "/admin/subscriptions", icon: "history", label: "แพ็กเกจและวันหมดอายุ", permission: "orders.manage" },
            { href: "/admin/settings/star_rules", icon: "star", label: "กติกาสะสมดาว", permission: "rewards.manage" },
            {
                href: "/admin/redemption",
                icon: "gift",
                label: "ของรางวัลและการแลก",
                permission: "rewards.manage",
                count: ["redemptions"],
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
        group: "การตลาด",
        items: [
            { href: "/admin/r/coupons", icon: "ticket", label: "คูปองส่วนลด", permission: "coupons.manage" },
            { href: "/admin/r/promotions", icon: "badge-percent", label: "โปรโมชั่น", permission: "promotions.manage" },
            { href: "/admin/referrals", icon: "heart", label: "แนะนำเพื่อน", permission: "promotions.manage" },
        ],
    },
    {
        group: "บริการหลังการขาย",
        items: [
            {
                href: "/admin/support",
                icon: "wrench",
                label: "แจ้งปัญหา",
                permission: "support.manage",
                count: ["tickets"],
            },
            {
                href: "/admin/support?type=warranty",
                icon: "shield-check",
                label: "แจ้งเคลมและรับประกัน",
                permission: "support.manage",
                count: ["claims"],
            },
        ],
    },
    {
        group: "เนื้อหา (CMS)",
        items: [
            { href: "/admin/settings/features", icon: "eye", label: "เปิด/ปิดระบบหน้าเว็บ", permission: "settings.manage" },
            // ช่องทางขาย: ร้านค้า / เติมเงิน / เติมเกม / ฟอนต์ + เลือกหน้าแรก (lib/channels.ts)
            {
                href: "/admin/settings/channels",
                icon: "store",
                label: "ช่องทางขาย / โหมดหน้าเว็บ",
                permission: "settings.manage",
            },
            {
                href: "/admin/settings/maintenance",
                icon: "wrench",
                label: "ปิดปรับปรุงร้าน",
                permission: "settings.manage",
            },
            {
                href: "/admin/sections",
                icon: "layout-grid",
                label: "ลำดับ Section หน้าแรก",
                permission: "content.manage",
            },
            { href: "/admin/r/banners", icon: "image", label: "แบนเนอร์", permission: "content.manage" },
            { href: "/admin/r/announcements", icon: "megaphone", label: "ประกาศร้าน", permission: "content.manage" },
            { href: "/admin/content", icon: "file-text", label: "เนื้อหาเว็บไซต์ / FAQ", permission: "content.manage" },
            { href: "/admin/notifications", icon: "bell", label: "การแจ้งเตือน", permission: "notifications.manage" },
        ],
    },
    {
        group: "รายงาน",
        items: [{ href: "/admin/reports", icon: "chart-bar", label: "รายงานยอดขาย", permission: "reports.read" }],
    },
    {
        group: "ระบบ",
        items: [
            { href: "/admin/staff", icon: "users", label: "ผู้ดูแลหลังบ้าน", permission: "staff.manage" },
            { href: "/admin/permissions", icon: "key-round", label: "กำหนดสิทธิ์", permission: "staff.manage" },
            { href: "/admin/audit-logs", icon: "history", label: "ประวัติการดำเนินการ", permission: "audit.read" },
            { href: "/admin/settings", icon: "store", label: "ตั้งค่าหน้าร้าน", permission: "settings.manage" },
            {
                href: "/admin/settings?group=system",
                icon: "settings",
                label: "ตั้งค่าระบบ",
                permission: "settings.manage",
            },
            // ใช้ไป/เหลือ/เพดานพื้นที่ (app/admin/storage/page.tsx)
            { href: "/admin/storage", icon: "cloud", label: "พื้นที่เก็บข้อมูล", permission: "settings.manage" },
        ],
    },
];
