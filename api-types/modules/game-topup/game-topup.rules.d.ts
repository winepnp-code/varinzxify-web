export type WepaySku = {
    type: string;
    company: string;
    amount: string;
};
export declare function parseWepaySku(sku: string | null | undefined): WepaySku | null;
export declare function wepaySku(company: string, price: number): string;
/** 90 → "90" · 90.02 → "90.02" (ตรงกับที่ wePAY ใช้แยกแพ็กเกจ) */
export declare function priceText(price: number): string;
/** รหัส variant (a-z0-9_ ≤ 40) เช่น wp_rov_m_9000 */
export declare function wepayVariantCode(company: string, price: number): string;
export type GameTopupSettings = {
    enabled: boolean;
    markup_percent: number;
    review_after_minutes: number;
};
export declare function gameTopupSettings(): Promise<GameTopupSettings>;
/** ขายเติมเกมจริงได้ไหม = แอดมินเปิด + ตั้งการเชื่อมต่อ wePAY แล้ว (หลังบ้านหรือ env) */
export declare function gameTopupLive(): Promise<boolean>;
/** แพ็กเกจโหมด provider นี้ขายได้ตอนนี้ไหม (wepay = ต้องเปิดจริง · อื่นๆ = โหมดทดสอบเท่านั้น) */
export declare function providerSellable(sku: string | null | undefined): Promise<boolean>;
/** ธงที่ส่งเข้า place_order ต่อรายการ (provider_live = ขายจริง · provider_test = คำสั่งซื้อทดสอบ) */
export declare function providerFlag(sku: string | null | undefined): Promise<{
    provider_live: boolean;
    provider_test?: undefined;
} | {
    provider_live?: undefined;
    provider_test: boolean;
} | {
    provider_live?: undefined;
    provider_test?: undefined;
}>;
/**
 * ตรวจ UID/เซิร์ฟเวอร์ตามรูปแบบที่ wePAY กำหนดก่อนรับเงิน (กรอกผิด = ไม่ต้องรอคืนเงิน)
 * ข้อมูลเกมมาจากตาราง game_topup_games (นำเข้าที่หลังบ้าน /admin/game-topup)
 */
export declare function assertPlayerRef(sku: string | null | undefined, uid: string | null | undefined, server: string | null | undefined): Promise<void>;
