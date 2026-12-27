import { z } from 'zod';
export declare class FluxgateError extends Error {
    readonly status: number;
    readonly code: string;
    /** status 0 = ติดต่อไม่ได้/หมดเวลา (ไม่รู้ผล) */
    constructor(status: number, code: string, message?: string);
}
/** การเชื่อมต่อที่บันทึกไว้ · ยังไม่รัน migration = ถือว่ายังไม่ได้ตั้ง (ระบบเดิมทำงานต่อได้) */
export declare function fluxgateConfig(): Promise<{
    apiKey: string | null;
    webhookSecret: string | null;
    enabled: boolean;
}>;
declare const transferSchema: z.ZodObject<{
    code: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodString;
    message: z.ZodOptional<z.ZodNullable<z.ZodString>>;
}, z.core.$strip>;
export type FluxgateTransfer = z.infer<typeof transferSchema>;
/** บิลพร้อมเพย์: payableAmount = ยอดที่ลูกค้าต้องโอน (มีเศษสตางค์กันยอดซ้ำ) */
declare const billSchema: z.ZodPipe<z.ZodObject<{
    id: z.ZodString;
    code: z.ZodString;
    reference: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    payableAmount: z.ZodCoercedNumber<unknown>;
    promptpayPayload: z.ZodOptional<z.ZodNullable<z.ZodString>>;
    status: z.ZodString;
    expiresAt: z.ZodISODateTime;
    paidAt: z.ZodOptional<z.ZodNullable<z.ZodISODateTime>>;
}, z.core.$strip>, z.ZodTransform<{
    id: string;
    code: string;
    reference?: string | null | undefined;
    promptpayPayload?: string | null | undefined;
    status: string;
    expiresAt: string;
    paidAt?: string | null | undefined;
    payable_satang: number;
}, {
    id: string;
    code: string;
    reference?: string | null | undefined;
    payableAmount: number;
    promptpayPayload?: string | null | undefined;
    status: string;
    expiresAt: string;
    paidAt?: string | null | undefined;
}>>;
export type FluxgateBill = z.infer<typeof billSchema>;
export declare const fluxgate: {
    /** ลองคีย์ (ไม่ส่งคีย์ = ใช้ที่บันทึกไว้) ผิด = FluxgateError */
    me: (apiKey?: string) => Promise<unknown>;
    /** ชื่อนี้มีจริงและรับจำนวนนี้ได้ไหม (ไม่หัก Robux ไม่คิดค่าบริการ) */
    check(username: string, amount: number): Promise<{
        eligible: boolean;
        message?: string | null | undefined;
    }>;
    /** สั่งส่ง · key เดิม + ข้อมูลเดิม = ได้รายการเดิม ไม่ส่งซ้ำ */
    send(username: string, amount: number, idempotencyKey: string): Promise<{
        code?: string | null | undefined;
        status: string;
        message?: string | null | undefined;
    }>;
    /** หารายการด้วยเลขอ้างอิงของเรา (Idempotency-Key) · ไม่เคยสร้าง = null */
    find(idempotencyKey: string): Promise<{
        code?: string | null | undefined;
        status: string;
        message?: string | null | undefined;
    } | null>;
    /** สร้างบิลพร้อมเพย์ (จ่ายได้ 15 นาที) · key เดิม = ได้บิลเดิม */
    createBill(amountSatang: number, idempotencyKey: string): Promise<{
        id: string;
        code: string;
        reference?: string | null | undefined;
        promptpayPayload?: string | null | undefined;
        status: string;
        expiresAt: string;
        paidAt?: string | null | undefined;
        payable_satang: number;
    }>;
    /** ดูบิลด้วยรหัส PP-… */
    bill: (code: string) => Promise<{
        id: string;
        code: string;
        reference?: string | null | undefined;
        promptpayPayload?: string | null | undefined;
        status: string;
        expiresAt: string;
        paidAt?: string | null | undefined;
        payable_satang: number;
    }>;
};
/** ลายเซ็น webhook: sha256=HMAC("<timestamp>.<raw body>") และไม่เก่าเกิน 5 นาที (ตามคู่มือ FluxGate) */
export declare function validFluxgateSignature(raw: string, timestamp: string | null, signature: string | null, secret: string): boolean;
export {};
