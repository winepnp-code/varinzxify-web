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
/**
 * แอดมินปรับยอดเงินลูกค้า (หน้า /admin/customers/[id])
 * kind: adjust = เพิ่ม/หักเงิน · refund = คืนเครดิต (ต้องเป็นยอดบวก) → บันทึกใน wallet_transactions.reason
 * note = หมายเหตุ ไม่บังคับ (เว้นว่างได้)
 */
export declare const balanceAdjust: z.ZodObject<{
    delta_satang: z.ZodNumber;
    kind: z.ZodDefault<z.ZodEnum<{
        adjust: "adjust";
        refund: "refund";
    }>>;
    note: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>;
