import { z } from 'zod';
export declare const slipSubmit: z.ZodObject<{
    payment_id: z.ZodUUID;
    storage_path: z.ZodString;
    declared_amount_satang: z.ZodNumber;
    transferred_at: z.ZodOptional<z.ZodISODateTime>;
}, z.core.$strip>;
export declare const slipReview: z.ZodObject<{
    slip_id: z.ZodUUID;
    decision: z.ZodEnum<{
        approve: "approve";
        reject: "reject";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const refundInput: z.ZodObject<{
    payment_id: z.ZodUUID;
    amount_satang: z.ZodNumber;
    reason: z.ZodString;
}, z.core.$strip>;
/** อนุญาตเฉพาะรูปภาพตามนามสกุลและ MIME — ตรวจซ้ำที่ bucket policy */
export declare const SLIP_MIME: readonly ['image/png', 'image/jpeg', 'image/webp'];
