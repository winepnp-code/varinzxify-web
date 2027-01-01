import type { FeatureKey, StoreSettings } from "@api/modules/settings/types/settings.type";

import { paysWholesale } from "@/lib/validators/access";

export type { FeatureKey };

/**
 * ระบบที่แอดมินเปิด/ปิดได้ทั้งหมด — ปิดแล้วหน้าเว็บซ่อนเมนู/หน้า/ปุ่ม และ API ปฏิเสธการใช้งาน
 * routes: หน้าที่ปิดตาม (404) · account: เมนูในหน้าบัญชี · sections: Section หน้าแรก
 */
export const FEATURES: {
    key: FeatureKey;
    label: string;
    hint: string;
    icon: string;
    routes?: string[];
    account?: string[];
    sections?: string[];
}[] = [
    {
        key: "reviews",
        label: "รีวิวสินค้า",
        hint: "หน้ารีวิว, Section รีวิวหน้าแรก, ลูกค้าเขียนรีวิว",
        icon: "message-circle",
        routes: ["/reviews"],
        account: ["reviews"],
        sections: ["reviews"],
    },
    {
        key: "rewards",
        label: "สะสมดาว & แลกรางวัล",
        hint: "หน้าสะสมดาว, แลกของรางวัล, เมนูดาวในบัญชีและแถบล่างมือถือ",
        icon: "star",
        routes: ["/rewards"],
        account: ["stars", "redemptions"],
        sections: ["star_rewards"],
    },
    {
        key: "membership",
        label: "สมาชิก VIP",
        hint: "หน้าสมัคร VIP และ Section VIP หน้าแรก",
        icon: "crown",
        routes: ["/membership"],
        account: ["packages"],
        sections: ["vip_membership"],
    },
    {
        key: "wallet",
        label: "กระเป๋าเงิน / เติมเงิน",
        hint: "ยอดเงินที่ header, เติมเงิน, จ่ายด้วยยอดเงิน",
        icon: "wallet",
        account: ["wallet"],
    },
    {
        key: "coupons",
        label: "คูปองส่วนลด",
        hint: "ช่องใส่คูปองตอนชำระเงิน และคูปองของฉัน",
        icon: "ticket",
        account: ["coupons"],
    },
    {
        key: "promotions",
        label: "หน้าโปรโมชั่น",
        hint: "เมนูและหน้าโปรโมชั่น",
        icon: "badge-percent",
        routes: ["/promotions"],
    },
    {
        key: "flash_sale",
        label: "Flash Sale",
        hint: "ป้ายและ Section สินค้าลดราคา",
        icon: "zap",
        sections: ["special_offers"],
    },
    {
        key: "referrals",
        label: "แนะนำเพื่อน",
        hint: "หน้าชวนเพื่อนในบัญชี และการให้เครดิตเมื่อเพื่อนซื้อครบ",
        icon: "heart",
        account: ["referrals"],
    },
    { key: "favorites", label: "รายการโปรด", hint: "เมนูรายการโปรดในบัญชี", icon: "heart", account: ["favorites"] },
    {
        key: "support",
        label: "แจ้งปัญหา / เคลม",
        hint: "หน้าแจ้งเคลมและเมนูเคลมในบัญชี",
        icon: "shield-check",
        routes: ["/support"],
        account: ["claims"],
    },
    {
        key: "faq",
        label: "คำถามที่พบบ่อย",
        hint: "หน้า FAQ และ Section FAQ หน้าแรก",
        icon: "file-text",
        routes: ["/faq"],
        sections: ["faq"],
    },
    {
        key: "order_lookup",
        label: "ตรวจสอบคำสั่งซื้อ",
        hint: "หน้าค้นหาออเดอร์สำหรับผู้ไม่ได้เข้าระบบ",
        icon: "receipt",
        routes: ["/orders"],
    },
];

type Features = Partial<StoreSettings["features"]> | null | undefined;

/** ค่าที่ไม่ได้ตั้ง (ร้านเก่า) ถือว่าเปิด */
export const isOn = (features: Features, key: FeatureKey) => features?.[key] !== false;

const offList = (features: Features, pick: (f: (typeof FEATURES)[number]) => string[] | undefined) =>
    FEATURES.filter((f) => !isOn(features, f.key)).flatMap((f) => pick(f) ?? []);

/** path นี้ถูกปิดอยู่ไหม (เช่น /rewards/redeem ตาม /rewards) */
export function routeOff(features: Features, href: string) {
    const path = href.split("?")[0]!;
    return offList(features, (f) => f.routes).some((r) => path === r || path.startsWith(`${r}/`));
}
/**
 * ลิงก์เมนู "ช่วยเหลือ" จุดเดียว (คำถามที่พบบ่อย + แจ้งปัญหา/เคลม อยู่หน้าเดียวกันที่ /support)
 *   ใช้ที่: lib/store-nav.ts · site-footer.tsx · market-nav.tsx · หน้าแรก (store-showcase, designed-home) · /help · sitemap
 *   แอดมินปิดระบบไหน ลิงก์และชื่อปรับตามที่เหลือ · ปิดทั้งคู่ = null (ไม่แสดง)
 */
export function helpLink(features: Features): { href: string; label: string } | null {
    if (isOn(features, "support"))
        return { href: "/support", label: isOn(features, "faq") ? "ช่วยเหลือ / แจ้งเคลม" : "แจ้งปัญหา / เคลม" };
    return isOn(features, "faq") ? { href: "/faq", label: "คำถามที่พบบ่อย" } : null;
}
/** เมนูบัญชีที่ซ่อน: ระบบที่ปิด + ใบกำกับภาษี (ขอเองได้เฉพาะตัวแทนจำหน่าย กติกาเดียวกับ API invoices/tax.service.ts) */
export const hiddenAccountSections = (features: Features, viewer: { roles: readonly string[] } | null) => [
    ...offList(features, (f) => f.account),
    ...(paysWholesale(viewer) ? [] : ["tax-invoices"]),
];
export const hiddenHomeSections = (features: Features) => offList(features, (f) => f.sections);
