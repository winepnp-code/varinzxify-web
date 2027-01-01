import { z } from 'zod';
export { checkoutInput, orderLookup } from '../../../shared/validators/forms';
/** ยกเลิกออเดอร์ที่จ่ายแล้ว + คืนเครดิต (หลังบ้าน) · เหตุผลลูกค้าเห็นในแจ้งเตือนและอีเมล */
export declare const cancelRefundInput: z.ZodObject<{
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const adminOrderQuery: z.ZodObject<{
    status: z.ZodOptional<z.ZodEnum<{
        cancelled: "cancelled";
        delivered: "delivered";
        expired: "expired";
        failed: "failed";
        paid: "paid";
        pending: "pending";
        processing: "processing";
        refunded: "refunded";
    }>>;
    q: z.ZodOptional<z.ZodString>;
    group: z.ZodCatch<z.ZodOptional<z.ZodEnum<{
        app: "app";
        discord: "discord";
        font: "font";
        line: "line";
        robux: "robux";
        topup: "topup";
    }>>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    pageSize: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
