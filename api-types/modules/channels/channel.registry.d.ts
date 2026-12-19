/**
 * ทะเบียน "ช่องทางขาย" (โหมดหน้าเว็บ) — ที่เดียวที่บอกว่าร้านมีโหมดอะไรบ้าง
 *
 * แต่ละช่องทาง = 1 โหมดที่แอดมินเปิด/ปิดได้ และเลือกเป็นหน้าแรกได้
 *   (ตั้งค่าที่หลังบ้าน /admin/settings/channels → store_settings key "channels")
 *
 * ช่องทางที่เป็น "แคตตาล็อก" (มี kind) ใช้ระบบสินค้าเดิมทั้งหมด:
 *   ตะกร้า / ชำระเงิน / คูปอง / ส่งของ / รีวิว ไม่ต้องเขียนใหม่ แค่กรองสินค้าตาม products.kind
 *
 * ── เพิ่มช่องทางใหม่ในอนาคต (เช่น ขายคอร์สเรียน) ──
 *   1. ถ้าเป็นสินค้าชนิดใหม่: migration `alter type public.product_kind add value 'course'`
 *      แล้วเพิ่ม 'course' ใน PRODUCT_KINDS ด้านล่าง
 *   2. เพิ่ม 1 รายการใน CHANNELS ด้านล่าง (key ใหม่)
 *   3. เพิ่ม 1 รายการในหน้าเว็บ varinzxify-client/src/lib/channels.ts (ชื่อไทย ไอคอน หน้า)
 *   4. สร้างหน้า varinzxify-client/src/app/(main)/<href>/page.tsx (ใช้ <ChannelCatalog> ได้เลย)
 *   ค่า default ของช่องทางใหม่ = ปิด → ร้านเก่าไม่เปลี่ยนจนกว่าแอดมินเปิดเอง
 *
 * API ของทุกช่องทาง (ให้เว็บอื่น/แอปอื่นเรียกได้): ดู README.md ในโฟลเดอร์นี้
 */
/** ชนิดสินค้า (ตรงกับ enum public.product_kind ในฐานข้อมูล) */
/** mobile = เติมเงินมือถือ · card = บัตรเงินสด/บัตรเกม · bill = จ่ายบิล (นำเข้าจาก wePAY — game-topup/) */
export declare const PRODUCT_KINDS: readonly ['app', 'game', 'font', 'mobile', 'card', 'bill'];
export type ProductKind = (typeof PRODUCT_KINDS)[number];
export declare const CHANNEL_KEYS: readonly ['shop', 'topup', 'games', 'fonts', 'mobile', 'cards', 'bills', 'line-stickers'];
export type ChannelKey = (typeof CHANNEL_KEYS)[number];
export interface ChannelDef {
    key: ChannelKey;
    /** ชื่อภาษาไทย (หน้าเว็บมีชื่อ/ไอคอนของตัวเองใน lib/channels.ts) */
    label: string;
    /** หน้าเว็บของช่องทางนี้ */
    href: string;
    /** ช่องทางแบบแคตตาล็อก: กรองสินค้าตามชนิดนี้ (ไม่มี = ไม่ใช่แคตตาล็อก เช่น เติมเงิน) */
    kind?: ProductKind;
    /** ร้านที่ยังไม่เคยตั้งค่า ถือว่าเปิดไหม */
    defaultOn: boolean;
    /** endpoint หลักของช่องทาง (ไว้แสดงในเอกสาร/ให้ระบบอื่นรู้ว่าเรียกที่ไหน) */
    api: string[];
}
export declare const CHANNELS: ChannelDef[];
export declare const isChannelKey: (key: string) => key is ChannelKey;
export declare const channelDef: (key: ChannelKey) => ChannelDef;
