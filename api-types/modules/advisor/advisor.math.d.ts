/**
 * สูตรของที่ปรึกษาร้าน (ไม่ใช้ AI ไม่ต่อฐานข้อมูล) ← advisor.service.ts
 *   ทุนต่อจอ      = ทุนบัญชี ÷ จำนวนจอ ÷ สัดส่วนจอที่ขายได้จริง   (ทุน 100 · 5 จอ · ขายได้ 80% → 25 บาท)
 *   ราคาเท่าทุน   = ทุนต่อจอ × (1 + VAT)                         (25 × 1.07 → 26.75)
 *   ราคาแนะนำ     = (ทุนต่อจอ + กำไรที่ตั้ง) × (1 + VAT) ปัดขึ้นเป็นบาทเต็ม
 * เงินเป็นสตางค์ทั้งหมด · AI ได้ผลจากไฟล์นี้ไปอธิบาย ไม่ได้คิดเลขเอง
 */
export interface AdvisorConfig {
    /** กำไรที่อยากได้ต่อจอ หลังหัก VAT */
    wholesale_profit_satang: number;
    retail_profit_satang: number;
    /** ใช้เมื่อยังไม่มีประวัติพอ: จาก 100 จอ ปกติขายได้กี่จอ */
    sell_percent: number;
    /** อยากมีของพร้อมส่งกี่วัน */
    cover_days: number;
}
export interface VariantFacts {
    /** ทุนต่อจอก่อนเผื่อจอค้าง (null = ไม่ได้กรอกทุน) */
    unit_cost_satang: number | null;
    units_per_account: number;
    /** จอจากรอบที่ปิดแล้ว (ไม่เหลือขาย): ขายได้ / เสียเปล่า (หมดอายุหรือส่งแทนเคลม) */
    closed_sold: number;
    closed_lost: number;
    available: number;
    /** จอที่ขายใน 30 วัน และจำนวนวันที่เริ่มขายมาแล้ว (ไม่เกิน 30) */
    sold_30d: number;
    active_days: number;
    /** จอพร้อมขายที่หมดอายุภายใน 7 วัน */
    expiring_7d: number;
    retail_satang: number;
    /** null = ไม่ได้ตั้งราคาตัวแทน (ตัวแทนจ่ายราคาปลีก) */
    wholesale_satang: number | null;
}
export type AdvisorFlag = 'loss_wholesale' | 'loss_retail' | 'no_cost' | 'out' | 'low' | 'expiring' | 'slow';
export declare function adviseVariant(f: VariantFacts, config: AdvisorConfig, vatRate: number): {
    cost_satang: number | null;
    sell_percent: number;
    sell_from_history: boolean;
    break_even_satang: number | null;
    suggest_wholesale_satang: number | null;
    suggest_retail_satang: number | null;
    wholesale_profit_satang: number | null;
    retail_profit_satang: number | null;
    days_left: number | null;
    restock_accounts: number;
    flags: AdvisorFlag[];
};
