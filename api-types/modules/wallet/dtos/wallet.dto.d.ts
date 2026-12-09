import { z } from 'zod';
/** สลิปเติมเงินอยู่ใน bucket payment-slips ใต้โฟลเดอร์ของผู้ใช้ */
export declare const topupSubmit: z.ZodObject<{
    amount_satang: z.ZodNumber;
    storage_path: z.ZodString;
}, z.core.$strip>;
export declare const topupReview: z.ZodObject<{
    topup_id: z.ZodUUID;
    decision: z.ZodEnum<{
        approve: "approve";
        reject: "reject";
    }>;
    note: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const balanceAdjust: z.ZodObject<{
    delta_satang: z.ZodNumber;
    note: z.ZodString;
}, z.core.$strip>;
