import { z } from 'zod';
import type { Actor } from '../../common/guards/actor.guard';
export declare const creditRules: z.ZodObject<{
    min_satang: z.ZodDefault<z.ZodNumber>;
    max_satang: z.ZodDefault<z.ZodNumber>;
    presets: z.ZodDefault<z.ZodArray<z.ZodNumber>>;
    bank_fee_bps: z.ZodDefault<z.ZodNumber>;
    qr_fee_bps: z.ZodDefault<z.ZodNumber>;
    gift_fee_bps: z.ZodDefault<z.ZodNumber>;
    qr_provider: z.ZodDefault<z.ZodEnum<{
        feelfreepay: "feelfreepay";
        feelfreepay_sandbox: "feelfreepay_sandbox";
        fluxgate: "fluxgate";
        omise: "omise";
    }>>;
    receiver_name: z.ZodDefault<z.ZodString>;
    scan_qr_minutes: z.ZodDefault<z.ZodNumber>;
}, z.core.$strip>;
export type CreditRules = z.infer<typeof creditRules>;
/**
 * กติกายอดเติมที่ใช้จริงกับช่องทางออนไลน์ (ใช้ทั้งตอนแสดง คิดค่าธรรมเนียม และสร้างรายการ)
 *   ผ่าน Omise (QR Omise หรือ TrueMoney) = ไม่ต่ำกว่า 20 บาทเสมอ แม้ร้านตั้งต่ำกว่า
 *   QR FluxGate = แอดมินที่จัดการการชำระเงินได้ ทดสอบได้ตั้งแต่ 1 บาท · ลูกค้าใช้ขั้นต่ำที่ร้านตั้ง
 */
export declare function topupRulesFor(actor: Actor | null, rules: CreditRules, method?: 'promptpay' | 'truemoney'): CreditRules;
export declare function walletTopupQrOnly(): boolean;
export declare function creditQuote(rules: CreditRules, method: 'bank' | 'promptpay' | 'gift', amount: number): {
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
    net_satang: number;
};
