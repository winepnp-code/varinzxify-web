export type PriceCheck = {
    product_code: string;
    name: string | null;
    coins: number | null;
    checked_at: string | null;
    next_at: string;
    lease: string | null;
    status: 'pending' | 'confirmed' | 'unavailable' | 'retry';
    reason: string | null;
};
export declare const PRICE_CHECK_FIELDS = "product_code,name,coins,checked_at,status,next_at,lease,reason";
export declare function queuedStickerCoins(codes: string[], observed: Map<string, number>, names?: Map<string, string>): Promise<Map<string, number>>;
/**
 * จำจำนวนเหรียญของชุดที่ลูกค้าเปิดดูแล้ว (ตรวจผ่าน Nethinat สำเร็จ) ← line-stickers.service.ts quote
 *   เขียนลงตารางเดียวกับคิวตรวจราคา → หน้ารวมแสดงราคาชุดนั้นได้เลย (queuedStickerCoins อายุ 1 ชม.)
 *   แล้วงานเบื้องหลัง (runLineStickerPriceChecks) ตรวจซ้ำเมื่อครบ next_at ให้ราคาไม่หาย
 *   ใช้กับสติกเกอร์/ธีมเท่านั้น · ก่อนหักเงินยังตรวจเหรียญใหม่ทุกครั้ง (placeOrder) ค่าที่จำจึงใช้แสดงผลอย่างเดียว
 *   บันทึกไม่สำเร็จไม่ทำให้การเช็กราคาของลูกค้าล้ม (ผู้เรียก .catch)
 */
export declare function rememberCheckedCoins(product_code: string, coins: number, name?: string): Promise<void>;
export declare function runSingleLinePriceCheck(code: string): Promise<{
    readonly outcome: "checked" | "recent" | "running";
    readonly row: PriceCheck;
}>;
export declare function runLineStickerPriceChecks(): Promise<number>;
