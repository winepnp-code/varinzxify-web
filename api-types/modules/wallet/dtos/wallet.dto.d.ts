import { z } from 'zod';
/** สลิปเติมเงินอยู่ใน bucket payment-slips ใต้โฟลเดอร์ของผู้ใช้ */
export declare const topupSubmit: z.ZodObject<{
    amount_satang: z.ZodNumber;
    storage_path: z.ZodString;
    request_id: z.ZodOptional<z.ZodUUID>;
    expected_fee_satang: z.ZodOptional<z.ZodNumber>;
}, z.core.$strip>;
export declare const topupReview: z.ZodObject<{
    topup_id: z.ZodUUID;
    decision: z.ZodEnum<{
        approve: "approve";
        reject: "reject";
    }>;
    note: z.ZodOptional<z.ZodString>;
    trans_ref: z.ZodOptional<z.ZodString>;
    transferred_at: z.ZodOptional<z.ZodISODateTime>;
    verified_amount_satang: z.ZodOptional<z.ZodNumber>;
    receiver_account: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
export declare const giftTopupSubmit: z.ZodObject<{
    expected_fee_satang: z.ZodOptional<z.ZodNumber>;
    gift_url: z.ZodString;
}, z.core.$strip>;
/**
 * แอดมินปรับยอดเงินลูกค้า (หน้า /admin/customers/[id]) รับได้ 2 แบบ:
 * 1) เพิ่ม/หักเป็นส่วนต่าง: delta_satang (+ kind adjust | refund) — แบบเดิม
 * 2) ตั้งยอดใหม่: set_satang + expected_satang (ยอดที่แอดมินเห็นตอนเปิดหน้า) + credit (นับเป็นคืนเครดิต)
 *    → RPC wallet_set คำนวณส่วนต่างเอง และไม่ตั้งทับถ้ายอดจริงเปลี่ยนไปแล้ว
 * kind/credit refund → wallet_transactions.reason = refund (ประวัติขึ้น "คืนเครดิต")
 */
export declare const balanceAdjust: z.ZodUnion<readonly [z.ZodObject<{
    set_satang: z.ZodNumber;
    expected_satang: z.ZodNumber;
    credit: z.ZodDefault<z.ZodBoolean>;
    note: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>, z.ZodObject<{
    delta_satang: z.ZodNumber;
    kind: z.ZodDefault<z.ZodEnum<{
        adjust: "adjust";
        refund: "refund";
    }>>;
    note: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
}, z.core.$strip>]>;
