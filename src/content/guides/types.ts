import type { ChannelKey } from "@/lib/channels";
import type { FeatureKey } from "@/lib/features";
import type { Permission } from "@/lib/validators/access";
import type { HelpBlock } from "@api/modules/help";

/**
 * โครงคู่มือ 1 เรื่อง (ใช้ทั้งคู่มือในโค้ดและบทความจากหลังบ้าน)
 * - รูปแบบ block มาจาก API: varinzxify-api/src/modules/help/dtos/help.dto.ts (ที่เดียว)
 * - แสดงผลที่ components/features/help/guide-blocks.tsx
 */
export type { HelpBlock };
export type GuideAudience = "admin" | "customer";

export type Guide = {
    /** ลิงก์ของบทความ: /admin/help/<slug> หรือ /help/<slug> (a-z 0-9 -) */
    slug: string;
    audience: GuideAudience;
    /** หัวข้อ (ชิปกรอง) → topics.ts */
    topic: string;
    title: string;
    /** 1 บรรทัดบอกว่าบทความนี้ช่วยทำอะไร */
    summary: string;
    /** คำค้นเพิ่ม (คำที่คนมักพิมพ์ เช่น สลิป, โอน) */
    keywords?: string[];
    /** แอดมิน: ซ่อนเมื่อไม่มีสิทธิ์นี้ */
    permission?: Permission;
    /** ซ่อนเมื่อช่องทางขายนี้ปิด (lib/channels.ts) */
    channel?: ChannelKey;
    /** ซ่อนเมื่อร้านปิดระบบนี้ (หลังบ้าน → เปิด/ปิดระบบ · lib/features.ts) */
    feature?: FeatureKey;
    /** topup = ซ่อนในร้านที่ไม่มีระบบเติมเกม/wePAY · main = เฉพาะร้านหลัก (เหมือน only ใน admin-menu.ts) */
    only?: "topup" | "main";
    /** หน้าหลังบ้านที่ใช้คู่มือนี้ในกล่อง "วิธีใช้หน้านี้" (path ไม่มี ?query) */
    pages?: string[];
    /** ระบบที่ยังไม่เปิดให้ใช้ แสดงป้าย "เร็ว ๆ นี้" */
    soon?: boolean;
    /** file = คู่มือในโค้ด · store = ร้านเขียนเองจากหลังบ้าน (ตาราง help_articles) */
    source?: "file" | "store";
    blocks: HelpBlock[];
};
