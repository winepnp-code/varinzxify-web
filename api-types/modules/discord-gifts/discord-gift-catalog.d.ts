import { type Actor } from '../../common/guards/actor.guard';
/**
 * แคตตาล็อกของตกแต่ง Discord: ดึงจากผู้ให้บริการเก็บลง discord_gift_catalog แล้วหน้าร้านอ่านจาก view discord_gift_shop
 *   ดึงใหม่โดย: cron discord-gift-catalog (jobs/index.ts) · หลังมีคนเปิดหน้าร้าน (app/api/v1/discord-gifts/route.ts) · ก่อนซื้อ
 */
export declare const DISCORD_KINDS: readonly ['bundle', 'decoration', 'effect', 'nameplate', 'frame'];
export type DiscordKind = (typeof DISCORD_KINDS)[number];
/** ดึงสินค้าทั้งหมด → อัปเดตเฉพาะข้อมูลจากผู้ให้บริการ (ราคา/สวิตช์ที่ร้านตั้งไม่ถูกแตะ)
 *  ราคาปลีกอัตโนมัติคิดจากทุนที่อัปเดตที่นี่ทันที → discord_gift_auto_price() ในฐานข้อมูล */
export declare function syncDiscordGiftCatalog(): Promise<number>;
/** เวลาที่ตรวจราคาล่าสุด (null = ยังไม่เคยดึง) */
export declare function lastCatalogCheck(): Promise<string | null>;
/** งานหลังตอบหน้าร้าน: แคตตาล็อกเก่ากว่า 10 นาทีดึงใหม่ + เช็กสถานะบอท (cron ของ GitHub มาช้าได้) ไม่เกินนาทีละครั้ง */
export declare function refreshDiscordGiftShop(): Promise<void>;
/** คำค้น → ตัวกรอง or=() ของ PostgREST: เหลือเฉพาะตัวอักษร/ตัวเลข คั่นด้วย % ("หูแมว (สีม่วง)" ที่คัดลอกมาจึงยังเจอ) */
export declare function searchFilter(q: string): string | null;
export type DiscordProduct = {
    sku: string;
    kind: DiscordKind;
    name: string;
    name_en: string | null;
    category: string | null;
    image_url: string | null;
    reference_satang: number | null;
    price_satang: number;
    /** ราคาปลีก ส่งให้ตัวแทนไว้เทียบกับราคาส่งที่ตัวเองจ่าย (ลูกค้าทั่วไป = null) */
    normal_satang: number | null;
};
/** GET /discord-gifts — สินค้าที่ซื้อได้จริงเท่านั้น · ตัวแทน (role reseller) เห็นราคาส่ง คนอื่นเห็นราคาปลีกอย่างเดียว */
export declare function listDiscordGifts(actor: Actor | null, input: unknown): Promise<{
    enabled: boolean;
    reseller: boolean;
    products: DiscordProduct[];
    categories: {
        id: string;
        name: string;
        items: number;
    }[];
    page: number;
    total: number;
    total_pages: number;
    delivery_online: boolean | null;
}>;
