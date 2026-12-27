/**
 * ราคาขาย = ทุนจาก wePAY + กำไรที่เจ้าของร้านตั้งเอง (ตาราง topup_pricing + wepay_rates)
 *
 *   ทุนจริง = ราคาหน้าบัตร × (1 − ส่วนลด wePAY%)   เช่น AIS 10 บาท ส่วนลด 3.5% → ทุน 9.65
 *   cost_plus  : ราคาขาย = ทุนจริง + กำไร% + กำไรบาท
 *   face_plus  : ราคาขาย = ราคาหน้าบัตร + ค่าบริการ% + ค่าบริการบาท (ร้านได้ส่วนลด wePAY เป็นกำไรด้วย)
 *   แล้วปัดเศษ (none / baht / five) → ไม่เกินราคาหน้าบัตรถ้าเปิด cap_at_face → ไม่ต่ำกว่าทุนเสมอ
 *
 * ใช้ที่: นำเข้า (game-topup.service.ts importGame), ซิงก์ราคา (wepay-sync.ts), ตัวอย่างในหลังบ้าน (pricing())
 */
import { z } from 'zod';
export declare const WEPAY_TYPES: readonly ['gtopup', 'mtopup', 'cashcard', 'billpay'];
export type WepayType = (typeof WEPAY_TYPES)[number];
export declare const pricingRule: z.ZodObject<{
    mode: z.ZodEnum<{
        cost_plus: "cost_plus";
        face_plus: "face_plus";
    }>;
    markup_percent: z.ZodDefault<z.ZodNumber>;
    markup_baht: z.ZodDefault<z.ZodNumber>;
    round: z.ZodDefault<z.ZodEnum<{
        baht: "baht";
        five: "five";
        none: "none";
    }>>;
    cap_at_face: z.ZodDefault<z.ZodBoolean>;
    agent_markup_percent: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
    agent_markup_baht: z.ZodOptional<z.ZodNullable<z.ZodNumber>>;
}, z.core.$strip>;
export type PricingRule = z.infer<typeof pricingRule>;
/** กฎสำรองถ้าฐานข้อมูลยังไม่มีแถว (ตรงกับ seed ใน migration 20261219000100) */
export declare const DEFAULT_RULES: Record<WepayType, PricingRule>;
/** ทุนจริง (สตางค์) จากราคาหน้าบัตร (บาท) และส่วนลด % */
export declare function costSatang(faceBaht: number, discountPercent: number): number;
/** คำนวณราคาขายและทุน (สตางค์) */
export declare function salePrice(faceBaht: number, discountPercent: number, rule: PricingRule): {
    sale_satang: number;
    cost_satang: number;
    profit_satang: number;
};
/**
 * เว็บเช่าที่ใช้ร้านหลัก: ทุน = ราคาที่ร้านหลักเก็บ (สตางค์) ไม่ใช่ส่วนลด wePAY → ราคาขายไม่ต่ำกว่าทุนนี้
 * ทุนสูงกว่าหน้าบัตร = คิดกำไรต่อจากทุน (cost = undefined = ใช้ส่วนลด wePAY ตามเดิม)
 */
export declare function salePriceFrom(faceBaht: number, discountPercent: number, rule: PricingRule, cost?: number): {
    sale_satang: number;
    cost_satang: number;
    profit_satang: number;
};
/**
 * ราคาตัวแทน (สตางค์) = ทุนจริง + กำไรตัวแทน · ไม่เกินราคาปลีก ไม่ต่ำกว่าทุน · null = ไม่ได้ตั้ง
 * → เก็บใน product_variants.reseller_price_satang แล้ว place_order ใช้ตัดเงินตัวแทน (topup_agent_price)
 */
export declare function agentPrice(saleSatang: number, cost: number, rule: PricingRule): number | null;
type RuleRow = PricingRule & {
    type: WepayType;
    company_id: string;
};
export declare function pricingRules(): Promise<{
    mode: "cost_plus" | "face_plus";
    round: "baht" | "five" | "none";
    cap_at_face: boolean;
    type: WepayType;
    company_id: string;
    markup_percent: number;
    markup_baht: number;
    agent_markup_percent: number | null;
    agent_markup_baht: number | null;
}[]>;
/** กฎของค่ายนี้ (รายค่ายชนะค่าเริ่มต้นของประเภท) */
export declare function ruleFor(rules: RuleRow[], type: WepayType, company: string): PricingRule;
export type RateRow = {
    type: WepayType;
    company_id: string;
    discount_percent: number;
    sof_min: number | null;
    sof_max: number | null;
    source: 'payee_info' | 'paid' | 'admin';
    synced_at: string;
};
export declare function wepayRates(): Promise<RateRow[]>;
export declare const discountFor: (rates: RateRow[], type: WepayType, company: string) => number;
/** บันทึกส่วนลดที่เรียนรู้ใหม่ (ไม่ทับค่าที่แอดมินกรอกเอง) */
export declare function learnRate(type: WepayType, company: string, values: {
    discount_percent: number;
    sof_min?: number | null;
    sof_max?: number | null;
    defined_amounts?: number[] | null;
}, source: 'payee_info' | 'paid'): Promise<boolean>;
export {};
