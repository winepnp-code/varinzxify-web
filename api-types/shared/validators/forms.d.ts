import { z } from 'zod';
/**
 * Request schemas shared by the web forms (client-side validation) and the API (server-side validation).
 * Pure Zod only: no database, no secrets. The API always re-validates; the browser copy is just for UX.
 */
export declare const checkoutInput: z.ZodObject<{
    email: z.ZodEmail;
    payment_method: z.ZodEnum<{
        bank_transfer: "bank_transfer";
        promptpay: "promptpay";
        truemoney: "truemoney";
        wallet: "wallet";
    }>;
    coupon_code: z.ZodPipe<z.ZodOptional<z.ZodString>, z.ZodTransform<string | undefined, string | undefined>>;
    use_stars: z.ZodDefault<z.ZodBoolean>;
    idempotency_key: z.ZodUUID;
    accept_terms: z.ZodLiteral<true>;
}, z.core.$strip>;
export declare const orderLookup: z.ZodObject<{
    order_no: z.ZodString;
    email: z.ZodEmail;
}, z.core.$strip>;
export declare const ticketInput: z.ZodObject<{
    type: z.ZodEnum<{
        support: "support";
        warranty: "warranty";
    }>;
    order_id: z.ZodOptional<z.ZodUUID>;
    order_item_id: z.ZodPreprocess<z.ZodOptional<z.ZodUUID>, unknown>;
    subject: z.ZodString;
    body: z.ZodString;
    attachment_path: z.ZodOptional<z.ZodString>;
}, z.core.$strip>;
/** ตรวจเลขประจำตัวผู้เสียภาษี/เลขบัตรประชาชน 13 หลักด้วย checksum (ตรงกับฟังก์ชันในฐานข้อมูล) */
export declare function isValidThaiTaxId(id: string): boolean;
/** ข้อมูลภาษีที่บันทึกไว้ใช้ครั้งถัดไป (ตาราง tax_profiles) */
export declare const taxProfileInput: z.ZodObject<{
    buyer_type: z.ZodEnum<{
        company: "company";
        person: "person";
    }>;
    buyer_name: z.ZodString;
    buyer_tax_id: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    branch_type: z.ZodDefault<z.ZodEnum<{
        branch: "branch";
        head: "head";
    }>>;
    branch_no: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    buyer_address: z.ZodString;
    email: z.ZodEmail;
    phone: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
}, z.core.$strip>;
export type TaxProfileInput = z.input<typeof taxProfileInput>;
/** ส่งคำขอใบกำกับภาษี (ตาราง tax_requests) · topup_id = id ของรายการที่ชำระเงิน: เติมเงินหรือคำสั่งซื้อ (receipts.source_id) */
export declare const taxRequestInput: z.ZodObject<{
    buyer_type: z.ZodEnum<{
        company: "company";
        person: "person";
    }>;
    buyer_name: z.ZodString;
    buyer_tax_id: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    branch_type: z.ZodDefault<z.ZodEnum<{
        branch: "branch";
        head: "head";
    }>>;
    branch_no: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    buyer_address: z.ZodString;
    email: z.ZodEmail;
    phone: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    topup_id: z.ZodUUID;
    note: z.ZodPipe<z.ZodOptional<z.ZodNullable<z.ZodString>>, z.ZodTransform<string | null, string | null | undefined>>;
    save_profile: z.ZodDefault<z.ZodBoolean>;
}, z.core.$strip>;
export type TaxRequestInput = z.input<typeof taxRequestInput>;
