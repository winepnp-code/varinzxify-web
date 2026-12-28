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
}, z.core.$strip>;
export type CreditRules = z.infer<typeof creditRules>;
/** แอดมินที่จัดการการชำระเงินได้ ทดสอบ QR FluxGate ได้ตั้งแต่ 1 บาท · ลูกค้าใช้ขั้นต่ำที่ร้านตั้งเหมือนเดิม */
export declare const topupRulesFor: (actor: Actor | null, rules: CreditRules) => CreditRules;
export declare function walletTopupQrOnly(): boolean;
export declare function creditQuote(rules: CreditRules, method: 'bank' | 'promptpay' | 'gift', amount: number): {
    amount_satang: number;
    fee_bps: number;
    fee_satang: number;
    net_satang: number;
};
