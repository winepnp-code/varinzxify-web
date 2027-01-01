import { type Actor } from '../../common/guards/actor.guard';
/**
 * ราคากลางต่อประเภทใบอนุญาต (ตั้งที่หลังบ้าน → ประเภทใบอนุญาตฟอนต์ ← admin/resources.ts font_license_tiers)
 * ← migration 20270115000000_font_tier_default_prices.sql
 *
 * syncTierPrices(): หลังแก้ราคากลาง → อัปเดตแพ็กเกจของทุกฟอนต์ที่ "ใช้ราคากลาง" (font_details.custom_prices = false)
 *   - แพ็กเกจที่มีอยู่แล้ว: เปลี่ยนราคาตามราคากลาง (ไม่แตะเปิด/ปิด เพราะฟอนต์อาจปิดบางประเภทไว้เอง)
 *   - ฟอนต์ที่ยังไม่มีแพ็กเกจของประเภทนั้น (เช่น เพิ่มประเภทใหม่): สร้างให้และเปิดขายเลย
 *   ฟอนต์ที่ติ๊ก "ตั้งราคาเอง" (เช่น ชุดฟอนต์) ไม่เปลี่ยนตาม
 * เรียกจาก admin/crud.service.ts (afterSave ของ font_license_tiers)
 */
export type TierPrice = {
    code: string;
    name: string;
    sort: number;
    default_price_satang: number | null;
    default_original_satang: number | null;
    /** ราคาตัวแทน · null = ตัวแทนจ่ายราคาปลีก */
    default_reseller_satang: number | null;
};
/** ประเภทสิทธิ์ที่เปิดอยู่ + ราคากลาง เรียงตามหน้าร้าน (sort, rank) */
export declare function tierPrices(): Promise<TierPrice[]>;
/** ราคาตัวแทนที่ใช้ได้ (ไม่เกินราคาขาย) · null = จ่ายราคาปลีก */
export declare function resellerOf(t: Pick<TierPrice, 'default_price_satang' | 'default_reseller_satang'>): number | null;
/** ราคาเต็มใช้ได้เฉพาะเมื่อมากกว่าราคาขาย (ไม่งั้นไม่แสดงขีดฆ่า) */
export declare function originalOf(t: Pick<TierPrice, 'default_price_satang' | 'default_original_satang'>): number | null;
export declare function syncTierPrices(): Promise<{
    updated: number;
    created: number;
}>;
export type CentralPriceRow = {
    code: string;
    name: string;
    emoji: string | null;
    recommended: boolean;
    default_price_satang: number | null;
    default_original_satang: number | null;
    /** ราคาตัวแทน · null = ตัวแทนจ่ายราคาปลีก */
    default_reseller_satang?: number | null;
};
export declare const centralPrices: {
    /** ประเภทที่เปิดใช้ + ราคากลาง ← หน้าเว็บ app/admin/fonts/prices */
    list(actor: Actor | null): Promise<CentralPriceRow[]>;
    /** บันทึกราคากลางทุกประเภท แล้วอัปเดตทุกฟอนต์ที่ใช้ราคากลาง (syncTierPrices) */
    save(actor: Actor | null, body: unknown): Promise<{
        updated: number;
        created: number;
        items: CentralPriceRow[];
    }>;
};
