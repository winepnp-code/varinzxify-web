import type { ChannelKey } from "@/lib/channels";
import type { FeatureKey } from "@/lib/features";
import type { Permission } from "@/lib/validators/access";

import { CHANNELS_GUIDES } from "./admin/channels";
import { CUSTOMERS_GUIDES } from "./admin/customers";
import { INTEGRATIONS_GUIDES } from "./admin/integrations";
import { PRODUCTS_GUIDES } from "./admin/products";
import { SALES_GUIDES } from "./admin/sales";
import { START_GUIDES } from "./admin/start";
import { STOREFRONT_GUIDES } from "./admin/storefront";
import { SYSTEM_GUIDES } from "./admin/system";
import { CUSTOMER_GUIDES } from "./customer";
import type { Guide, GuideAudience } from "./types";

/**
 * คลังคู่มือในโค้ดทั้งหมด (ที่เดียว)
 * ใช้ที่: app/admin/help (ศูนย์คู่มือแอดมิน) · app/(main)/help (ลูกค้า) · admin-page-guide.tsx (วิธีใช้หน้านี้)
 * เพิ่มคู่มือ: ใส่ในไฟล์หัวข้อที่ตรงกัน (admin/<หัวข้อ>.ts หรือ customer/index.ts) ไม่ต้องแก้หน้าเว็บ
 */
export const FILE_GUIDES: Guide[] = [
    ...START_GUIDES,
    ...SALES_GUIDES,
    ...PRODUCTS_GUIDES,
    ...CHANNELS_GUIDES,
    ...CUSTOMERS_GUIDES,
    ...STOREFRONT_GUIDES,
    ...SYSTEM_GUIDES,
    ...INTEGRATIONS_GUIDES,
    ...CUSTOMER_GUIDES,
].map((g) => ({ ...g, source: "file" as const }));

/** คู่มือหน้าเพิ่ม/แก้รายการทั่วไป (/admin/r/<ชนิด>) ที่ยังไม่มีคู่มือเฉพาะ */
const RESOURCE_GUIDE: Guide = {
    slug: "resource-editor",
    audience: "admin",
    topic: "start",
    title: "เพิ่มและแก้รายการทั่วไป",
    summary: "หน้ารายการที่ใช้ฟอร์มกลาง เช่น หมวดหมู่ คูปอง แบนเนอร์",
    source: "file",
    blocks: [
        { type: "step", text: "กด «เพิ่มใหม่» หรือเลือกรายการเพื่อแก้" },
        { type: "step", text: "กรอกข้อมูลและดูพรีวิวด้านข้าง" },
        { type: "step", text: "บันทึก" },
        { type: "warning", text: "ลบแล้วกู้คืนไม่ได้ ถ้าไม่แน่ใจให้ปิดการใช้งานแทน" },
    ],
};

/** ผู้อ่านเห็นคู่มือนี้ไหม (สิทธิ์ + ช่องทางที่เปิด + ระบบที่เปิด) */
export function visibleTo(
    guide: Guide,
    can: (p: Permission) => boolean,
    channelOn: (k: ChannelKey) => boolean,
    featureOn: (k: FeatureKey) => boolean,
    has: (only: NonNullable<Guide["only"]>) => boolean,
) {
    return (
        (!guide.permission || can(guide.permission)) &&
        (!guide.channel || channelOn(guide.channel)) &&
        (!guide.feature || featureOn(guide.feature)) &&
        (!guide.only || has(guide.only))
    );
}

/** รวมคู่มือในโค้ด + บทความของร้าน (slug ซ้ำ = ของในโค้ดชนะ) */
export function mergeGuides(audience: GuideAudience, store: Guide[]): Guide[] {
    const files = FILE_GUIDES.filter((g) => g.audience === audience);
    const taken = new Set(files.map((g) => g.slug));
    return [...files, ...store.filter((g) => !taken.has(g.slug)).map((g) => ({ ...g, source: "store" as const }))];
}

export const fileGuide = (audience: GuideAudience, slug: string) =>
    FILE_GUIDES.find((g) => g.audience === audience && g.slug === slug);

/** คู่มือของหน้าหลังบ้าน: ตรงหน้าก่อน แล้วจึงหน้าแม่ เช่น /admin/orders/123 → /admin/orders */
export function guideForPage(path: string | null): Guide | undefined {
    if (!path) return undefined;
    const pathname = path.split("?")[0]!.replace(/\/$/, "") || "/admin";
    const byPage = (p: string) => FILE_GUIDES.find((g) => g.pages?.includes(p));
    if (pathname === "/admin") return byPage(pathname);
    const parts = pathname.split("/");
    for (let n = parts.length; n >= 3; n--) {
        const guide = byPage(parts.slice(0, n).join("/"));
        if (guide) return guide;
    }
    if (pathname.startsWith("/admin/r/")) return RESOURCE_GUIDE;
}

/** ข้อความรวมของคู่มือ สำหรับค้นหา (ชื่อ สรุป คำค้น และทุกขั้นตอน) */
export function searchText(guide: Guide) {
    const parts = [guide.title, guide.summary, ...(guide.keywords ?? [])];
    for (const b of guide.blocks) parts.push(b.type === "faq" ? `${b.q} ${b.a}` : b.text);
    return parts.join(" ").toLowerCase();
}

export type { Guide, GuideAudience, HelpBlock } from "./types";
